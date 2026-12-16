import React, { useState } from 'react';
import { Check, Crown, Flame, Lock, Sparkles, Swords, X } from 'lucide-react';
import { toProxiedEmblemUrl, toProxiedStatusUrl } from '../shared/asuraAssetsCatalog';
import { JOBS, JOB_ORDER } from '../shared/gameData';
import { calculateSpiritBonuses, canAdvanceJob, canDrawSpirit } from '../shared/rules';
import type { JobId, PlayerState, RaceId } from '../shared/types';
import { AsuraSkillIcon } from './AsuraItemIcon';

export interface JobsNpcContext {
  name: string;
  badgeLabel: string;
  serviceSummary: string;
  recommendedRace?: RaceId;
  focusJobs?: JobId[];
}

interface JobsModalProps {
  self: PlayerState;
  npcContext?: JobsNpcContext | null;
  onClose: () => void;
  onAdvanceJob: (targetJobId: JobId) => void;
  onDrawSpirit: (jobId: JobId) => void;
  onTrialBoost: () => void;
}

export const JobsModal: React.FC<JobsModalProps> = ({
  self,
  npcContext = null,
  onClose,
  onAdvanceJob,
  onDrawSpirit,
  onTrialBoost,
}) => {
  const initialRace: RaceId = npcContext?.recommendedRace ?? self.race;
  const initialJob: JobId =
    npcContext?.focusJobs && npcContext.focusJobs.length > 0 && !npcContext.focusJobs.includes(self.classId)
      ? npcContext.focusJobs[0]
      : self.classId;
  const [raceTab, setRaceTab] = useState<RaceId>(initialRace);
  const [selectedJobId, setSelectedJobId] = useState<JobId>(initialJob);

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

  const renderJobNode = (job: (typeof JOBS)[JobId]) => {
    const active = selectedJobId === job.id;
    const current = self.classId === job.id;
    const unlocked = self.unlockedJobs.includes(job.id);
    const spirited = self.collectedSpirits.includes(job.id);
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
            {job.tier}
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
        <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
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
                <div className="hidden sm:flex w-24 h-32 rounded-lg border border-amber-500/40 bg-gradient-to-b from-[#161b29] to-[#0a0d14] items-center justify-center overflow-hidden shrink-0 p-1">
                  <img
                    key={selectedJob.id}
                    src={`/api/asura-pack/npc-job/${selectedJob.id}.png`}
                    alt={`ภาพตัวละครอาชีพ ${selectedJob.name}`}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="max-w-full max-h-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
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

            {/* Active Hotbar Skills */}
            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3.5 space-y-2">
              <h4 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                สกิลประจำอาชีพที่ใช้ต่อสู้จริง (คีย์ลัด 1-{selectedJob.skills.length})
              </h4>
              <div className="space-y-1.5">
                {selectedJob.skills.map((sk, idx) => {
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
                        sk.isSpiritSkill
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
                            [{idx + 1}] {sk.name}{' '}
                            {sk.isSpiritSkill && <span className="text-amber-300">(ทักษะแห่งจิต)</span>}
                          </span>
                          <span className="font-mono-num text-[11px] text-sky-300 shrink-0">
                            {kindLabel}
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
  );
};
