import React, { useState } from 'react';
import { Check, Crown, Flame, Lock, ShieldCheck, Sparkles, Swords, X } from 'lucide-react';
import { toProxiedEmblemUrl, toProxiedStatusUrl } from '../shared/asuraAssetsCatalog';
import { C3_AWAKEN_COST_GOLD, C3_JOB_CONFIGS, C3_MIN_LEVEL } from '../shared/class3AndSkillsData';
import { JOBS, JOB_ORDER } from '../shared/gameData';
import {
  calculateSpiritBonuses,
  canAdvanceJob,
  canAwakenC3,
  canDrawSpirit,
  getJobActiveSkills,
  getJobPassiveSkills,
} from '../shared/rules';
import { type ResolvedNpcDialogue } from '../shared/npcCatalog';
import type { JobId, PassiveSkillDef, PlayerState, RaceId } from '../shared/types';
import { AsuraSkillIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

export interface JobsNpcContext {
  npcId?: string;
  name: string;
  badgeLabel: string;
  serviceSummary: string;
  recommendedRace?: RaceId;
  focusJobs?: JobId[];
  dialogue?: ResolvedNpcDialogue;
}

interface JobsModalProps {
  self: PlayerState;
  npcContext?: JobsNpcContext | null;
  onClose: () => void;
  onAdvanceJob: (targetJobId: JobId) => void;
  onDrawSpirit: (jobId: JobId) => void;
  onTrialBoost: () => void;
  onAwakenC3?: (jobId: JobId) => void;
  onSetC3Dye?: (jobId: JobId, dyeRow: number) => void;
  onTrialBoostC3?: () => void;
}

function formatPassiveSummary(p: PassiveSkillDef): string {
  const b = p.perLevelBonus;
  const parts: string[] = [];
  if (b.atkPct) parts.push(`ATK +${b.atkPct}%/Lv`);
  if (b.matkPct) parts.push(`MATK +${b.matkPct}%/Lv`);
  if (b.defFlat) parts.push(`DEF +${b.defFlat}/Lv`);
  if (b.mdefFlat) parts.push(`MDEF +${b.mdefFlat}/Lv`);
  if (b.maxHpFlat) parts.push(`MaxHP +${b.maxHpFlat}/Lv`);
  if (b.maxMpFlat) parts.push(`MaxMP +${b.maxMpFlat}/Lv`);
  if (b.hitFlat) parts.push(`HIT +${b.hitFlat}/Lv`);
  if (b.fleeFlat) parts.push(`FLEE +${b.fleeFlat}/Lv`);
  if (b.critPct) parts.push(`CRIT +${b.critPct}%/Lv`);
  if (b.critDmgPct) parts.push(`CDMG +${b.critDmgPct}%/Lv`);
  if (b.aspdPct) parts.push(`ASPD +${b.aspdPct}%/Lv`);
  if (b.castSpeedPct) parts.push(`ลดร่าย +${b.castSpeedPct}%/Lv`);
  if (b.moveSpeedPct) parts.push(`ความเร็วเดิน +${b.moveSpeedPct}%/Lv`);
  if (b.hpRegenFlat) parts.push(`ฟื้น HP +${b.hpRegenFlat}/Lv`);
  if (b.mpRegenFlat) parts.push(`ฟื้น MP +${b.mpRegenFlat}/Lv`);
  return parts.join(' · ');
}

export const JobsModal: React.FC<JobsModalProps> = ({
  self,
  npcContext = null,
  onClose,
  onAdvanceJob,
  onDrawSpirit,
  onTrialBoost,
  onAwakenC3,
  onSetC3Dye,
  onTrialBoostC3,
}) => {
  const initialRace: RaceId = npcContext?.recommendedRace ?? self.race;
  const initialJob: JobId =
    npcContext?.focusJobs && npcContext.focusJobs.length > 0 && !npcContext.focusJobs.includes(self.classId)
      ? npcContext.focusJobs[0]
      : self.classId;
  const [raceTab, setRaceTab] = useState<RaceId>(initialRace);
  const [selectedJobId, setSelectedJobId] = useState<JobId>(initialJob);
  const [previewDyeByJob, setPreviewDyeByJob] = useState<Partial<Record<JobId, number>>>({});
  const [npcBranchId, setNpcBranchId] = useState<string | null>(null);

  const raceJobs = JOB_ORDER.map((id) => JOBS[id]).filter((j) => j.race === raceTab);
  const t0Jobs = raceJobs.filter((j) => j.tier === 'T0');
  const t1Jobs = raceJobs.filter((j) => j.tier === 'T1');
  const t2Jobs = raceJobs.filter((j) => j.tier === 'T2');

  const selectedJob = JOBS[selectedJobId] ?? JOBS[self.classId];
  const advCheck = canAdvanceJob(self, selectedJob.id);
  const spiritCheck = canDrawSpirit(self, selectedJob.id);
  const spiritCollected = self.collectedSpirits.includes(selectedJob.id);
  const isUnlocked = self.unlockedJobs.includes(selectedJob.id) || self.classId === selectedJob.id;
  const isCurrent = self.classId === selectedJob.id;
  const totalSpiritBonus = calculateSpiritBonuses(self.collectedSpirits, self.race);

  const c3Cfg = C3_JOB_CONFIGS[selectedJob.id];
  const isC3Unlocked = Boolean(self.c3UnlockedJobs?.includes(selectedJob.id));
  const c3Check = canAwakenC3(self, selectedJob.id);
  const selectedDyeRow = previewDyeByJob[selectedJob.id] ?? self.c3DyeByJob?.[selectedJob.id] ?? 0;
  const activeJobSkills = getJobActiveSkills(selectedJob.id);
  const passiveJobSkills = getJobPassiveSkills(selectedJob.id);

  const renderJobNode = (job: (typeof JOBS)[JobId]) => {
    const active = selectedJobId === job.id;
    const current = self.classId === job.id;
    const unlocked = self.unlockedJobs.includes(job.id);
    const spirited = self.collectedSpirits.includes(job.id);
    const c3Done = Boolean(self.c3UnlockedJobs?.includes(job.id));
    const eligible = canAdvanceJob(self, job.id).ok;

    return (
      <button
        key={job.id}
        type="button"
        onClick={() => setSelectedJobId(job.id)}
        className={`relative text-left rounded-md p-2 border transition-colors cursor-pointer ${
          active
            ? 'border-amber-400 bg-amber-950/45'
            : current
              ? 'border-emerald-500/80 bg-emerald-950/30'
              : eligible
                ? 'border-sky-500/70 bg-[#101625] hover:border-sky-400'
                : 'border-stone-700/80 bg-[#0d1018] hover:border-stone-500'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-bold text-stone-100 truncate">{job.name}</span>
          <span
            className="text-[10px] font-mono-num font-bold px-1 rounded"
            style={{ backgroundColor: `${job.accentColor}25`, color: job.accentColor }}
          >
            {c3Done ? 'C3' : job.tier}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-stone-400 mt-0.5">
          <span>Lv.{job.minLevel}+</span>
          <span className="flex items-center gap-1">
            {current && <span className="text-emerald-300 font-semibold">ใช้อยู่</span>}
            {!current && unlocked && <Check className="w-3 h-3 text-emerald-400" />}
            {!unlocked && !eligible && <Lock className="w-2.5 h-2.5 text-stone-500" />}
            {spirited && <Sparkles className="w-3 h-3 text-amber-300" />}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ระบบสายอาชีพและดวงจิตแห่งอาชีพ"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" />
              {npcContext ? `${npcContext.name} · ${npcContext.badgeLabel}` : 'ผังสายอาชีพ 22 อาชีพ & ดวงจิตแห่งอาชีพ'}
            </h2>
            <p className="text-xs text-stone-300">
              {npcContext ? (
                <span>{npcContext.serviceSummary}</span>
              ) : (
                <>
                  เผ่าปัจจุบัน: <strong className="text-amber-300">{self.race === 'human' ? 'เผ่ามนุษย์ (14 อาชีพ)' : 'เผ่าอสุรา (8 อาชีพ)'}</strong> · อาชีพ: <strong className="text-emerald-300">{JOBS[self.classId].name}</strong> · Lv.{self.level}
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {self.level < 41 && (
              <button
                type="button"
                onClick={onTrialBoost}
                className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer transition-colors"
                title="เพิ่มระดับเป็น Lv.45 ทันทีเพื่อลองเปลี่ยนอาชีพขั้น T1 และ T2"
              >
                ทดลองสายอาชีพ Lv.45
              </button>
            )}
            {self.level < C3_MIN_LEVEL && onTrialBoostC3 && (
              <button
                type="button"
                onClick={onTrialBoostC3}
                className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer transition-colors"
                title="เพิ่มระดับเป็น Lv.70 + 40,000 G ทันทีเพื่อทดลองปลุกพลังคลาส 3 และสีย้อมชุด C3"
              >
                ทดลอง C3 (Lv.70)
              </button>
            )}
            <button
              type="button"
              aria-label="ปิดหน้าต่าง"
              onClick={onClose}
              className="p-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 space-y-4">
          {npcContext?.dialogue && (() => {
            const dlg = npcContext.dialogue;
            const activeBranch =
              (npcBranchId ? dlg.branches.find((b) => b.id === npcBranchId) : null) ??
              dlg.branches[0] ??
              null;
            return (
              <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200">{dlg.archetypeTag} · {dlg.faction}</span>
                  <span className="text-[11px] italic text-amber-300/90">{dlg.signatureQuote}</span>
                </div>
                <p className="text-xs text-stone-200 leading-relaxed">{dlg.greeting}</p>
                <p className="text-[11px] text-stone-400 leading-relaxed">{dlg.roleplayBio}</p>
                {dlg.branches.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-stone-800/90">
                    <div className="flex flex-wrap gap-1.5">
                      {dlg.branches.map((br) => (
                        <button
                          key={br.id}
                          type="button"
                          onClick={() => setNpcBranchId(br.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            activeBranch?.id === br.id
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-[#141926] border-stone-700 text-stone-300 hover:border-stone-500'
                          }`}
                        >
                          {br.label}
                        </button>
                      ))}
                    </div>
                    {activeBranch && (
                      <div className="p-2.5 rounded bg-[#141926] border border-stone-800 space-y-1">
                        {activeBranch.lines.map((ln, idx) => (
                          <p key={idx} className="text-xs text-stone-200 leading-relaxed">
                            {ln}
                          </p>
                        ))}
                        {activeBranch.tip && (
                          <p className="text-[11px] text-emerald-300 pt-1">คำแนะนำ: {activeBranch.tip}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Job Tree & Spirit Summary */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRaceTab('human');
                  setSelectedJobId('cadet');
                }}
                className={`flex-1 py-2 rounded-md text-xs font-bold border cursor-pointer ${
                  raceTab === 'human'
                    ? 'bg-amber-600 border-amber-400 text-stone-950'
                    : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
                }`}
              >
                เผ่ามนุษย์ (14 อาชีพ)
              </button>
              <button
                type="button"
                onClick={() => {
                  setRaceTab('asura');
                  setSelectedJobId('apprentice');
                }}
                className={`flex-1 py-2 rounded-md text-xs font-bold border cursor-pointer ${
                  raceTab === 'asura'
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
                }`}
              >
                เผ่าอสุรา (8 อาชีพ)
              </button>
            </div>

            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3 space-y-3">
              <div>
                <div className="text-[11px] font-bold text-stone-400 mb-1.5">ขั้น T0 · อาชีพเริ่มต้น (Lv.1+)</div>
                <div className="grid grid-cols-2 gap-2">{t0Jobs.map(renderJobNode)}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-sky-300 mb-1.5">ขั้น T1 · เปลี่ยนสายแรก (Lv.21+)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{t1Jobs.map(renderJobNode)}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-amber-300 mb-1.5">ขั้น T2 · ขั้นสุดยอด & อาชีพพิเศษ (Lv.41+)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{t2Jobs.map(renderJobNode)}</div>
              </div>
            </div>

            {/* Cumulative Spirit Bonus Panel */}
            <div className="bg-[#0e1119] border border-amber-800/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  โบนัสดวงจิตสะสม ({self.collectedSpirits.length}/{self.race === 'human' ? 14 : 8} อาชีพ)
                </h3>
                <span className="text-[10px] text-stone-400">ดึงจิตซ้ำไม่ทับซ้อน · รวมกันทั้งเผ่า</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px] font-mono-num">
                <div className="bg-stone-900/90 px-2 py-1 rounded">HP +{totalSpiritBonus.hpMax}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">MP +{totalSpiritBonus.mpMax}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">ATK +{totalSpiritBonus.atk}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">MATK +{totalSpiritBonus.matk}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">CRIT +{totalSpiritBonus.critPct}%</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">HIT +{totalSpiritBonus.hit}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">FLEE +{totalSpiritBonus.flee}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">DEF +{totalSpiritBonus.def}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">MDEF +{totalSpiritBonus.mdef}</div>
                <div className="bg-stone-900/90 px-2 py-1 rounded">CDMG +{totalSpiritBonus.critDmgPct}%</div>
              </div>
            </div>
          </div>

          {/* Right: Selected Job Details, Skills & Actions */}
          <div className="lg:col-span-6 space-y-3">
            <div className="bg-[#0e1119] border border-stone-700 rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {selectedJob.emblemUrl && (
                    <img
                      src={toProxiedEmblemUrl(selectedJob.emblemUrl) ?? selectedJob.emblemUrl}
                      alt={selectedJob.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-12 h-12 rounded-md border border-amber-500/40 bg-[#141824] object-contain p-1 shrink-0"
                    />
                  )}
                  {selectedJob.portraitWikiUrl && (
                    <img
                      src={toProxiedStatusUrl(selectedJob.portraitWikiUrl) ?? selectedJob.portraitWikiUrl}
                      alt={`${selectedJob.name} portrait`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-12 h-12 rounded-md border border-stone-700 bg-[#141824] object-contain shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-amber-100">{selectedJob.name}</h3>
                      <span className="text-xs text-stone-400">({selectedJob.nameEn})</span>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded"
                        style={{ backgroundColor: `${selectedJob.accentColor}25`, color: selectedJob.accentColor }}
                      >
                        {selectedJob.tier}
                      </span>
                    </div>
                    <p className="text-xs text-stone-300 mt-1">{selectedJob.roleSummary}</p>
                    <div className="text-[11px] text-amber-300/90 mt-1">
                      อาวุธถนัด: {selectedJob.weapons.join(', ')} · เงื่อนไข: Lv.{selectedJob.minLevel}+
                      {selectedJob.requiredJobs.length > 0 &&
                        ` (ผ่าน ${selectedJob.requiredJobs.map((id) => JOBS[id].name).join(' + ')})`}
                    </div>
                  </div>
                </div>
                <div className="hidden sm:flex w-28 h-32 rounded-lg border border-amber-500/40 bg-gradient-to-b from-[#161b29] to-[#0a0d14] items-center justify-center overflow-hidden shrink-0">
                  <CharacterPreviewCanvas
                    race={selectedJob.race}
                    classId={selectedJob.id}
                    fashion={{ ...self.fashion, costumeId: null }}
                    c3Awakened={isC3Unlocked}
                    c3DyeRow={selectedDyeRow}
                    weaponItemId={selectedJob.starterWeaponId}
                    width={112}
                    height={128}
                    scale={1.8}
                  />
                </div>
              </div>

              {/* Action Buttons: Advance / Switch & Draw Spirit */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isCurrent ? (
                  <span className="px-3 py-1.5 rounded bg-emerald-900/60 border border-emerald-500/60 text-emerald-200 text-xs font-bold">
                    กำลังเล่นอาชีพนี้อยู่
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!advCheck.ok}
                    onClick={() => onAdvanceJob(selectedJob.id)}
                    className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer transition-colors"
                  >
                    {isUnlocked
                      ? `สลับเป็นอาชีพ ${selectedJob.name}`
                      : advCheck.ok
                        ? `เปลี่ยนอาชีพเป็น ${selectedJob.name}`
                        : advCheck.reason}
                  </button>
                )}

                <button
                  type="button"
                  disabled={!spiritCheck.ok}
                  onClick={() => onDrawSpirit(selectedJob.id)}
                  className={`px-3.5 py-2 rounded-md font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                    spiritCollected
                      ? 'bg-amber-950/60 border border-amber-500/50 text-amber-300'
                      : 'bg-sky-600 hover:bg-sky-500 disabled:bg-stone-800 disabled:text-stone-500 text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {spiritCollected ? `ดึง ${selectedJob.spiritName} แล้ว` : `ดึง${selectedJob.spiritName}`}
                </button>
              </div>

              {/* Job Spirit Bonus Table */}
              <div className="bg-[#141824] rounded p-2.5 border border-stone-800 space-y-1">
                <div className="text-[11px] font-bold text-amber-200 flex items-center justify-between">
                  <span>{selectedJob.spiritName}</span>
                  {selectedJob.spiritSkillName && (
                    <span className="text-sky-300">ทักษะแห่งจิต: {selectedJob.spiritSkillName}</span>
                  )}
                </div>
                <div className="text-[11px] font-mono-num text-stone-300 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>HP +{selectedJob.spiritBonus.hpMax}</span>
                  <span>MP +{selectedJob.spiritBonus.mpMax}</span>
                  <span>ATK +{selectedJob.spiritBonus.atk}</span>
                  <span>MATK +{selectedJob.spiritBonus.matk}</span>
                  <span>HIT +{selectedJob.spiritBonus.hit}</span>
                  <span>FLEE +{selectedJob.spiritBonus.flee}</span>
                  <span>CRIT +{selectedJob.spiritBonus.critPct}%</span>
                  <span>CDMG +{selectedJob.spiritBonus.critDmgPct}%</span>
                  <span>DEF +{selectedJob.spiritBonus.def}</span>
                  <span>MDEF +{selectedJob.spiritBonus.mdef}</span>
                </div>
              </div>
            </div>

            {/* Class 3 Awakening & Costume Dye Panel (for T2 jobs) */}
            {c3Cfg && (
              <div className="bg-gradient-to-br from-[#1b1628] to-[#0e1119] border border-amber-500/55 rounded-lg p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      {c3Cfg.c3Title}
                    </h4>
                    <p className="text-[11px] text-stone-300 mt-0.5">{c3Cfg.c3Summary}</p>
                  </div>
                  {isC3Unlocked ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-950/80 border border-emerald-500/70 text-emerald-300 text-[11px] font-bold">
                      ปลุกพลังคลาส 3 แล้ว
                    </span>
                  ) : (
                    onAwakenC3 && (
                      <button
                        type="button"
                        disabled={!c3Check.ok}
                        onClick={() => onAwakenC3(selectedJob.id)}
                        className="px-3.5 py-1.5 rounded bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 disabled:from-stone-800 disabled:to-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        {c3Check.ok
                          ? `ปลุกพลัง คลาส 3 (${C3_AWAKEN_COST_GOLD.toLocaleString()} G)`
                          : c3Check.reason}
                      </button>
                    )
                  )}
                </div>

                <div className="text-[11px] font-mono-num text-amber-200/90 bg-black/30 rounded px-2.5 py-1.5 border border-amber-700/35">
                  โบนัส คลาส 3: MaxHP/MP +12% · ATK/MATK +10% · DEF/MDEF +6% · CRIT +4% · ปลดล็อก 3 สกิลคลาส 3 + พาสซีฟลับ
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="text-[11px] font-bold text-stone-300">สีย้อมชุด C3:</span>
                  {c3Cfg.dyeOptions.map((opt) => {
                    const active = selectedDyeRow === opt.row;
                    return (
                      <button
                        key={opt.row}
                        type="button"
                        onClick={() => {
                          setPreviewDyeByJob((prev) => ({ ...prev, [selectedJob.id]: opt.row }));
                          if (isC3Unlocked && onSetC3Dye) {
                            onSetC3Dye(selectedJob.id, opt.row);
                          }
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                          active
                            ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                            : 'border-stone-700 bg-[#141824] text-stone-300 hover:border-stone-500'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-sm border border-white/40 shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                  {!isC3Unlocked && (
                    <span className="text-[10px] text-stone-400">(กดดูตัวอย่างสีได้ · ปลุกพลัง C3 เพื่อใช้จริง)</span>
                  )}
                </div>
              </div>
            )}

            {/* Active Hotbar Skills */}
            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3.5 space-y-2">
              <h4 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                สกิลใช้งานประจำอาชีพ ({activeJobSkills.length} สกิล)
              </h4>
              <div className="space-y-1.5">
                {activeJobSkills.map((sk, idx) => {
                  const kindLabel =
                    sk.kind === 'buff'
                      ? 'บัฟ'
                      : sk.kind === 'heal'
                        ? 'ฟื้นฟู'
                        : sk.kind === 'dash'
                          ? 'พุ่ง/โจมตี'
                          : sk.aoeRadius >= 90
                            ? 'โจมตีหมู่'
                            : 'โจมตีเดี่ยว';
                  return (
                    <div
                      key={sk.id}
                      className={`p-2 rounded border text-xs flex items-start gap-2.5 ${
                        sk.isC3
                          ? 'bg-violet-950/35 border-violet-500/60'
                          : sk.isSpiritSkill
                            ? 'bg-amber-950/30 border-amber-600/60'
                            : 'bg-[#141824] border-stone-800'
                      }`}
                    >
                      <AsuraSkillIcon
                        skillId={sk.id}
                        size={28}
                        alt={sk.name}
                        className="rounded border border-stone-700 bg-[#0b0e15] mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-stone-100 truncate">
                            {idx < 5 ? `[${idx + 1}] ` : ''}
                            {sk.name}{' '}
                            {sk.isC3 && <span className="text-violet-300">(คลาส 3)</span>}
                            {sk.isSpiritSkill && <span className="text-amber-300">(ทักษะแห่งจิต)</span>}
                          </span>
                          <span className="font-mono-num text-[11px] text-sky-300 shrink-0">
                            {kindLabel}
                            {sk.castTimeMs ? ` · ร่าย ${(sk.castTimeMs / 1000).toFixed(1)}วิ` : ''}
                            {sk.element && sk.element !== 'ปกติ' ? ` · ${sk.element}` : ''}
                            {sk.hitCount && sk.hitCount > 1 ? ` · ${sk.hitCount}ฮิต` : ''} · {sk.mpCost} MP ·{' '}
                            {(sk.cooldownMs / 1000).toFixed(1)}วิ
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 mt-0.5">{sk.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Passive Skill Tree Overview */}
            {passiveJobSkills.length > 0 && (
              <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3.5 space-y-2">
                <h4 className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  สกิลติดตัวประจำสายอาชีพ ({passiveJobSkills.length} พาสซีฟ)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {passiveJobSkills.map((p) => (
                    <div
                      key={p.id}
                      className={`p-2 rounded border text-[11px] ${
                        p.isC3 ? 'bg-violet-950/25 border-violet-600/50' : 'bg-[#141824] border-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-emerald-200">
                        <span className="truncate">
                          {p.name} {p.isC3 && <span className="text-violet-300">(C3)</span>}
                        </span>
                        <span className="font-mono-num text-[10px] text-stone-400 shrink-0">Max Lv.{p.maxLevel}</span>
                      </div>
                      <div className="text-[10px] text-sky-300 mt-0.5 font-mono-num">{formatPassiveSummary(p)}</div>
                      <div className="text-[10px] text-stone-400 mt-0.5">{p.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Wiki Skill Encyclopedia for this Job */}
            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3.5 space-y-2">
              <h4 className="text-xs font-bold text-stone-200 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                ทำเนียบสกิลทั้งหมดของ {selectedJob.name} ({selectedJob.wikiSkills.length} สกิล)
              </h4>
              <div className="max-h-44 overflow-y-auto rpg-scroll space-y-1 pr-1">
                {selectedJob.wikiSkills.map((ws) => (
                  <div
                    key={ws.id}
                    className="text-[11px] bg-[#141824] px-2.5 py-1.5 rounded border border-stone-800/80 flex items-start gap-2"
                  >
                    <AsuraSkillIcon
                      skillId={ws.id}
                      size={24}
                      alt={ws.name}
                      className="rounded border border-stone-700 bg-[#0b0e15] mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-amber-200 font-semibold">
                        <span className="truncate">{ws.name}</span>
                        <span className="text-stone-400 font-normal shrink-0">{ws.meta}</span>
                      </div>
                      <div className="text-stone-400 text-[10px] mt-0.5">{ws.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};
