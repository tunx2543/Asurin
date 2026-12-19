import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, RotateCw, X } from 'lucide-react';
import { backendUrl, backendWebSocketUrl } from './client/backend';
import { preloadAsuraEffects } from './client/asuraAuraEngine';
import { soundEngine } from './client/audio';
import { hasMapCollisionLoaded } from './client/mapCollisionClient';
import { WorldRenderer } from './client/renderer';
import { GameHUD, type HudModalId } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { MapTitleBanner } from './components/MapTitleBanner';
import { MobileControls } from './components/MobileControls';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';
import { CLASSES, MAPS, MONSTERS, NPCS } from './shared/gameData';
import { isPointWalkableOnGrid, snapToWalkableGrid } from './shared/mapCollision';
import {
  calculateDerivedStats,
  createDefaultHotbar,
  createDefaultHotbarPage2,
  findJobSkillById,
  getActiveEventBuffForPlayer,
  getBasicAttackAsuraEffect,
  getEffectiveSkillLevel,
  getJobActiveSkills,
  getWeaponVisualKind,
  getWeightStatus,
  resolveMapPosition,
} from './shared/rules';
import type {
  AuthUserInfo,
  BaseStats,
  ChatMessage,
  ClientMessage,
  ClientSettings,
  EquipSlot,
  FashionCategory,
  FashionLoadout,
  GachaRewardResult,
  HotbarEntry,
  JobId,
  MapId,
  MonsterEntity,
  NpcDef,
  PlayerState,
  PublicPlayer,
  RaceId,
  SavedCharacterSummary,
  ServerMessage,
  StatKey,
  WeaponElement,
  WorldSnapshot,
} from './shared/types';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

const SAVE_STORAGE_KEY = 'asurin_online_save_v1';
const ACCOUNT_STORAGE_KEY = 'asurin_account_key_v1';
const SETTINGS_STORAGE_KEY = 'asurin_settings_v4';

const DEFAULT_SETTINGS: ClientSettings = {
  cameraZoom: 0.65,
  hudScale: 1.0,
  showTouchControls: 'auto',
  graphicsQuality: 'high',
  showDamageNumbers: true,
  showOtherNames: true,
  keybinds: {
    attack: 'Space',
    interact: 'KeyE',
    autoHunt: 'KeyZ',
    slots: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'],
  },
};

function createGuestAccountKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `acc_${crypto.randomUUID()}`;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return `acc_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  }
  return `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getOrCreateAccountKey(): string {
  try {
    const existing = localStorage.getItem(ACCOUNT_STORAGE_KEY)?.trim();
    if (existing && /^acc_[a-z0-9_-]{4,60}$/i.test(existing)) return existing;
  } catch {
    return createGuestAccountKey();
  }

  const generated = createGuestAccountKey();
  try {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, generated);
  } catch {
    return generated;
  }
  return generated;
}

function loadSavedPlayer(): Partial<PlayerState> | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    if (!parsed || !parsed.name || !parsed.classId) return null;
    if ((parsed.classId as string) === 'mage') {
      parsed.classId = 'caster';
    }
    if (!CLASSES[parsed.classId]) return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadClientSettings(): ClientSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClientSettings>;
    return {
      cameraZoom: typeof parsed.cameraZoom === 'number' ? Math.max(0.35, Math.min(2.0, parsed.cameraZoom)) : 0.65,
      hudScale: typeof parsed.hudScale === 'number' ? Math.max(0.85, Math.min(1.15, parsed.hudScale)) : 1.0,
      showTouchControls:
        parsed.showTouchControls === 'on' || parsed.showTouchControls === 'off' ? parsed.showTouchControls : 'auto',
      graphicsQuality: parsed.graphicsQuality === 'medium' ? 'medium' : 'high',
      showDamageNumbers: parsed.showDamageNumbers !== false,
      showOtherNames: parsed.showOtherNames !== false,
      keybinds: {
        attack: parsed.keybinds?.attack || DEFAULT_SETTINGS.keybinds.attack,
        interact: parsed.keybinds?.interact || DEFAULT_SETTINGS.keybinds.interact,
        autoHunt: parsed.keybinds?.autoHunt || DEFAULT_SETTINGS.keybinds.autoHunt,
        slots:
          Array.isArray(parsed.keybinds?.slots) && parsed.keybinds.slots.length === 8
            ? parsed.keybinds.slots
            : [...DEFAULT_SETTINGS.keybinds.slots],
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface PendingInvite {
  kind: 'party' | 'guild' | 'trade';
  id: string;
  label: string;
}

export default function App() {
  const [guestAccountKey] = useState<string>(() => getOrCreateAccountKey());
  const [authSession, setAuthSession] = useState<{
    token: string;
    user: AuthUserInfo;
  } | null>(null);
  const authSessionRef = useRef<{ token: string; user: AuthUserInfo } | null>(null);
  authSessionRef.current = authSession;
  const accountKey = authSession?.user.accountKey ?? guestAccountKey;
  const [gameState, setGameState] = useState<GamePhase>('title');
  const [savedPlayer, setSavedPlayer] = useState<Partial<PlayerState> | null>(() => loadSavedPlayer());
  const [serverCharacters, setServerCharacters] = useState<SavedCharacterSummary[]>([]);
  const [loadingServerChars, setLoadingServerChars] = useState(false);
  const [settings, setSettings] = useState<ClientSettings>(() => loadClientSettings());
  const [deviceIsTouch, setDeviceIsTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 960
    );
  });

  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init_1',
      channel: 'system',
      sender: 'ระบบ',
      text: 'ยินดีต้อนรับสู่อสุรินทร์ ออนไลน์! กด [P] การงาน, [U] เสริมแกร่ง/คู่หู, [G] แผนที่ 257 แมพ, [B] บอสโลก, [J] อาชีพ, [F] ห้องลองชุด และ [K] สารานุกรม',
      timestamp: Date.now(),
    },
  ]);
  const [notice, setNotice] = useState<{ text: string; tone: string } | null>(null);
  const [mapBannerEvent, setMapBannerEvent] = useState<{ mapId: MapId; seq: number } | null>(null);
  const [gachaResults, setGachaResults] = useState<GachaRewardResult[] | null>(null);
  const [pendingInvite, setPendingInvite] = useState<PendingInvite | null>(null);
  const [selectedMonsterUid, setSelectedMonsterUid] = useState<string | null>(null);
  const [selectedPeerUid, setSelectedPeerUid] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<HudModalId | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcDef | null>(null);
  const [muted, setMuted] = useState(false);
  const [autoHunt, setAutoHunt] = useState(false);
  const [cleanHud, setCleanHud] = useState(false);
  const [hotbarPage, setHotbarPage] = useState<1 | 2>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  });
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [portraitHintDismissed, setPortraitHintDismissed] = useState(false);
  const [connStatus, setConnStatus] = useState<'connected' | 'reconnecting' | 'disconnected'>('connected');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const rendererRef = useRef<WorldRenderer>(new WorldRenderer());
  const snapshotRef = useRef<WorldSnapshot | null>(null);
  const gameStateRef = useRef<GamePhase>('title');
  const settingsRef = useRef<ClientSettings>(settings);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const joystickVecRef = useRef<{ sx: number; sy: number }>({ sx: 0, sy: 0 });
  const localPosRef = useRef<{ x: number; y: number; dirX: number; dirY: number; mapId: MapId }>({
    x: MAPS.town.spawnX,
    y: MAPS.town.spawnY,
    dirX: 0,
    dirY: 1,
    mapId: 'town',
  });
  const moveTargetRef = useRef<{ x: number; y: number } | null>(null);
  const selectedMonsterRef = useRef<string | null>(null);
  const activeModalRef = useRef<HudModalId | null>(null);
  const activeNpcRef = useRef<NpcDef | null>(null);
  const autoHuntRef = useRef(false);
  const hotbarPageRef = useRef<1 | 2>(1);
  const lastMoveSentRef = useRef(0);
  const lastPortalCheckRef = useRef(0);
  const lastHudSyncRef = useRef(0);
  const lastLocalSwingAtRef = useRef(0);
  const lastLocalBasicAttackAtRef = useRef(0);
  const lastLocalSaveAtRef = useRef(0);
  const lastDisconnectNoticeAtRef = useRef(0);
  const lastServerMsgAtRef = useRef(0);
  const shouldReconnectRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const lastJoinCfgRef = useRef<{
    name: string;
    classId: JobId;
    race?: RaceId;
    fashion?: Partial<FashionLoadout>;
    starterStatAlloc?: Partial<BaseStats>;
    trialLv45?: boolean;
    saved?: Partial<PlayerState>;
    characterId?: string;
  } | null>(null);
  const connectAndJoinRef = useRef<((cfg: NonNullable<typeof lastJoinCfgRef.current>, isReconnect?: boolean) => void) | null>(null);
  const pinchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  const isTouchLayout =
    settings.showTouchControls === 'on' || (settings.showTouchControls === 'auto' && deviceIsTouch);
  const isShortLandscape = viewportSize.height <= 540 && viewportSize.width > viewportSize.height;
  const isPortraitMobile =
    deviceIsTouch && viewportSize.height > viewportSize.width && viewportSize.width < 900;

  // Sync settings to renderer & localStorage
  useEffect(() => {
    settingsRef.current = settings;
    rendererRef.current.setZoom(settings.cameraZoom);
    rendererRef.current.setDisplayOptions({
      showDamageNumbers: settings.showDamageNumbers,
      showOtherNames: settings.showOtherNames,
      graphicsQuality: settings.graphicsQuality,
    });
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota
    }
  }, [settings]);

  // Track responsive touch / viewport size / fullscreen state
  useEffect(() => {
    const syncViewport = () => {
      setViewportSize({ width: window.innerWidth, height: window.innerHeight });
      setDeviceIsTouch(
        window.matchMedia('(pointer: coarse)').matches ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth < 960,
      );
    };
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
      syncViewport();
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.state = gameState;
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    selectedMonsterRef.current = selectedMonsterUid;
  }, [selectedMonsterUid]);

  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  useEffect(() => {
    activeNpcRef.current = activeNpc;
  }, [activeNpc]);

  useEffect(() => {
    autoHuntRef.current = autoHunt;
  }, [autoHunt]);

  useEffect(() => {
    hotbarPageRef.current = hotbarPage;
  }, [hotbarPage]);

  const fetchServerCharacters = useCallback(async (overrideKey?: string, overrideToken?: string | null) => {
    setLoadingServerChars(true);
    try {
      const targetKey = overrideKey ?? accountKey;
      const token = overrideToken !== undefined ? overrideToken : authSessionRef.current?.token;
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(backendUrl(`/api/characters?accountKey=${encodeURIComponent(targetKey)}`), {
        headers,
      });
      if (!res.ok) {
        if (res.status === 401 && token) {
          setAuthSession(null);
          authSessionRef.current = null;
        }
        return;
      }
      const data = (await res.json()) as { characters?: SavedCharacterSummary[] };
      if (Array.isArray(data.characters)) {
        setServerCharacters(data.characters);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingServerChars(false);
    }
  }, [accountKey]);

  useEffect(() => {
    if (gameState === 'title') {
      void fetchServerCharacters();
    }
  }, [fetchServerCharacters, gameState]);

  const showNotice = useCallback((text: string, tone = 'info') => {
    setNotice({ text, tone });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const handleLogin = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch(backendUrl('/api/auth/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          token?: string;
          user?: AuthUserInfo;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'ไอดีหรือรหัสผ่านไม่ถูกต้อง' };
        }
        const nextSess = { token: data.token, user: data.user };
        authSessionRef.current = nextSess;
        setAuthSession(nextSess);
        await fetchServerCharacters(data.user.accountKey, data.token);
        showNotice(`เข้าสู่ระบบไอดี ${data.user.username} สำเร็จ!`, 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่' };
      }
    },
    [fetchServerCharacters, showNotice],
  );

  const handleRegister = useCallback(
    async (
      username: string,
      password: string,
      migrateGuest: boolean,
    ): Promise<{ ok: boolean; error?: string; migratedCount?: number }> => {
      try {
        const res = await fetch(backendUrl('/api/auth/register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            password,
            migrateGuestKey: migrateGuest && guestAccountKey.startsWith('acc_') ? guestAccountKey : undefined,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          token?: string;
          user?: AuthUserInfo;
          migratedCount?: number;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'สมัครไอดีไม่สำเร็จ กรุณาลองใหม่' };
        }
        const nextSess = { token: data.token, user: data.user };
        authSessionRef.current = nextSess;
        setAuthSession(nextSess);
        await fetchServerCharacters(data.user.accountKey, data.token);
        const migrated = data.migratedCount ?? 0;
        showNotice(
          migrated > 0
            ? `สมัครไอดี ${data.user.username} สำเร็จ! ย้ายตัวละครเดิม ${migrated} ตัวแล้ว`
            : `สมัครไอดี ${data.user.username} สำเร็จ!`,
          'success',
        );
        return { ok: true, migratedCount: migrated };
      } catch {
        return { ok: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่' };
      }
    },
    [fetchServerCharacters, guestAccountKey, showNotice],
  );

  const handleLogout = useCallback(async () => {
    const token = authSessionRef.current?.token;
    if (token) {
      try {
        await fetch(backendUrl('/api/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    authSessionRef.current = null;
    setAuthSession(null);
    await fetchServerCharacters(guestAccountKey, null);
    showNotice('ออกจากระบบไอดีแล้ว (กลับสู่โหมดเครื่องนี้)', 'info');
  }, [fetchServerCharacters, guestAccountKey, showNotice]);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const activeFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    if (activeFs) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // ignore exit errors
      }
      try {
        (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
      } catch {
        // ignore unsupported orientation unlock
      }
      setIsFullscreen(false);
      return;
    }

    let enteredNative = false;
    try {
      if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        enteredNative = true;
      } else if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
        enteredNative = true;
      }
    } catch {
      enteredNative = false;
    }

    try {
      const orient = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Orientation lock requires fullscreen on supported mobile browsers; safe to ignore
    }

    if (enteredNative) {
      setIsFullscreen(true);
      showNotice('เข้าสู่โหมดเต็มจอแนวนอนแล้ว', 'success');
    } else {
      setCleanHud((prev) => !prev);
      showNotice('สลับโหมดจอโล่งเต็มพื้นที่ (เบราว์เซอร์จำกัด Fullscreen ภายนอก)', 'info');
    }
  }, [showNotice]);

  const clearReconnectTimers = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (heartbeatTimerRef.current !== null) {
      window.clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  }, []);

  const triggerReconnectNow = useCallback(() => {
    if (!shouldReconnectRef.current || gameStateRef.current === 'title') return;
    const baseCfg = lastJoinCfgRef.current;
    if (!baseCfg) return;
    const currentWs = wsRef.current;
    if (currentWs && currentWs.readyState === WebSocket.CONNECTING) return;
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    const latestSelf = snapshotRef.current?.self;
    connectAndJoinRef.current?.(
      {
        ...baseCfg,
        name: latestSelf?.name ?? baseCfg.name,
        classId: latestSelf?.classId ?? baseCfg.classId,
        race: latestSelf?.race ?? baseCfg.race,
        fashion: latestSelf?.fashion ?? baseCfg.fashion,
        characterId: latestSelf?.characterId ?? baseCfg.characterId,
        saved: latestSelf ?? baseCfg.saved,
        trialLv45: false,
        starterStatAlloc: undefined,
      },
      true,
    );
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (!shouldReconnectRef.current || gameStateRef.current === 'title') return;
    if (reconnectTimerRef.current !== null) return;
    setConnStatus('reconnecting');
    const attempt = reconnectAttemptsRef.current;
    reconnectAttemptsRef.current = Math.min(attempt + 1, 10);
    const delayMs = Math.min(4000, 700 + attempt * 600);
    reconnectTimerRef.current = window.setTimeout(() => {
      reconnectTimerRef.current = null;
      triggerReconnectNow();
    }, delayMs);
  }, [triggerReconnectNow]);

  const sendMsg = useCallback(
    (msg: ClientMessage) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify(msg));
          return;
        } catch {
          // Fall through to reconnect handling
        }
      }
      if (msg.type === 'move' || msg.type === 'ping') return;
      const nowMs = Date.now();
      if (nowMs - lastDisconnectNoticeAtRef.current > 2500) {
        lastDisconnectNoticeAtRef.current = nowMs;
        showNotice('การเชื่อมต่อเซิร์ฟเวอร์ขัดข้อง กำลังเชื่อมต่อใหม่อัตโนมัติ...', 'warning');
      }
      if (shouldReconnectRef.current && gameStateRef.current !== 'title') {
        setConnStatus('reconnecting');
        if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
          triggerReconnectNow();
        }
      }
    },
    [showNotice, triggerReconnectNow],
  );

  const updateSettings = useCallback((patch: Partial<ClientSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      keybinds: patch.keybinds ? { ...prev.keybinds, ...patch.keybinds } : prev.keybinds,
    }));
  }, []);

  const resetKeybinds = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      keybinds: {
        attack: DEFAULT_SETTINGS.keybinds.attack,
        interact: DEFAULT_SETTINGS.keybinds.interact,
        autoHunt: DEFAULT_SETTINGS.keybinds.autoHunt,
        slots: [...DEFAULT_SETTINGS.keybinds.slots],
      },
    }));
    showNotice('รีเซ็ตปุ่มควบคุมเป็นค่าเริ่มต้นแล้ว', 'info');
  }, [showNotice]);

  const connectAndJoin = useCallback(
    (
      cfg: {
        name: string;
        classId: JobId;
        race?: RaceId;
        fashion?: Partial<FashionLoadout>;
        starterStatAlloc?: Partial<BaseStats>;
        trialLv45?: boolean;
        saved?: Partial<PlayerState>;
        characterId?: string;
      },
      isReconnect = false,
    ) => {
      shouldReconnectRef.current = true;
      lastJoinCfgRef.current = cfg;
      clearReconnectTimers();

      const prevWs = wsRef.current;
      wsRef.current = null;
      if (prevWs) {
        try {
          prevWs.onclose = null;
          prevWs.onerror = null;
          prevWs.onmessage = null;
          prevWs.close();
        } catch {
          // ignore
        }
      }

      setConnStatus(isReconnect ? 'reconnecting' : 'connected');
      const ws = new WebSocket(backendWebSocketUrl('/ws'));
      wsRef.current = ws;
      lastServerMsgAtRef.current = Date.now();

      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        reconnectAttemptsRef.current = 0;
        lastServerMsgAtRef.current = Date.now();
        setConnStatus('connected');
        try {
          ws.send(
            JSON.stringify({
              type: 'join',
              name: cfg.name,
              classId: cfg.classId,
              race: cfg.race,
              fashion: cfg.fashion,
              starterStatAlloc: cfg.starterStatAlloc,
              trialLv45: cfg.trialLv45,
              savedPlayer: cfg.saved,
              accountKey: authSessionRef.current?.user.accountKey ?? guestAccountKey,
              authToken: authSessionRef.current?.token,
              characterId: cfg.characterId,
            } satisfies ClientMessage),
          );
        } catch {
          scheduleReconnect();
          return;
        }
        if (heartbeatTimerRef.current !== null) {
          window.clearInterval(heartbeatTimerRef.current);
        }
        heartbeatTimerRef.current = window.setInterval(() => {
          if (wsRef.current !== ws || ws.readyState !== WebSocket.OPEN) return;
          if (Date.now() - lastServerMsgAtRef.current > 35000) {
            try {
              ws.close();
            } catch {
              // ignore
            }
            scheduleReconnect();
            return;
          }
          try {
            ws.send(JSON.stringify({ type: 'ping', ts: Date.now() } satisfies ClientMessage));
          } catch {
            scheduleReconnect();
          }
        }, 15000);
        if (isReconnect) {
          showNotice('เชื่อมต่อเซิร์ฟเวอร์กลับมาเรียบร้อยแล้ว!', 'success');
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        // onclose will trigger reconnect; keep status clear
        if (shouldReconnectRef.current && gameStateRef.current !== 'title') {
          setConnStatus('reconnecting');
        }
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (heartbeatTimerRef.current !== null) {
          window.clearInterval(heartbeatTimerRef.current);
          heartbeatTimerRef.current = null;
        }
        if (shouldReconnectRef.current && gameStateRef.current !== 'title') {
          scheduleReconnect();
        } else {
          setConnStatus('disconnected');
        }
      };

      ws.onmessage = (ev) => {
        if (wsRef.current !== ws) return;
        lastServerMsgAtRef.current = Date.now();
        try {
          const msg = JSON.parse(ev.data) as ServerMessage;
          if (msg.type === 'pong') {
            return;
          }
          if (msg.type === 'welcome' || msg.type === 'state') {
            const snap = msg.snapshot;
            const prevSnap = snapshotRef.current;
            snapshotRef.current = snap;
            if (msg.type === 'welcome' && lastJoinCfgRef.current) {
              lastJoinCfgRef.current = {
                ...lastJoinCfgRef.current,
                name: snap.self.name,
                classId: snap.self.classId,
                race: snap.self.race,
                fashion: snap.self.fashion,
                characterId: snap.self.characterId,
                saved: snap.self,
                trialLv45: false,
                starterStatAlloc: undefined,
              };
            }

            const nowMs = Date.now();
            const vitalsChanged =
              msg.type === 'welcome' ||
              !prevSnap ||
              prevSnap.mapId !== snap.mapId ||
              prevSnap.self.classId !== snap.self.classId ||
              prevSnap.self.hp !== snap.self.hp ||
              prevSnap.self.mp !== snap.self.mp ||
              prevSnap.self.exp !== snap.self.exp ||
              prevSnap.self.level !== snap.self.level ||
              prevSnap.self.gold !== snap.self.gold ||
              prevSnap.self.cashGems !== snap.self.cashGems ||
              prevSnap.self.statPoints !== snap.self.statPoints ||
              prevSnap.self.skillPoints !== snap.self.skillPoints ||
              prevSnap.self.title !== snap.self.title ||
              prevSnap.self.guildId !== snap.self.guildId ||
              prevSnap.self.partyId !== snap.self.partyId ||
              prevSnap.self.isGm !== snap.self.isGm ||
              prevSnap.self.inventory.length !== snap.self.inventory.length ||
              prevSnap.self.unlockedJobs.length !== snap.self.unlockedJobs.length ||
              prevSnap.self.collectedSpirits.length !== snap.self.collectedSpirits.length ||
              prevSnap.self.ownedFashionKeys.length !== snap.self.ownedFashionKeys.length ||
              prevSnap.self.activeElement !== snap.self.activeElement ||
              prevSnap.self.buffUntil !== snap.self.buffUntil ||
              prevSnap.self.activeBuffProfile !== snap.self.activeBuffProfile ||
              JSON.stringify(prevSnap.self.equipped) !== JSON.stringify(snap.self.equipped) ||
              prevSnap.self.inventory.reduce((s, it) => s + it.quantity, 0) !==
                snap.self.inventory.reduce((s, it) => s + it.quantity, 0) ||
              prevSnap.self.mountRank !== snap.self.mountRank ||
              prevSnap.self.rebirthCount !== snap.self.rebirthCount ||
              prevSnap.self.rebirthBonusPoints !== snap.self.rebirthBonusPoints ||
              prevSnap.self.activePet?.petId !== snap.self.activePet?.petId ||
              prevSnap.self.activePet?.imgUrl !== snap.self.activePet?.imgUrl ||
              prevSnap.self.activePet?.morphName !== snap.self.activePet?.morphName ||
              prevSnap.self.activePet?.level !== snap.self.activePet?.level ||
              prevSnap.self.activePet?.exp !== snap.self.activePet?.exp ||
              prevSnap.self.activePet?.controlMode !== snap.self.activePet?.controlMode ||
              JSON.stringify(prevSnap.self.activePet?.skills ?? []) !== JSON.stringify(snap.self.activePet?.skills ?? []) ||
              JSON.stringify(prevSnap.self.skillLevels ?? {}) !== JSON.stringify(snap.self.skillLevels ?? {}) ||
              JSON.stringify(prevSnap.self.hotbarBindings ?? []) !== JSON.stringify(snap.self.hotbarBindings ?? []) ||
              JSON.stringify(prevSnap.self.hotbarBindingsPage2 ?? []) !== JSON.stringify(snap.self.hotbarBindingsPage2 ?? []) ||
              JSON.stringify(prevSnap.self.c3UnlockedJobs ?? []) !== JSON.stringify(snap.self.c3UnlockedJobs ?? []) ||
              JSON.stringify(prevSnap.self.c3DyeByJob ?? {}) !== JSON.stringify(snap.self.c3DyeByJob ?? {}) ||
              Boolean(prevSnap.self.casting) !== Boolean(snap.self.casting) ||
              prevSnap.self.casting?.skillId !== snap.self.casting?.skillId ||
              prevSnap.self.invulnUntil !== snap.self.invulnUntil ||
              Boolean(prevSnap.trade) !== Boolean(snap.trade) ||
              (snap.trade && JSON.stringify(prevSnap.trade) !== JSON.stringify(snap.trade)) ||
              (snap.party && JSON.stringify(prevSnap.party) !== JSON.stringify(snap.party)) ||
              (snap.guild && JSON.stringify(prevSnap.guild) !== JSON.stringify(snap.guild)) ||
              (snap.storage && JSON.stringify(prevSnap.storage) !== JSON.stringify(snap.storage)) ||
              prevSnap.onlineCount !== snap.onlineCount ||
              JSON.stringify(prevSnap.self.fashion) !== JSON.stringify(snap.self.fashion);

            if (vitalsChanged || nowMs - lastHudSyncRef.current >= 800) {
              lastHudSyncRef.current = nowMs;
              setSnapshot(snap);
            }

            if (
              msg.type === 'welcome' ||
              prevSnap?.self.classId !== snap.self.classId ||
              prevSnap?.self.equipped.weapon?.itemId !== snap.self.equipped.weapon?.itemId
            ) {
              const wepKind = getWeaponVisualKind(snap.self.equipped.weapon?.itemId, snap.self.classId);
              preloadAsuraEffects([
                ...getJobActiveSkills(snap.self.classId).map((s) => s.asuraEffectName),
                getBasicAttackAsuraEffect(wepKind, snap.self.classId),
                'power_strike',
                'heal',
                'cast_buff',
                'zest_power',
                'cleric_m_god_decree',
                'cleric_m_god_light',
                'asura_earth_scream',
                'asura_high_impact',
                'warlock_fang',
              ]);
            }

            if (snap.trade && !prevSnap?.trade && !activeModalRef.current) {
              setActiveNpc(null);
              setActiveModal('trade');
            }

            if (
              msg.type === 'welcome' ||
              !prevSnap ||
              prevSnap.mapId !== snap.mapId ||
              Math.hypot(snap.self.x - localPosRef.current.x, snap.self.y - localPosRef.current.y) > 190
            ) {
              localPosRef.current = {
                x: snap.self.x,
                y: snap.self.y,
                dirX: snap.self.dirX,
                dirY: snap.self.dirY,
                mapId: snap.mapId,
              };
              moveTargetRef.current = null;
              if (msg.type === 'welcome' || prevSnap?.mapId !== snap.mapId) {
                rendererRef.current.resetCamera(snap.self.x, snap.self.y);
                setMapBannerEvent((prev) => ({ mapId: snap.mapId, seq: (prev?.seq ?? 0) + 1 }));
                if (prevSnap && prevSnap.mapId !== snap.mapId) {
                  lastPortalCheckRef.current = Date.now() + 350;
                  soundEngine.playPortal();
                }
              }
            }

            if (snap.self.hp <= 0 && gameStateRef.current === 'playing') {
              keysPressedRef.current.clear();
              joystickVecRef.current = { sx: 0, sy: 0 };
              moveTargetRef.current = null;
              setAutoHunt(false);
              setActiveModal(null);
              setActiveNpc(null);
              setGameState('gameover');
            }

            if (!authSessionRef.current && (msg.type === 'welcome' || vitalsChanged || nowMs - lastLocalSaveAtRef.current >= 10000)) {
              lastLocalSaveAtRef.current = nowMs;
              try {
                localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snap.self));
                setSavedPlayer(snap.self);
              } catch {
                // ignore storage quota
              }
            }
          } else if (msg.type === 'effects') {
            rendererRef.current.pushEffects(msg.effects, msg.texts);
            for (const fx of msg.effects) {
              if (fx.kind === 'level_up') soundEngine.playLevelUp();
              else if (fx.kind === 'heal' || fx.vfxStyle === 'heal_light') soundEngine.playHeal();
              else if (
                !fx.weaponKind &&
                (fx.kind === 'firestorm' ||
                  fx.kind === 'arrow_rain' ||
                  fx.kind === 'holy_nova' ||
                  fx.kind === 'buff' ||
                  fx.kind === 'dash' ||
                  (fx.vfxStyle && fx.vfxStyle !== 'slash' && fx.vfxStyle !== 'arrow_shot'))
              ) {
                soundEngine.playSkill();
              }
            }
            for (const tx of msg.texts) {
              if (tx.tone === 'crit') soundEngine.playHit(true);
              else if (tx.tone === 'normal' || tx.tone === 'magic') soundEngine.playHit(false);
              else if (tx.tone === 'player_hurt') soundEngine.playHurt();
              else if (tx.tone === 'gold') soundEngine.playPickup();
            }
          } else if (msg.type === 'chat') {
            setChatMessages((prev) => [...prev.slice(-60), msg.message]);
          } else if (msg.type === 'notice') {
            showNotice(msg.text, msg.tone ?? 'info');
          } else if (msg.type === 'upgrade_result') {
            showNotice(msg.message, msg.success ? 'success' : 'warning');
            if (msg.success) soundEngine.playLevelUp();
            else soundEngine.playHurt();
          } else if (msg.type === 'gacha_result') {
            setGachaResults(msg.results);
            soundEngine.playLevelUp();
          } else if (msg.type === 'party_invite') {
            setPendingInvite({
              kind: 'party',
              id: msg.partyId,
              label: `${msg.inviterName} ชวนคุณเข้าร่วมปาร์ตี้`,
            });
          } else if (msg.type === 'guild_invite') {
            setPendingInvite({
              kind: 'guild',
              id: msg.guildId,
              label: `${msg.inviterName} ชวนคุณเข้ากิลด์ [${msg.guildName}]`,
            });
          } else if (msg.type === 'trade_invite') {
            setPendingInvite({
              kind: 'trade',
              id: msg.fromPlayerId,
              label: `${msg.fromPlayerName} ขอแลกเปลี่ยนไอเทมกับคุณ`,
            });
          } else if (msg.type === 'saved_ack') {
            showNotice('บันทึกตัวละครลงเซิร์ฟเวอร์เรียบร้อยแล้ว!', 'success');
          } else if (msg.type === 'kicked') {
            shouldReconnectRef.current = false;
            clearReconnectTimers();
            showNotice(msg.reason || 'คุณถูกตัดการเชื่อมต่อจากเซิร์ฟเวอร์', 'error');
            ws.close();
            wsRef.current = null;
            snapshotRef.current = null;
            setConnStatus('disconnected');
            setAutoHunt(false);
            setPendingInvite(null);
            setSelectedPeerUid(null);
            setSnapshot(null);
            setActiveModal(null);
            setActiveNpc(null);
            setMapBannerEvent(null);
            setGameState('title');
          }
        } catch {
          // ignore malformed messages
        }
      };
    },
    [guestAccountKey, clearReconnectTimers, scheduleReconnect, showNotice],
  );

  useEffect(() => {
    connectAndJoinRef.current = connectAndJoin;
  }, [connectAndJoin]);

  // Recover WebSocket immediately when returning from background tab or regaining network
  useEffect(() => {
    const checkConnectionHealth = () => {
      if (!shouldReconnectRef.current || gameStateRef.current === 'title') return;
      const ws = wsRef.current;
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        triggerReconnectNow();
        return;
      }
      if (ws.readyState === WebSocket.OPEN) {
        if (Date.now() - lastServerMsgAtRef.current > 20000) {
          try {
            ws.send(JSON.stringify({ type: 'ping', ts: Date.now() } satisfies ClientMessage));
          } catch {
            triggerReconnectNow();
          }
        }
      }
    };
    const onVisible = () => {
      if (!document.hidden) checkConnectionHealth();
    };
    window.addEventListener('online', checkConnectionHealth);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', checkConnectionHealth);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [triggerReconnectNow]);

  useEffect(() => {
    return () => {
      shouldReconnectRef.current = false;
      clearReconnectTimers();
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }, [clearReconnectTimers]);

  const startNewGame = useCallback(
    (
      name: string,
      classId: JobId,
      race: RaceId = 'human',
      fashion?: Partial<FashionLoadout>,
      trialLv45 = false,
      starterStatAlloc?: Partial<BaseStats>,
    ) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      keysPressedRef.current.clear();
      joystickVecRef.current = { sx: 0, sy: 0 };
      setActiveModal(null);
      setActiveNpc(null);
      setSelectedPeerUid(null);
      setGameState('playing');
      connectAndJoin({ name, classId, race, fashion, starterStatAlloc, trialLv45 });
    },
    [connectAndJoin],
  );

  const continueServerCharacter = useCallback(
    (characterId: string) => {
      const char = serverCharacters.find((c) => c.characterId === characterId);
      if (!char) return;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      keysPressedRef.current.clear();
      joystickVecRef.current = { sx: 0, sy: 0 };
      setActiveModal(null);
      setActiveNpc(null);
      setSelectedPeerUid(null);
      setGameState('playing');
      connectAndJoin({
        name: char.name,
        classId: char.classId,
        race: char.race,
        fashion: char.fashion,
        characterId: char.characterId,
      });
    },
    [connectAndJoin, serverCharacters],
  );

  const deleteServerCharacter = useCallback(
    async (characterId: string) => {
      try {
        const token = authSessionRef.current?.token;
        const headers: Record<string, string> = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(
          backendUrl(`/api/characters/${encodeURIComponent(characterId)}?accountKey=${encodeURIComponent(accountKey)}`),
          { method: 'DELETE', headers },
        );
        if (res.ok) {
          setServerCharacters((prev) => prev.filter((c) => c.characterId !== characterId));
          if (savedPlayer?.characterId === characterId) {
            localStorage.removeItem(SAVE_STORAGE_KEY);
            setSavedPlayer(null);
          }
          showNotice('ลบข้อมูลตัวละครเรียบร้อยแล้ว', 'info');
        }
      } catch {
        showNotice('ไม่สามารถลบข้อมูลตัวละครได้ในขณะนี้', 'error');
      }
    },
    [accountKey, savedPlayer?.characterId, showNotice],
  );

  const continueSavedGame = useCallback(() => {
    if (!savedPlayer || !savedPlayer.name || !savedPlayer.classId) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    keysPressedRef.current.clear();
    joystickVecRef.current = { sx: 0, sy: 0 };
    setActiveModal(null);
    setActiveNpc(null);
    setSelectedPeerUid(null);
    setGameState('playing');
    connectAndJoin({
      name: savedPlayer.name,
      classId: savedPlayer.classId,
      race: savedPlayer.race,
      fashion: savedPlayer.fashion,
      characterId: savedPlayer.characterId,
      saved: savedPlayer,
    });
  }, [connectAndJoin, savedPlayer]);

  // ?autostart=1 support
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && gameStateRef.current === 'title') {
      if (savedPlayer && savedPlayer.name && savedPlayer.classId) {
        continueSavedGame();
      } else {
        startNewGame('ขุนศึกอสุรินทร์', 'cadet', 'human');
      }
    }
  }, [continueSavedGame, savedPlayer, startNewGame]);

  const triggerBasicAttack = useCallback(() => {
    const snap = snapshotRef.current;
    if (!snap || gameStateRef.current !== 'playing') return;
    const cls = CLASSES[snap.self.classId] ?? CLASSES.cadet;
    const derived = calculateDerivedStats(
      snap.self.baseStats,
      snap.self.level,
      snap.self.equipped,
      snap.self.classId,
      snap.self.buffUntil > Date.now() ? (snap.self.activeBuffProfile ?? true) : false,
      snap.self.collectedSpirits,
      snap.self.race,
      snap.self.fashion,
      snap.self.activePet,
      snap.self.mountRank ?? 0,
      snap.self.skillLevels,
      snap.self.c3UnlockedJobs,
      getActiveEventBuffForPlayer(snap.self, snap.eventWorld?.activeEventId),
    );
    const now = Date.now();
    if (now - lastLocalBasicAttackAtRef.current < Math.max(250, derived.attackCooldownMs - 15)) {
      return;
    }
    lastLocalBasicAttackAtRef.current = now;
    lastLocalSwingAtRef.current = now;
    soundEngine.playSwing(
      cls.isMagicBasic,
      getWeaponVisualKind(snap.self.equipped.weapon?.itemId, snap.self.classId),
    );
    sendMsg({
      type: 'attack',
      targetMonsterUid: selectedMonsterRef.current ?? undefined,
      dirX: localPosRef.current.dirX,
      dirY: localPosRef.current.dirY,
    });
  }, [sendMsg]);

  const triggerSkillById = useCallback(
    (skillId: string) => {
      const snap = snapshotRef.current;
      if (!snap || gameStateRef.current !== 'playing') return;
      const skill = findJobSkillById(snap.self.classId, skillId);
      if (!skill) return;

      const now = Date.now();
      if (snap.self.casting && snap.self.casting.completesAt > now) {
        return;
      }

      const skLv = getEffectiveSkillLevel(snap.self.classId, skill.id, snap.self.skillLevels);
      if (skill.isC3 && !snap.self.c3UnlockedJobs?.includes(snap.self.classId)) {
        showNotice('ต้องปลุกพลังคลาส 3 (Lv.70) ก่อนจึงจะใช้สกิลนี้ได้', 'warning');
        return;
      }
      if (skLv <= 0) {
        showNotice('ยังไม่ได้เรียนสกิลนี้ (อัปเลเวลสกิลในหน้าต่างสถานะ [C] ก่อน)', 'warning');
        return;
      }

      if ((snap.self.skillCooldowns[skill.id] ?? 0) <= now && snap.self.mp >= skill.mpCost) {
        if (skill.kind === 'damage' || skill.kind === 'dash') {
          lastLocalSwingAtRef.current = now;
        }
      }

      let targetX = localPosRef.current.x + localPosRef.current.dirX * 140;
      let targetY = localPosRef.current.y + localPosRef.current.dirY * 140;

      if (selectedMonsterRef.current) {
        const mob = snap.monsters.find((m) => m.uid === selectedMonsterRef.current && m.alive);
        if (mob) {
          targetX = mob.x;
          targetY = mob.y;
        }
      } else {
        let bestD = skill.range + 40;
        for (const m of snap.monsters) {
          if (!m.alive) continue;
          const d = Math.hypot(m.x - localPosRef.current.x, m.y - localPosRef.current.y);
          if (d < bestD) {
            bestD = d;
            targetX = m.x;
            targetY = m.y;
          }
        }
      }

      sendMsg({
        type: 'skill',
        skillId: skill.id,
        targetX,
        targetY,
        targetMonsterUid: selectedMonsterRef.current ?? undefined,
      });
    },
    [sendMsg, showNotice],
  );

  const triggerSkill = useCallback(
    (slotIndex: number) => {
      const snap = snapshotRef.current;
      if (!snap || gameStateRef.current !== 'playing') return;
      const skills = getJobActiveSkills(snap.self.classId);
      const skill = skills[slotIndex];
      if (!skill) return;
      triggerSkillById(skill.id);
    },
    [triggerSkillById],
  );

  const useQuickItem = useCallback(
    (kind: string) => {
      const snap = snapshotRef.current;
      if (!snap) return;
      if (kind === 'pot_hp' || kind === 'pot_hp_small' || kind === 'pot_hp_med') {
        const item =
          snap.self.inventory.find((i) => i.itemId === kind) ??
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_small') ??
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_med');
        if (item) {
          soundEngine.playHeal();
          sendMsg({ type: 'use_item', itemUid: item.uid });
        } else {
          showNotice('ไม่มีน้ำยาฟื้นพลัง HP ในกระเป๋า', 'warning');
        }
      } else if (kind === 'pot_mp' || kind === 'pot_mp_small' || kind === 'pot_mp_med') {
        const item =
          snap.self.inventory.find((i) => i.itemId === kind) ??
          snap.self.inventory.find((i) => i.itemId === 'pot_mp_small') ??
          snap.self.inventory.find((i) => i.itemId === 'pot_mp_med');
        if (item) {
          soundEngine.playHeal();
          sendMsg({ type: 'use_item', itemUid: item.uid });
        } else {
          showNotice('ไม่มีน้ำยามานา MP ในกระเป๋า', 'warning');
        }
      } else if (kind === 'scroll_town') {
        const item = snap.self.inventory.find((i) => i.itemId === 'scroll_town');
        if (item) {
          soundEngine.playPortal();
          sendMsg({ type: 'use_item', itemUid: item.uid });
        } else {
          showNotice('ไม่มีหินวาร์ปกลับเมือง', 'warning');
        }
      } else {
        const item = snap.self.inventory.find((i) => i.itemId === kind);
        if (item) {
          soundEngine.playPickup();
          sendMsg({ type: 'use_item', itemUid: item.uid });
        } else {
          showNotice('ไม่มีไอเทมนี้ในกระเป๋า', 'warning');
        }
      }
    },
    [sendMsg, showNotice],
  );

  const triggerHotbarSlot = useCallback(
    (slotIndex: number, explicitPage?: 1 | 2) => {
      const snap = snapshotRef.current;
      if (!snap || gameStateRef.current !== 'playing') return;
      const page = explicitPage ?? hotbarPageRef.current;
      const hotbar: Array<HotbarEntry | null> =
        page === 2
          ? snap.self.hotbarBindingsPage2 && snap.self.hotbarBindingsPage2.length === 8
            ? snap.self.hotbarBindingsPage2
            : createDefaultHotbarPage2(snap.self.classId)
          : snap.self.hotbarBindings && snap.self.hotbarBindings.length === 8
            ? snap.self.hotbarBindings
            : createDefaultHotbar(snap.self.classId);
      const entry = hotbar[slotIndex];
      if (!entry) return;
      if (entry.kind === 'skill') {
        triggerSkillById(entry.refId);
      } else {
        useQuickItem(entry.refId);
      }
    },
    [triggerSkillById, useQuickItem],
  );

  const openNpcInteraction = useCallback((npc: NpcDef) => {
    keysPressedRef.current.clear();
    joystickVecRef.current = { sx: 0, sy: 0 };
    moveTargetRef.current = null;
    setActiveModal(null);
    setActiveNpc(npc);
  }, []);

  const flushMovePosition = useCallback(
    (isMoving = false) => {
      lastMoveSentRef.current = Date.now();
      sendMsg({
        type: 'move',
        x: localPosRef.current.x,
        y: localPosRef.current.y,
        dirX: localPosRef.current.dirX,
        dirY: localPosRef.current.dirY,
        isMoving,
      });
    },
    [sendMsg],
  );

  const handleInteractOrPickup = useCallback(() => {
    const snap = snapshotRef.current;
    if (!snap || gameStateRef.current !== 'playing') return;
    const lx = localPosRef.current.x;
    const ly = localPosRef.current.y;

    const nearLoot = snap.loot.find((l) => Math.hypot(l.x - lx, l.y - ly) <= 85);
    if (nearLoot) {
      soundEngine.playPickup();
      sendMsg({ type: 'pickup', lootUid: nearLoot.uid });
      return;
    }

    const nearNode = (snap.gatheringNodes ?? []).find(
      (n) => n.alive && Math.hypot(n.x - lx, n.y - ly) <= 135,
    );
    if (nearNode) {
      soundEngine.playPickup();
      sendMsg({ type: 'gather_node', nodeUid: nearNode.uid });
      return;
    }

    const nearNpc = NPCS.find((n) => n.mapId === snap.mapId && Math.hypot(n.x - lx, n.y - ly) <= 95);
    if (nearNpc) {
      openNpcInteraction(nearNpc);
      return;
    }

    const nearPortal = MAPS[snap.mapId].portals.find(
      (p) => Math.hypot(p.x - lx, p.y - ly) <= p.radius + 60,
    );
    if (nearPortal) {
      flushMovePosition(false);
      moveTargetRef.current = null;
      lastPortalCheckRef.current = Date.now();
      sendMsg({ type: 'portal_enter', portalId: nearPortal.id });
    }
  }, [flushMovePosition, openNpcInteraction, sendMsg]);

  // Global Keyboard Input
  useEffect(() => {
    const clearInputs = () => {
      keysPressedRef.current.clear();
      joystickVecRef.current = { sx: 0, sy: 0 };
      pinchPointersRef.current.clear();
      pinchStartRef.current = null;
    };
    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'title') return;

      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      const code = e.code;

      if (code === 'Escape') {
        e.preventDefault();
        if (activeNpcRef.current) {
          setActiveNpc(null);
          return;
        }
        if (activeModalRef.current) {
          setActiveModal(null);
          return;
        }
        if (gameStateRef.current === 'playing') {
          clearInputs();
          setGameState('paused');
        } else if (gameStateRef.current === 'paused') {
          setGameState('playing');
        }
        return;
      }

      if (gameStateRef.current === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        sendMsg({ type: 'respawn' });
        setGameState('playing');
        return;
      }

      if (gameStateRef.current !== 'playing') return;

      if (code === 'KeyM') {
        soundEngine.muted = !soundEngine.muted;
        setMuted(soundEngine.muted);
        return;
      }
      if (code === 'KeyP') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'professions' ? null : 'professions'));
        return;
      }
      if (code === 'KeyU') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'systems' ? null : 'systems'));
        return;
      }
      if (code === 'KeyJ') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'jobs' ? null : 'jobs'));
        return;
      }
      if (code === 'KeyF') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'dressroom' ? null : 'dressroom'));
        return;
      }
      if (code === 'KeyC') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'status' ? null : 'status'));
        return;
      }
      if (code === 'KeyI') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'inventory' ? null : 'inventory'));
        return;
      }
      if (code === 'KeyQ') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'quests' ? null : 'quests'));
        return;
      }
      if (code === 'KeyK') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'wiki' ? null : 'wiki'));
        return;
      }
      if (code === 'KeyV') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'events' ? null : 'events'));
        return;
      }
      if (code === 'KeyB') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'bosses' ? null : 'bosses'));
        return;
      }
      if (code === 'KeyG') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'worldmap' ? null : 'worldmap'));
        return;
      }
      if (code === 'KeyO') {
        clearInputs();
        setActiveNpc(null);
        setActiveModal((m) => (m === 'settings' ? null : 'settings'));
        return;
      }
      if (code === 'KeyH' && !e.repeat) {
        setCleanHud((prev) => {
          const next = !prev;
          showNotice(next ? 'เปิดโหมดจอโล่ง ซ่อน UI เสริม [H]' : 'แสดง UI ปกติ [H]', 'info');
          return next;
        });
        return;
      }

      if (activeModalRef.current || activeNpcRef.current) return;

      const kb = settingsRef.current.keybinds;

      if (code === kb.autoHunt && !e.repeat) {
        setAutoHunt((prev) => {
          const next = !prev;
          showNotice(
            next ? 'เปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ' : 'ปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ',
            next ? 'success' : 'info',
          );
          return next;
        });
        return;
      }

      if (code === 'Tab') {
        e.preventDefault();
        if (!e.repeat) {
          setHotbarPage((prev) => (prev === 1 ? 2 : 1));
        }
        return;
      }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        keysPressedRef.current.add(code);
        moveTargetRef.current = null;
        if (autoHuntRef.current) {
          setAutoHunt(false);
        }
      } else if (code === kb.attack) {
        e.preventDefault();
        if (!e.repeat) triggerBasicAttack();
      } else if (code === kb.interact) {
        if (!e.repeat) handleInteractOrPickup();
      } else {
        const slotIdx = kb.slots.findIndex((s) => s === code);
        if (slotIdx >= 0 && !e.repeat) {
          if (e.altKey) e.preventDefault();
          triggerHotbarSlot(slotIdx, e.altKey ? 2 : undefined);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
    };

    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleInteractOrPickup, sendMsg, showNotice, triggerBasicAttack, triggerHotbarSlot]);

  // Auto-Hunt AI Loop
  useEffect(() => {
    if (gameState !== 'playing' || !autoHunt || activeModal || activeNpc) return;
    let lastPotAt = 0;
    let lastAtkAt = 0;

    const timer = setInterval(() => {
      const snap = snapshotRef.current;
      if (!snap || gameStateRef.current !== 'playing') return;
      if (activeModalRef.current || activeNpcRef.current) return;

      const now = Date.now();
      const lx = localPosRef.current.x;
      const ly = localPosRef.current.y;

      // Auto-heal below 38% HP
      if (snap.self.hp / Math.max(1, snap.self.maxHp) < 0.38 && now - lastPotAt > 1200) {
        const hpPot =
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_small') ??
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_med');
        if (hpPot) {
          lastPotAt = now;
          soundEngine.playHeal();
          sendMsg({ type: 'use_item', itemUid: hpPot.uid });
        }
      }

      // Auto-pickup nearby loot
      const nearLoot = snap.loot.find((l) => Math.hypot(l.x - lx, l.y - ly) <= 85);
      if (nearLoot) {
        soundEngine.playPickup();
        sendMsg({ type: 'pickup', lootUid: nearLoot.uid });
      }

      let target = selectedMonsterRef.current
        ? snap.monsters.find((m) => m.uid === selectedMonsterRef.current && m.alive)
        : undefined;

      if (!target) {
        let bestDist = Infinity;
        for (const m of snap.monsters) {
          if (!m.alive) continue;
          const d = Math.hypot(m.x - lx, m.y - ly);
          if (d < bestDist) {
            bestDist = d;
            target = m;
          }
        }
      }

      if (!target) return;

      if (selectedMonsterRef.current !== target.uid) {
        selectedMonsterRef.current = target.uid;
        setSelectedMonsterUid(target.uid);
      }

      const dx = target.x - lx;
      const dy = target.y - ly;
      const dist = Math.hypot(dx, dy) || 1;
      localPosRef.current.dirX = dx / dist;
      localPosRef.current.dirY = dy / dist;

      const cls = CLASSES[snap.self.classId] ?? CLASSES.cadet;
      const mDef = MONSTERS[target.monsterId];
      const engageDist = cls.attackRange + (mDef?.radius ?? 20) - 8;

      if (dist > engageDist) {
        moveTargetRef.current = { x: target.x, y: target.y };
        return;
      }

      moveTargetRef.current = null;
      const derived = calculateDerivedStats(
        snap.self.baseStats,
        snap.self.level,
        snap.self.equipped,
        snap.self.classId,
        snap.self.buffUntil > now ? (snap.self.activeBuffProfile ?? true) : false,
        snap.self.collectedSpirits,
        snap.self.race,
        snap.self.fashion,
        snap.self.activePet,
        snap.self.mountRank ?? 0,
        snap.self.skillLevels,
        snap.self.c3UnlockedJobs,
        getActiveEventBuffForPlayer(snap.self, snap.eventWorld?.activeEventId, now),
      );
      const minGapMs = Math.max(280, Math.round(derived.attackCooldownMs * 0.92));
      if (now - lastAtkAt < minGapMs) return;

      const readyBuffIdx =
        snap.self.buffUntil <= now
          ? cls.skills.slice(0, 5).findIndex(
              (sk) =>
                sk.kind === 'buff' &&
                (snap.self.skillCooldowns[sk.id] ?? 0) <= now &&
                snap.self.mp >= sk.mpCost,
            )
          : -1;
      const readyHealIdx =
        snap.self.hp / Math.max(1, snap.self.maxHp) < 0.65
          ? cls.skills.slice(0, 5).findIndex(
              (sk) =>
                sk.kind === 'heal' &&
                (snap.self.skillCooldowns[sk.id] ?? 0) <= now &&
                snap.self.mp >= sk.mpCost,
            )
          : -1;
      const readyDmgIdx = cls.skills.slice(0, 5).findIndex(
        (sk) =>
          (sk.kind === 'damage' || sk.kind === 'dash') &&
          (snap.self.skillCooldowns[sk.id] ?? 0) <= now &&
          snap.self.mp >= sk.mpCost,
      );
      if (readyHealIdx >= 0) {
        lastAtkAt = now;
        triggerSkill(readyHealIdx);
      } else if (readyBuffIdx >= 0) {
        lastAtkAt = now;
        triggerSkill(readyBuffIdx);
      } else if (readyDmgIdx >= 0) {
        lastAtkAt = now;
        triggerSkill(readyDmgIdx);
      } else {
        lastAtkAt = now;
        triggerBasicAttack();
      }
    }, 200);

    return () => clearInterval(timer);
  }, [activeModal, activeNpc, autoHunt, gameState, sendMsg, triggerBasicAttack, triggerSkill]);

  // 60FPS Isometric Simulation & Render Loop
  useEffect(() => {
    if (gameState === 'title') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const maxDpr = settingsRef.current.graphicsQuality === 'medium' ? 2 : 3;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    document.addEventListener('fullscreenchange', resize);
    document.addEventListener('webkitfullscreenchange', resize);
    window.visualViewport?.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    const minFrameMs = navigator.webdriver ? 33 : 0;

    const frame = (now: number) => {
      if (minFrameMs > 0 && now - lastTime < minFrameMs) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const snap = snapshotRef.current;

      if (snap && gameStateRef.current === 'playing' && !activeModalRef.current && !activeNpcRef.current) {
        const derived = calculateDerivedStats(
          snap.self.baseStats,
          snap.self.level,
          snap.self.equipped,
          snap.self.classId,
          snap.self.buffUntil > Date.now() ? (snap.self.activeBuffProfile ?? true) : false,
          snap.self.collectedSpirits,
          snap.self.race,
          snap.self.fashion,
          snap.self.activePet,
          snap.self.mountRank ?? 0,
          snap.self.skillLevels,
          snap.self.c3UnlockedJobs,
          getActiveEventBuffForPlayer(snap.self, snap.eventWorld?.activeEventId),
        );

        let sx = 0;
        let sy = 0;
        const keys = keysPressedRef.current;
        if (keys.has('KeyW') || keys.has('ArrowUp')) sy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) sy += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) sx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) sx += 1;

        if (sx === 0 && sy === 0) {
          const j = joystickVecRef.current;
          if (Math.hypot(j.sx, j.sy) > 0.08) {
            sx = j.sx;
            sy = j.sy;
            moveTargetRef.current = null;
            if (autoHuntRef.current) {
              setAutoHunt(false);
            }
          }
        }

        let vx = 0;
        let vy = 0;
        let isMoving = false;
        if (sx !== 0 || sy !== 0) {
          const len = Math.hypot(sx, sy) || 1;
          vx = sx / len;
          vy = sy / len;
          isMoving = true;
        } else if (moveTargetRef.current) {
          const dx = moveTargetRef.current.x - localPosRef.current.x;
          const dy = moveTargetRef.current.y - localPosRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            vx = dx / dist;
            vy = dy / dist;
            isMoving = true;
          } else {
            moveTargetRef.current = null;
          }
        }

        const activeMapDef = MAPS[snap.mapId];
        if (
          activeMapDef &&
          hasMapCollisionLoaded(snap.mapId) &&
          !isPointWalkableOnGrid(
            snap.mapId,
            localPosRef.current.x,
            localPosRef.current.y,
            18,
            activeMapDef.width,
            activeMapDef.height,
          )
        ) {
          const safe = snapToWalkableGrid(
            snap.mapId,
            localPosRef.current.x,
            localPosRef.current.y,
            activeMapDef.width,
            activeMapDef.height,
            18,
          );
          localPosRef.current.x = safe.x;
          localPosRef.current.y = safe.y;
        }

        if (isMoving) {
          const prevX = localPosRef.current.x;
          const prevY = localPosRef.current.y;
          const ailmentMult =
            snap.self.ailmentDebuff && snap.self.ailmentDebuff.until > Date.now()
              ? snap.self.ailmentDebuff.kind === 'freeze'
                ? 0.35
                : snap.self.ailmentDebuff.kind === 'slow'
                  ? 0.58
                  : 1
              : 1;
          const effectiveMoveSpeed = derived.moveSpeed * getWeightStatus(snap.self).speedMult * ailmentMult;
          const nextX = prevX + vx * effectiveMoveSpeed * dt;
          const nextY = prevY + vy * effectiveMoveSpeed * dt;
          const resolved = resolveMapPosition(snap.mapId, nextX, nextY, 18, prevX, prevY);
          localPosRef.current.x = resolved.x;
          localPosRef.current.y = resolved.y;
          localPosRef.current.dirX = vx;
          localPosRef.current.dirY = vy;
        }

        const nowMs = Date.now();
        if (nowMs - lastMoveSentRef.current >= 55 && (isMoving || snap.self.isMoving)) {
          lastMoveSentRef.current = nowMs;
          sendMsg({
            type: 'move',
            x: localPosRef.current.x,
            y: localPosRef.current.y,
            dirX: localPosRef.current.dirX,
            dirY: localPosRef.current.dirY,
            isMoving,
          });
        }

        if (nowMs - lastPortalCheckRef.current > 900) {
          const portal = MAPS[snap.mapId].portals.find(
            (p) => Math.hypot(p.x - localPosRef.current.x, p.y - localPosRef.current.y) <= Math.max(40, p.radius * 0.92),
          );
          if (portal) {
            lastPortalCheckRef.current = nowMs;
            lastMoveSentRef.current = nowMs;
            moveTargetRef.current = null;
            sendMsg({
              type: 'move',
              x: localPosRef.current.x,
              y: localPosRef.current.y,
              dirX: localPosRef.current.dirX,
              dirY: localPosRef.current.dirY,
              isMoving: false,
            });
            sendMsg({ type: 'portal_enter', portalId: portal.id });
          }
        }
      }

      if (snap) {
        const simDt = gameStateRef.current === 'playing' ? dt : 0;
        const partyMemberIds = new Set((snap.party?.members ?? []).map((m) => m.id));
        rendererRef.current.render(ctx, window.innerWidth, window.innerHeight, simDt, {
          mapId: snap.mapId,
          self: snap.self,
          localX: localPosRef.current.x,
          localY: localPosRef.current.y,
          localDirX: localPosRef.current.dirX,
          localDirY: localPosRef.current.dirY,
          players: snap.players,
          monsters: snap.monsters,
          loot: snap.loot,
          gatheringNodes: snap.gatheringNodes ?? [],
          selectedMonsterUid: selectedMonsterRef.current,
          quests: snap.self.quests,
          moveTarget: moveTargetRef.current,
          localLastSwingAt: lastLocalSwingAtRef.current,
          partyMemberIds,
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      document.removeEventListener('fullscreenchange', resize);
      document.removeEventListener('webkitfullscreenchange', resize);
      window.visualViewport?.removeEventListener('resize', resize);
    };
  }, [gameState, sendMsg, settings.graphicsQuality]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing' || !snapshot || activeModal || activeNpc) return;
    if (e.pointerType === 'touch') {
      pinchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPointersRef.current.size === 2) {
        const pts = Array.from(pinchPointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = { dist: Math.max(10, dist), zoom: settingsRef.current.cameraZoom };
        moveTargetRef.current = null;
        return;
      }
    }
    if (document.activeElement instanceof HTMLElement && document.activeElement !== canvasRef.current) {
      document.activeElement.blur();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const worldPos = rendererRef.current.screenToWorld(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
    );

    const clickedNpc = NPCS.find(
      (n) => n.mapId === snapshot.mapId && Math.hypot(n.x - worldPos.x, n.y - worldPos.y) <= 38,
    );
    if (clickedNpc) {
      if (Math.hypot(clickedNpc.x - localPosRef.current.x, clickedNpc.y - localPosRef.current.y) <= 115) {
        openNpcInteraction(clickedNpc);
      } else {
        moveTargetRef.current = { x: clickedNpc.x, y: clickedNpc.y + 40 };
      }
      return;
    }

    const clickedNode = (snapshot.gatheringNodes ?? []).find(
      (n) => n.alive && Math.hypot(n.x - worldPos.x, n.y - worldPos.y) <= 34,
    );
    if (clickedNode) {
      if (Math.hypot(clickedNode.x - localPosRef.current.x, clickedNode.y - localPosRef.current.y) <= 135) {
        soundEngine.playPickup();
        sendMsg({ type: 'gather_node', nodeUid: clickedNode.uid });
      } else {
        moveTargetRef.current = { x: clickedNode.x, y: clickedNode.y };
      }
      return;
    }

    const clickedLoot = snapshot.loot.find((l) => Math.hypot(l.x - worldPos.x, l.y - worldPos.y) <= 28);
    if (clickedLoot) {
      if (Math.hypot(clickedLoot.x - localPosRef.current.x, clickedLoot.y - localPosRef.current.y) <= 85) {
        soundEngine.playPickup();
        sendMsg({ type: 'pickup', lootUid: clickedLoot.uid });
      } else {
        moveTargetRef.current = { x: clickedLoot.x, y: clickedLoot.y };
      }
      return;
    }

    const clickedMonster = snapshot.monsters.find((m) => {
      if (!m.alive) return false;
      const r = (MONSTERS[m.monsterId]?.radius ?? 22) + 14;
      return Math.hypot(m.x - worldPos.x, m.y - worldPos.y) <= r;
    });
    if (clickedMonster) {
      setSelectedPeerUid(null);
      setSelectedMonsterUid(clickedMonster.uid);
      selectedMonsterRef.current = clickedMonster.uid;
      const cls = CLASSES[snapshot.self.classId] ?? CLASSES.cadet;
      const dist = Math.hypot(clickedMonster.x - localPosRef.current.x, clickedMonster.y - localPosRef.current.y);
      const dx = clickedMonster.x - localPosRef.current.x;
      const dy = clickedMonster.y - localPosRef.current.y;
      const len = Math.hypot(dx, dy) || 1;
      localPosRef.current.dirX = dx / len;
      localPosRef.current.dirY = dy / len;

      if (dist <= cls.attackRange + (MONSTERS[clickedMonster.monsterId]?.radius ?? 20)) {
        triggerBasicAttack();
      } else {
        moveTargetRef.current = { x: clickedMonster.x, y: clickedMonster.y };
      }
      return;
    }

    const clickedPeer = snapshot.players.find(
      (p) => p.id !== snapshot.self.id && Math.hypot(p.x - worldPos.x, p.y - worldPos.y) <= 30,
    );
    if (clickedPeer) {
      setSelectedMonsterUid(null);
      setSelectedPeerUid(clickedPeer.id);
      return;
    }

    const clickedPortal = MAPS[snapshot.mapId].portals.find(
      (p) => Math.hypot(p.x - worldPos.x, p.y - worldPos.y) <= Math.max(48, p.radius + 16),
    );
    if (clickedPortal) {
      setSelectedPeerUid(null);
      setSelectedMonsterUid(null);
      const distToPortal = Math.hypot(
        clickedPortal.x - localPosRef.current.x,
        clickedPortal.y - localPosRef.current.y,
      );
      if (distToPortal <= clickedPortal.radius + 75) {
        flushMovePosition(false);
        moveTargetRef.current = null;
        lastPortalCheckRef.current = Date.now();
        sendMsg({ type: 'portal_enter', portalId: clickedPortal.id });
      } else {
        moveTargetRef.current = { x: clickedPortal.x, y: clickedPortal.y };
      }
      return;
    }

    setSelectedPeerUid(null);
    setSelectedMonsterUid(null);
    moveTargetRef.current = worldPos;
  };

  const self = snapshot?.self ?? null;
  const selectedMonster: MonsterEntity | null =
    snapshot && selectedMonsterUid
      ? snapshot.monsters.find((m) => m.uid === selectedMonsterUid && m.alive) ?? null
      : null;
  const selectedPeer: PublicPlayer | null =
    snapshot && selectedPeerUid
      ? snapshot.players.find((p) => p.id === selectedPeerUid) ?? null
      : null;

  const interactLabel = useMemo(() => {
    if (!snapshot) return 'โต้ตอบ';
    const lx = localPosRef.current.x;
    const ly = localPosRef.current.y;
    if (snapshot.loot.some((l) => Math.hypot(l.x - lx, l.y - ly) <= 85)) return 'เก็บของ';
    if ((snapshot.gatheringNodes ?? []).some((n) => n.alive && Math.hypot(n.x - lx, n.y - ly) <= 135)) {
      return 'ขุด/เก็บ';
    }
    const npc = NPCS.find((n) => n.mapId === snapshot.mapId && Math.hypot(n.x - lx, n.y - ly) <= 95);
    if (npc) return `คุย ${npc.name}`;
    if (MAPS[snapshot.mapId].portals.some((p) => Math.hypot(p.x - lx, p.y - ly) <= p.radius + 60)) {
      return 'เข้าวาร์ป';
    }
    return 'โต้ตอบ';
  }, [snapshot]);

  if (gameState === 'title') {
    return (
      <>
        <TitleScreen
          authUser={authSession?.user ?? null}
          serverCharacters={serverCharacters}
          loadingServerChars={loadingServerChars}
          savedPlayer={authSession ? null : savedPlayer}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLogout={handleLogout}
          onStartNew={startNewGame}
          onContinueServerChar={continueServerCharacter}
          onDeleteServerChar={(id) => void deleteServerCharacter(id)}
          onContinueSaved={continueSavedGame}
          onClearSaved={() => {
            localStorage.removeItem(SAVE_STORAGE_KEY);
            setSavedPlayer(null);
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="fixed inset-0 w-dvw h-dvh overflow-hidden bg-[#0b0e16]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch' || !pinchPointersRef.current.has(e.pointerId)) return;
          pinchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinchPointersRef.current.size === 2 && pinchStartRef.current) {
            const pts = Array.from(pinchPointersRef.current.values());
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const ratio = dist / pinchStartRef.current.dist;
            const nextZoom = Number(
              Math.max(0.35, Math.min(2.0, pinchStartRef.current.zoom * ratio)).toFixed(2),
            );
            updateSettings({ cameraZoom: nextZoom });
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'touch') {
            pinchPointersRef.current.delete(e.pointerId);
            if (pinchPointersRef.current.size < 2) pinchStartRef.current = null;
          }
        }}
        onPointerCancel={(e) => {
          if (e.pointerType === 'touch') {
            pinchPointersRef.current.delete(e.pointerId);
            if (pinchPointersRef.current.size < 2) pinchStartRef.current = null;
          }
        }}
        onLostPointerCapture={(e) => {
          if (e.pointerType === 'touch') {
            pinchPointersRef.current.delete(e.pointerId);
            if (pinchPointersRef.current.size < 2) pinchStartRef.current = null;
          }
        }}
        onWheel={(e) => {
          if (activeModal || activeNpc || gameState !== 'playing') return;
          const delta = e.deltaY > 0 ? -0.05 : 0.05;
          const nextZoom = Number(Math.max(0.35, Math.min(2.0, settings.cameraZoom + delta)).toFixed(2));
          updateSettings({ cameraZoom: nextZoom });
        }}
        className="block w-full h-full cursor-crosshair touch-none"
      />

      {connStatus !== 'connected' && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-950/95 border border-amber-400/80 text-amber-100 text-xs font-semibold shadow-2xl">
          <span>
            {connStatus === 'reconnecting'
              ? 'กำลังเชื่อมต่อเซิร์ฟเวอร์ใหม่อัตโนมัติ...'
              : 'ขาดการเชื่อมต่อกับเซิร์ฟเวอร์'}
          </span>
          <button
            type="button"
            onClick={() => triggerReconnectNow()}
            className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
          >
            เชื่อมต่อใหม่
          </button>
        </div>
      )}

      {notice && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-2 rounded-md bg-[#141722]/95 border border-amber-500/70 text-amber-100 text-xs font-semibold shadow-xl">
          {notice.text}
        </div>
      )}

      {pendingInvite && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-md bg-[#141722]/95 border border-sky-500/80 text-stone-100 text-xs shadow-2xl">
          <span className="font-semibold text-sky-200">{pendingInvite.label}</span>
          <button
            type="button"
            onClick={() => {
              if (pendingInvite.kind === 'party') {
                sendMsg({ type: 'party_action', action: 'accept', targetPlayerId: pendingInvite.id });
              } else if (pendingInvite.kind === 'guild') {
                sendMsg({ type: 'guild_action', action: 'accept', guildId: pendingInvite.id });
              } else {
                sendMsg({ type: 'trade_action', action: 'accept', targetPlayerId: pendingInvite.id });
                setActiveNpc(null);
                setActiveModal('trade');
              }
              setPendingInvite(null);
            }}
            className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold cursor-pointer"
          >
            ตอบรับ
          </button>
          <button
            type="button"
            onClick={() => {
              if (pendingInvite.kind === 'party') {
                sendMsg({ type: 'party_action', action: 'decline', targetPlayerId: pendingInvite.id });
              } else if (pendingInvite.kind === 'guild') {
                sendMsg({ type: 'guild_action', action: 'decline', guildId: pendingInvite.id });
              } else {
                sendMsg({ type: 'trade_action', action: 'decline', targetPlayerId: pendingInvite.id });
              }
              setPendingInvite(null);
            }}
            className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
          >
            ปฏิเสธ
          </button>
        </div>
      )}

      {self && snapshot && (
        <>
          {gameState === 'playing' && mapBannerEvent && (
            <MapTitleBanner
              key={mapBannerEvent.seq}
              mapId={mapBannerEvent.mapId}
              onDone={() =>
                setMapBannerEvent((prev) => (prev?.seq === mapBannerEvent.seq ? null : prev))
              }
            />
          )}

          <GameHUD
            self={self}
            players={snapshot.players}
            monsters={snapshot.monsters}
            loot={snapshot.loot}
            gatheringNodes={snapshot.gatheringNodes ?? []}
            onlineCount={snapshot.onlineCount}
            bossStatuses={snapshot.bossStatuses ?? []}
            dungeonRun={snapshot.dungeonRun ?? null}
            party={snapshot.party}
            guild={snapshot.guild}
            eventWorld={snapshot.eventWorld ?? null}
            selectedMonster={selectedMonster}
            selectedPeer={selectedPeer}
            chatMessages={chatMessages}
            muted={muted}
            autoHunt={autoHunt}
            activeModal={activeModal}
            settings={settings}
            isTouchLayout={isTouchLayout}
            isShortLandscape={isShortLandscape}
            isFullscreen={isFullscreen}
            cleanHud={cleanHud}
            onToggleFullscreen={() => void toggleFullscreen()}
            onToggleCleanHud={() => setCleanHud((prev) => !prev)}
            onChangeZoom={(zoom) => updateSettings({ cameraZoom: zoom })}
            onSaveCharacter={() => {
              soundEngine.playPickup();
              sendMsg({ type: 'save_character' });
            }}
            onInviteParty={(playerId) => sendMsg({ type: 'party_action', action: 'invite', targetPlayerId: playerId })}
            onInviteGuild={(playerId) => sendMsg({ type: 'guild_action', action: 'invite', targetPlayerId: playerId })}
            onRequestTrade={(playerId) => sendMsg({ type: 'trade_action', action: 'request', targetPlayerId: playerId })}
            onClearSelectedPeer={() => setSelectedPeerUid(null)}
            onToggleModal={(m) => {
              keysPressedRef.current.clear();
              joystickVecRef.current = { sx: 0, sy: 0 };
              setActiveNpc(null);
              setActiveModal((prev) => (prev === m ? null : m));
            }}
            onToggleMute={() => {
              soundEngine.muted = !soundEngine.muted;
              setMuted(soundEngine.muted);
            }}
            onToggleAutoHunt={() => {
              setAutoHunt((prev) => {
                const next = !prev;
                showNotice(
                  next ? 'เปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ [Z]' : 'ปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ',
                  next ? 'success' : 'info',
                );
                return next;
              });
            }}
            onSelectElement={(element: WeaponElement) => {
              soundEngine.playPickup();
              sendMsg({ type: 'set_element', element });
            }}
            onPause={() => {
              keysPressedRef.current.clear();
              joystickVecRef.current = { sx: 0, sy: 0 };
              setGameState('paused');
            }}
            hotbarPage={hotbarPage}
            onToggleHotbarPage={() => setHotbarPage((prev) => (prev === 1 ? 2 : 1))}
            onTriggerHotbarSlot={triggerHotbarSlot}
            onBasicAttack={triggerBasicAttack}
            onInteractOrPickup={handleInteractOrPickup}
            onSendChat={(channel, text) => sendMsg({ type: 'chat', channel, text })}
            onSendEmote={(kind, id) => sendMsg({ type: 'emote', kind, id })}
            onDungeonAction={(action, dungeonId) => {
              if (action === 'enter' || action === 'next_stage') {
                moveTargetRef.current = null;
                setSelectedMonsterUid(null);
              }
              sendMsg({ type: 'dungeon_action', action, dungeonId });
            }}
          />

          {isTouchLayout && gameState === 'playing' && !activeModal && !activeNpc && (
            <MobileControls
              self={self}
              autoHunt={autoHunt}
              interactLabel={interactLabel}
              isShortLandscape={isShortLandscape}
              onJoystickMove={(sx, sy) => {
                joystickVecRef.current = { sx, sy };
              }}
              onBasicAttack={triggerBasicAttack}
              onTriggerSkill={triggerSkill}
              onUseQuickItem={(kind) => useQuickItem(kind)}
              onInteractOrPickup={handleInteractOrPickup}
              onToggleAutoHunt={() => {
                setAutoHunt((prev) => {
                  const next = !prev;
                  showNotice(
                    next ? 'เปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ' : 'ปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ',
                    next ? 'success' : 'info',
                  );
                  return next;
                });
              }}
            />
          )}

          {isPortraitMobile && !portraitHintDismissed && gameState === 'playing' && !activeModal && !activeNpc && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-35 w-[92vw] max-w-[340px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0d111a]/92 backdrop-blur-sm border border-amber-500/75 shadow-2xl">
              <div className="flex items-center gap-2 min-w-0">
                <RotateCw className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-100 leading-tight">แนะนำหมุนหน้าจอแนวนอน</div>
                  <div className="text-[9.5px] text-stone-300 leading-tight">มุมมองกว้าง เต็มจอ และ UI ไม่บังฉาก</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>เต็มจอ</span>
                </button>
                <button
                  type="button"
                  aria-label="ปิดคำแนะนำหมุนหน้าจอ"
                  onClick={() => setPortraitHintDismissed(true)}
                  className="w-6 h-6 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <GameModals
            self={self}
            players={snapshot.players}
            gmPlayers={snapshot.gmPlayers ?? []}
            bossStatuses={snapshot.bossStatuses ?? []}
            dungeonRun={snapshot.dungeonRun ?? null}
            party={snapshot.party}
            guild={snapshot.guild}
            storage={snapshot.storage}
            trade={snapshot.trade}
            eventWorld={snapshot.eventWorld ?? null}
            gachaResults={gachaResults}
            settings={settings}
            activeModal={activeModal}
            activeNpc={activeNpc}
            gameState={gameState}
            onCloseModal={() => {
              setActiveModal(null);
              setActiveNpc(null);
            }}
            onOpenModal={(m) => {
              setActiveNpc(null);
              setActiveModal(m);
            }}
            onEventAction={(payload) => {
              if (payload.action === 'checkin' || payload.action === 'claim_mission' || payload.action === 'exchange') {
                soundEngine.playPickup();
              } else if (payload.action === 'random_ride_roll' || payload.action === 'basic_stat_reset') {
                soundEngine.playLevelUp();
              }
              sendMsg({ type: 'event_action', ...payload });
            }}
            onUpdateSettings={updateSettings}
            onResetKeybinds={resetKeybinds}
            onSaveCharacter={() => {
              soundEngine.playPickup();
              sendMsg({ type: 'save_character' });
            }}
            onAllocateStat={(stat: StatKey) => sendMsg({ type: 'allocate_stat', stat })}
            onUpgradeSkill={(skillId: string) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'upgrade_skill', skillId });
            }}
            onSetHotbar={(slotIndex: number, entry: HotbarEntry | null, page: 1 | 2 = 1) => {
              soundEngine.playPickup();
              sendMsg({ type: 'set_hotbar', slotIndex, page, entry });
            }}
            onSetTitle={(title: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'set_title', title });
            }}
            onUseItem={(uid: string) => {
              soundEngine.playHeal();
              sendMsg({ type: 'use_item', itemUid: uid });
            }}
            onEquipItem={(uid: string, targetSlot?: 'accessory' | 'accessory2') => {
              soundEngine.playPickup();
              sendMsg({ type: 'equip_item', itemUid: uid, targetSlot });
            }}
            onUnequipItem={(slot: EquipSlot) => {
              soundEngine.playPickup();
              sendMsg({ type: 'unequip_item', slot });
            }}
            onSellItem={(uid: string, npcId?: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'sell_item', itemUid: uid, npcId });
            }}
            onBuyItem={(itemId: string, quantity = 1) => {
              soundEngine.playPickup();
              sendMsg({ type: 'buy_item', itemId, quantity });
            }}
            onNpcAction={(npcId: string, action, param?: string, message?: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'npc_action', npcId, action, param, message });
            }}
            onUpgradeSlot={(payload) =>
              sendMsg({
                type: 'upgrade_equip',
                slot: payload.slot,
                useAmber: payload.useAmber,
                debiumItemId: payload.debiumItemId,
                chanceItemId: payload.chanceItemId,
                protectItemId: payload.protectItemId,
              })
            }
            onCraftRecipe={(recipeId: number, count = 1) => {
              soundEngine.playPickup();
              sendMsg({ type: 'craft_recipe', recipeId, count });
            }}
            onEnhanceSlot={(slot: EquipSlot) => sendMsg({ type: 'enhance_slot', slot })}
            onFuseSlot={(payload) =>
              sendMsg({
                type: 'fuse_slot',
                slot: payload.slot,
                action: payload.action,
                lockedIndices: payload.lockedIndices,
                useAmber: payload.useAmber,
              })
            }
            onResetSlot={(slot: EquipSlot, target: 'enhance' | 'refine' | 'fusion') =>
              sendMsg({ type: 'reset_slot', slot, target })
            }
            onPowderSnack={(itemUid: string, count = 1) => {
              soundEngine.playPickup();
              sendMsg({ type: 'powder_snack', itemUid, count });
            }}
            onRebirthSlot={(slot: EquipSlot, tabletItemId: string) =>
              sendMsg({ type: 'rebirth_slot', slot, tabletItemId })
            }
            onGemSlot={(payload) => sendMsg({ type: 'gem_slot', ...payload })}
            onEvolveMount={() => sendMsg({ type: 'evolve_mount' })}
            onAdoptPet={(petId: number) => sendMsg({ type: 'adopt_pet', petId })}
            onRentPet={(rentalId: string, levelTier: 15 | 40 | 65 | 90) =>
              sendMsg({ type: 'rent_pet', rentalId, levelTier })
            }
            onFeedPet={(foodItemId?: string) => sendMsg({ type: 'feed_pet', foodItemId })}
            onTogglePetControl={() => sendMsg({ type: 'toggle_pet_control' })}
            onRerollPetSkills={(slotIndex?: number) => sendMsg({ type: 'reroll_pet_skills', slotIndex })}
            onExchangeItem={(offerId: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'exchange_item', offerId });
            }}
            onCharacterRebirth={(mode: 'quest' | 'billa', quizPassed: boolean) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'character_rebirth', mode, quizPassed });
            }}
            onAcceptQuest={(questId: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'quest_accept', questId });
            }}
            onClaimQuest={(questId: string) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'quest_claim', questId });
            }}
            onHealFountain={() => {
              soundEngine.playHeal();
              sendMsg({ type: 'heal_fountain' });
            }}
            onWarpMap={(mapId: MapId) => {
              soundEngine.playPortal();
              moveTargetRef.current = null;
              keysPressedRef.current.clear();
              joystickVecRef.current = { sx: 0, sy: 0 };
              setActiveNpc(null);
              setActiveModal(null);
              setSelectedMonsterUid(null);
              setSelectedPeerUid(null);
              setAutoHunt(false);
              sendMsg({ type: 'warp_map', mapId });
            }}
            onDungeonAction={(action, dungeonId) => {
              soundEngine.playPortal();
              moveTargetRef.current = null;
              keysPressedRef.current.clear();
              joystickVecRef.current = { sx: 0, sy: 0 };
              setSelectedMonsterUid(null);
              setSelectedPeerUid(null);
              setAutoHunt(false);
              sendMsg({ type: 'dungeon_action', action, dungeonId });
            }}
            onAdvanceJob={(targetJobId: JobId) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'advance_job', targetJobId });
            }}
            onDrawSpirit={(jobId: JobId) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'draw_spirit', jobId });
            }}
            onTrialBoost={() => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'trial_boost' });
            }}
            onAwakenC3={(jobId: JobId) => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'awaken_c3', jobId });
            }}
            onSetC3Dye={(jobId: JobId, dyeRow: number) => {
              soundEngine.playPickup();
              sendMsg({ type: 'set_c3_dye', jobId, dyeRow });
            }}
            onTrialBoostC3={() => {
              soundEngine.playLevelUp();
              sendMsg({ type: 'trial_boost_c3' });
            }}
            onEquipFashion={(patch: Partial<FashionLoadout>) => {
              soundEngine.playPickup();
              sendMsg({ type: 'equip_fashion', fashion: patch });
            }}
            onBuyFashion={(category: FashionCategory, itemId: number | string, equipNow = true) => {
              soundEngine.playPickup();
              sendMsg({ type: 'buy_fashion', category, itemId, equipNow });
            }}
            onStorageAction={(payload) => sendMsg({ type: 'storage_action', ...payload })}
            onGachaRoll={(bannerId, count) => {
              soundEngine.playPickup();
              sendMsg({ type: 'gacha_roll', bannerId, count });
            }}
            onBuyPremium={(offerId, quantity, useNow) => {
              soundEngine.playPickup();
              sendMsg({ type: 'buy_premium', offerId, quantity, useNow });
            }}
            onPartyAction={(action, targetPlayerId) =>
              sendMsg({ type: 'party_action', action, targetPlayerId })
            }
            onGuildAction={(payload) => sendMsg({ type: 'guild_action', ...payload })}
            onTradeAction={(payload) => sendMsg({ type: 'trade_action', ...payload })}
            onGmCommand={(command) => sendMsg({ type: 'gm_command', command })}
            onResume={() => setGameState('playing')}
            onRespawn={() => {
              sendMsg({ type: 'respawn' });
              setActiveModal(null);
              setActiveNpc(null);
              setGameState('playing');
            }}
            onReturnTitle={() => {
              shouldReconnectRef.current = false;
              clearReconnectTimers();
              lastJoinCfgRef.current = null;
              sendMsg({ type: 'save_character' });
              if (!authSessionRef.current) {
                try {
                  localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(self));
                  setSavedPlayer(self);
                } catch {
                  // ignore
                }
              }
              const oldWs = wsRef.current;
              wsRef.current = null;
              if (oldWs) {
                try {
                  oldWs.close();
                } catch {
                  // ignore
                }
              }
              snapshotRef.current = null;
              setConnStatus('connected');
              setAutoHunt(false);
              setPendingInvite(null);
              setSelectedPeerUid(null);
              setSnapshot(null);
              setActiveModal(null);
              setActiveNpc(null);
              setMapBannerEvent(null);
              setGameState('title');
            }}
          />
        </>
      )}
      <OfflineIndicator />
    </div>
  );
}
