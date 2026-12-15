import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { HAIR_COLORS, HAIR_STYLE_MAX } from '../shared/fashionData';
import { CLASSES, JOBS, JOB_ORDER } from '../shared/gameData';
import { createDefaultFashion } from '../shared/rules';
import type { FashionLoadout, GenderId, JobId, PlayerState, RaceId } from '../shared/types';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface TitleScreenProps {
  savedPlayer: Partial<PlayerState> | null;
  onStartNew: (
    name: string,
    classId: JobId,
    race: RaceId,
    fashion: Partial<FashionLoadout>,
    trialLv45: boolean,
  ) => void;
  onContinueSaved: () => void;
  onClearSaved: () => void;
}

const RACE_CONFIG: Array<{
  id: RaceId;
  name: string;
  subtitle: string;
  starterJobId: JobId;
  countLabel: string;
  desc: string;
}> = [
  {
    id: 'human',
    name: 'เผ่ามนุษย์ (Human)',
    subtitle: 'นักรบแห่งจักรวรรดิ 14 สายอาชีพ',
    starterJobId: 'cadet',
    countLabel: '14 อาชีพ · สมดุลรอบด้าน',
    desc: 'สายไฟเตอร์, เรนเจอร์, แคสเตอร์ และสายผสมเซนจูเรียน',
  },
  {
    id: 'asura',
    name: 'เผ่าอสุรา (Asura)',
    subtitle: 'ยอดยุทธ์แห่งทวยเทพ 8 สายอาชีพ',
    starterJobId: 'apprentice',
    countLabel: '8 อาชีพ · พลังวิญญาณสูง',
    desc: 'สายวอริเออร์, เมจิกเชียน และสายจิตอสูรชาแมน',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedPlayer,
  onStartNew,
  onContinueSaved,
  onClearSaved,
}) => {
  const [race, setRace] = useState<RaceId>('human');
  const [gender, setGender] = useState<GenderId>('m');
  const [hairStyle, setHairStyle] = useState(0);
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0].hex);
  const [trialLv45, setTrialLv45] = useState(false);
  const [name, setName] = useState('ขุนศึกอสุรินทร์');
  const [error, setError] = useState('');

  const starterJobId: JobId = race === 'human' ? 'cadet' : 'apprentice';
  const activeCls = JOBS[starterJobId];
  const maxHair =
    race === 'human'
      ? gender === 'm'
        ? HAIR_STYLE_MAX.hm
        : HAIR_STYLE_MAX.hf
      : gender === 'm'
        ? HAIR_STYLE_MAX.am
        : HAIR_STYLE_MAX.af;

  const previewFashion = createDefaultFashion({
    gender,
    hairStyle: hairStyle % maxHair,
    hairColor,
  });

  const handleStart = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError('กรุณาตั้งชื่อตัวละครก่อนเข้าสู่โลก');
      return;
    }
    setError('');
    onStartNew(clean, starterJobId, race, previewFashion, trialLv45);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleStart();
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (savedPlayer) {
          onContinueSaved();
        } else {
          handleStart();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const savedClassId = (
    (savedPlayer?.classId as string) === 'mage' ? 'caster' : savedPlayer?.classId
  ) as JobId | undefined;
  const savedJob = savedClassId ? CLASSES[savedClassId] : undefined;
  const savedRace: RaceId = savedPlayer?.race ?? savedJob?.race ?? 'human';
  const savedFashion = createDefaultFashion(savedPlayer?.fashion);

  const raceT1T2 = JOB_ORDER.map((id) => JOBS[id]).filter((j) => j.race === race && j.tier !== 'T0');

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0c1018] flex flex-col justify-between">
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
            'linear-gradient(95deg, rgba(10,13,22,0.95) 0%, rgba(12,16,28,0.88) 50%, rgba(12,16,28,0.34) 82%, rgba(10,13,22,0.52) 100%)',
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex items-center px-5 md:px-10 lg:px-14 py-4 overflow-y-auto rpg-scroll">
        <div className="w-full max-w-[740px] space-y-4">
          {/* Crest & Title */}
          <div className="flex items-center gap-3.5">
            <svg
              viewBox="0 0 64 64"
              className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_4px_12px_rgba(217,119,6,0.45)]"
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
            <div>
              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-wide text-amber-100 leading-tight">
                อสุรินทร์ ออนไลน์
              </h1>
              <p className="font-display text-[11px] sm:text-xs tracking-[0.14em] text-amber-400/90 mt-0.5">
                ASURIN ONLINE · 22 อาชีพ · 511 สกิล · 1,529+ แฟชั่น · สารานุกรม Asura Wiki
              </p>
            </div>
          </div>

          {/* Continue Saved Character Strip */}
          {savedPlayer && savedPlayer.name && savedJob && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#151821]/92 border border-amber-600/50 rounded-lg px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-md bg-[#0b0e15] border border-amber-500/60 flex items-center justify-center overflow-hidden shrink-0">
                  <CharacterPreviewCanvas
                    race={savedRace}
                    classId={savedJob.id}
                    fashion={savedFashion}
                    weaponItemId={savedPlayer.equipped?.weapon?.itemId ?? savedJob.starterWeaponId}
                    weaponPlus={savedPlayer.equipped?.weapon?.plusLevel ?? 0}
                    weaponColor={savedPlayer.equipped?.weapon?.debiumColor}
                    width={44}
                    height={44}
                    scale={0.75}
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold text-amber-100">
                    {savedPlayer.name} · Lv.{savedPlayer.level ?? 1}
                  </div>
                  <div className="text-xs text-stone-300 tabular-nums">
                    {savedJob.name} ({savedRace === 'human' ? 'มนุษย์' : 'อสุรา'}) ·{' '}
                    {(savedPlayer.gold ?? 0).toLocaleString()} G
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinueSaved}
                  className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  เล่นต่อทันที
                </button>
                <button
                  type="button"
                  onClick={onClearSaved}
                  className="px-3 py-2 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  ล้างเซฟ
                </button>
              </div>
            </div>
          )}

          {/* Character Creation Panel */}
          <form
            onSubmit={handleStart}
            className="bg-[#131722]/92 border border-[#8c6a36]/55 rounded-lg p-4 sm:p-5 space-y-3.5 shadow-2xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-[1fr_210px] gap-4 items-start">
              <div className="space-y-3">
                {/* Name */}
                <div>
                  <label htmlFor="char-name" className="block text-xs font-semibold text-amber-200/90 mb-1">
                    ชื่อตัวละครใหม่
                  </label>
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
                    className="w-full px-3 py-2 rounded-md bg-[#0b0e15] border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-sm"
                  />
                  {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
                </div>

                {/* Race Selection */}
                <div>
                  <span className="block text-xs font-semibold text-amber-200/90 mb-1.5">
                    เลือกเผ่าพันธุ์ (22 สายอาชีพตามสายการเปลี่ยนอาชีพ)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {RACE_CONFIG.map((r) => {
                      const active = race === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setRace(r.id);
                            setHairStyle(0);
                          }}
                          className={`text-left rounded-md p-2.5 border transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-950/45'
                              : 'border-stone-700/80 bg-[#0d1018] hover:border-stone-500'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="text-sm font-bold text-amber-100 leading-tight">{r.name}</div>
                            <div className="text-[11px] font-semibold text-amber-300">{r.countLabel}</div>
                            <div className="text-[11px] text-stone-300 pt-0.5 leading-snug">{r.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Job Branch Preview for Chosen Race */}
                <div className="bg-[#0b0e15] border border-stone-800 rounded-md px-3 py-2">
                  <div className="text-[11px] font-semibold text-amber-200 mb-1">
                    เส้นทางอาชีพเผ่า{race === 'human' ? 'มนุษย์' : 'อสุรา'} (ปลดล็อกในเกมผ่านหน้าต่าง [J])
                  </div>
                  <div className="text-[11px] text-stone-300 leading-relaxed">
                    เริ่ม: <strong className="text-amber-300">{activeCls.name}</strong> →{' '}
                    {raceT1T2.map((j) => j.name).join(' · ')}
                  </div>
                </div>
              </div>

              {/* Live Character Appearance Preview */}
              <div className="bg-[#0b0e15] border border-stone-800 rounded-md p-3 flex flex-col items-center space-y-2">
                <CharacterPreviewCanvas
                  race={race}
                  classId={starterJobId}
                  fashion={previewFashion}
                  weaponItemId={activeCls.starterWeaponId}
                  width={132}
                  height={132}
                  scale={1.8}
                />

                {/* Gender */}
                <div className="grid grid-cols-2 gap-1.5 w-full">
                  {(['m', 'f'] as GenderId[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-1 rounded text-[11px] font-bold border cursor-pointer ${
                        gender === g
                          ? 'bg-amber-600 border-amber-400 text-stone-950'
                          : 'bg-[#131722] border-stone-700 text-stone-300'
                      }`}
                    >
                      {g === 'm' ? 'ชาย' : 'หญิง'}
                    </button>
                  ))}
                </div>

                {/* Hair Style */}
                <div className="flex items-center justify-between w-full gap-1 bg-[#131722] border border-stone-700 rounded px-2 py-1">
                  <button
                    type="button"
                    aria-label="ทรงผมก่อนหน้า"
                    onClick={() => setHairStyle((h) => (h - 1 + maxHair) % maxHair)}
                    className="p-0.5 text-stone-300 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono-num text-stone-200">
                    ทรงผม {(hairStyle % maxHair) + 1}/{maxHair}
                  </span>
                  <button
                    type="button"
                    aria-label="ทรงผมถัดไป"
                    onClick={() => setHairStyle((h) => (h + 1) % maxHair)}
                    className="p-0.5 text-stone-300 hover:text-amber-200 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Hair Color Swatches */}
                <div className="flex flex-wrap justify-center gap-1 pt-0.5">
                  {HAIR_COLORS.slice(0, 8).map((hc) => (
                    <button
                      key={hc.hex}
                      type="button"
                      title={hc.name}
                      onClick={() => setHairColor(hc.hex)}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        hairColor === hc.hex ? 'border-white scale-110' : 'border-stone-700'
                      }`}
                      style={{ backgroundColor: hc.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Start Mode & Action Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-stone-800">
              <label className="flex items-center gap-2 text-xs text-stone-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={trialLv45}
                  onChange={(e) => setTrialLv45(e.target.checked)}
                  className="accent-amber-500 w-4 h-4 cursor-pointer"
                />
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    <strong className="text-amber-300">โหมดทดลอง 22 อาชีพ Lv.45</strong> (รับ 50,000 G ลองสกิล+ห้องชุดทันที)
                  </span>
                </span>
              </label>

              <button
                type="submit"
                data-start={savedPlayer ? undefined : 'true'}
                className="px-6 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                เข้าสู่โลกอสุรินทร์
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Bottom Control Hint */}
      <footer className="relative z-10 px-5 md:px-10 lg:px-14 py-2.5 text-[11px] sm:text-xs text-stone-300/90">
        WASD เดิน · 1-5 ใช้สกิลอาชีพ · 6-8 น้ำยา/วาร์ป · J สายอาชีพ/ดวงจิต · F ห้องลองชุดแฟชั่น · K สารานุกรม Wiki · E คุย NPC / เก็บของ
      </footer>
    </main>
  );
};
