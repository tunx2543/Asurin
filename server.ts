import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { CLASSES, ITEMS, JOBS, MAP_ORDER, MAPS, MONSTERS, QUESTS } from './src/shared/gameData';
import { getFashionItem } from './src/shared/fashionData';
import {
  ELEMENT_OPTIONS,
  applyExpAndLevelUp,
  attemptUpgrade,
  calculateDamage,
  calculateDerivedStats,
  canAdvanceJob,
  canDrawSpirit,
  canEquipItemForJob,
  createDefaultFashion,
  createStarterPlayer,
  expRequiredForLevel,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  inferSkillElement,
  resolveMapPosition,
} from './src/shared/rules';
import type {
  BossStatusEntry,
  ChatMessage,
  ClientMessage,
  CombatEffectEvent,
  EquipSlot,
  FloatingTextEvent,
  LootDrop,
  MapId,
  MonsterEntity,
  PlayerState,
  PublicPlayer,
  ServerMessage,
} from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

interface ClientSession {
  ws: WebSocket;
  player: PlayerState | null;
  lastSwingAt: number;
}

const sessions = new Map<WebSocket, ClientSession>();
const monstersByMap: Record<MapId, MonsterEntity[]> = {
  town: [],
  meadow: [],
  forest: [],
  ruins: [],
  snowfield: [],
  volcano: [],
  boss_sanctum: [],
};
const lootByMap: Record<MapId, LootDrop[]> = {
  town: [],
  meadow: [],
  forest: [],
  ruins: [],
  snowfield: [],
  volcano: [],
  boss_sanctum: [],
};
const pendingEffects: Record<MapId, CombatEffectEvent[]> = {
  town: [],
  meadow: [],
  forest: [],
  ruins: [],
  snowfield: [],
  volcano: [],
  boss_sanctum: [],
};
const pendingTexts: Record<MapId, FloatingTextEvent[]> = {
  town: [],
  meadow: [],
  forest: [],
  ruins: [],
  snowfield: [],
  volcano: [],
  boss_sanctum: [],
};

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function spawnAllMonsters() {
  for (const mapId of Object.keys(MAPS) as MapId[]) {
    const mapDef = MAPS[mapId];
    monstersByMap[mapId] = [];
    for (const spawner of mapDef.monsterSpawns) {
      const mDef = MONSTERS[spawner.monsterId];
      if (!mDef) continue;
      for (let i = 0; i < spawner.count; i += 1) {
        const angle = (Math.PI * 2 * i) / Math.max(1, spawner.count);
        const dist = spawner.count === 1 ? 0 : 40 + (i % 3) * (spawner.spread / 3);
        const rawX = spawner.x + Math.cos(angle) * dist;
        const rawY = spawner.y + Math.sin(angle) * dist;
        const pos = resolveMapPosition(mapId, rawX, rawY, mDef.radius);
        monstersByMap[mapId].push({
          uid: nextUid('mob'),
          monsterId: mDef.id,
          mapId,
          x: pos.x,
          y: pos.y,
          homeX: pos.x,
          homeY: pos.y,
          vx: 0,
          vy: 0,
          hp: mDef.maxHp,
          maxHp: mDef.maxHp,
          alive: true,
          respawnAt: 0,
          targetPlayerId: null,
          aiState: 'idle',
          windupUntil: 0,
          windupX: pos.x,
          windupY: pos.y,
          windupKind: 'melee',
          lastHitAt: 0,
          koAt: 0,
        });
      }
    }
  }
}

spawnAllMonsters();

function buildBossStatuses(now: number): BossStatusEntry[] {
  const entries: BossStatusEntry[] = [];
  for (const mapId of MAP_ORDER) {
    const mobs = monstersByMap[mapId] ?? [];
    for (const mob of mobs) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef || !mDef.isBoss) continue;
      entries.push({
        monsterId: mob.monsterId,
        name: mDef.name,
        wikiId: mDef.wikiId,
        wikiImgUrl: mDef.wikiImgUrl,
        rank: mDef.rank || 'บอส',
        element: mDef.element || 'ปกติ',
        race: mDef.race,
        spawnMapLabel: mDef.spawnMapLabel,
        level: mDef.level,
        mapId,
        mapName: MAPS[mapId].name,
        alive: mob.alive,
        respawnRemainingMs: mob.alive ? 0 : Math.max(0, mob.respawnAt - now),
        mvpDrops: mDef.mvpDrops,
      });
    }
  }
  entries.sort((a, b) => {
    const rankOrder = (r: string) => (r === 'บอส' ? 0 : 1);
    const diff = rankOrder(a.rank) - rankOrder(b.rank);
    if (diff !== 0) return diff;
    return b.level - a.level;
  });
  return entries;
}

let cachedBossStatuses: BossStatusEntry[] = buildBossStatuses(Date.now());

function sendTo(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastChat(message: ChatMessage, mapFilter?: MapId) {
  for (const session of sessions.values()) {
    if (!session.player) continue;
    if (mapFilter && session.player.mapId !== mapFilter) continue;
    sendTo(session.ws, { type: 'chat', message });
  }
}

function addEffect(mapId: MapId, effect: Omit<CombatEffectEvent, 'id' | 'mapId' | 'createdAt'>) {
  pendingEffects[mapId].push({
    ...effect,
    id: nextUid('fx'),
    mapId,
    createdAt: Date.now(),
  });
}

function addFloatingText(mapId: MapId, text: Omit<FloatingTextEvent, 'id' | 'mapId' | 'createdAt'>) {
  pendingTexts[mapId].push({
    ...text,
    id: nextUid('txt'),
    mapId,
    createdAt: Date.now(),
  });
}

function getPlayersOnMap(mapId: MapId): ClientSession[] {
  const result: ClientSession[] = [];
  for (const s of sessions.values()) {
    if (s.player && s.player.mapId === mapId) {
      result.push(s);
    }
  }
  return result;
}

function toPublicPlayer(s: ClientSession): PublicPlayer {
  const p = s.player!;
  return {
    id: p.id,
    name: p.name,
    race: p.race,
    classId: p.classId,
    fashion: p.fashion,
    mapId: p.mapId,
    x: p.x,
    y: p.y,
    dirX: p.dirX,
    dirY: p.dirY,
    level: p.level,
    hp: p.hp,
    maxHp: p.maxHp,
    weaponPlus: p.equipped.weapon?.plusLevel ?? 0,
    isMoving: p.isMoving,
    lastSwingAt: s.lastSwingAt,
    buffActive: p.buffUntil > Date.now(),
  };
}

function addItemToInventory(player: PlayerState, itemId: string, quantity = 1, plusLevel = 0): boolean {
  const itemDef = ITEMS[itemId];
  if (!itemDef) return false;
  const stackable =
    itemDef.category === 'consumable' || itemDef.category === 'material' || itemDef.category === 'scroll';

  if (stackable) {
    const existing = player.inventory.find((it) => it.itemId === itemId);
    if (existing) {
      existing.quantity += quantity;
      return true;
    }
  }

  if (player.inventory.length >= 32) {
    return false;
  }

  player.inventory.push({
    uid: nextUid('inv'),
    itemId,
    quantity,
    plusLevel,
  });
  return true;
}

function refreshPlayerVitals(player: PlayerState) {
  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    player.buffUntil > Date.now(),
    player.collectedSpirits,
    player.race,
    player.fashion,
  );
  player.maxHp = derived.maxHp;
  player.maxMp = derived.maxMp;
  player.hp = Math.min(player.hp, player.maxHp);
  player.mp = Math.min(player.mp, player.maxMp);
}

function handleMonsterDeath(mob: MonsterEntity, killer: PlayerState, now: number) {
  const mDef = MONSTERS[mob.monsterId];
  if (!mDef) return;
  mob.alive = false;
  mob.koAt = now;
  mob.respawnAt = now + mDef.respawnMs;
  mob.targetPlayerId = null;
  mob.aiState = 'idle';

  killer.killsTotal += 1;
  const goldDrop = mDef.goldMin + Math.floor(Math.random() * (mDef.goldMax - mDef.goldMin + 1));

  // Update active quests
  for (const qp of killer.quests) {
    if (qp.status !== 'active') continue;
    const qDef = QUESTS.find((q) => q.id === qp.questId);
    if (qDef && qDef.targetMonsterId === mob.monsterId) {
      qp.kills = Math.min(qDef.requiredCount, qp.kills + 1);
      if (qp.kills >= qDef.requiredCount) {
        qp.status = 'completed';
      }
    }
  }

  // Grant EXP directly to killer + nearby map players
  const oldLevel = killer.level;
  const lvlRes = applyExpAndLevelUp(killer, mDef.expReward);
  addFloatingText(mob.mapId, {
    x: mob.x,
    y: mob.y - 24,
    text: `+${mDef.expReward} EXP`,
    tone: 'exp',
  });

  if (lvlRes.leveledUp) {
    addEffect(mob.mapId, {
      kind: 'level_up',
      x: killer.x,
      y: killer.y,
      radius: 75,
      color: '#fbbf24',
    });
    broadcastChat(
      {
        id: nextUid('chat'),
        channel: 'system',
        sender: 'ระบบ',
        text: `${killer.name} เลื่อนระดับเป็น Lv.${killer.level}! (จาก Lv.${oldLevel})`,
        timestamp: now,
      },
      mob.mapId,
    );
  }

  // Broadcast MVP Boss Kill
  if (mDef.isBoss) {
    broadcastChat({
      id: nextUid('chat'),
      channel: 'world',
      sender: 'MVP ประกาศ',
      text:
        mDef.rank === 'บอส'
          ? `[WORLD BOSS MVP] ${killer.name} ปราบมหาบอส ${mDef.name} (Lv.${mDef.level}) ณ ${MAPS[mob.mapId].name} สำเร็จ!`
          : `[MINIBOSS] ${killer.name} กำจัด ${mDef.name} ณ ${MAPS[mob.mapId].name}!`,
      timestamp: now,
    });
  }

  // Spawn gold loot on ground
  lootByMap[mob.mapId].push({
    uid: nextUid('loot'),
    mapId: mob.mapId,
    x: mob.x + (Math.random() - 0.5) * 28,
    y: mob.y + (Math.random() - 0.5) * 28,
    gold: goldDrop,
    isMvp: Boolean(mDef.isBoss),
    createdAt: now,
  });

  // Spawn item drops on ground (LUK increases drop luck)
  const lukFactor = 1 + Math.max(0, (killer.baseStats.luk ?? 5) - 5) * 0.006;
  for (const drop of mDef.drops) {
    if (Math.random() <= Math.min(1, drop.chance * lukFactor)) {
      lootByMap[mob.mapId].push({
        uid: nextUid('loot'),
        mapId: mob.mapId,
        x: mob.x + (Math.random() - 0.5) * 44,
        y: mob.y + (Math.random() - 0.5) * 44,
        gold: 0,
        itemId: drop.itemId,
        plusLevel: 0,
        isMvp: Boolean(mDef.isBoss && drop.itemId !== 'pot_hp_med'),
        createdAt: now,
      });
    }
  }
}

function hydrateSavedPlayer(saved: Partial<PlayerState>, newId: string): PlayerState | null {
  if (!saved || typeof saved.name !== 'string' || !saved.classId) {
    return null;
  }
  const legacyMap: Record<string, keyof typeof CLASSES> = { mage: 'caster' };
  const resolvedClass = CLASSES[saved.classId]
    ? saved.classId
    : legacyMap[String(saved.classId)] ?? 'cadet';
  const base = createStarterPlayer(newId, saved.name, resolvedClass, saved.fashion);
  if (saved.race === 'human' || saved.race === 'asura') {
    base.race = saved.race;
  }
  if (Array.isArray(saved.unlockedJobs)) {
    const validJobs = saved.unlockedJobs.filter((j) => Boolean(JOBS[j]) && JOBS[j].race === base.race);
    base.unlockedJobs = [...new Set([resolvedClass, ...validJobs])];
  }
  if (Array.isArray(saved.collectedSpirits)) {
    base.collectedSpirits = [
      ...new Set(saved.collectedSpirits.filter((j) => Boolean(JOBS[j]) && JOBS[j].race === base.race)),
    ];
  }
  if (Array.isArray(saved.ownedFashionKeys)) {
    base.ownedFashionKeys = saved.ownedFashionKeys.filter((k) => typeof k === 'string').slice(0, 400);
  }
  if (saved.fashion) {
    base.fashion = createDefaultFashion(saved.fashion);
  }
  if (typeof saved.level === 'number' && saved.level >= 1 && saved.level <= 99) {
    base.level = Math.floor(saved.level);
    base.expToNext = expRequiredForLevel(base.level);
  }
  if (typeof saved.exp === 'number' && saved.exp >= 0) {
    base.exp = Math.floor(saved.exp);
  }
  if (typeof saved.gold === 'number' && saved.gold >= 0) {
    base.gold = Math.floor(saved.gold);
  }
  if (typeof saved.statPoints === 'number' && saved.statPoints >= 0) {
    base.statPoints = Math.floor(saved.statPoints);
  }
  if (typeof saved.killsTotal === 'number' && saved.killsTotal >= 0) {
    base.killsTotal = Math.floor(saved.killsTotal);
  }
  if (saved.baseStats) {
    base.baseStats = {
      str: Math.max(1, Number(saved.baseStats.str) || base.baseStats.str),
      agi: Math.max(1, Number(saved.baseStats.agi) || base.baseStats.agi),
      vit: Math.max(1, Number(saved.baseStats.vit) || base.baseStats.vit),
      int: Math.max(1, Number(saved.baseStats.int) || base.baseStats.int),
      dex: Math.max(1, Number(saved.baseStats.dex) || base.baseStats.dex),
      luk: Math.max(1, Number(saved.baseStats.luk) || base.baseStats.luk || 5),
    };
  }
  if (saved.activeElement && ELEMENT_OPTIONS.includes(saved.activeElement)) {
    base.activeElement = saved.activeElement;
  }
  if (saved.equipped) {
    if (saved.equipped.weapon && ITEMS[saved.equipped.weapon.itemId]) {
      base.equipped.weapon = {
        ...saved.equipped.weapon,
        plusLevel: Math.max(0, Math.min(16, Math.floor(saved.equipped.weapon.plusLevel || 0))),
        uid: nextUid('eq'),
      };
    }
    if (saved.equipped.armor && ITEMS[saved.equipped.armor.itemId]) {
      base.equipped.armor = {
        ...saved.equipped.armor,
        plusLevel: Math.max(0, Math.min(16, Math.floor(saved.equipped.armor.plusLevel || 0))),
        uid: nextUid('eq'),
      };
    }
    if (saved.equipped.accessory && ITEMS[saved.equipped.accessory.itemId]) {
      base.equipped.accessory = {
        ...saved.equipped.accessory,
        plusLevel: Math.max(0, Math.min(16, Math.floor(saved.equipped.accessory.plusLevel || 0))),
        uid: nextUid('eq'),
      };
    }
  }
  if (Array.isArray(saved.inventory)) {
    base.inventory = saved.inventory
      .filter((it) => it && ITEMS[it.itemId] && it.quantity > 0)
      .slice(0, 32)
      .map((it) => ({
        uid: nextUid('inv'),
        itemId: it.itemId,
        quantity: Math.floor(it.quantity),
        plusLevel: Math.max(0, Math.min(16, Math.floor(it.plusLevel || 0))),
      }));
  }
  if (Array.isArray(saved.quests)) {
    base.quests = saved.quests.filter((q) => QUESTS.some((qd) => qd.id === q.questId));
  }
  if (saved.mapId && MAPS[saved.mapId]) {
    base.mapId = saved.mapId;
    const pos = resolveMapPosition(
      saved.mapId,
      typeof saved.x === 'number' ? saved.x : MAPS[saved.mapId].spawnX,
      typeof saved.y === 'number' ? saved.y : MAPS[saved.mapId].spawnY,
    );
    base.x = pos.x;
    base.y = pos.y;
  }
  refreshPlayerVitals(base);
  base.hp = typeof saved.hp === 'number' && saved.hp > 0 ? Math.min(base.maxHp, saved.hp) : base.maxHp;
  base.mp = typeof saved.mp === 'number' && saved.mp >= 0 ? Math.min(base.maxMp, saved.mp) : base.maxMp;
  return base;
}

function handleClientMessage(ws: WebSocket, msg: ClientMessage) {
  const session = sessions.get(ws);
  if (!session) return;
  const now = Date.now();

  if (msg.type === 'join') {
    const id = nextUid('plr');
    const hydrated = msg.savedPlayer ? hydrateSavedPlayer(msg.savedPlayer, id) : null;
    const defaultJob = msg.race === 'asura' ? 'apprentice' : 'cadet';
    const player = hydrated ?? createStarterPlayer(id, msg.name, msg.classId ?? defaultJob, msg.fashion);
    if (!hydrated && msg.trialLv45) {
      player.level = 45;
      player.expToNext = expRequiredForLevel(45);
      player.statPoints = 220;
      player.gold = 50000;
      addItemToInventory(player, 'stone_upgrade', 27, 0);
      addItemToInventory(player, 'amber_insurance', 15, 0);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }
    session.player = player;
    cachedBossStatuses = buildBossStatuses(now);

    const mapPlayers = getPlayersOnMap(player.mapId).map(toPublicPlayer);
    sendTo(ws, {
      type: 'welcome',
      snapshot: {
        mapId: player.mapId,
        serverTime: now,
        self: player,
        players: mapPlayers,
        monsters: monstersByMap[player.mapId],
        loot: lootByMap[player.mapId],
        onlineCount: Array.from(sessions.values()).filter((s) => s.player).length,
        bossStatuses: cachedBossStatuses,
      },
    });
    broadcastChat({
      id: nextUid('chat'),
      channel: 'system',
      sender: 'ระบบ',
      text: `${player.name} (${CLASSES[player.classId].name} · เผ่า${player.race === 'human' ? 'มนุษย์' : 'อสุรา'}) เข้าสู่โลกอสุรินทร์แล้ว`,
      timestamp: now,
    });
    return;
  }

  const player = session.player;
  if (!player) return;

  if (msg.type === 'respawn') {
    const town = MAPS.town;
    player.mapId = 'town';
    player.x = town.spawnX;
    player.y = town.spawnY;
    refreshPlayerVitals(player);
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    sendTo(ws, {
      type: 'notice',
      text: 'ฟื้นคืนชีพที่ปราสาทเซาท์เทิร์นฟอร์ทแล้ว',
      tone: 'info',
    });
    return;
  }

  if (player.hp <= 0) return;

  switch (msg.type) {
    case 'move': {
      const resolved = resolveMapPosition(player.mapId, msg.x, msg.y, 18);
      // Anti-teleport sanity check
      const dist = Math.hypot(resolved.x - player.x, resolved.y - player.y);
      if (dist < 140) {
        player.x = resolved.x;
        player.y = resolved.y;
      }
      player.dirX = msg.dirX;
      player.dirY = msg.dirY;
      player.isMoving = msg.isMoving;
      break;
    }

    case 'attack': {
      const cls = CLASSES[player.classId];
      const derived = calculateDerivedStats(
        player.baseStats,
        player.level,
        player.equipped,
        player.classId,
        player.buffUntil > now,
        player.collectedSpirits,
        player.race,
        player.fashion,
      );
      if (now - player.lastAttackAt < derived.attackCooldownMs) return;
      player.lastAttackAt = now;
      session.lastSwingAt = now;
      player.dirX = msg.dirX;
      player.dirY = msg.dirY;

      const mobs = monstersByMap[player.mapId];
      let target: MonsterEntity | undefined;
      if (msg.targetMonsterUid) {
        target = mobs.find((m) => m.uid === msg.targetMonsterUid && m.alive);
      }
      if (!target) {
        let bestDist = cls.attackRange + 30;
        for (const m of mobs) {
          if (!m.alive) continue;
          const mDef = MONSTERS[m.monsterId];
          const d = Math.hypot(m.x - player.x, m.y - player.y) - (mDef?.radius ?? 20);
          if (d <= bestDist) {
            bestDist = d;
            target = m;
          }
        }
      }

      if (!target) {
        addEffect(player.mapId, {
          kind: cls.isMagicBasic || cls.attackRange >= 180 ? 'projectile' : 'slash',
          x: player.x + msg.dirX * 36,
          y: player.y + msg.dirY * 36,
          targetX: player.x + msg.dirX * 80,
          targetY: player.y + msg.dirY * 80,
          color: cls.accentColor,
        });
        return;
      }

      const mDef = MONSTERS[target.monsterId];
      const dist = Math.hypot(target.x - player.x, target.y - player.y) - (mDef?.radius ?? 20);
      if (dist > cls.attackRange + 28) return;

      if (cls.isMagicBasic || cls.attackRange >= 180) {
        addEffect(player.mapId, {
          kind: 'projectile',
          x: player.x,
          y: player.y - 10,
          targetX: target.x,
          targetY: target.y - 10,
          color: cls.accentColor,
        });
      } else {
        addEffect(player.mapId, {
          kind: 'slash',
          x: target.x,
          y: target.y,
          color: cls.accentColor,
        });
      }

      const res = calculateDamage({
        atkPower: cls.isMagicBasic ? derived.matk : derived.atk,
        targetDef: mDef.def,
        attackerHit: derived.hit,
        targetFlee: mDef.flee,
        critChance: derived.critChance,
        critMultiplier: derived.critMultiplier,
        skillMultiplier: 1,
        isMagic: cls.isMagicBasic,
        attackerElement: player.activeElement ?? 'ปกติ',
        targetElement: mDef.element,
      });

      if (res.isMiss) {
        addFloatingText(player.mapId, { x: target.x, y: target.y - 26, text: 'MISS', tone: 'miss' });
      } else {
        target.hp = Math.max(0, target.hp - res.damage);
        target.lastHitAt = now;
        target.targetPlayerId = player.id;
        const weakTag = res.elementRelation === 'weak' ? ' แพ้ธาตุ!' : '';
        addFloatingText(player.mapId, {
          x: target.x + (Math.random() - 0.5) * 14,
          y: target.y - 28,
          text: `${res.damage}${res.isCrit ? '!' : ''}${weakTag}`,
          tone: res.isCrit ? 'crit' : cls.isMagicBasic ? 'magic' : 'normal',
        });
        if (target.hp <= 0) {
          handleMonsterDeath(target, player, now);
        }
      }
      break;
    }

    case 'skill': {
      const cls = CLASSES[player.classId];
      const skill = cls.skills.find((s) => s.id === msg.skillId);
      if (!skill) return;

      const readyAt = player.skillCooldowns[skill.id] ?? 0;
      if (now < readyAt) return;
      if (player.mp < skill.mpCost) {
        sendTo(ws, { type: 'notice', text: 'MP ไม่เพียงพอสำหรับใช้สกิลนี้', tone: 'warning' });
        return;
      }

      player.mp -= skill.mpCost;
      player.skillCooldowns[skill.id] = now + skill.cooldownMs;
      session.lastSwingAt = now;

      const derived = calculateDerivedStats(
        player.baseStats,
        player.level,
        player.equipped,
        player.classId,
        player.buffUntil > now,
        player.collectedSpirits,
        player.race,
        player.fashion,
      );

      if (skill.kind === 'buff') {
        player.buffUntil = now + 15000;
        const healAmt = Math.round(derived.maxHp * Math.max(0.18, skill.multiplier));
        player.hp = Math.min(derived.maxHp, player.hp + healAmt);
        refreshPlayerVitals(player);
        addEffect(player.mapId, { kind: 'buff', x: player.x, y: player.y, radius: 74, color: skill.color });
        addFloatingText(player.mapId, { x: player.x, y: player.y - 34, text: `${skill.name}!`, tone: 'heal' });
        return;
      }

      if (skill.kind === 'heal') {
        const healAmt = Math.round((derived.matk * 1.35 + player.level * 12) * skill.multiplier);
        const mapPeers = getPlayersOnMap(player.mapId);
        for (const peer of mapPeers) {
          if (!peer.player || peer.player.hp <= 0) continue;
          if (Math.hypot(peer.player.x - player.x, peer.player.y - player.y) <= skill.aoeRadius) {
            peer.player.hp = Math.min(peer.player.maxHp, peer.player.hp + healAmt);
            addFloatingText(player.mapId, {
              x: peer.player.x,
              y: peer.player.y - 34,
              text: `+${healAmt}`,
              tone: 'heal',
            });
          }
        }
        addEffect(player.mapId, {
          kind: 'heal',
          x: player.x,
          y: player.y,
          radius: skill.aoeRadius,
          color: skill.color,
        });
        return;
      }

      if (skill.kind === 'dash') {
        const dx = msg.targetX - player.x;
        const dy = msg.targetY - player.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = player.x + (dx / len) * skill.range;
        const ny = player.y + (dy / len) * skill.range;
        const resolved = resolveMapPosition(player.mapId, nx, ny, 18);
        addEffect(player.mapId, {
          kind: 'dash',
          x: player.x,
          y: player.y,
          targetX: resolved.x,
          targetY: resolved.y,
          color: skill.color,
        });
        player.x = resolved.x;
        player.y = resolved.y;
        player.buffUntil = now + 8000;
        // Dash strike also hits nearby enemy at destination if Assassin/Champion
        for (const mob of monstersByMap[player.mapId]) {
          if (!mob.alive) continue;
          const mDef = MONSTERS[mob.monsterId];
          if (Math.hypot(mob.x - resolved.x, mob.y - resolved.y) <= 75 + (mDef?.radius ?? 20)) {
            const res = calculateDamage({
              atkPower: derived.atk,
              targetDef: mDef.def,
              attackerHit: derived.hit + 20,
              targetFlee: mDef.flee,
              critChance: derived.critChance + 0.1,
              critMultiplier: derived.critMultiplier,
              skillMultiplier: skill.multiplier,
              isMagic: false,
              attackerElement: inferSkillElement(skill.name, player.activeElement ?? 'ปกติ'),
              targetElement: mDef.element,
            });
            if (!res.isMiss) {
              mob.hp = Math.max(0, mob.hp - res.damage);
              mob.lastHitAt = now;
              mob.targetPlayerId = player.id;
              const weakTag = res.elementRelation === 'weak' ? ' แพ้ธาตุ!' : '';
              addFloatingText(player.mapId, {
                x: mob.x,
                y: mob.y - 30,
                text: `${res.damage}${res.isCrit ? '!' : ''}${weakTag}`,
                tone: res.isCrit ? 'crit' : 'normal',
              });
              if (mob.hp <= 0) handleMonsterDeath(mob, player, now);
            }
          }
        }
        return;
      }

      // Damage skill (single or AoE)
      let castX = msg.targetX;
      let castY = msg.targetY;
      const distToTarget = Math.hypot(castX - player.x, castY - player.y);
      if (distToTarget > skill.range) {
        const ratio = skill.range / distToTarget;
        castX = player.x + (castX - player.x) * ratio;
        castY = player.y + (castY - player.y) * ratio;
      }

      // Centered AoE for close-range AoE skills
      if (!skill.isMagic && skill.range <= 165 && skill.aoeRadius >= 110) {
        castX = player.x;
        castY = player.y;
      }

      const fxKind = skill.isSpiritSkill
        ? 'holy_nova'
        : skill.isMagic
          ? 'firestorm'
          : cls.attackRange >= 180
            ? 'arrow_rain'
            : 'slash';

      addEffect(player.mapId, {
        kind: fxKind,
        x: castX,
        y: castY,
        radius: Math.max(65, skill.aoeRadius),
        color: skill.color,
      });

      const skillElement = inferSkillElement(skill.name, player.activeElement ?? 'ปกติ');
      const mobs = monstersByMap[player.mapId];
      for (const mob of mobs) {
        if (!mob.alive) continue;
        const mDef = MONSTERS[mob.monsterId];
        const d = Math.hypot(mob.x - castX, mob.y - castY) - (mDef?.radius ?? 20);
        if (d <= Math.max(50, skill.aoeRadius)) {
          const res = calculateDamage({
            atkPower: skill.isMagic ? derived.matk : derived.atk,
            targetDef: mDef.def,
            attackerHit: derived.hit + 15,
            targetFlee: mDef.flee,
            critChance: derived.critChance + (cls.attackRange >= 200 ? 0.1 : 0.04),
            critMultiplier: derived.critMultiplier,
            skillMultiplier: skill.multiplier,
            isMagic: skill.isMagic,
            attackerElement: skillElement,
            targetElement: mDef.element,
          });
          if (res.isMiss) {
            addFloatingText(player.mapId, { x: mob.x, y: mob.y - 26, text: 'MISS', tone: 'miss' });
          } else {
            mob.hp = Math.max(0, mob.hp - res.damage);
            mob.lastHitAt = now;
            mob.targetPlayerId = player.id;
            const weakTag = res.elementRelation === 'weak' ? ' แพ้ธาตุ!' : '';
            addFloatingText(player.mapId, {
              x: mob.x + (Math.random() - 0.5) * 16,
              y: mob.y - 30,
              text: `${res.damage}${res.isCrit ? '!' : ''}${weakTag}`,
              tone: res.isCrit ? 'crit' : skill.isMagic ? 'magic' : 'normal',
            });
            if (mob.hp <= 0) {
              handleMonsterDeath(mob, player, now);
            }
          }
        }
      }
      break;
    }

    case 'pickup': {
      const drops = lootByMap[player.mapId];
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        const drop = drops[i];
        if (msg.lootUid && drop.uid !== msg.lootUid) continue;
        if (Math.hypot(drop.x - player.x, drop.y - player.y) <= 75) {
          if (drop.gold > 0) {
            player.gold += drop.gold;
            addFloatingText(player.mapId, {
              x: player.x,
              y: player.y - 36,
              text: `+${drop.gold} G`,
              tone: 'gold',
            });
            drops.splice(i, 1);
          } else if (drop.itemId) {
            const added = addItemToInventory(player, drop.itemId, 1, drop.plusLevel ?? 0);
            if (added) {
              const itemName = ITEMS[drop.itemId]?.name ?? drop.itemId;
              addFloatingText(player.mapId, {
                x: player.x,
                y: player.y - 36,
                text: `ได้ ${itemName}`,
                tone: 'gold',
              });
              drops.splice(i, 1);
            } else {
              sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว!', tone: 'warning' });
            }
          }
        }
      }
      break;
    }

    case 'allocate_stat': {
      if (player.statPoints <= 0) return;
      if (!['str', 'agi', 'vit', 'int', 'dex', 'luk'].includes(msg.stat)) return;
      player.baseStats[msg.stat] = (player.baseStats[msg.stat] ?? 5) + 1;
      player.statPoints -= 1;
      refreshPlayerVitals(player);
      break;
    }

    case 'use_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = ITEMS[invItem.itemId];
      if (!def) return;

      if (def.category === 'scroll' && def.id === 'scroll_town') {
        const town = MAPS.town;
        player.mapId = 'town';
        player.x = town.spawnX;
        player.y = town.spawnY;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        sendTo(ws, { type: 'notice', text: 'ใช้วาร์ปกลับปราสาทเซาท์เทิร์นฟอร์ทแล้ว', tone: 'success' });
        return;
      }

      if (def.category === 'consumable') {
        if (def.hpRestore) {
          player.hp = Math.min(player.maxHp, player.hp + def.hpRestore);
          addFloatingText(player.mapId, {
            x: player.x,
            y: player.y - 34,
            text: `+${def.hpRestore} HP`,
            tone: 'heal',
          });
        }
        if (def.mpRestore) {
          player.mp = Math.min(player.maxMp, player.mp + def.mpRestore);
          addFloatingText(player.mapId, {
            x: player.x,
            y: player.y - 34,
            text: `+${def.mpRestore} MP`,
            tone: 'magic',
          });
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
      }
      break;
    }

    case 'equip_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = ITEMS[invItem.itemId];
      if (!def || !def.equipSlot) return;

      if (def.equipSlot && !canEquipItemForJob(def, player.classId)) {
        sendTo(ws, {
          type: 'notice',
          text: `อาชีพ ${CLASSES[player.classId].name} ไม่สามารถสวมใส่ ${def.name} ได้`,
          tone: 'warning',
        });
        return;
      }

      const slot: EquipSlot = def.equipSlot;
      const prev = player.equipped[slot];
      player.equipped[slot] = { ...invItem, quantity: 1 };
      player.inventory.splice(idx, 1);
      if (prev) {
        player.inventory.push(prev);
      }
      refreshPlayerVitals(player);
      sendTo(ws, { type: 'notice', text: `สวมใส่ ${def.name} แล้ว`, tone: 'success' });
      break;
    }

    case 'buy_item': {
      const def = ITEMS[msg.itemId];
      if (!def) return;
      if (player.gold < def.buyPrice) {
        sendTo(ws, { type: 'notice', text: 'เหรียญทองไม่เพียงพอ', tone: 'warning' });
        return;
      }
      const added = addItemToInventory(player, def.id, 1, 0);
      if (!added) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว', tone: 'warning' });
        return;
      }
      player.gold -= def.buyPrice;
      sendTo(ws, { type: 'notice', text: `ซื้อ ${def.name} สำเร็จ (-${def.buyPrice} G)`, tone: 'success' });
      break;
    }

    case 'sell_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = ITEMS[invItem.itemId];
      if (!def) return;

      player.gold += def.sellPrice;
      invItem.quantity -= 1;
      if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
      sendTo(ws, { type: 'notice', text: `ขาย ${def.name} ได้รับ +${def.sellPrice} G`, tone: 'success' });
      break;
    }

    case 'upgrade_equip': {
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }
      if (targetItem.plusLevel >= 16) {
        sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ตีบวกถึงระดับสูงสุด (+16 เทพ) แล้ว', tone: 'info' });
        return;
      }
      const cost = getDebiumUpgradeCost(targetItem.plusLevel);
      const totalStones = player.inventory.reduce(
        (sum, it) => (it.itemId === 'stone_upgrade' ? sum + it.quantity : sum),
        0,
      );
      if (totalStones < cost.stones) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ ดีเบียมสีแดง ${cost.stones} ก้อน (มี ${totalStones} ก้อน)`,
          tone: 'warning',
        });
        return;
      }
      if (player.gold < cost.gold) {
        sendTo(ws, { type: 'notice', text: `ต้องใช้ทอง ${cost.gold} G สำหรับการตีบวก`, tone: 'warning' });
        return;
      }

      const amberNeeded = msg.useAmber ? getDebiumAmberCount(targetItem.plusLevel) : 0;
      const totalAmbers = player.inventory.reduce(
        (sum, it) => (it.itemId === 'amber_insurance' ? sum + it.quantity : sum),
        0,
      );
      if (amberNeeded > 0 && totalAmbers < amberNeeded) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้อำพันลึกลับ ${amberNeeded} ก้อน สำหรับประกันดีเบียม (มี ${totalAmbers} ก้อน)`,
          tone: 'warning',
        });
        return;
      }

      player.gold -= cost.gold;
      let stonesToDeduct = cost.stones;
      for (let i = player.inventory.length - 1; i >= 0 && stonesToDeduct > 0; i -= 1) {
        const it = player.inventory[i];
        if (it.itemId !== 'stone_upgrade') continue;
        const take = Math.min(stonesToDeduct, it.quantity);
        it.quantity -= take;
        stonesToDeduct -= take;
        if (it.quantity <= 0) player.inventory.splice(i, 1);
      }

      const useAmberFlag = Boolean(msg.useAmber && amberNeeded > 0);
      if (useAmberFlag) {
        let amberToDeduct = amberNeeded;
        for (let i = player.inventory.length - 1; i >= 0 && amberToDeduct > 0; i -= 1) {
          const it = player.inventory[i];
          if (it.itemId !== 'amber_insurance') continue;
          const take = Math.min(amberToDeduct, it.quantity);
          it.quantity -= take;
          amberToDeduct -= take;
          if (it.quantity <= 0) player.inventory.splice(i, 1);
        }
      }

      const res = attemptUpgrade(targetItem.plusLevel, Math.random, useAmberFlag);
      targetItem.plusLevel = res.newPlus;
      refreshPlayerVitals(player);

      const itemName = ITEMS[targetItem.itemId]?.name ?? 'อุปกรณ์';
      const rankLabel = res.newPlus > 0 ? ` (${getDebiumRankName(res.newPlus)})` : '';
      const resultMsg = res.success
        ? `ตีบวกสำเร็จ! ${itemName} เลื่อนเป็น +${res.newPlus}${rankLabel}`
        : useAmberFlag
          ? `ตีบวกล้มเหลว! อำพันลึกลับช่วยปกป้อง ${itemName} คงอยู่ที่ +${res.newPlus}${rankLabel}`
          : `ตีบวกล้มเหลว! ${itemName} ลดระดับเป็น +${res.newPlus}${rankLabel}`;

      sendTo(ws, {
        type: 'upgrade_result',
        success: res.success,
        slot: msg.slot,
        newPlus: res.newPlus,
        message: resultMsg,
      });
      break;
    }

    case 'quest_accept': {
      const qDef = QUESTS.find((q) => q.id === msg.questId);
      if (!qDef) return;
      if (player.level < qDef.minLevel) {
        sendTo(ws, { type: 'notice', text: `ต้องมีเลเวลอย่างน้อย Lv.${qDef.minLevel}`, tone: 'warning' });
        return;
      }
      const exists = player.quests.find((q) => q.questId === qDef.id);
      if (exists) return;
      player.quests.push({ questId: qDef.id, kills: 0, status: 'active' });
      sendTo(ws, { type: 'notice', text: `รับภารกิจ "${qDef.title}" แล้ว`, tone: 'success' });
      break;
    }

    case 'quest_claim': {
      const qp = player.quests.find((q) => q.questId === msg.questId && q.status === 'completed');
      const qDef = QUESTS.find((q) => q.id === msg.questId);
      if (!qp || !qDef) return;

      qp.status = 'claimed';
      player.gold += qDef.rewardGold;
      const lvlRes = applyExpAndLevelUp(player, qDef.rewardExp);
      if (qDef.rewardItemId) {
        addItemToInventory(player, qDef.rewardItemId, 1, 0);
      }
      if (lvlRes.leveledUp) {
        addEffect(player.mapId, {
          kind: 'level_up',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#fbbf24',
        });
      }
      sendTo(ws, {
        type: 'notice',
        text: `ส่งเควสสำเร็จ! ได้รับ ${qDef.rewardExp} EXP และ ${qDef.rewardGold} G`,
        tone: 'success',
      });
      break;
    }

    case 'heal_fountain': {
      if (player.mapId !== 'town') return;
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect('town', { kind: 'heal', x: player.x, y: player.y, radius: 75, color: '#60a5fa' });
      sendTo(ws, { type: 'notice', text: 'ฟื้นฟู HP และ MP เต็มเปี่ยมแล้ว!', tone: 'success' });
      break;
    }

    case 'portal_enter': {
      const currentMap = MAPS[player.mapId];
      const portal = currentMap.portals.find((p) => p.id === msg.portalId);
      if (!portal) return;
      if (Math.hypot(player.x - portal.x, player.y - portal.y) > portal.radius + 70) return;

      player.mapId = portal.targetMap;
      const pos = resolveMapPosition(portal.targetMap, portal.targetX, portal.targetY, 18);
      player.x = pos.x;
      player.y = pos.y;
      player.isMoving = false;
      sendTo(ws, { type: 'notice', text: `เดินทางเข้าสู่ ${MAPS[portal.targetMap].name}`, tone: 'info' });
      break;
    }

    case 'warp_map': {
      const targetMapDef = MAPS[msg.mapId];
      if (!targetMapDef) return;
      player.mapId = msg.mapId;
      const pos = resolveMapPosition(msg.mapId, targetMapDef.spawnX, targetMapDef.spawnY, 18);
      player.x = pos.x;
      player.y = pos.y;
      player.isMoving = false;
      sendTo(ws, { type: 'notice', text: `วาร์ปเข้าสู่ ${targetMapDef.name} แล้ว`, tone: 'success' });
      break;
    }

    case 'set_element': {
      if (!ELEMENT_OPTIONS.includes(msg.element)) return;
      player.activeElement = msg.element;
      sendTo(ws, { type: 'notice', text: `เคลือบธาตุอาวุธเป็น "${msg.element}" แล้ว`, tone: 'info' });
      break;
    }

    case 'advance_job': {
      const check = canAdvanceJob(player, msg.targetJobId);
      if (!check.ok) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถเปลี่ยนอาชีพได้', tone: 'warning' });
        return;
      }
      const nextJob = JOBS[msg.targetJobId];
      const wasUnlocked = player.unlockedJobs.includes(msg.targetJobId);
      player.classId = msg.targetJobId;
      if (!wasUnlocked) {
        player.unlockedJobs.push(msg.targetJobId);
        // Grant the job's recommended weapon into inventory if not already held
        if (nextJob.starterWeaponId && ITEMS[nextJob.starterWeaponId]) {
          const alreadyHas =
            player.equipped.weapon?.itemId === nextJob.starterWeaponId ||
            player.inventory.some((it) => it.itemId === nextJob.starterWeaponId);
          if (!alreadyHas) {
            addItemToInventory(player, nextJob.starterWeaponId, 1, 0);
          }
        }
      }
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'level_up', x: player.x, y: player.y, radius: 85, color: nextJob.accentColor });
      sendTo(ws, {
        type: 'notice',
        text: `เปลี่ยนอาชีพเป็น ${nextJob.name} (${nextJob.tier}) สำเร็จ!`,
        tone: 'success',
      });
      broadcastChat({
        id: nextUid('chat'),
        channel: 'system',
        sender: 'ระบบ',
        text: `${player.name} เปลี่ยนอาชีพเป็น ${nextJob.name} (${nextJob.tier})!`,
        timestamp: now,
      });
      break;
    }

    case 'draw_spirit': {
      const check = canDrawSpirit(player, msg.jobId);
      if (!check.ok) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถดึงดวงจิตได้', tone: 'warning' });
        return;
      }
      const job = JOBS[msg.jobId];
      player.collectedSpirits.push(msg.jobId);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'buff', x: player.x, y: player.y, radius: 90, color: '#fde047' });
      sendTo(ws, {
        type: 'notice',
        text: `ดึง ${job.spiritName} สำเร็จ! โบนัสดวงจิตถาวรเพิ่มขึ้นแล้ว`,
        tone: 'success',
      });
      break;
    }

    case 'trial_boost': {
      if (player.level < 45) {
        const levels = 45 - player.level;
        player.level = 45;
        player.exp = 0;
        player.expToNext = expRequiredForLevel(45);
        player.statPoints += levels * 5;
      }
      player.gold = Math.max(player.gold, 50000);
      addItemToInventory(player, 'stone_upgrade', 20, 0);
      addItemToInventory(player, 'amber_insurance', 15, 0);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'level_up', x: player.x, y: player.y, radius: 90, color: '#a855f7' });
      sendTo(ws, {
        type: 'notice',
        text: 'เปิดพลังทดสอบ Lv.45 พร้อมทอง 50,000 G ดีเบียมสีแดง และอำพันลึกลับสำหรับลองทุกสายอาชีพและล่าบอสแล้ว!',
        tone: 'success',
      });
      break;
    }

    case 'equip_fashion': {
      const f = msg.fashion;
      if (f.gender === 'm' || f.gender === 'f') player.fashion.gender = f.gender;
      if (typeof f.hairStyle === 'number' && f.hairStyle >= 0 && f.hairStyle <= 35) {
        player.fashion.hairStyle = Math.floor(f.hairStyle);
      }
      if (typeof f.hairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.hairColor)) {
        player.fashion.hairColor = f.hairColor;
      }
      const tryEquipCat = (cat: 'costume' | 'helmet' | 'mask' | 'wing' | 'mount' | 'aura', val: number | string | null | undefined) => {
        if (val === undefined) return;
        if (val === null) {
          if (cat === 'costume') player.fashion.costumeId = null;
          else if (cat === 'helmet') player.fashion.helmetId = null;
          else if (cat === 'mask') player.fashion.maskId = null;
          else if (cat === 'wing') player.fashion.wingId = null;
          else if (cat === 'mount') player.fashion.mountId = null;
          else if (cat === 'aura') player.fashion.auraId = null;
          return;
        }
        const def = getFashionItem(cat, val);
        if (!def) return;
        const key = `${cat}:${def.id}`;
        if (def.price > 0 && !player.ownedFashionKeys.includes(key)) {
          sendTo(ws, { type: 'notice', text: `ต้องปลดล็อก ${def.name} ก่อนสวมใส่`, tone: 'warning' });
          return;
        }
        if (cat === 'costume') player.fashion.costumeId = Number(def.id);
        else if (cat === 'helmet') player.fashion.helmetId = Number(def.id);
        else if (cat === 'mask') player.fashion.maskId = Number(def.id);
        else if (cat === 'wing') player.fashion.wingId = Number(def.id);
        else if (cat === 'mount') player.fashion.mountId = Number(def.id);
        else if (cat === 'aura') player.fashion.auraId = String(def.id);
      };
      tryEquipCat('costume', f.costumeId);
      tryEquipCat('helmet', f.helmetId);
      tryEquipCat('mask', f.maskId);
      tryEquipCat('wing', f.wingId);
      tryEquipCat('mount', f.mountId);
      tryEquipCat('aura', f.auraId);
      refreshPlayerVitals(player);
      break;
    }

    case 'buy_fashion': {
      const def = getFashionItem(msg.category, msg.itemId);
      if (!def) return;
      const key = `${msg.category}:${def.id}`;
      if (!player.ownedFashionKeys.includes(key)) {
        if (player.gold < def.price) {
          sendTo(ws, { type: 'notice', text: `ทองไม่พอสำหรับซื้อ ${def.name} (${def.price} G)`, tone: 'warning' });
          return;
        }
        player.gold -= def.price;
        player.ownedFashionKeys.push(key);
      }
      if (msg.equipNow !== false) {
        if (msg.category === 'costume') player.fashion.costumeId = Number(def.id);
        else if (msg.category === 'helmet') player.fashion.helmetId = Number(def.id);
        else if (msg.category === 'mask') player.fashion.maskId = Number(def.id);
        else if (msg.category === 'wing') player.fashion.wingId = Number(def.id);
        else if (msg.category === 'mount') player.fashion.mountId = Number(def.id);
        else if (msg.category === 'aura') player.fashion.auraId = String(def.id);
        refreshPlayerVitals(player);
      }
      sendTo(ws, {
        type: 'notice',
        text: def.price > 0 ? `ซื้อและสวมใส่ ${def.name} สำเร็จ!` : `สวมใส่ ${def.name} แล้ว`,
        tone: 'success',
      });
      break;
    }

    case 'chat': {
      const clean = msg.text.trim().slice(0, 140);
      if (!clean) return;
      const chatMsg: ChatMessage = {
        id: nextUid('chat'),
        channel: msg.channel,
        sender: `${player.name} (Lv.${player.level})`,
        text: clean,
        timestamp: now,
      };
      broadcastChat(chatMsg, msg.channel === 'map' ? player.mapId : undefined);
      break;
    }
  }
}

// Authoritative 20Hz World Simulation Loop
let tickCount = 0;
setInterval(() => {
  const now = Date.now();
  tickCount += 1;
  const dt = 0.05; // 50ms

  // Passive HP/MP regen once per second (every 20 ticks)
  if (tickCount % 20 === 0) {
    for (const s of sessions.values()) {
      const p = s.player;
      if (!p || p.hp <= 0) continue;
      const inTown = p.mapId === 'town';
      const hpRegen = inTown ? Math.max(6, Math.round(p.maxHp * 0.04)) : Math.max(2, Math.round(p.maxHp * 0.01));
      const mpRegen = inTown ? Math.max(5, Math.round(p.maxMp * 0.05)) : Math.max(2, Math.round(p.maxMp * 0.02));
      p.hp = Math.min(p.maxHp, p.hp + hpRegen);
      p.mp = Math.min(p.maxMp, p.mp + mpRegen);
    }
  }

  if (tickCount % 10 === 0) {
    cachedBossStatuses = buildBossStatuses(now);
  }

  // Update Monsters & Loot per Map
  for (const mapId of Object.keys(MAPS) as MapId[]) {
    const mapPlayers = getPlayersOnMap(mapId);
    const mobs = monstersByMap[mapId];

    // Expire old loot after 90s
    const drops = lootByMap[mapId];
    for (let i = drops.length - 1; i >= 0; i -= 1) {
      if (now - drops[i].createdAt > 90000) drops.splice(i, 1);
    }

    // Attack token pool: max 4 simultaneous active windups on non-bosses
    let activeWindups = mobs.filter((m) => m.alive && m.aiState === 'windup' && !MONSTERS[m.monsterId]?.isBoss).length;

    for (const mob of mobs) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef) continue;

      if (!mob.alive) {
        if (now >= mob.respawnAt) {
          mob.alive = true;
          mob.hp = mDef.maxHp;
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.aiState = 'idle';
          mob.targetPlayerId = null;
          if (mDef.isBoss && mDef.rank === 'บอส') {
            broadcastChat({
              id: nextUid('chat'),
              channel: 'world',
              sender: 'BOSS ALERT',
              text: `[WORLD BOSS] ${mDef.name} (Lv.${mDef.level}) ปรากฏตัวอีกครั้ง ณ ${MAPS[mapId].name}!`,
              timestamp: now,
            });
          }
        }
        continue;
      }

      // Find nearest alive target
      let targetSession: ClientSession | undefined;
      let bestDist = mDef.aggroRange;
      for (const s of mapPlayers) {
        if (!s.player || s.player.hp <= 0) continue;
        const d = Math.hypot(s.player.x - mob.x, s.player.y - mob.y);
        if (s.player.id === mob.targetPlayerId && d < mDef.aggroRange * 1.45) {
          targetSession = s;
          bestDist = d;
          break;
        }
        if (d < bestDist) {
          bestDist = d;
          targetSession = s;
        }
      }

      if (!targetSession || !targetSession.player) {
        mob.targetPlayerId = null;
        mob.aiState = 'idle';
        // Gently return near home
        const homeDist = Math.hypot(mob.homeX - mob.x, mob.homeY - mob.y);
        if (homeDist > 25) {
          const speed = mDef.moveSpeed * 0.55 * dt;
          const nx = mob.x + ((mob.homeX - mob.x) / homeDist) * speed;
          const ny = mob.y + ((mob.homeY - mob.y) / homeDist) * speed;
          const resolved = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resolved.x;
          mob.y = resolved.y;
        }
        continue;
      }

      const target = targetSession.player;
      mob.targetPlayerId = target.id;
      const dx = target.x - mob.x;
      const dy = target.y - mob.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (mob.aiState === 'windup') {
        if (now >= mob.windupUntil) {
          // Execute telegraphed attack!
          if (mob.windupKind === 'charge') {
            const cDx = mob.windupX - mob.x;
            const cDy = mob.windupY - mob.y;
            const cDist = Math.hypot(cDx, cDy) || 1;
            const dashDist = Math.min(200, cDist + 35);
            const resPos = resolveMapPosition(
              mapId,
              mob.x + (cDx / cDist) * dashDist,
              mob.y + (cDy / cDist) * dashDist,
              mDef.radius,
            );
            mob.x = resPos.x;
            mob.y = resPos.y;
            addEffect(mapId, { kind: 'dash', x: mob.x, y: mob.y, targetX: resPos.x, targetY: resPos.y, color: '#ef4444' });

            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (Math.hypot(ps.player.x - mob.x, ps.player.y - mob.y) <= mDef.radius + 38) {
                applyMonsterHit(mob, mDef, ps.player, 1.35, mapId, now);
              }
            }
          } else if (mob.windupKind === 'aoe') {
            addEffect(mapId, { kind: 'boss_slam', x: mob.windupX, y: mob.windupY, radius: 165, color: '#ef4444' });
            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (Math.hypot(ps.player.x - mob.windupX, ps.player.y - mob.windupY) <= 165) {
                applyMonsterHit(mob, mDef, ps.player, 1.5, mapId, now);
              }
            }
          } else if (mob.windupKind === 'orb') {
            addEffect(mapId, {
              kind: 'projectile',
              x: mob.x,
              y: mob.y - 10,
              targetX: target.x,
              targetY: target.y - 10,
              color: '#c084fc',
            });
            if (dist <= mDef.attackRange + 55) {
              applyMonsterHit(mob, mDef, target, 1.05, mapId, now);
            }
          } else {
            // Melee hit
            if (dist <= mDef.attackRange + 28) {
              applyMonsterHit(mob, mDef, target, 1.0, mapId, now);
            }
          }
          mob.aiState = 'recover';
          mob.windupUntil = now + mDef.attackCooldownMs;
        }
        continue;
      }

      if (mob.aiState === 'recover') {
        if (now >= mob.windupUntil) {
          mob.aiState = 'chase';
        }
        continue;
      }

      // Movement & Attack Initiation by MonsterBehavior
      if (mDef.behavior === 'kiter') {
        if (dist < 120) {
          // Back away
          const nx = mob.x - (dx / dist) * mDef.moveSpeed * dt;
          const ny = mob.y - (dy / dist) * mDef.moveSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resPos.x;
          mob.y = resPos.y;
        } else if (dist > mDef.attackRange - 20) {
          const nx = mob.x + (dx / dist) * mDef.moveSpeed * dt;
          const ny = mob.y + (dy / dist) * mDef.moveSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
        if (dist <= mDef.attackRange && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'orb';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 520;
          activeWindups += 1;
        }
      } else if (mDef.behavior === 'charger') {
        if (dist <= mDef.attackRange && dist > 60 && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'charge';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 680;
          activeWindups += 1;
        } else if (dist <= 60 && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'melee';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 350;
          activeWindups += 1;
        } else {
          const nx = mob.x + (dx / dist) * mDef.moveSpeed * dt;
          const ny = mob.y + (dy / dist) * mDef.moveSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
      } else if (mDef.behavior === 'boss') {
        if (dist <= 135) {
          mob.aiState = 'windup';
          mob.windupKind = Math.random() < 0.62 ? 'aoe' : 'melee';
          mob.windupX = mob.windupKind === 'aoe' ? mob.x : target.x;
          mob.windupY = mob.windupKind === 'aoe' ? mob.y : target.y;
          mob.windupUntil = now + (mob.windupKind === 'aoe' ? 780 : 420);
        } else {
          const nx = mob.x + (dx / dist) * mDef.moveSpeed * dt;
          const ny = mob.y + (dy / dist) * mDef.moveSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
      } else {
        // patrol or flanker
        const flankAngle = mDef.behavior === 'flanker' ? 0.45 : 0;
        const dirX = (dx * Math.cos(flankAngle) - dy * Math.sin(flankAngle)) / dist;
        const dirY = (dx * Math.sin(flankAngle) + dy * Math.cos(flankAngle)) / dist;
        if (dist > mDef.attackRange) {
          const nx = mob.x + dirX * mDef.moveSpeed * dt;
          const ny = mob.y + dirY * mDef.moveSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius);
          mob.x = resPos.x;
          mob.y = resPos.y;
        } else if (activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'melee';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 320;
          activeWindups += 1;
        }
      }
    }

    // Broadcast snapshots & effects to players on this map
    if (mapPlayers.length > 0) {
      const publicPlayers = mapPlayers.map(toPublicPlayer);
      const onlineCount = Array.from(sessions.values()).filter((s) => s.player).length;
      const fx = pendingEffects[mapId].splice(0, pendingEffects[mapId].length);
      const tx = pendingTexts[mapId].splice(0, pendingTexts[mapId].length);

      for (const s of mapPlayers) {
        sendTo(s.ws, {
          type: 'state',
          snapshot: {
            mapId,
            serverTime: now,
            self: s.player!,
            players: publicPlayers,
            monsters: mobs,
            loot: drops,
            onlineCount,
            bossStatuses: cachedBossStatuses,
          },
        });
        if (fx.length > 0 || tx.length > 0) {
          sendTo(s.ws, { type: 'effects', effects: fx, texts: tx });
        }
      }
    } else {
      pendingEffects[mapId].length = 0;
      pendingTexts[mapId].length = 0;
    }
  }
}, 50);

function applyMonsterHit(
  mob: MonsterEntity,
  mDef: (typeof MONSTERS)[string],
  player: PlayerState,
  mult: number,
  mapId: MapId,
  now: number,
) {
  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    player.buffUntil > now,
    player.collectedSpirits,
    player.race,
    player.fashion,
  );
  const res = calculateDamage({
    atkPower: mDef.atk,
    targetDef: derived.def,
    attackerHit: 85 + mDef.level * 3,
    targetFlee: derived.flee,
    critChance: 0.06,
    skillMultiplier: mult,
    isMagic: mDef.behavior === 'kiter',
  });
  if (res.isMiss) {
    addFloatingText(mapId, { x: player.x, y: player.y - 32, text: 'DODGE', tone: 'miss' });
    return;
  }
  player.hp = Math.max(0, player.hp - res.damage);
  addFloatingText(mapId, {
    x: player.x + (Math.random() - 0.5) * 14,
    y: player.y - 34,
    text: `-${res.damage}`,
    tone: 'player_hurt',
  });
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    sessions.set(ws, { ws, player: null, lastSwingAt: 0 });
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as ClientMessage;
        handleClientMessage(ws, msg);
      } catch {
        // Ignore malformed packets
      }
    });
    ws.on('close', () => {
      sessions.delete(ws);
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      online: Array.from(sessions.values()).filter((s) => s.player).length,
    });
  });

  const wikiMapCache = new Map<
    string,
    {
      slug: string;
      dimensions: string;
      bigImgUrl: string;
      minimapUrl: string;
      pins: Array<{ kind: 'npc' | 'por'; cell: string; ids: string; leftPct: number; topPct: number; label: string }>;
      npcs: Array<{ key: string; name: string; role: string; coord: string; imgUrl: string }>;
      portals: Array<{ targetSlug: string; targetName: string; coord: string }>;
      monsters: Array<{ id: string; name: string; meta: string; imgUrl: string }>;
    }
  >();

  app.get('/api/wiki-map/:slug', async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9_]{1,80}$/i.test(slug)) {
      res.status(400).json({ error: 'Invalid map slug' });
      return;
    }

    const cached = wikiMapCache.get(slug);
    if (cached) {
      res.json(cached);
      return;
    }

    const fallback = {
      slug,
      dimensions: '256 x 256',
      bigImgUrl: `https://asura-wiki.online/assets/img/maps/big_${slug}.png`,
      minimapUrl: `https://asura-wiki.online/assets/img/maps/minimap_${slug}.png`,
      pins: [] as Array<{ kind: 'npc' | 'por'; cell: string; ids: string; leftPct: number; topPct: number; label: string }>,
      npcs: [] as Array<{ key: string; name: string; role: string; coord: string; imgUrl: string }>,
      portals: [] as Array<{ targetSlug: string; targetName: string; coord: string }>,
      monsters: [] as Array<{ id: string; name: string; meta: string; imgUrl: string }>,
    };

    try {
      const response = await fetch(`https://asura-wiki.online/maps/${encodeURIComponent(slug)}`, {
        signal: AbortSignal.timeout(6500),
      });
      if (!response.ok) {
        res.json(fallback);
        return;
      }
      const html = await response.text();

      const dimMatch = html.match(/<header class="md-head"><h1>[^<]*<small>[^<]*·\s*([^<]+)<\/small>/);
      const dimensions = dimMatch ? dimMatch[1].trim() : '256 x 256';

      const pins: typeof fallback.pins = [];
      const pinsBlock = html.match(/id="md-pins">([\s\S]*?)<\/div>\s*<\/div>/);
      if (pinsBlock) {
        for (const pm of pinsBlock[1].matchAll(
          /<button[^>]*data-kind="(npc|por)"[^>]*data-cell="([^"]*)"[^>]*data-ids="([^"]*)"[^>]*style="left:([\d.]+)%;top:([\d.]+)%"[^>]*aria-label="([^"]*)"/g,
        )) {
          pins.push({
            kind: pm[1] as 'npc' | 'por',
            cell: pm[2],
            ids: pm[3],
            leftPct: Number(pm[4]),
            topPct: Number(pm[5]),
            label: pm[6],
          });
        }
      }

      const npcs: typeof fallback.npcs = [];
      const npcSecIdx = html.indexOf('id="md-p-npc"');
      const porSecIdx = html.indexOf('id="md-p-por"');
      const monSecIdx = html.indexOf('id="md-p-mon"');

      if (npcSecIdx >= 0 && porSecIdx > npcSecIdx) {
        const npcHtml = html.slice(npcSecIdx, porSecIdx);
        for (const nm of npcHtml.matchAll(
          /<div class="md-row npc"[^>]*data-key="([^"]*)"[\s\S]*?<img class="npcimg" src="([^"]*)"[\s\S]*?<b>([^<]*)<\/b>(?:<small>([^<]*)<\/small>)?<span class="md-coord">([^<]*)<\/span>/g,
        )) {
          const imgPath = nm[2].startsWith('http') ? nm[2] : `https://asura-wiki.online${nm[2]}`;
          npcs.push({
            key: nm[1],
            name: nm[3].trim(),
            role: (nm[4] || '').trim(),
            coord: nm[5].trim(),
            imgUrl: imgPath,
          });
        }
      }

      const portals: typeof fallback.portals = [];
      if (porSecIdx >= 0 && monSecIdx > porSecIdx) {
        const porHtml = html.slice(porSecIdx, monSecIdx);
        for (const pm of porHtml.matchAll(
          /<div class="md-row" data-kind="por" data-key="([^"]*)"[\s\S]*?<b>([^<]*)<\/b>[\s\S]*?(?:data-cell="([^"]*)")?/g,
        )) {
          portals.push({
            targetSlug: pm[1],
            targetName: pm[2].trim(),
            coord: (pm[3] || '').trim(),
          });
        }
      }

      const monsters: typeof fallback.monsters = [];
      if (monSecIdx >= 0) {
        const monHtml = html.slice(monSecIdx, monSecIdx + 12000);
        for (const mm of monHtml.matchAll(
          /<div class="md-row mon"[^>]*data-key="([^"]*)"[\s\S]*?<img class="monport" src="([^"]*)"[\s\S]*?<b>([^<]*)<\/b><small>([^<]*)<\/small>/g,
        )) {
          const imgPath = mm[2].startsWith('http') ? mm[2] : `https://asura-wiki.online${mm[2]}`;
          monsters.push({
            id: mm[1],
            name: mm[3].trim(),
            meta: mm[4].trim(),
            imgUrl: imgPath,
          });
        }
      }

      const result = {
        slug,
        dimensions,
        bigImgUrl: fallback.bigImgUrl,
        minimapUrl: fallback.minimapUrl,
        pins,
        npcs,
        portals,
        monsters,
      };
      if (wikiMapCache.size >= 300) {
        const firstKey = wikiMapCache.keys().next().value;
        if (firstKey) wikiMapCache.delete(firstKey);
      }
      wikiMapCache.set(slug, result);
      res.json(result);
    } catch {
      res.json(fallback);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Asurin Online server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
