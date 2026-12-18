import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { toProxiedEmblemUrl, toProxiedStatusUrl } from '../shared/asuraAssetsCatalog';
import { HAIR_COLORS, getHairStyleCount } from '../shared/fashionData';
import { CLASSES, ITEMS, JOBS, JOB_ORDER, MAPS } from '../shared/gameData';
import { calculateDerivedStats, createDefaultFashion } from '../shared/rules';
import type {
  AuthUserInfo,
  BaseStats,
  FashionLoadout,
  GenderId,
  JobId,
  PlayerState,
  RaceId,
  SavedCharacterSummary,
  StatKey,
} from '../shared/types';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  authUser: AuthUserInfo | null;
  serverCharacters: SavedCharacterSummary[];
  loadingServerChars: boolean;
  savedPlayer: Partial<PlayerState> | null;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onRegister: (
    username: string,
    password: string,
    migrateGuest: boolean,
  ) => Promise<{ ok: boolean; error?: string; migratedCount?: number }>;
  onLogout: () => Promise<void> | void;
  onStartNew: (
    name: string,
    classId: JobId,
    race: RaceId,
    fashion: Partial<FashionLoadout>,
    trialLv45: boolean,
    starterStatAlloc?: Partial<BaseStats>,
  ) => void;
  onContinueServerChar: (characterId: string) => void;
  onDeleteServerChar: (characterId: string) => void;
  onContinueSaved: () => void;
  onClearSaved: () => void;
}

const RACE_CONFIG: Array<{
  id: RaceId;
  name: string;
  enName: string;
  starterJobId: JobId;
  jobCount: number;
  homeland: string;
  trait: string;
  desc: string;
  accentBorder: string;
  accentBg: string;
}> = [
  {
    id: 'human',
    name: 'เผ่ามนุษย์',
    enName: 'HUMAN',
    starterJobId: 'cadet',
    jobCount: 14,
    homeland: 'ปราสาทเซาท์เทิร์นฟอร์ท',
    trait: '14 สายอาชีพ · สมดุลรอบด้าน',
    desc: 'นักรบแห่งจักรวรรดิเมทัลลิก้า พัฒนาสู่สายไฟเตอร์ เรนเจอร์ แคสเตอร์ และสายผสมเซนจูเรียน',
    accentBorder: 'border-amber-400',
    accentBg: 'bg-amber-950/35',
  },
  {
    id: 'asura',
    name: 'เผ่าอสุรา',
    enName: 'ASURA',
    starterJobId: 'apprentice',
    jobCount: 8,
    homeland: 'ถิ่นกำเนิดบางกระท่อม',
    trait: '8 สายอาชีพ · จิตอสูรทรงพลัง',
    desc: 'ผู้สืบสายเลือดอสุราเขาดำผิวแทน เชี่ยวชาญหมัดพลังปราณ อาคมวิญญาณ และชาแมน',
    accentBorder: 'border-rose-400',
    accentBg: 'bg-rose-950/35',
  },
];

const DIRECTIONS_8: Array<{ label: string; short: string; angle: number }> = [
  { label: 'หน้า (ใต้)', short: 'S', angle: Math.PI / 2 },
  { label: 'เฉียงหน้าซ้าย', short: 'SW', angle: (3 * Math.PI) / 4 },
  { label: 'ซ้าย (ตะวันตก)', short: 'W', angle: Math.PI },
  { label: 'เฉียงหลังซ้าย', short: 'NW', angle: (-3 * Math.PI) / 4 },
  { label: 'หลัง (เหนือ)', short: 'N', angle: -Math.PI / 2 },
  { label: 'เฉียงหลังขวา', short: 'NE', angle: -Math.PI / 4 },
  { label: 'ขวา (ตะวันออก)', short: 'E', angle: 0 },
  { label: 'เฉียงหน้าขวา', short: 'SE', angle: Math.PI / 4 },
];

const STAT_META: Array<{ key: StatKey; label: string; hint: string }> = [
  { key: 'str', label: 'STR', hint: 'โจมตีกายภาพ' },
  { key: 'agi', label: 'AGI', hint: 'หลบหลีก · ความไว' },
  { key: 'vit', label: 'VIT', hint: 'พลังชีวิต · ป้องกัน' },
  { key: 'int', label: 'INT', hint: 'พลังเวท · มานา' },
  { key: 'dex', label: 'DEX', hint: 'แม่นยำ · ธนู/ปืน' },
  { key: 'luk', label: 'LUK', hint: 'คริติคอล · โชค' },
];

const THAI_RANDOM_NAMES: Record<RaceId, string[]> = {
  human: [
    'ขุนศึกอสุรินทร์',
    'อัศวินบูรพา',
    'ศรสังหาร',
    'มนตราแห่งแสง',
    'คมดาบเมทัล',
    'พยัคฆ์ฟอร์ท',
    'นักรบเซนจูเรียน',
    'ดาราจักรพรรดิ',
  ],
  asura: [
    'อสุรันต์ราชา',
    'เขี้ยวอสุรา',
    'ทมิฬมหาราช',
    'จ้าวปราณนิล',
    'เงาวิญญาณ',
    'บางกระท่อมฮีโร่',
    'อสูรเพลิงกัลป์',
    'ราชันย์จตุรกร',
  ],
};

const EMPTY_STAT_ALLOC: Record<StatKey, number> = {
  str: 0,
  agi: 0,
  vit: 0,
  int: 0,
  dex: 0,
  luk: 0,
};

const STARTER_SUPPLIES_PREVIEW: Array<{ id: string; qty: number }> = [
  { id: 'pot_hp_small', qty: 6 },
  { id: 'pot_mp_small', qty: 4 },
  { id: 'scroll_town', qty: 2 },
  { id: 'stone_upgrade', qty: 3 },
  { id: 'amber_insurance', qty: 3 },
];

type PoseMode = 'stand' | 'walk' | 'ready';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  authUser,
  serverCharacters,
  loadingServerChars,
  savedPlayer,
  isFullscreen = false,
  onToggleFullscreen,
  onLogin,
  onRegister,
  onLogout,
  onStartNew,
  onContinueServerChar,
  onDeleteServerChar,
  onContinueSaved,
  onClearSaved,
}) => {
  const savedClassId = (
    (savedPlayer?.classId as string) === 'mage' ? 'caster' : savedPlayer?.classId
  ) as JobId | undefined;
  const savedJob = savedClassId ? CLASSES[savedClassId] : undefined;
  const hasLocalSaved = Boolean(savedPlayer && savedPlayer.name && savedJob);
  const hasAnySaved = serverCharacters.length > 0 || hasLocalSaved;

  const [viewMode, setViewMode] = useState<'select' | 'create'>(hasAnySaved ? 'select' : 'create');
  const userToggledModeRef = useRef(false);

  // Sync initial viewMode once server characters finish loading if user hasn't navigated yet
  useEffect(() => {
    if (userToggledModeRef.current) return;
    if (!loadingServerChars) {
      setViewMode(serverCharacters.length > 0 || hasLocalSaved ? 'select' : 'create');
    }
  }, [loadingServerChars, serverCharacters.length, hasLocalSaved]);

  // Selection lobby state
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lobbyDirIdx, setLobbyDirIdx] = useState(0);
  const [lobbyMoving, setLobbyMoving] = useState(false);

  useEffect(() => {
    if (serverCharacters.length === 0) {
      setSelectedSlotId(null);
      return;
    }
    if (!selectedSlotId || !serverCharacters.some((c) => c.characterId === selectedSlotId)) {
      setSelectedSlotId(serverCharacters[0].characterId);
    }
  }, [serverCharacters, selectedSlotId]);

  // Character creation state
  const [race, setRace] = useState<RaceId>('human');
  const [gender, setGender] = useState<GenderId>('m');
  const [hairStyle, setHairStyle] = useState(0);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[1].hex); // กรมท่าเข้ม
  const [trialLv45, setTrialLv45] = useState(false);
  const [name, setName] = useState('ขุนศึกอสุรินทร์');
  const [error, setError] = useState('');

  // Simple ID auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [migrateGuest, setMigrateGuest] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = authUsername.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
      setAuthError('ไอดีต้องเป็นภาษาอังกฤษพิมพ์เล็ก ตัวเลข หรือ _ ความยาว 3-20 ตัว');
      return;
    }
    if (authPassword.length < 6 || authPassword.length > 64) {
      setAuthError('รหัสผ่านต้องมีความยาว 6-64 ตัวอักษร');
      return;
    }
    if (authTab === 'register' && authPassword !== authConfirmPassword) {
      setAuthError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const res =
        authTab === 'login'
          ? await onLogin(cleanUser, authPassword)
          : await onRegister(cleanUser, authPassword, migrateGuest);
      if (!res.ok) {
        setAuthError(res.error || 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่');
        return;
      }
      setAuthModalOpen(false);
      setAuthPassword('');
      setAuthConfirmPassword('');
      userToggledModeRef.current = false;
    } finally {
      setAuthBusy(false);
    }
  };

  // Stage controls (8 directions, pose, attack test, job outfit preview)
  const [dirIdx, setDirIdx] = useState(0); // Facing Front (S)
  const [poseMode, setPoseMode] = useState<PoseMode>('stand');
  const [lastSwingAt, setLastSwingAt] = useState(0);
  const [previewJobId, setPreviewJobId] = useState<JobId>('cadet');

  // Starter 3 bonus stat allocation
  const [statAlloc, setStatAlloc] = useState<Record<StatKey, number>>(EMPTY_STAT_ALLOC);

  const starterJobId: JobId = race === 'human' ? 'cadet' : 'apprentice';
  const starterJob = JOBS[starterJobId];
  const inspectedJob = JOBS[previewJobId]?.race === race ? JOBS[previewJobId] : starterJob;

  const hairCount = getHairStyleCount(race, gender);
  const safeHairStyle = ((hairStyle % hairCount) + hairCount) % hairCount;

  const previewFashion = useMemo(
    () =>
      createDefaultFashion({
        gender,
        hairStyle: safeHairStyle,
        hairColor,
      }),
    [gender, safeHairStyle, hairColor],
  );

  const activeHairColorObj =
    HAIR_COLORS.find((hc) => hc.hex.toLowerCase() === hairColor.toLowerCase()) ?? HAIR_COLORS[0];

  const spentStatPoints =
    statAlloc.str + statAlloc.agi + statAlloc.vit + statAlloc.int + statAlloc.dex + statAlloc.luk;
  const remainingStatPoints = Math.max(0, 3 - spentStatPoints);

  const previewBaseStats: BaseStats = useMemo(
    () => ({
      str: starterJob.baseStats.str + statAlloc.str,
      agi: starterJob.baseStats.agi + statAlloc.agi,
      vit: starterJob.baseStats.vit + statAlloc.vit,
      int: starterJob.baseStats.int + statAlloc.int,
      dex: starterJob.baseStats.dex + statAlloc.dex,
      luk: (starterJob.baseStats.luk ?? 5) + statAlloc.luk,
    }),
    [starterJob.baseStats, statAlloc],
  );

  const previewDerived = useMemo(
    () =>
      calculateDerivedStats(
        previewBaseStats,
        1,
        {
          weapon: { uid: 'preview_wp', itemId: starterJob.starterWeaponId, quantity: 1, plusLevel: 0 },
          armor: null,
          accessory: null,
        },
        starterJob.id,
        false,
        [],
        race,
        previewFashion,
      ),
    [previewBaseStats, starterJob.starterWeaponId, starterJob.id, race, previewFashion],
  );

  const raceJobs = useMemo(
    () => JOB_ORDER.map((id) => JOBS[id]).filter((j) => j.race === race),
    [race],
  );
  const t0Jobs = raceJobs.filter((j) => j.tier === 'T0');
  const t1Jobs = raceJobs.filter((j) => j.tier === 'T1');
  const t2Jobs = raceJobs.filter((j) => j.tier === 'T2');

  const handleSelectRace = (nextRace: RaceId) => {
    setRace(nextRace);
    setHairStyle(0);
    setPreviewJobId(nextRace === 'human' ? 'cadet' : 'apprentice');
    setStatAlloc(EMPTY_STAT_ALLOC);
  };

  const handleAdjustStat = (key: StatKey, delta: -1 | 1) => {
    setStatAlloc((prev) => {
      const cur = prev[key];
      if (delta < 0 && cur <= 0) return prev;
      const total = prev.str + prev.agi + prev.vit + prev.int + prev.dex + prev.luk;
      if (delta > 0 && total >= 3) return prev;
      return { ...prev, [key]: cur + delta };
    });
  };

  const applyStatPreset = (preset: 'balanced' | 'melee' | 'magic' | 'crit' | 'reset') => {
    if (preset === 'reset') setStatAlloc(EMPTY_STAT_ALLOC);
    else if (preset === 'balanced') setStatAlloc({ str: 1, agi: 1, vit: 1, int: 0, dex: 0, luk: 0 });
    else if (preset === 'melee') setStatAlloc({ str: 2, agi: 0, vit: 1, int: 0, dex: 0, luk: 0 });
    else if (preset === 'magic') setStatAlloc({ str: 0, agi: 0, vit: 1, int: 2, dex: 0, luk: 0 });
    else setStatAlloc({ str: 0, agi: 2, vit: 0, int: 0, dex: 0, luk: 1 });
  };

  const handleRandomAppearance = () => {
    const nextGender: GenderId = Math.random() < 0.5 ? 'm' : 'f';
    const nextCount = getHairStyleCount(race, nextGender);
    const nextHair = Math.floor(Math.random() * nextCount);
    const nextColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)].hex;
    setGender(nextGender);
    setHairStyle(nextHair);
    setHairColor(nextColor);
  };

  const handleRandomName = () => {
    const pool = THAI_RANDOM_NAMES[race];
    const candidates = pool.filter((n) => n !== name);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
    setName(pick);
    if (error) setError('');
  };

  const handleStart = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError('กรุณาตั้งชื่อตัวละครก่อนเข้าสู่โลกอสุรินทร์');
      return;
    }
    setError('');
    onStartNew(
      clean,
      starterJobId,
      race,
      previewFashion,
      trialLv45,
      spentStatPoints > 0 ? statAlloc : undefined,
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (authModalOpen) {
        if (e.key === 'Escape') {
          setAuthModalOpen(false);
        }
        return;
      }
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter' && viewMode === 'create') {
          e.preventDefault();
          handleStart();
        }
        return;
      }
      if (tag === 'BUTTON' || tag === 'SELECT' || tag === 'LABEL') {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (viewMode === 'select') {
          if (selectedSlotId) onContinueServerChar(selectedSlotId);
          else if (serverCharacters.length > 0) onContinueServerChar(serverCharacters[0].characterId);
          else if (hasLocalSaved) onContinueSaved();
        } else {
          handleStart();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const selectedServerChar =
    serverCharacters.find((c) => c.characterId === selectedSlotId) ?? serverCharacters[0] ?? null;

  const selectedRaceCfg = RACE_CONFIG.find((r) => r.id === race) ?? RACE_CONFIG[0];
  const inspectedWeaponId = inspectedJob.starterWeaponId;
  const starterWeaponDef = ITEMS[starterJob.starterWeaponId];

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0a0d16] flex flex-col justify-between">
      {/* Illustrated Key Art Backdrop */}
      <img
        src="/src/assets/images/title_bg_1797223527579.jpg"
        alt="ทิวทัศน์ปราสาทเซาท์เทิร์นฟอร์ทและทุ่งหญ้าอสุรินทร์"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(12,16,28,0.72) 0%, rgba(9,12,21,0.92) 70%, rgba(7,9,16,0.97) 100%)',
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 md:px-8 pt-3 pb-2 border-b border-amber-500/20 bg-[#0b0e17]/75 backdrop-blur-xs shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <svg
            viewBox="0 0 64 64"
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_4px_12px_rgba(217,119,6,0.45)]"
            aria-hidden="true"
          >
            <polygon
              points="32,3 57,17 57,47 32,61 7,47 7,17"
              fill="#1b1510"
              stroke="#d97706"
              strokeWidth="2.5"
            />
            <path
              d="M32 10 L38 25 L52 32 L38 39 L32 54 L26 39 L12 32 L26 25 Z"
              fill="#f59e0b"
              stroke="#fef3c7"
              strokeWidth="1.2"
            />
            <circle cx="32" cy="32" r="5.5" fill="#7c2d12" stroke="#fde68a" strokeWidth="1.5" />
          </svg>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-amber-100 leading-none">
                อสุรินทร์ ออนไลน์
              </h1>
              <span className="text-xs font-semibold text-amber-300/90">
                {viewMode === 'select' ? 'เลือกตัวละครเข้าสู่โลก' : 'สร้างตัวละครใหม่'}
              </span>
            </div>
            <p className="font-display text-[11px] tracking-[0.1em] text-stone-300/90 mt-1 truncate">
              ASURA CHRONICLES · 22 สายอาชีพ · 257 แผนที่ · เซิร์ฟเวอร์วุ้นสวรรค์
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasAnySaved && (
            <div className="flex items-center rounded-lg border border-stone-700 bg-[#0d111b] p-0.5">
              <button
                type="button"
                onClick={() => {
                  userToggledModeRef.current = true;
                  setViewMode('select');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  viewMode === 'select'
                    ? 'bg-amber-600 text-stone-950 font-bold'
                    : 'text-stone-300 hover:text-amber-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>ช่องตัวละคร ({serverCharacters.length || (hasLocalSaved ? 1 : 0)})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  userToggledModeRef.current = true;
                  setViewMode('create');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  viewMode === 'create'
                    ? 'bg-amber-600 text-stone-950 font-bold'
                    : 'text-stone-300 hover:text-amber-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>สร้างตัวละครใหม่</span>
              </button>
            </div>
          )}

          {authUser ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/50 text-emerald-100 text-xs shrink-0">
              <User className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="font-semibold max-w-[110px] truncate">{authUser.username}</span>
              <button
                type="button"
                onClick={() => void onLogout()}
                className="ml-1 px-1.5 py-0.5 rounded bg-stone-800 hover:bg-rose-900/80 text-stone-200 hover:text-rose-100 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                title="ออกจากระบบไอดี"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">ออก</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                setAuthTab('login');
                setAuthModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161c2c]/95 hover:bg-amber-600/25 border border-amber-400/65 text-amber-200 text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>เข้าสู่ระบบ / สมัครไอดี</span>
            </button>
          )}

          <PWAInstallButton variant="header" />

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d111a]/90 hover:bg-stone-800 border border-amber-500/55 text-amber-200 text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'ออกเต็มจอ' : 'เต็มจอแนวนอน'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 overflow-y-auto rpg-scroll px-3 sm:px-6 lg:px-10 py-3 sm:py-4 flex items-start lg:items-center justify-center">
        {viewMode === 'select' ? (
          /* ======================== 1. ASURA CHARACTER SELECTION LOBBY ======================== */
          <div className="w-full max-w-[1120px] grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: 4 Character Slots */}
            <section className="lg:col-span-7 bg-[#121622]/92 border border-[#8c6a36]/60 rounded-lg p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-800">
                <div>
                  <h2 className="text-sm font-bold text-amber-200">ช่องตัวละครในบัญชีของคุณ</h2>
                  <p className="text-xs text-stone-400">
                    คลิกเลือกตัวละครที่ต้องการเล่น หรือกดช่องว่างเพื่อสร้างตัวละครใหม่
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    userToggledModeRef.current = true;
                    setViewMode('create');
                  }}
                  className="px-3 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  สร้างตัวละครใหม่
                </button>
              </div>

              {loadingServerChars ? (
                <div className="py-8 text-center text-xs text-stone-300">
                  กำลังโหลดข้อมูลช่องตัวละครจากเซิร์ฟเวอร์...
                </div>
              ) : serverCharacters.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[0, 1, 2, 3].map((slotIndex) => {
                    const ch = serverCharacters[slotIndex];
                    if (!ch) {
                      return (
                        <button
                          key={`empty-${slotIndex}`}
                          type="button"
                          onClick={() => {
                            userToggledModeRef.current = true;
                            setViewMode('create');
                          }}
                          className="min-h-[92px] rounded-lg border border-dashed border-stone-700 hover:border-amber-400/70 bg-[#0b0e16]/75 hover:bg-[#141928]/85 p-3 flex items-center justify-center gap-2 text-stone-400 hover:text-amber-200 transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span className="text-xs font-semibold">ช่องที่ {slotIndex + 1} · สร้างตัวละครใหม่</span>
                        </button>
                      );
                    }

                    const jDef = CLASSES[ch.classId] ?? CLASSES.cadet;
                    const mapName = MAPS[ch.mapId]?.name ?? ch.mapId;
                    const isSelected = selectedServerChar?.characterId === ch.characterId;
                    const isConfirmingDel = confirmDeleteId === ch.characterId;

                    return (
                      <div
                        key={ch.characterId}
                        onClick={() => {
                          setSelectedSlotId(ch.characterId);
                          setConfirmDeleteId(null);
                        }}
                        className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-950/35 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.12)]'
                            : 'bg-[#0c101a]/90 border-stone-700/80 hover:border-stone-500'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-14 h-14 rounded-md bg-[#090c14] border border-amber-500/45 flex items-center justify-center overflow-hidden shrink-0">
                            <CharacterPreviewCanvas
                              race={ch.race}
                              classId={ch.classId}
                              fashion={createDefaultFashion(ch.fashion)}
                              weaponItemId={jDef.starterWeaponId}
                              rebirthCount={ch.rebirthCount}
                              width={56}
                              height={56}
                              scale={0.85}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-sm font-bold text-amber-100 truncate">
                                {ch.rebirthCount > 0 ? `★${ch.rebirthCount} ` : ''}
                                {ch.name}
                              </span>
                              <span className="text-xs font-mono-num font-bold text-amber-300 shrink-0">
                                Lv.{ch.level}
                              </span>
                            </div>
                            <div className="text-xs text-stone-300 truncate flex items-center gap-1.5">
                              {jDef.emblemUrl && (
                                <img
                                  src={toProxiedEmblemUrl(jDef.emblemUrl) ?? jDef.emblemUrl}
                                  alt={jDef.name}
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                  className="w-4 h-4 object-contain shrink-0"
                                />
                              )}
                              <span className="truncate">
                                {jDef.name} · {ch.race === 'human' ? 'มนุษย์' : 'อสุรา'}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono-num text-stone-400 truncate">
                              {mapName} · {ch.gold.toLocaleString()} G
                              {ch.guildName ? ` · [${ch.guildName}]` : ''}
                            </div>
                          </div>
                        </div>

                        <div
                          className="flex items-center justify-end gap-1.5 pt-1 border-t border-stone-800/80"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConfirmingDel ? (
                            <>
                              <span className="text-[11px] text-rose-300 mr-auto">ยืนยันลบ?</span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  onDeleteServerChar(ch.characterId);
                                }}
                                className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                              >
                                ลบถาวร
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                aria-label={`ลบตัวละคร ${ch.name}`}
                                onClick={() => setConfirmDeleteId(ch.characterId)}
                                className="p-1.5 rounded bg-stone-800/90 hover:bg-red-800/80 text-stone-400 hover:text-white cursor-pointer"
                                title="ลบตัวละคร"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                data-start={slotIndex === 0 ? 'true' : undefined}
                                onClick={() => onContinueServerChar(ch.characterId)}
                                className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                              >
                                เข้าเล่น
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                hasLocalSaved &&
                savedPlayer &&
                savedJob && (
                  <div className="bg-[#0c101a] border border-amber-500/60 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-md bg-[#090c14] border border-amber-500/50 flex items-center justify-center overflow-hidden shrink-0">
                        <CharacterPreviewCanvas
                          race={savedPlayer.race ?? savedJob.race}
                          classId={savedJob.id}
                          fashion={createDefaultFashion(savedPlayer.fashion)}
                          weaponItemId={savedPlayer.equipped?.weapon?.itemId ?? savedJob.starterWeaponId}
                          weaponPlus={savedPlayer.equipped?.weapon?.plusLevel ?? 0}
                          weaponColor={savedPlayer.equipped?.weapon?.debiumColor}
                          width={64}
                          height={64}
                          scale={0.95}
                        />
                      </div>
                      <div>
                        <div className="text-base font-bold text-amber-100">
                          {savedPlayer.name} · Lv.{savedPlayer.level ?? 1}
                        </div>
                        <div className="text-xs text-stone-300 tabular-nums">
                          {savedJob.name} ({(savedPlayer.race ?? savedJob.race) === 'human' ? 'มนุษย์' : 'อสุรา'}) ·{' '}
                          {(savedPlayer.gold ?? 0).toLocaleString()} G
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-start="true"
                        onClick={onContinueSaved}
                        className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer whitespace-nowrap"
                      >
                        เล่นต่อทันที
                      </button>
                      <button
                        type="button"
                        onClick={onClearSaved}
                        className="px-3 py-2 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs cursor-pointer whitespace-nowrap"
                      >
                        ล้างเซฟ
                      </button>
                    </div>
                  </div>
                )
              )}
            </section>

            {/* Right: Selected Character Stage */}
            <aside className="lg:col-span-5 bg-[#121622]/92 border border-[#8c6a36]/60 rounded-lg p-4 flex flex-col justify-between gap-3 shadow-2xl">
              {selectedServerChar ? (
                (() => {
                  const jDef = CLASSES[selectedServerChar.classId] ?? CLASSES.cadet;
                  const mapName = MAPS[selectedServerChar.mapId]?.name ?? selectedServerChar.mapId;
                  return (
                    <>
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-800">
                        <div className="flex items-center gap-2 min-w-0">
                          {jDef.emblemUrl && (
                            <img
                              src={toProxiedEmblemUrl(jDef.emblemUrl) ?? jDef.emblemUrl}
                              alt={jDef.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-8 h-8 object-contain shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-amber-100 truncate">
                              {selectedServerChar.rebirthCount > 0 ? `★${selectedServerChar.rebirthCount} ` : ''}
                              {selectedServerChar.name}
                            </h3>
                            <p className="text-xs text-amber-300/90 truncate">
                              Lv.{selectedServerChar.level} · {jDef.name} ({jDef.nameEn})
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-mono-num text-amber-200 font-semibold shrink-0">
                          {selectedServerChar.gold.toLocaleString()} G
                        </span>
                      </div>

                      <div className="relative rounded-lg bg-[#090d16] border border-stone-800 py-3 flex flex-col items-center justify-center overflow-hidden">
                        <div
                          className="absolute inset-0 pointer-events-none opacity-45"
                          style={{
                            background:
                              selectedServerChar.race === 'asura'
                                ? 'radial-gradient(circle at 50% 60%, rgba(225,29,72,0.22), transparent 65%)'
                                : 'radial-gradient(circle at 50% 60%, rgba(217,119,6,0.22), transparent 65%)',
                          }}
                        />
                        <CharacterPreviewCanvas
                          race={selectedServerChar.race}
                          classId={selectedServerChar.classId}
                          fashion={createDefaultFashion(selectedServerChar.fashion)}
                          weaponItemId={jDef.starterWeaponId}
                          rebirthCount={selectedServerChar.rebirthCount}
                          dirAngle={DIRECTIONS_8[lobbyDirIdx].angle}
                          isMoving={lobbyMoving}
                          width={210}
                          height={190}
                          scale={2.4}
                        />
                        <div className="relative z-10 flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            aria-label="หมุนซ้าย"
                            onClick={() => setLobbyDirIdx((i) => (i + 7) % 8)}
                            className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> หมุน
                          </button>
                          <button
                            type="button"
                            onClick={() => setLobbyMoving((v) => !v)}
                            className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                              lobbyMoving
                                ? 'bg-emerald-500 text-stone-950'
                                : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                            }`}
                          >
                            {lobbyMoving ? 'กำลังเดิน' : 'ท่ายืน'}
                          </button>
                          <button
                            type="button"
                            aria-label="หมุนขวา"
                            onClick={() => setLobbyDirIdx((i) => (i + 1) % 8)}
                            className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer"
                          >
                            หมุน <RotateCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-stone-300 bg-[#0b0e16] border border-stone-800 rounded px-3 py-2">
                          <span>แผนที่ล่าสุด: <strong className="text-stone-100">{mapName}</strong></span>
                          <span>
                            {selectedServerChar.guildName
                              ? `กิลด์: [${selectedServerChar.guildName}]`
                              : 'ยังไม่มีกิลด์'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onContinueServerChar(selectedServerChar.characterId)}
                          className="w-full py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm shadow-lg cursor-pointer transition-colors"
                        >
                          เข้าสู่โลกอสุรินทร์ด้วยตัวละครนี้
                        </button>
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
                  <p className="text-sm font-semibold text-amber-100">พร้อมเริ่มต้นการผจญภัยครั้งใหม่</p>
                  <button
                    type="button"
                    onClick={() => {
                      userToggledModeRef.current = true;
                      setViewMode('create');
                    }}
                    className="px-5 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
                  >
                    ไปยังหน้าสร้างตัวละคร
                  </button>
                </div>
              )}
            </aside>
          </div>
        ) : (
          /* ======================== 2. 100% ASURA ONLINE CHARACTER CREATION STUDIO ======================== */
          <form
            onSubmit={handleStart}
            className="w-full max-w-[1260px] grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch"
          >
            {/* LEFT COLUMN (4 cols): Race Selection & Interactive Job Branch Preview */}
            <section className="lg:col-span-4 bg-[#121622]/92 border border-[#8c6a36]/60 rounded-lg p-3.5 flex flex-col gap-3 shadow-2xl">
              <div>
                <h2 className="text-xs font-bold text-amber-200 tracking-wide mb-2">
                  1. เลือกเผ่าพันธุ์ (Race)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {RACE_CONFIG.map((r) => {
                    const active = race === r.id;
                    const jDef = JOBS[r.starterJobId];
                    const statusUrl = toProxiedStatusUrl(jDef.portraitWikiUrl);
                    const emblemUrl = toProxiedEmblemUrl(jDef.emblemUrl);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleSelectRace(r.id)}
                        className={`text-left rounded-lg p-2.5 border transition-colors cursor-pointer flex items-center gap-2.5 ${
                          active
                            ? `${r.accentBorder} ${r.accentBg} shadow-[0_0_18px_rgba(217,119,6,0.12)]`
                            : 'border-stone-700/80 bg-[#0b0e16] hover:border-stone-500'
                        }`}
                      >
                        <div className="relative w-14 h-16 rounded-md bg-[#080b12] border border-stone-700 flex items-center justify-center overflow-hidden shrink-0">
                          {statusUrl && (
                            <img
                              src={statusUrl}
                              alt={`${r.name} ${jDef.name}`}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-full h-full object-contain"
                            />
                          )}
                          {emblemUrl && (
                            <img
                              src={emblemUrl}
                              alt={`ตราสัญลักษณ์ ${jDef.name}`}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="absolute bottom-0.5 right-0.5 w-5 h-5 object-contain bg-[#090c14]/85 rounded p-0.5"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-amber-100">{r.name}</span>
                            <span className="text-[10px] font-mono-num text-amber-300 font-semibold">
                              {r.enName} · {r.jobCount} อาชีพ
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-amber-300/95">
                            เริ่ม: {jDef.name} ({jDef.nameEn}) · {r.homeland}
                          </div>
                          <p className="text-[11px] text-stone-300 leading-snug line-clamp-2">{r.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Job Path + Outfit Preview */}
              <div className="flex-1 flex flex-col justify-between bg-[#0b0e16] border border-stone-800 rounded-lg p-3 space-y-2.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 text-amber-400" />
                      ผังอาชีพเผ่า{race === 'human' ? 'มนุษย์' : 'อสุรา'} (คลิกลองชุด/ดูสกิล)
                    </h3>
                    {previewJobId !== starterJobId && (
                      <button
                        type="button"
                        onClick={() => setPreviewJobId(starterJobId)}
                        className="text-[11px] text-amber-300 hover:text-amber-200 underline cursor-pointer shrink-0"
                      >
                        กลับชุดเริ่มต้น
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {[
                      { label: 'ขั้น T0 เริ่มต้น (Lv.1)', list: t0Jobs, color: 'text-amber-300' },
                      { label: 'ขั้น T1 สายหลัก (Lv.21+)', list: t1Jobs, color: 'text-sky-300' },
                      { label: 'ขั้น T2 ขั้นสุดยอด (Lv.41+)', list: t2Jobs, color: 'text-rose-300' },
                    ].map((tier) => (
                      <div key={tier.label}>
                        <div className={`text-[10px] font-bold mb-1 ${tier.color}`}>{tier.label}</div>
                        <div className="flex flex-wrap gap-1">
                          {tier.list.map((j) => {
                            const selected = inspectedJob.id === j.id;
                            return (
                              <button
                                key={j.id}
                                type="button"
                                onClick={() => setPreviewJobId(j.id)}
                                className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors flex items-center gap-1 ${
                                  selected
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                    : 'bg-[#121724] border-stone-700/80 text-stone-300 hover:border-stone-500'
                                }`}
                              >
                                {j.emblemUrl && (
                                  <img
                                    src={toProxiedEmblemUrl(j.emblemUrl) ?? j.emblemUrl}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="w-3.5 h-3.5 object-contain shrink-0"
                                  />
                                )}
                                <span>{j.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selected Job Inspector */}
                <div className="bg-[#121724] border border-stone-800 rounded-md p-2.5 space-y-2">
                  <div className="flex items-start gap-2.5">
                    {inspectedJob.emblemUrl && (
                      <img
                        src={toProxiedEmblemUrl(inspectedJob.emblemUrl) ?? inspectedJob.emblemUrl}
                        alt={inspectedJob.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-9 h-9 rounded border border-amber-500/40 bg-[#090c14] p-0.5 object-contain shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-amber-100 truncate">
                          {inspectedJob.name} ({inspectedJob.nameEn})
                        </span>
                        <span className="text-[10px] font-mono-num text-amber-300 font-bold shrink-0">
                          {inspectedJob.tier} · Lv.{inspectedJob.minLevel}+
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-300 truncate">
                        อาวุธถนัด: {inspectedJob.weapons.join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {inspectedJob.skills.slice(0, 4).map((sk) => (
                      <div
                        key={sk.id}
                        title={`${sk.name}: ${sk.description}`}
                        className="flex items-center gap-1.5 bg-[#090c14] border border-stone-800 rounded px-1.5 py-1 text-[10px] text-stone-200"
                      >
                        <AsuraSkillIcon skillId={sk.id} size={18} alt={sk.name} className="rounded" />
                        <span className="max-w-[96px] truncate">{sk.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* CENTER COLUMN (4 cols): 360° Isometric Stage + Animation + Randomize + Name + Starter Kit */}
            <section className="lg:col-span-4 bg-[#121622]/92 border border-[#8c6a36]/60 rounded-lg p-3.5 flex flex-col justify-between gap-3 shadow-2xl">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200">
                    2. พรีวิวตัวละคร 8 ทิศทาง
                  </span>
                  <button
                    type="button"
                    onClick={handleRandomAppearance}
                    className="px-2.5 py-1.5 rounded-md bg-stone-800 hover:bg-stone-700 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    สุ่มรูปลักษณ์
                  </button>
                </div>

                {/* Live Pedestal Stage */}
                <div className="relative rounded-lg bg-[#090d16] border border-[#8c6a36]/45 pt-3 pb-3 px-3 flex flex-col items-center overflow-hidden">
                  <div
                    className="absolute inset-0 pointer-events-none opacity-60"
                    style={{
                      background:
                        race === 'asura'
                          ? 'radial-gradient(circle at 50% 52%, rgba(225,29,72,0.22) 0%, rgba(15,23,42,0.2) 55%, transparent 80%)'
                          : 'radial-gradient(circle at 50% 52%, rgba(217,119,6,0.22) 0%, rgba(15,23,42,0.2) 55%, transparent 80%)',
                    }}
                  />

                  <div className="relative z-10 text-[11px] font-semibold text-stone-300 mb-1 text-center">
                    {inspectedJob.id === starterJobId ? (
                      <span>
                        ชุดอาชีพเริ่มต้น: <strong className="text-amber-300">{starterJob.name}</strong>
                      </span>
                    ) : (
                      <span>
                        ลองชุดสายอาชีพ: <strong className="text-sky-300">{inspectedJob.name}</strong>{' '}
                        <span className="text-stone-400">(เริ่มจริงเป็น {starterJob.name})</span>
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 my-1">
                    <CharacterPreviewCanvas
                      race={race}
                      classId={inspectedJob.id}
                      fashion={previewFashion}
                      weaponItemId={inspectedWeaponId}
                      dirAngle={DIRECTIONS_8[dirIdx].angle}
                      isMoving={poseMode === 'walk'}
                      inCombat={poseMode === 'ready'}
                      lastSwingAt={lastSwingAt}
                      width={220}
                      height={200}
                      scale={2.5}
                    />
                  </div>

                  {/* 8-Direction Compass & Rotate Controls */}
                  <div className="relative z-10 w-full space-y-2 mt-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-label="หมุนตัวละครซ้าย"
                        onClick={() => setDirIdx((i) => (i + 7) % 8)}
                        className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> หมุนซ้าย
                      </button>

                      <div className="flex items-center gap-1" role="group" aria-label="ทิศทางตัวละคร 8 ทิศ">
                        {DIRECTIONS_8.map((d, idx) => (
                          <button
                            key={d.short}
                            type="button"
                            title={d.label}
                            aria-label={d.label}
                            onClick={() => setDirIdx(idx)}
                            className={`w-6 h-6 rounded text-[10px] font-mono-num font-bold border cursor-pointer transition-colors ${
                              dirIdx === idx
                                ? 'bg-amber-500 border-amber-300 text-stone-950'
                                : 'bg-[#121724] border-stone-700 text-stone-400 hover:text-stone-200'
                            }`}
                          >
                            {d.short}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        aria-label="หมุนตัวละครขวา"
                        onClick={() => setDirIdx((i) => (i + 1) % 8)}
                        className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        หมุนขวา <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Pose Switcher + Swing Test */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'stand', label: 'ท่ายืน' },
                          { id: 'walk', label: 'ท่าเดิน' },
                          { id: 'ready', label: 'พร้อมรบ' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPoseMode(p.id)}
                          className={`py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                            poseMode === p.id
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-[#121724] border-stone-700 text-stone-300 hover:border-stone-500'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setPoseMode('ready');
                          setLastSwingAt(Date.now());
                        }}
                        className="py-1.5 rounded text-xs font-semibold border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/30 text-amber-200 cursor-pointer transition-colors"
                      >
                        ลองโจมตี
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Character Name + Random Name + Starter Supplies */}
              <div className="space-y-2.5">
                <div className="bg-[#0b0e16] border border-stone-800 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="char-name" className="text-xs font-bold text-amber-200">
                      ตั้งชื่อตัวละคร
                    </label>
                    <span className="text-[11px] font-mono-num text-stone-400">{name.length}/18</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="char-name"
                      type="text"
                      maxLength={18}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="ตั้งชื่อนักรบของคุณ..."
                      className="flex-1 min-w-0 px-3 py-2 rounded-md bg-[#121724] border border-stone-700 focus:border-amber-400 focus:outline-none text-stone-100 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleRandomName}
                      title="สุ่มชื่อตัวละคร"
                      className="px-2.5 py-2 rounded-md bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      สุ่มชื่อ
                    </button>
                  </div>
                  {error && <p className="text-xs text-red-400">{error}</p>}
                </div>

                {/* Starter Kit */}
                <div className="bg-[#0b0e16] border border-stone-800 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-stone-300">ของติดตัวเริ่มต้น</div>
                    <div className="text-[11px] text-amber-300 truncate">
                      {starterWeaponDef?.name ?? 'ดาบฝึกหัด'} · 800 G · 300 เพชร
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {starterWeaponDef && (
                      <AsuraItemIcon
                        itemId={starterWeaponDef.id}
                        wikiId={starterWeaponDef.wikiId}
                        size={26}
                        alt={starterWeaponDef.name}
                        className="rounded border border-amber-500/45 bg-[#121724]"
                      />
                    )}
                    {STARTER_SUPPLIES_PREVIEW.map((it) => {
                      const def = ITEMS[it.id];
                      if (!def) return null;
                      return (
                        <div key={it.id} className="relative" title={`${def.name} x${it.qty}`}>
                          <AsuraItemIcon
                            itemId={def.id}
                            wikiId={def.wikiId}
                            size={24}
                            alt={def.name}
                            className="rounded border border-stone-700 bg-[#121724]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN (4 cols): Gender, All 19/36 Hairs, All 15 Colors, Base Stats + Launch */}
            <section className="lg:col-span-4 bg-[#121622]/92 border border-[#8c6a36]/60 rounded-lg p-3.5 flex flex-col justify-between gap-3 shadow-2xl">
              <div className="space-y-3">
                {/* Gender */}
                <div>
                  <span className="block text-xs font-bold text-amber-200 mb-1.5">
                    3. เพศ (Gender)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['m', 'f'] as GenderId[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`py-2 rounded-md text-xs font-bold border cursor-pointer transition-colors ${
                          gender === g
                            ? g === 'm'
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-pink-600 border-pink-400 text-white'
                            : 'bg-[#0b0e16] border-stone-700 text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        {g === 'm' ? 'เพศชาย (Male)' : 'เพศหญิง (Female)'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hair Style: Stepper + Quick Jump Grid (All 19 Human / 36 Asura) */}
                <div className="bg-[#0b0e16] border border-stone-800 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200">
                      4. ทรงผม ({safeHairStyle + 1}/{hairCount} แบบ)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="ทรงผมก่อนหน้า"
                        onClick={() => setHairStyle((h) => (h - 1 + hairCount) % hairCount)}
                        className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="ทรงผมถัดไป"
                        onClick={() => setHairStyle((h) => (h + 1) % hairCount)}
                        className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-9 lg:grid-cols-6 gap-1 max-h-[84px] overflow-y-auto rpg-scroll pr-0.5">
                    {Array.from({ length: hairCount }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHairStyle(idx)}
                        className={`py-1 rounded text-[11px] font-mono-num font-bold border cursor-pointer transition-colors ${
                          safeHairStyle === idx
                            ? 'bg-amber-500 border-amber-300 text-stone-950'
                            : 'bg-[#121724] border-stone-800 text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hair Color: All 15 Official Asura Palettes */}
                <div className="bg-[#0b0e16] border border-stone-800 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-200">5. สีผม (15 สีแท้)</span>
                    <span className="text-amber-300 font-semibold truncate">{activeHairColorObj.name}</span>
                  </div>
                  <div className="grid grid-cols-8 sm:grid-cols-15 lg:grid-cols-8 gap-1.5">
                    {HAIR_COLORS.map((hc) => {
                      const active = hairColor.toLowerCase() === hc.hex.toLowerCase();
                      return (
                        <button
                          key={hc.palName}
                          type="button"
                          title={hc.name}
                          aria-label={`สีผม ${hc.name}`}
                          onClick={() => setHairColor(hc.hex)}
                          className={`w-7 h-7 rounded-md border-2 cursor-pointer transition-transform ${
                            active ? 'border-amber-300 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.6)]' : 'border-stone-700 hover:border-stone-400'
                          }`}
                          style={{ backgroundColor: hc.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Starter Base Stats + 3 Initial Points */}
                <div className="bg-[#0b0e16] border border-stone-800 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-amber-400" />
                      ค่าสถานะเริ่มต้น
                    </span>
                    <span className="text-[11px] font-mono-num font-bold text-emerald-300">
                      แต้มฟรี: {remainingStatPoints}/3 PT
                    </span>
                  </div>

                  {/* Quick Stat Build Presets */}
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'balanced', label: 'สมดุล' },
                        { id: 'melee', label: 'ตีแรง' },
                        { id: 'magic', label: 'เวทมนตร์' },
                        { id: 'crit', label: 'พริ้วคริ' },
                        { id: 'reset', label: 'ล้างแต้ม' },
                      ] as const
                    ).map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => applyStatPreset(pr.id)}
                        className="px-2 py-0.5 rounded bg-[#121724] hover:bg-stone-800 border border-stone-700 text-[10px] font-semibold text-stone-300 cursor-pointer"
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {STAT_META.map((st) => {
                      const val = previewBaseStats[st.key] ?? 5;
                      const added = statAlloc[st.key];
                      return (
                        <div
                          key={st.key}
                          className="flex items-center justify-between bg-[#121724] border border-stone-800 rounded px-2 py-1"
                          title={st.hint}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-stone-200">{st.label}</span>
                            <span className="text-[11px] font-mono-num font-bold text-amber-300 ml-1.5">
                              {val}
                            </span>
                            {added > 0 && (
                              <span className="text-[10px] font-mono-num text-emerald-300 ml-0.5">
                                (+{added})
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={added <= 0}
                              aria-label={`ลด ${st.label}`}
                              onClick={() => handleAdjustStat(st.key, -1)}
                              className="w-5 h-5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-35 text-xs font-bold text-stone-200 cursor-pointer"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              disabled={remainingStatPoints <= 0}
                              aria-label={`เพิ่ม ${st.label}`}
                              onClick={() => handleAdjustStat(st.key, 1)}
                              className="w-5 h-5 rounded bg-amber-600/80 hover:bg-amber-500 disabled:bg-stone-800 disabled:opacity-35 text-xs font-bold text-stone-950 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Derived Combat Power */}
                  <div className="grid grid-cols-4 gap-1 pt-1 text-[10px] font-mono-num text-stone-300 border-t border-stone-800/80">
                    <div>
                      <span className="text-stone-400">HP</span>{' '}
                      <strong className="text-rose-300">{previewDerived.maxHp}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">MP</span>{' '}
                      <strong className="text-sky-300">{previewDerived.maxMp}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">ATK</span>{' '}
                      <strong className="text-amber-300">{previewDerived.atk}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">MATK</span>{' '}
                      <strong className="text-violet-300">{previewDerived.matk}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">DEF</span>{' '}
                      <strong className="text-stone-100">{previewDerived.def}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">HIT</span>{' '}
                      <strong className="text-stone-100">{previewDerived.hit}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">FLEE</span>{' '}
                      <strong className="text-emerald-300">{previewDerived.flee}</strong>
                    </div>
                    <div>
                      <span className="text-stone-400">CRIT</span>{' '}
                      <strong className="text-yellow-300">{Math.round(previewDerived.critChance * 100)}%</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Start Mode & Create CTA */}
              <div className="space-y-2.5 pt-2 border-t border-stone-800">
                <label className="flex items-start gap-2 text-xs text-stone-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={trialLv45}
                    onChange={(e) => setTrialLv45(e.target.checked)}
                    className="accent-amber-500 w-4 h-4 mt-0.5 cursor-pointer shrink-0"
                  />
                  <span className="leading-snug">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 inline mr-1 -mt-0.5" />
                    <strong className="text-amber-300">โหมดทดลอง 22 อาชีพ Lv.45</strong>{' '}
                    <span className="text-stone-400">(รับ 220 PT + 50,000 G + 800 เพชร)</span>
                  </span>
                </label>

                <button
                  type="submit"
                  data-start={hasAnySaved ? undefined : 'true'}
                  className="w-full py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  สร้างตัวละคร ({selectedRaceCfg.name}) &amp; เข้าสู่โลก
                </button>
              </div>
            </section>
          </form>
        )}
      </div>

      {/* Bottom Control Hint */}
      <footer className="relative z-10 px-4 md:px-8 py-2 text-[11px] text-stone-300/85 border-t border-stone-800/60 bg-[#0b0e17]/65 shrink-0">
        WASD เดิน 8 ทิศทาง · 1-8 คีย์ลัดสกิล/ยา · J สายอาชีพ · F แฟชั่น · G แผนที่ 257 แมพ · มือถือใช้จอยสติ๊กซ้าย-ขวาได้ทันที
      </footer>

      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-lg bg-[#121622] border border-amber-500/70 shadow-2xl overflow-hidden text-stone-100">
            <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800 bg-[#0d111a]">
              <div>
                <h3 className="text-sm font-bold text-amber-200">
                  {authTab === 'login' ? 'เข้าสู่ระบบด้วยไอดี' : 'สมัครไอดีใหม่ (ไม่ใช้อีเมล)'}
                </h3>
                <p className="text-[11px] text-stone-400">
                  ใช้แค่ไอดีและรหัสผ่าน เพื่อบันทึกและเข้าเล่นข้ามเครื่องได้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="ปิดหน้าต่างบัญชี"
                className="p-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#0b0e17] border border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                  }}
                  className={`py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                    authTab === 'login'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300 hover:text-amber-200'
                  }`}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError('');
                  }}
                  className={`py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                    authTab === 'register'
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300 hover:text-amber-200'
                  }`}
                >
                  สมัครไอดีใหม่
                </button>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="auth-username" className="text-xs font-semibold text-stone-300 block">
                    ไอดี (Username)
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    autoComplete="username"
                    value={authUsername}
                    onChange={(e) => setAuthUsername(e.target.value)}
                    placeholder="เช่น asura_hero01"
                    maxLength={20}
                    className="w-full px-3 py-2 rounded-md bg-[#0b0e17] border border-stone-700 focus:border-amber-400 focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
                    required
                  />
                  <p className="text-[10px] text-stone-400">
                    ใช้ตัวอักษรอังกฤษ (a-z) ตัวเลข (0-9) หรือ _ ความยาว 3-20 ตัว
                  </p>
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-stone-300 block">
                    รหัสผ่าน (Password)
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showAuthPassword ? 'text' : 'password'}
                      autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="อย่างน้อย 6 ตัวอักษร"
                      maxLength={64}
                      className="w-full px-3 py-2 pr-9 rounded-md bg-[#0b0e17] border border-stone-700 focus:border-amber-400 focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((p) => !p)}
                      aria-label={showAuthPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-amber-300 cursor-pointer"
                    >
                      {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authTab === 'register' && (
                  <>
                    <div className="space-y-1">
                      <label htmlFor="auth-confirm-password" className="text-xs font-semibold text-stone-300 block">
                        ยืนยันรหัสผ่าน
                      </label>
                      <input
                        id="auth-confirm-password"
                        type={showAuthPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={authConfirmPassword}
                        onChange={(e) => setAuthConfirmPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านอีกครั้ง"
                        maxLength={64}
                        className="w-full px-3 py-2 rounded-md bg-[#0b0e17] border border-stone-700 focus:border-amber-400 focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
                        required
                      />
                    </div>

                    {!authUser && serverCharacters.length > 0 && (
                      <label className="flex items-start gap-2 text-[11px] text-amber-200/90 cursor-pointer select-none pt-1">
                        <input
                          type="checkbox"
                          checked={migrateGuest}
                          onChange={(e) => setMigrateGuest(e.target.checked)}
                          className="accent-amber-500 w-3.5 h-3.5 mt-0.5 shrink-0 cursor-pointer"
                        />
                        <span>ย้ายตัวละครปัจจุบันในเครื่องนี้ ({serverCharacters.length} ตัว) เข้าไอดีใหม่</span>
                      </label>
                    )}
                  </>
                )}

                {authError && (
                  <div className="px-3 py-2 rounded bg-rose-950/75 border border-rose-500/60 text-xs text-rose-200">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400 text-stone-950 font-bold text-sm cursor-pointer transition-colors"
                >
                  {authBusy
                    ? 'กำลังดำเนินการ...'
                    : authTab === 'login'
                      ? 'เข้าสู่ระบบ'
                      : 'สมัครไอดี & เข้าสู่ระบบ'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
