import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './client/audio';
import { WorldRenderer } from './client/renderer';
import { GameHUD, type HudModalId } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { CLASSES, MAPS, MONSTERS, NPCS } from './shared/gameData';
import { calculateDerivedStats, resolveMapPosition } from './shared/rules';
import type {
  ChatMessage,
  ClientMessage,
  EquipSlot,
  FashionCategory,
  FashionLoadout,
  JobId,
  MapId,
  MonsterEntity,
  NpcDef,
  PlayerState,
  RaceId,
  ServerMessage,
  StatKey,
  WeaponElement,
  WorldSnapshot,
} from './shared/types';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

const SAVE_STORAGE_KEY = 'asurin_online_save_v1';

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

export default function App() {
  const [gameState, setGameState] = useState<GamePhase>('title');
  const [savedPlayer, setSavedPlayer] = useState<Partial<PlayerState> | null>(() => loadSavedPlayer());
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init_1',
      channel: 'system',
      sender: 'ระบบ',
      text: 'ยินดีต้อนรับสู่อสุรินทร์ ออนไลน์! กด [P] การงาน & คราฟต์, [U] เสริมแกร่ง/คู่หู/แลกของ, [G] แผนที่ 257 แมพ, [B] บอสโลก, [J] อาชีพ, [F] ห้องลองชุด และ [K] สารานุกรม',
      timestamp: Date.now(),
    },
  ]);
  const [notice, setNotice] = useState<{ text: string; tone: string } | null>(null);
  const [selectedMonsterUid, setSelectedMonsterUid] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<HudModalId | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcDef | null>(null);
  const [muted, setMuted] = useState(false);
  const [autoHunt, setAutoHunt] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const rendererRef = useRef<WorldRenderer>(new WorldRenderer());
  const snapshotRef = useRef<WorldSnapshot | null>(null);
  const gameStateRef = useRef<GamePhase>('title');
  const keysPressedRef = useRef<Set<string>>(new Set());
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
  const lastMoveSentRef = useRef(0);
  const lastPortalCheckRef = useRef(0);
  const lastHudSyncRef = useRef(0);
  const lastLocalSwingAtRef = useRef(0);
  const lastLocalBasicAttackAtRef = useRef(0);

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

  const showNotice = useCallback((text: string, tone = 'info') => {
    setNotice({ text, tone });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const sendMsg = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const connectAndJoin = useCallback(
    (cfg: {
      name: string;
      classId: JobId;
      race?: RaceId;
      fashion?: Partial<FashionLoadout>;
      trialLv45?: boolean;
      saved?: Partial<PlayerState>;
    }) => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'join',
            name: cfg.name,
            classId: cfg.classId,
            race: cfg.race,
            fashion: cfg.fashion,
            trialLv45: cfg.trialLv45,
            savedPlayer: cfg.saved,
          } satisfies ClientMessage),
        );
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as ServerMessage;
          if (msg.type === 'welcome' || msg.type === 'state') {
            const snap = msg.snapshot;
            const prevSnap = snapshotRef.current;
            snapshotRef.current = snap;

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
              prevSnap.self.statPoints !== snap.self.statPoints ||
              prevSnap.self.inventory.length !== snap.self.inventory.length ||
              prevSnap.self.unlockedJobs.length !== snap.self.unlockedJobs.length ||
              prevSnap.self.collectedSpirits.length !== snap.self.collectedSpirits.length ||
              prevSnap.self.ownedFashionKeys.length !== snap.self.ownedFashionKeys.length ||
              prevSnap.self.activeElement !== snap.self.activeElement ||
              prevSnap.self.buffUntil !== snap.self.buffUntil ||
              prevSnap.self.activeBuffProfile !== snap.self.activeBuffProfile ||
              prevSnap.self.equipped.weapon?.itemId !== snap.self.equipped.weapon?.itemId ||
              prevSnap.self.equipped.weapon?.plusLevel !== snap.self.equipped.weapon?.plusLevel ||
              prevSnap.self.mountRank !== snap.self.mountRank ||
              prevSnap.self.rebirthCount !== snap.self.rebirthCount ||
              prevSnap.self.rebirthBonusPoints !== snap.self.rebirthBonusPoints ||
              prevSnap.self.activePet?.petId !== snap.self.activePet?.petId ||
              prevSnap.self.activePet?.level !== snap.self.activePet?.level ||
              prevSnap.self.activePet?.exp !== snap.self.activePet?.exp ||
              prevSnap.self.activePet?.controlMode !== snap.self.activePet?.controlMode ||
              JSON.stringify(prevSnap.self.activePet?.skills ?? []) !== JSON.stringify(snap.self.activePet?.skills ?? []) ||
              prevSnap.onlineCount !== snap.onlineCount ||
              JSON.stringify(prevSnap.self.fashion) !== JSON.stringify(snap.self.fashion);

            if (vitalsChanged || nowMs - lastHudSyncRef.current >= 800) {
              lastHudSyncRef.current = nowMs;
              setSnapshot(snap);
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
                if (prevSnap && prevSnap.mapId !== snap.mapId) {
                  soundEngine.playPortal();
                }
              }
            }

            if (snap.self.hp <= 0 && gameStateRef.current === 'playing') {
              keysPressedRef.current.clear();
              moveTargetRef.current = null;
              setAutoHunt(false);
              setActiveModal(null);
              setActiveNpc(null);
              setGameState('gameover');
            }

            if (msg.type === 'welcome' || vitalsChanged || Math.random() < 0.08) {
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
                fx.kind === 'firestorm' ||
                fx.kind === 'arrow_rain' ||
                fx.kind === 'holy_nova' ||
                fx.kind === 'buff' ||
                fx.kind === 'dash' ||
                (fx.vfxStyle && fx.vfxStyle !== 'slash' && fx.vfxStyle !== 'arrow_shot')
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
            setChatMessages((prev) => [...prev.slice(-45), msg.message]);
          } else if (msg.type === 'notice') {
            showNotice(msg.text, msg.tone);
          } else if (msg.type === 'upgrade_result') {
            showNotice(msg.message, msg.success ? 'success' : 'warning');
            if (msg.success) soundEngine.playLevelUp();
            else soundEngine.playHurt();
          }
        } catch {
          // ignore malformed messages
        }
      };
    },
    [showNotice],
  );

  const startNewGame = useCallback(
    (
      name: string,
      classId: JobId,
      race: RaceId = 'human',
      fashion?: Partial<FashionLoadout>,
      trialLv45 = false,
    ) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      keysPressedRef.current.clear();
      setActiveModal(null);
      setActiveNpc(null);
      setGameState('playing');
      connectAndJoin({ name, classId, race, fashion, trialLv45 });
    },
    [connectAndJoin],
  );

  const continueSavedGame = useCallback(() => {
    if (!savedPlayer || !savedPlayer.name || !savedPlayer.classId) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    keysPressedRef.current.clear();
    setActiveModal(null);
    setActiveNpc(null);
    setGameState('playing');
    connectAndJoin({
      name: savedPlayer.name,
      classId: savedPlayer.classId,
      race: savedPlayer.race,
      fashion: savedPlayer.fashion,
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
    );
    const now = Date.now();
    if (now - lastLocalBasicAttackAtRef.current < Math.max(250, derived.attackCooldownMs - 15)) {
      return;
    }
    lastLocalBasicAttackAtRef.current = now;
    lastLocalSwingAtRef.current = now;
    soundEngine.playSwing(cls.isMagicBasic);
    sendMsg({
      type: 'attack',
      targetMonsterUid: selectedMonsterRef.current ?? undefined,
      dirX: localPosRef.current.dirX,
      dirY: localPosRef.current.dirY,
    });
  }, [sendMsg]);

  const triggerSkill = useCallback(
    (slotIndex: number) => {
      const snap = snapshotRef.current;
      if (!snap || gameStateRef.current !== 'playing') return;
      const cls = CLASSES[snap.self.classId] ?? CLASSES.cadet;
      const skill = cls.skills[slotIndex];
      if (!skill) return;

      const now = Date.now();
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
    [sendMsg],
  );

  const useQuickItem = useCallback(
    (kind: string) => {
      const snap = snapshotRef.current;
      if (!snap) return;
      if (kind === 'pot_hp') {
        const item =
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_small') ??
          snap.self.inventory.find((i) => i.itemId === 'pot_hp_med');
        if (item) {
          soundEngine.playHeal();
          sendMsg({ type: 'use_item', itemUid: item.uid });
        } else {
          showNotice('ไม่มีน้ำยาฟื้นพลัง HP ในกระเป๋า', 'warning');
        }
      } else if (kind === 'pot_mp') {
        const item = snap.self.inventory.find((i) => i.itemId === 'pot_mp_small');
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
      }
    },
    [sendMsg, showNotice],
  );

  const openNpcInteraction = useCallback((npc: NpcDef) => {
    keysPressedRef.current.clear();
    moveTargetRef.current = null;
    if (npc.role === 'jobmaster') {
      setActiveNpc(null);
      setActiveModal('jobs');
    } else if (npc.role === 'stylist') {
      setActiveNpc(null);
      setActiveModal('dressroom');
    } else if (npc.role === 'crafter') {
      setActiveNpc(null);
      setActiveModal('professions');
    } else {
      setActiveModal(null);
      setActiveNpc(npc);
    }
  }, []);

  const handleInteractOrPickup = useCallback(() => {
    const snap = snapshotRef.current;
    if (!snap || gameStateRef.current !== 'playing') return;
    const lx = localPosRef.current.x;
    const ly = localPosRef.current.y;

    const nearLoot = snap.loot.find((l) => Math.hypot(l.x - lx, l.y - ly) <= 75);
    if (nearLoot) {
      soundEngine.playPickup();
      sendMsg({ type: 'pickup', lootUid: nearLoot.uid });
      return;
    }

    const nearNode = (snap.gatheringNodes ?? []).find(
      (n) => n.alive && Math.hypot(n.x - lx, n.y - ly) <= 130,
    );
    if (nearNode) {
      soundEngine.playPickup();
      sendMsg({ type: 'gather_node', nodeUid: nearNode.uid });
      return;
    }

    const nearNpc = NPCS.find((n) => n.mapId === snap.mapId && Math.hypot(n.x - lx, n.y - ly) <= 90);
    if (nearNpc) {
      openNpcInteraction(nearNpc);
      return;
    }

    const nearPortal = MAPS[snap.mapId].portals.find(
      (p) => Math.hypot(p.x - lx, p.y - ly) <= p.radius + 35,
    );
    if (nearPortal) {
      sendMsg({ type: 'portal_enter', portalId: nearPortal.id });
    }
  }, [openNpcInteraction, sendMsg]);

  // Global Keyboard Input
  useEffect(() => {
    const clearInputs = () => {
      keysPressedRef.current.clear();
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

      if (activeModalRef.current || activeNpcRef.current) return;

      if (code === 'KeyZ' && !e.repeat) {
        setAutoHunt((prev) => {
          const next = !prev;
          showNotice(
            next ? 'เปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ [Z]' : 'ปิดโหมดบอทล่ามอนสเตอร์อัตโนมัติ',
            next ? 'success' : 'info',
          );
          return next;
        });
        return;
      }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        keysPressedRef.current.add(code);
        moveTargetRef.current = null;
        if (autoHuntRef.current) {
          setAutoHunt(false);
        }
      } else if (code === 'Space') {
        e.preventDefault();
        if (!e.repeat) triggerBasicAttack();
      } else if (code === 'Digit1') {
        if (!e.repeat) triggerSkill(0);
      } else if (code === 'Digit2') {
        if (!e.repeat) triggerSkill(1);
      } else if (code === 'Digit3') {
        if (!e.repeat) triggerSkill(2);
      } else if (code === 'Digit4') {
        if (!e.repeat) triggerSkill(3);
      } else if (code === 'Digit5') {
        if (!e.repeat) triggerSkill(4);
      } else if (code === 'Digit6') {
        if (!e.repeat) useQuickItem('pot_hp');
      } else if (code === 'Digit7') {
        if (!e.repeat) useQuickItem('pot_mp');
      } else if (code === 'Digit8') {
        if (!e.repeat) useQuickItem('scroll_town');
      } else if (code === 'KeyE') {
        if (!e.repeat) handleInteractOrPickup();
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
  }, [handleInteractOrPickup, sendMsg, showNotice, triggerBasicAttack, triggerSkill, useQuickItem]);

  // Auto-Hunt AI Loop ([Z])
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

  // 60FPS Simulation & Render Loop
  useEffect(() => {
    if (gameState === 'title') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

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
        );
        let vx = 0;
        let vy = 0;
        const keys = keysPressedRef.current;
        if (keys.has('KeyW') || keys.has('ArrowUp')) vy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) vy += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) vx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) vx += 1;

        let isMoving = false;
        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          vx /= len;
          vy /= len;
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

        if (isMoving) {
          const nextX = localPosRef.current.x + vx * derived.moveSpeed * dt;
          const nextY = localPosRef.current.y + vy * derived.moveSpeed * dt;
          const resolved = resolveMapPosition(snap.mapId, nextX, nextY, 18);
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
            (p) => Math.hypot(p.x - localPosRef.current.x, p.y - localPosRef.current.y) <= p.radius * 0.65,
          );
          if (portal) {
            lastPortalCheckRef.current = nowMs;
            sendMsg({ type: 'portal_enter', portalId: portal.id });
          }
        }
      }

      if (snap) {
        const simDt = gameStateRef.current === 'playing' ? dt : 0;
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
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [gameState, sendMsg]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing' || !snapshot || activeModal || activeNpc) return;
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
      (n) => n.mapId === snapshot.mapId && Math.hypot(n.x - worldPos.x, n.y - worldPos.y) <= 34,
    );
    if (clickedNpc) {
      if (Math.hypot(clickedNpc.x - localPosRef.current.x, clickedNpc.y - localPosRef.current.y) <= 110) {
        openNpcInteraction(clickedNpc);
      } else {
        moveTargetRef.current = { x: clickedNpc.x, y: clickedNpc.y + 40 };
      }
      return;
    }

    const clickedNode = (snapshot.gatheringNodes ?? []).find(
      (n) => n.alive && Math.hypot(n.x - worldPos.x, n.y - worldPos.y) <= 32,
    );
    if (clickedNode) {
      if (Math.hypot(clickedNode.x - localPosRef.current.x, clickedNode.y - localPosRef.current.y) <= 130) {
        soundEngine.playPickup();
        sendMsg({ type: 'gather_node', nodeUid: clickedNode.uid });
      } else {
        moveTargetRef.current = { x: clickedNode.x, y: clickedNode.y };
      }
      return;
    }

    const clickedLoot = snapshot.loot.find((l) => Math.hypot(l.x - worldPos.x, l.y - worldPos.y) <= 24);
    if (clickedLoot) {
      if (Math.hypot(clickedLoot.x - localPosRef.current.x, clickedLoot.y - localPosRef.current.y) <= 80) {
        soundEngine.playPickup();
        sendMsg({ type: 'pickup', lootUid: clickedLoot.uid });
      } else {
        moveTargetRef.current = { x: clickedLoot.x, y: clickedLoot.y };
      }
      return;
    }

    const clickedMonster = snapshot.monsters.find((m) => {
      if (!m.alive) return false;
      const r = (MONSTERS[m.monsterId]?.radius ?? 22) + 12;
      return Math.hypot(m.x - worldPos.x, m.y - worldPos.y) <= r;
    });
    if (clickedMonster) {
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

    setSelectedMonsterUid(null);
    moveTargetRef.current = worldPos;
  };

  if (gameState === 'title') {
    return (
      <TitleScreen
        savedPlayer={savedPlayer}
        onStartNew={startNewGame}
        onContinueSaved={continueSavedGame}
        onClearSaved={() => {
          localStorage.removeItem(SAVE_STORAGE_KEY);
          setSavedPlayer(null);
        }}
      />
    );
  }

  const self = snapshot?.self ?? null;
  const selectedMonster: MonsterEntity | null =
    snapshot && selectedMonsterUid
      ? snapshot.monsters.find((m) => m.uid === selectedMonsterUid && m.alive) ?? null
      : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0e16]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        onPointerDown={handleCanvasPointerDown}
        className="block w-full h-full cursor-crosshair"
      />

      {notice && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-2 rounded-md bg-[#141722]/95 border border-amber-500/70 text-amber-100 text-xs font-semibold shadow-xl">
          {notice.text}
        </div>
      )}

      {self && snapshot && (
        <>
          <GameHUD
            self={self}
            players={snapshot.players}
            monsters={snapshot.monsters}
            loot={snapshot.loot}
            gatheringNodes={snapshot.gatheringNodes ?? []}
            onlineCount={snapshot.onlineCount}
            bossStatuses={snapshot.bossStatuses ?? []}
            selectedMonster={selectedMonster}
            chatMessages={chatMessages}
            muted={muted}
            autoHunt={autoHunt}
            activeModal={activeModal}
            onToggleModal={(m) => {
              keysPressedRef.current.clear();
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
              setGameState('paused');
            }}
            onTriggerSkill={triggerSkill}
            onUseQuickItem={useQuickItem}
            onBasicAttack={triggerBasicAttack}
            onInteractOrPickup={handleInteractOrPickup}
            onSendChat={(channel, text) => sendMsg({ type: 'chat', channel, text })}
          />

          <GameModals
            self={self}
            bossStatuses={snapshot.bossStatuses ?? []}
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
            onAllocateStat={(stat: StatKey) => sendMsg({ type: 'allocate_stat', stat })}
            onUseItem={(uid: string) => {
              soundEngine.playHeal();
              sendMsg({ type: 'use_item', itemUid: uid });
            }}
            onEquipItem={(uid: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'equip_item', itemUid: uid });
            }}
            onSellItem={(uid: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'sell_item', itemUid: uid });
            }}
            onBuyItem={(itemId: string) => {
              soundEngine.playPickup();
              sendMsg({ type: 'buy_item', itemId });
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
              setSelectedMonsterUid(null);
              setAutoHunt(false);
              sendMsg({ type: 'warp_map', mapId });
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
            onEquipFashion={(patch: Partial<FashionLoadout>) => {
              soundEngine.playPickup();
              sendMsg({ type: 'equip_fashion', fashion: patch });
            }}
            onBuyFashion={(category: FashionCategory, itemId: number | string, equipNow = true) => {
              soundEngine.playPickup();
              sendMsg({ type: 'buy_fashion', category, itemId, equipNow });
            }}
            onResume={() => setGameState('playing')}
            onRespawn={() => {
              sendMsg({ type: 'respawn' });
              setActiveModal(null);
              setActiveNpc(null);
              setGameState('playing');
            }}
            onReturnTitle={() => {
              try {
                localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(self));
                setSavedPlayer(self);
              } catch {
                // ignore
              }
              wsRef.current?.close();
              wsRef.current = null;
              snapshotRef.current = null;
              setAutoHunt(false);
              setSnapshot(null);
              setActiveModal(null);
              setActiveNpc(null);
              setGameState('title');
            }}
          />
        </>
      )}
    </div>
  );
}
