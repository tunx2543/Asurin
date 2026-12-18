import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { CLASSES, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import {
  createDefaultFashion,
  getBasicAttackAsuraEffect,
  getGatherItemsForNode,
  getItemDef,
} from '../shared/rules';
import { drawAsuraEffectOneShot, getLoadedAsuraEffect } from './asuraAuraEngine';
import { drawCharacterSprite } from './characterSprite';
import { getAnimatedGifFrame } from './gifSpriteCache';
import {
  drawAsuraItemOnCanvas,
  getMapBigSpriteImage,
  getNpcSpriteImage,
  getPortalSpritesheetImage,
  getShadowSpriteImage,
  PORTAL_SHEET_META,
} from './itemSpriteCache';
import {
  drawEntityWallOcclusion,
  ensureClientMapCollision,
  getClientMapCollisionAssets,
} from './mapCollisionClient';
import type {
  BuffProfileId,
  CombatEffectEvent,
  DebiumColorId,
  FashionLoadout,
  FloatingTextEvent,
  GatheringNodeEntity,
  LootDrop,
  MapId,
  MonsterEntity,
  PlayerState,
  PublicPlayer,
  QuestProgress,
  RaceId,
  SkillVfxStyle,
} from '../shared/types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ActiveEffect extends CombatEffectEvent {
  durationMs: number;
}

interface ActiveFloatText extends FloatingTextEvent {
  durationMs: number;
}

interface WorldViewport {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const emoteStripCache = new Map<string, HTMLImageElement>();
let emoteCatalogMeta: {
  emotions: Map<number, { frameCount: number; cellW: number; cellH: number }>;
  stickers: Map<number, { frameCount: number; cellW: number; cellH: number }>;
} | null = null;
let emoteCatalogFetching = false;

function ensureEmoteCatalogMeta() {
  if (emoteCatalogMeta || emoteCatalogFetching || typeof fetch === 'undefined') return;
  emoteCatalogFetching = true;
  void fetch('/api/asura-pack/catalog')
    .then((r) => (r.ok ? r.json() : null))
    .then(
      (data: {
        emotions?: Array<{ id: number; frameCount: number; cellW: number; cellH: number }>;
        stickers?: Array<{ id: number; frameCount: number; cellW: number; cellH: number }>;
      } | null) => {
        if (!data) return;
        const emotions = new Map<number, { frameCount: number; cellW: number; cellH: number }>();
        const stickers = new Map<number, { frameCount: number; cellW: number; cellH: number }>();
        for (const e of data.emotions ?? []) emotions.set(e.id, e);
        for (const s of data.stickers ?? []) stickers.set(s.id, s);
        emoteCatalogMeta = { emotions, stickers };
      },
    )
    .catch(() => {
      // ignore catalog load failures
    })
    .finally(() => {
      emoteCatalogFetching = false;
    });
}

function getEmoteStripImage(kind: 'emotion' | 'sticker', id: number): HTMLImageElement {
  ensureEmoteCatalogMeta();
  const key = `${kind}:${id}`;
  const existing = emoteStripCache.get(key);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = `/api/asura-pack/${kind}/${id}.png`;
  emoteStripCache.set(key, img);
  return img;
}

const VFX_STYLE_TO_ASURA_EFFECT: Partial<Record<SkillVfxStyle, string>> = {
  arrow_shot: 'arrow_lock',
  bullet_shot: 'bullet_gun',
  magic_arrow: 'magic_arrow',
  magic_bolt: 'asura_soul_strike',
  rock_throw: 'rock',
  coin_toss: 'coin_hit',
  slash: 'power_strike',
  cross_slash: 'comboblade_one_sky_haven_uite',
  whirlwind: 'round_slash',
  spear_thrust: 'fighter_a_spear_vacuum',
  punch_combo: 'asura_triple_punch',
  dagger_flurry: 'assassin_a_double_dagger',
  axe_cleave: 'axe_strike',
  mace_smite: 'paladin_t_light_sword',
  whip_lash: 'whip_bash',
  shuriken_storm: 'shuriken_tornado',
  dash_strike: 'asura_high_impact',
  arrow_rain: 'arrowshower',
  fire_pillar: 'wizard_a_fire_pillar',
  meteor: 'wizard_a_storm_ruthless',
  ice_frost: 'wizard_a_cold_storm',
  lightning: 'wizard_a_fire_lightning2',
  earth_quake: 'asura_earth_scream',
  holy_beam: 'cleric_m_god_light',
  holy_cross: 'paladin_grandcross',
  sun_flare: 'asura_sun_boom',
  dark_void: 'asura_gates_of_hell',
  dark_rain: 'warlock_dark_rain',
  poison_smoke: 'smoke_bomb',
  spirit_nova: 'asura_spirit',
  heal_light: 'heal',
  buff_speed: 'asura_soul_speed',
  buff_aspd: 'sword_quicken',
  buff_berserk: 'zest_power',
  buff_guard: 'paladin_bodysteel',
  buff_magic_shield: 'wizard_t_magic_shield',
  buff_precision: 'sharpshooter_t_hight_concentration',
  buff_stealth: 'hieding',
  buff_holy: 'paladin_a_lusis_blessing',
  buff_fountain: 'asura_fountain_magic',
  buff_rally: 'cast_buff',
};

function resolveAsuraEffectSpriteName(fx: CombatEffectEvent): string {
  if (fx.asuraEffectName) return fx.asuraEffectName;
  if (fx.weaponKind) return getBasicAttackAsuraEffect(fx.weaponKind);
  if (fx.vfxStyle && VFX_STYLE_TO_ASURA_EFFECT[fx.vfxStyle]) {
    return VFX_STYLE_TO_ASURA_EFFECT[fx.vfxStyle]!;
  }
  switch (fx.kind) {
    case 'level_up':
      return 'cleric_m_god_decree';
    case 'boss_slam':
      return 'asura_earth_scream';
    case 'heal':
      return 'heal';
    case 'buff':
      return 'cast_buff';
    case 'dash':
      return 'asura_high_impact';
    case 'firestorm':
      return 'wizard_a_fire_pillar';
    case 'arrow_rain':
      return 'arrowshower';
    case 'holy_nova':
      return 'cleric_m_god_light';
    case 'projectile':
      return 'magic_arrow';
    case 'slash':
    default:
      return 'power_strike';
  }
}

const PARTICLE_POOL_SIZE = 280;

export class WorldRenderer {
  private particles: Particle[] = [];
  private particleCursor = 0;
  private activeEffects: ActiveEffect[] = [];
  private activeTexts: ActiveFloatText[] = [];
  private camX = 0;
  private camY = 0;
  private zoom = 0.65;
  private camInitialized = false;
  private trauma = 0;
  private playerOcclusionBlend = 0;
  private walkDistances = new Map<string, number>();
  private lastPositions = new Map<string, { x: number; y: number }>();
  private lastMovedAt = new Map<string, number>();
  private showDamageNumbers = true;
  private showOtherNames = true;
  private graphicsQuality: 'high' | 'medium' = 'high';

  constructor() {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 3,
        color: '#fbbf24',
      });
    }
  }

  public setZoom(nextZoom: number) {
    this.zoom = Math.max(0.35, Math.min(2.0, Number(nextZoom) || 0.65));
  }

  public getZoom(): number {
    return this.zoom;
  }

  public setDisplayOptions(opts: {
    showDamageNumbers?: boolean;
    showOtherNames?: boolean;
    graphicsQuality?: 'high' | 'medium';
  }) {
    if (opts.showDamageNumbers !== undefined) this.showDamageNumbers = opts.showDamageNumbers;
    if (opts.showOtherNames !== undefined) this.showOtherNames = opts.showOtherNames;
    if (opts.graphicsQuality !== undefined) this.graphicsQuality = opts.graphicsQuality;
  }

  public resetCamera(wx: number, wy: number) {
    this.camX = wx;
    this.camY = wy;
    this.camInitialized = true;
  }

  public addShake(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  public spawnBurst(wx: number, wy: number, color: string, count = 12, speed = 130) {
    const actualCount = this.graphicsQuality === 'medium' ? Math.ceil(count * 0.6) : count;
    for (let i = 0; i < actualCount; i += 1) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      p.active = true;
      p.x = wx;
      p.y = wy;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 24;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = color;
    }
  }

  public pushEffects(effects: CombatEffectEvent[], texts: FloatingTextEvent[]) {
    const now = performance.now();
    for (const fx of effects) {
      const spriteName = resolveAsuraEffectSpriteName(fx);
      void getLoadedAsuraEffect(spriteName);
      const style = fx.vfxStyle;
      const isBasicAttack = Boolean(fx.weaponKind);
      const baseDuration =
        fx.kind === 'level_up'
          ? 1100
          : isBasicAttack
            ? 480
            : style === 'sun_flare' ||
                style === 'holy_cross' ||
                style === 'meteor' ||
                style === 'spirit_nova' ||
                style === 'holy_beam' ||
                style === 'fire_pillar'
              ? 780
              : style === 'dark_void' ||
                  style === 'dark_rain' ||
                  style === 'ice_frost' ||
                  style === 'lightning' ||
                  style === 'earth_quake' ||
                  style === 'shuriken_storm' ||
                  style === 'whip_lash' ||
                  style === 'poison_smoke'
                ? 700
                : style?.startsWith('buff_') || style === 'heal_light' || fx.kind === 'buff' || fx.kind === 'heal'
                  ? 680
                  : fx.kind === 'firestorm' || fx.kind === 'arrow_rain' || fx.kind === 'boss_slam'
                    ? 680
                    : 620;
      this.activeEffects.push({
        ...fx,
        asuraEffectName: spriteName,
        createdAt: now,
        durationMs: baseDuration,
      });

      if (
        style === 'meteor' ||
        style === 'fire_pillar' ||
        style === 'earth_quake' ||
        style === 'sun_flare' ||
        fx.kind === 'firestorm' ||
        fx.kind === 'boss_slam'
      ) {
        this.addShake(fx.kind === 'boss_slam' || style === 'meteor' || style === 'sun_flare' ? 0.5 : 0.34);
      } else if (
        style === 'ice_frost' ||
        style === 'lightning' ||
        style === 'dark_void' ||
        style === 'dark_rain' ||
        style === 'spirit_nova' ||
        style === 'holy_beam' ||
        style === 'holy_cross' ||
        fx.kind === 'holy_nova'
      ) {
        this.addShake(style === 'holy_cross' ? 0.3 : 0.24);
      } else if (
        style === 'arrow_rain' ||
        style === 'shuriken_storm' ||
        style === 'whip_lash' ||
        style === 'whirlwind' ||
        style === 'punch_combo' ||
        style === 'dagger_flurry' ||
        style === 'axe_cleave' ||
        style === 'mace_smite' ||
        style === 'coin_toss' ||
        fx.kind === 'arrow_rain'
      ) {
        this.addShake(style === 'axe_cleave' || style === 'mace_smite' ? 0.26 : 0.18);
      } else if (style === 'bullet_shot') {
        this.addShake(0.1);
      }
    }

    for (const tx of texts) {
      this.activeTexts.push({
        ...tx,
        createdAt: now,
        durationMs: tx.tone === 'crit' || tx.tone === 'elem_weak' || tx.tone === 'elem_heal' ? 1050 : 850,
      });
      if (tx.tone === 'crit') {
        this.addShake(0.28);
      } else if (tx.tone === 'player_hurt') {
        this.addShake(0.22);
      }
    }
  }

  public screenToWorld(
    clientX: number,
    clientY: number,
    canvasRect: DOMRect,
  ): { x: number; y: number } {
    const viewX = clientX - canvasRect.left;
    const viewY = clientY - canvasRect.top;
    return {
      x: this.camX + (viewX - canvasRect.width / 2) / this.zoom,
      y: this.camY + (viewY - canvasRect.height / 2) / this.zoom,
    };
  }

  private inViewport(wx: number, wy: number, vp: WorldViewport, pad = 260): boolean {
    return (
      wx >= vp.left - pad &&
      wx <= vp.right + pad &&
      wy >= vp.top - pad &&
      wy <= vp.bottom + pad
    );
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dt: number,
    params: {
      mapId: MapId;
      self: PlayerState;
      localX: number;
      localY: number;
      localDirX: number;
      localDirY: number;
      players: PublicPlayer[];
      monsters: MonsterEntity[];
      loot: LootDrop[];
      gatheringNodes?: GatheringNodeEntity[];
      selectedMonsterUid: string | null;
      quests: QuestProgress[];
      moveTarget: { x: number; y: number } | null;
      localLastSwingAt?: number;
      partyMemberIds?: Set<string>;
    },
  ) {
    const nowPerf = performance.now();
    const nowEpoch = Date.now();
    const mapDef = MAPS[params.mapId];

    if (!this.camInitialized) {
      this.camX = params.localX;
      this.camY = params.localY;
      this.camInitialized = true;
    } else {
      const lerp = 1 - Math.exp(-9.5 * dt);
      this.camX += (params.localX - this.camX) * lerp;
      this.camY += (params.localY - this.camY) * lerp;
    }

    // Decaying trauma shake
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const shakeAmt = this.trauma * this.trauma * 12;
    const shakeX = shakeAmt > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmt : 0;
    const shakeY = shakeAmt > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmt : 0;

    ctx.save();
    ctx.fillStyle = '#090c14';
    ctx.fillRect(0, 0, width, height);

    const halfW = width / (2 * this.zoom);
    const halfH = height / (2 * this.zoom);
    const vp: WorldViewport = {
      left: this.camX - halfW,
      right: this.camX + halfW,
      top: this.camY - halfH,
      bottom: this.camY + halfH,
    };

    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    // 1. Existing Real Asura Map Image Ground
    this.drawMapGround(ctx, mapDef, vp, nowPerf);

    // 2. Portals
    for (const portal of mapDef.portals) {
      if (!this.inViewport(portal.x, portal.y, vp, 220)) continue;
      this.drawPortal(ctx, portal, portal.x, portal.y, nowPerf);
    }

    // 3. Move Target Marker
    if (params.moveTarget) {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.01);
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(params.moveTarget.x, params.moveTarget.y, 18 + pulse * 6, 9 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Monster Windup Telegraphs
    for (const mob of params.monsters) {
      if (!mob.alive || mob.aiState !== 'windup') continue;
      if (!this.inViewport(mob.x, mob.y, vp, 260)) continue;
      this.drawMonsterTelegraph(ctx, mob, nowEpoch);
    }

    // 5. Y-Sorted Actors & World Entities (Loot, Nodes, NPCs, Monsters, Pets, Players)
    type DrawItem = { depth: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (const drop of params.loot) {
      if (!this.inViewport(drop.x, drop.y, vp, 180)) continue;
      drawList.push({
        depth: drop.y - 2,
        draw: () => this.drawLootDrop(ctx, drop, drop.x, drop.y, nowPerf),
      });
    }

    for (const node of params.gatheringNodes ?? []) {
      if (!node.alive) continue;
      if (!this.inViewport(node.x, node.y, vp, 180)) continue;
      drawList.push({
        depth: node.y,
        draw: () => this.drawGatheringNode(ctx, node, node.x, node.y, nowPerf),
      });
    }

    for (const npc of NPCS) {
      if (npc.mapId !== params.mapId) continue;
      if (!this.inViewport(npc.x, npc.y, vp, 220)) continue;
      drawList.push({
        depth: npc.y,
        draw: () => this.drawNpc(ctx, npc, npc.x, npc.y, params.quests, nowPerf),
      });
    }

    for (const mob of params.monsters) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef) continue;
      const koElapsed = !mob.alive ? nowEpoch - mob.koAt : 0;
      if (!mob.alive && koElapsed > 380) continue;
      if (!this.inViewport(mob.x, mob.y, vp, 260)) continue;
      drawList.push({
        depth: mob.y,
        draw: () =>
          this.drawMonster(
            ctx,
            mob,
            mDef,
            mob.x,
            mob.y,
            mob.uid === params.selectedMonsterUid,
            nowEpoch,
            nowPerf,
            koElapsed,
          ),
      });
    }

    for (const peer of params.players) {
      if (peer.id === params.self.id) continue;
      if (!this.inViewport(peer.x, peer.y, vp, 240)) continue;

      if (peer.activePet) {
        const petWX = peer.x - peer.dirX * 36;
        const petWY = peer.y - peer.dirY * 36;
        drawList.push({
          depth: petWY,
          draw: () => this.drawCompanionPet(ctx, petWX, petWY, peer.activePet!, nowPerf),
        });
      }

      drawList.push({
        depth: peer.y,
        draw: () =>
          this.drawPlayer(ctx, {
            id: peer.id,
            name: peer.name,
            race: peer.race,
            classId: peer.classId,
            fashion: peer.fashion ?? createDefaultFashion(),
            wx: peer.x,
            wy: peer.y,
            dirX: peer.dirX,
            dirY: peer.dirY,
            level: peer.level,
            hp: peer.hp,
            maxHp: peer.maxHp,
            weaponItemId: peer.weaponItemId,
            weaponPlus: peer.weaponPlus,
            weaponColor: peer.weaponColor,
            mountRank: peer.mountRank ?? 0,
            rebirthCount: peer.rebirthCount ?? 0,
            title: peer.title,
            guildName: peer.guildName,
            isGm: peer.isGm,
            isPartyMate: Boolean(params.partyMemberIds?.has(peer.id)),
            isSelf: false,
            lastSwingAt: peer.lastSwingAt,
            lastHurtAt: peer.lastHurtAt,
            lastCastAt: peer.lastCastAt,
            lastAttackVfx: peer.lastAttackVfx,
            buffActive: peer.buffActive,
            buffProfile: peer.buffProfile ?? null,
            c3Awakened: peer.c3Awakened,
            c3DyeRow: peer.c3DyeRow,
            casting: peer.casting ?? null,
            isInvuln: Boolean(peer.invulnUntil && peer.invulnUntil > nowEpoch),
            activeEmote: peer.activeEmote ?? null,
            nowEpoch,
            nowPerf,
          }),
      });
    }

    if (params.self.activePet) {
      const petWX = params.localX - params.localDirX * 36;
      const petWY = params.localY - params.localDirY * 36;
      drawList.push({
        depth: petWY,
        draw: () => this.drawCompanionPet(ctx, petWX, petWY, params.self.activePet!, nowPerf),
      });
    }

    const selfPublic = params.players.find((pl) => pl.id === params.self.id);
    const selfBuffActive = params.self.buffUntil > nowEpoch;
    const selfC3Awakened = Boolean(params.self.c3UnlockedJobs?.includes(params.self.classId));
    const selfC3DyeRow = selfC3Awakened ? (params.self.c3DyeByJob?.[params.self.classId] ?? 0) : 0;
    drawList.push({
      depth: params.localY,
      draw: () =>
        this.drawPlayer(ctx, {
          id: params.self.id,
          name: params.self.name,
          race: params.self.race,
          classId: params.self.classId,
          fashion: params.self.fashion ?? createDefaultFashion(),
          wx: params.localX,
          wy: params.localY,
          dirX: params.localDirX,
          dirY: params.localDirY,
          level: params.self.level,
          hp: params.self.hp,
          maxHp: params.self.maxHp,
          weaponItemId: params.self.equipped.weapon?.itemId,
          weaponPlus: params.self.equipped.weapon?.plusLevel ?? 0,
          weaponColor: params.self.equipped.weapon?.debiumColor,
          armorItemId: params.self.equipped.armor?.itemId,
          mountRank: params.self.mountRank ?? 0,
          rebirthCount: params.self.rebirthCount ?? 0,
          title: params.self.title,
          guildName: params.self.guildName,
          isGm: params.self.isGm,
          isPartyMate: false,
          isSelf: true,
          lastSwingAt: Math.max(selfPublic?.lastSwingAt ?? params.self.lastAttackAt, params.localLastSwingAt ?? 0),
          lastHurtAt: Math.max(selfPublic?.lastHurtAt ?? 0, params.self.lastHurtAt ?? 0),
          lastCastAt: Math.max(selfPublic?.lastCastAt ?? 0, params.self.lastCastAt ?? 0),
          lastAttackVfx: selfPublic?.lastAttackVfx,
          buffActive: selfBuffActive,
          buffProfile: selfBuffActive ? (params.self.activeBuffProfile ?? null) : null,
          c3Awakened: selfC3Awakened,
          c3DyeRow: selfC3DyeRow,
          casting: params.self.casting ?? null,
          isInvuln: Boolean(params.self.invulnUntil && params.self.invulnUntil > nowEpoch),
          activeEmote: selfPublic?.activeEmote ?? params.self.activeEmote ?? null,
          nowEpoch,
          nowPerf,
        }),
    });

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) {
      item.draw();
    }

    // 5b. Walk-Behind Wall / Building / Tree Transparency Pass
    const collAssets = getClientMapCollisionAssets(params.mapId);
    if (collAssets) {
      // Occlude NPCs, monsters, and other players behind walls (turning semi-transparent near the local player)
      for (const npc of NPCS) {
        if (npc.mapId !== params.mapId) continue;
        if (!this.inViewport(npc.x, npc.y, vp, 160)) continue;
        const nearSelf = Math.hypot(npc.x - params.localX, npc.y - params.localY) < 160;
        drawEntityWallOcclusion(
          ctx,
          collAssets,
          mapDef.width,
          mapDef.height,
          npc.x,
          npc.y,
          28,
          68,
          nearSelf ? 0.48 : 0.85,
        );
      }

      for (const mob of params.monsters) {
        if (!mob.alive) continue;
        if (!this.inViewport(mob.x, mob.y, vp, 180)) continue;
        const mDef = MONSTERS[mob.monsterId];
        const nearSelf = Math.hypot(mob.x - params.localX, mob.y - params.localY) < 180;
        drawEntityWallOcclusion(
          ctx,
          collAssets,
          mapDef.width,
          mapDef.height,
          mob.x,
          mob.y,
          Math.max(28, (mDef?.radius ?? 22) + 12),
          mDef?.isBoss ? 105 : 68,
          nearSelf ? 0.48 : 0.86,
        );
      }

      for (const peer of params.players) {
        if (peer.id === params.self.id) continue;
        if (!this.inViewport(peer.x, peer.y, vp, 180)) continue;
        const nearSelf = Math.hypot(peer.x - params.localX, peer.y - params.localY) < 180;
        drawEntityWallOcclusion(
          ctx,
          collAssets,
          mapDef.width,
          mapDef.height,
          peer.x,
          peer.y,
          34,
          peer.fashion?.mountId ? 92 : 70,
          nearSelf ? 0.46 : 0.84,
        );
      }

      if (params.self.activePet) {
        const petWX = params.localX - params.localDirX * 36;
        const petWY = params.localY - params.localDirY * 36;
        drawEntityWallOcclusion(
          ctx,
          collAssets,
          mapDef.width,
          mapDef.height,
          petWX,
          petWY,
          26,
          48,
          0.44,
        );
      }

      // Local player: wall/building smoothly turns transparent when walking behind it!
      const playerSpriteH = params.self.fashion?.mountId ? 94 : 72;
      const wallAlpha = 0.72 - this.playerOcclusionBlend * 0.32; // smoothly fades to 0.40 alpha (60% transparent!)
      const isPlayerBehindWall = drawEntityWallOcclusion(
        ctx,
        collAssets,
        mapDef.width,
        mapDef.height,
        params.localX,
        params.localY,
        36,
        playerSpriteH,
        wallAlpha,
      );
      const targetBlend = isPlayerBehindWall ? 1 : 0;
      const blendRate = 1 - Math.exp(-11 * dt);
      this.playerOcclusionBlend += (targetBlend - this.playerOcclusionBlend) * blendRate;
    }

    // 6. Combat Effects, Particles, and Floating Combat Texts
    this.updateAndDrawEffects(ctx, nowPerf);
    this.updateAndDrawParticles(ctx, dt);
    if (this.showDamageNumbers) {
      this.updateAndDrawTexts(ctx, nowPerf);
    } else {
      this.activeTexts.length = 0;
    }

    ctx.restore();
  }

  private drawMapGround(
    ctx: CanvasRenderingContext2D,
    mapDef: (typeof MAPS)[MapId],
    vp: WorldViewport,
    nowPerf: number,
  ) {
    ctx.save();
    const mapImg = getMapBigSpriteImage(mapDef.id);
    if (mapImg.complete && mapImg.naturalWidth > 0) {
      const collAssets = ensureClientMapCollision(mapDef.id, mapImg);
      const sourceCanvasOrImg =
        this.graphicsQuality === 'high' && collAssets?.sharpenedCanvas
          ? collAssets.sharpenedCanvas
          : mapImg;
      const srcW =
        this.graphicsQuality === 'high' && collAssets?.sharpenedCanvas
          ? collAssets.sharpW
          : mapImg.naturalWidth;
      const srcH =
        this.graphicsQuality === 'high' && collAssets?.sharpenedCanvas
          ? collAssets.sharpH
          : mapImg.naturalHeight;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const destLeft = Math.max(0, Math.floor(vp.left - 32));
      const destTop = Math.max(0, Math.floor(vp.top - 32));
      const destRight = Math.min(mapDef.width, Math.ceil(vp.right + 32));
      const destBottom = Math.min(mapDef.height, Math.ceil(vp.bottom + 32));
      const dw = destRight - destLeft;
      const dh = destBottom - destTop;
      if (dw > 0 && dh > 0) {
        const scaleX = srcW / mapDef.width;
        const scaleY = srcH / mapDef.height;
        ctx.drawImage(
          sourceCanvasOrImg,
          destLeft * scaleX,
          destTop * scaleY,
          dw * scaleX,
          dh * scaleY,
          destLeft,
          destTop,
          dw,
          dh,
        );
      }
    } else {
      ctx.fillStyle = mapDef.groundColor;
      ctx.fillRect(0, 0, mapDef.width, mapDef.height);
    }

    // Outer map border
    ctx.strokeStyle = 'rgba(217, 160, 72, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, mapDef.width, mapDef.height);

    // Boss Altar / Sanctuary Rune Rings (scaled proportionally to normalized map dimensions)
    if (mapDef.id === 'forest' || mapDef.id === 'ruins' || mapDef.id === 'snowfield' || mapDef.id === 'volcano') {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.003);
      const altarPos: Record<string, [number, number, number, string]> = {
        forest: [mapDef.width * 0.728, mapDef.height * 0.5, 210, `rgba(220, 38, 38, ${0.32 + pulse * 0.22})`],
        ruins: [mapDef.width * 0.76, mapDef.height * 0.5, 160, `rgba(244, 63, 94, ${0.32 + pulse * 0.22})`],
        snowfield: [mapDef.width * 0.788, mapDef.height * 0.494, 160, `rgba(56, 189, 248, ${0.32 + pulse * 0.22})`],
        volcano: [mapDef.width * 0.788, mapDef.height * 0.494, 210, `rgba(239, 68, 68, ${0.34 + pulse * 0.22})`],
      };
      const [ax, ay, ar, col] = altarPos[mapDef.id];
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(ax, ay, ar, ar * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'boss_sanctum') {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.0035);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.34 + pulse * 0.24})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(mapDef.width * 0.5, mapDef.height * 0.5, 220, 135, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawPortal(
    ctx: CanvasRenderingContext2D,
    portal: (typeof MAPS)[MapId]['portals'][number],
    isoX: number,
    isoY: number,
    nowPerf: number,
  ) {
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.004 + isoX * 0.02);
    const rx = Math.min(56, portal.radius * 0.98);
    const ry = rx * 0.52;
    const sheet = getPortalSpritesheetImage();

    let labelY = isoY - ry - 26;

    if (sheet.complete && sheet.naturalWidth > 0) {
      // Subtle cyan-violet ground aura under the animated spritesheet portal
      const aura = ctx.createRadialGradient(isoX, isoY + 4, 6, isoX, isoY + 4, rx * 1.08);
      aura.addColorStop(0, `rgba(129, 140, 248, ${0.28 + pulse * 0.1})`);
      aura.addColorStop(0.55, `rgba(56, 189, 248, ${0.22 + pulse * 0.08})`);
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(isoX, isoY + 4, rx * 1.08, ry * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();

      const { cols, totalFrames, cellW, cellH, fps } = PORTAL_SHEET_META;
      const phaseOffset = Math.abs(Math.floor(isoX * 0.13 + isoY * 0.07)) % totalFrames;
      const frameIdx = (Math.floor((nowPerf * fps) / 1000) + phaseOffset) % totalFrames;
      const col = frameIdx % cols;
      const row = Math.floor(frameIdx / cols);
      const sx = col * cellW;
      const sy = row * cellH;

      const drawW = Math.max(114, Math.min(138, portal.radius * 2.2));
      const drawH = drawW * (cellH / cellW);
      const drawX = isoX - drawW * 0.5;
      const drawY = isoY - drawH * 0.62;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sheet, sx, sy, cellW, cellH, drawX, drawY, drawW, drawH);

      labelY = drawY - 6;
    } else {
      // Fallback while spritesheet is loading
      const rot = nowPerf * 0.0022;
      const grad = ctx.createRadialGradient(isoX, isoY, 4, isoX, isoY, rx);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
      grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.42)');
      grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(isoX, isoY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(125, 211, 252, ${0.72 + pulse * 0.24})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(isoX, isoY, rx * 0.78, ry * 0.78, 0, rot, rot + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8, 12, 24, 0.92)';
    ctx.strokeText(portal.label, isoX, labelY);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(portal.label, isoX, labelY);
    ctx.restore();
  }

  private drawLootDrop(
    ctx: CanvasRenderingContext2D,
    drop: LootDrop,
    isoX: number,
    isoY: number,
    nowPerf: number,
  ) {
    const bob = Math.sin(nowPerf * 0.005 + drop.x) * 3;
    ctx.save();
    if (drop.isMvp) {
      const pulse = 0.55 + 0.45 * Math.sin(nowPerf * 0.007 + drop.x);
      const beamGrad = ctx.createLinearGradient(isoX, isoY + 8, isoX, isoY - 95);
      beamGrad.addColorStop(0, `rgba(251, 191, 36, ${0.55 * pulse})`);
      beamGrad.addColorStop(0.5, `rgba(244, 63, 94, ${0.32 * pulse})`);
      beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(isoX - 10, isoY - 95, 20, 103);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.7 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(isoX, isoY + 8, 16, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(isoX, isoY + 8, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (drop.gold > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(isoX, isoY + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('G', isoX, isoY + bob + 3.5);
    } else if (drop.itemId) {
      const itemDef = getItemDef(drop.itemId);
      const drewSprite = drawAsuraItemOnCanvas(
        ctx,
        drop.itemId,
        itemDef?.wikiId,
        isoX,
        isoY - 4 + bob,
        28,
      );
      if (!drewSprite) {
        ctx.fillStyle = itemDef?.color ?? '#38bdf8';
        ctx.strokeStyle = drop.isMvp ? '#fde047' : '#0f172a';
        ctx.lineWidth = drop.isMvp ? 2.5 : 2;
        ctx.fillRect(isoX - 8, isoY - 8 + bob, 16, 16);
        ctx.strokeRect(isoX - 8, isoY - 8 + bob, 16, 16);
      }
      ctx.font = drop.isMvp ? '700 12px "Noto Sans Thai", sans-serif' : '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', isoX + 1, isoY - 20 + bob);
      ctx.fillStyle = drop.isMvp ? '#fde047' : '#f8fafc';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', isoX, isoY - 21 + bob);
    }
    ctx.restore();
  }

  private drawGatheringNode(
    ctx: CanvasRenderingContext2D,
    node: GatheringNodeEntity,
    isoX: number,
    isoY: number,
    nowPerf: number,
  ) {
    const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.004 + node.x * 0.03);
    const palette: Record<number, { fill: string; stroke: string; fallbackWikiId: number }> = {
      9002: { fill: '#15803d', stroke: '#86efac', fallbackWikiId: 5001 },
      9003: { fill: '#475569', stroke: '#cbd5e1', fallbackWikiId: 5011 },
      9005: { fill: '#7e22ce', stroke: '#e9d5ff', fallbackWikiId: 5206 },
      9006: { fill: '#92400e', stroke: '#fcd34d', fallbackWikiId: 5031 },
      9007: { fill: '#ca8a04', stroke: '#fef08a', fallbackWikiId: 5051 },
    };
    const st = palette[node.profId] ?? palette[9003];
    const gatherIds = getGatherItemsForNode(node.profId, node.tierLevel);
    const firstItemId = gatherIds[0] ?? `wiki_${st.fallbackWikiId}`;
    const sampleWikiId = getItemDef(firstItemId)?.wikiId ?? st.fallbackWikiId;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(isoX, isoY + 12, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${0.25 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(isoX, isoY + 8, 22 + pulse * 3, 10 + pulse * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    const drewItem = drawAsuraItemOnCanvas(ctx, firstItemId, sampleWikiId, isoX, isoY - 2, 30);
    if (!drewItem) {
      ctx.fillStyle = st.fill;
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(isoX, isoY - 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    const label = `[E] ${node.label}`;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(label, isoX + 1, isoY - 23);
    ctx.fillStyle = st.stroke;
    ctx.fillText(label, isoX, isoY - 24);
    ctx.restore();
  }

  private drawCompanionPet(
    ctx: CanvasRenderingContext2D,
    isoX: number,
    isoY: number,
    pet: { petId: number; name: string; imgUrl: string; level: number },
    nowPerf: number,
  ) {
    const proxied = toProxiedMonsterUrl(pet.imgUrl) ?? pet.imgUrl;
    const frame = getAnimatedGifFrame(proxied, nowPerf);
    const hover = frame?.isAnimated ? 0 : Math.sin(nowPerf * 0.006 + pet.petId) * 3.5;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(isoX, isoY + 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    let labelTop = isoY - 24;
    if (frame) {
      const h = Math.min(46, Math.max(30, frame.height));
      const w = Math.min(54, h * (frame.width / Math.max(1, frame.height)));
      ctx.save();
      ctx.imageSmoothingEnabled = this.zoom < 0.95;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(frame.drawable, isoX - w / 2, isoY + 10 - h + hover, w, h);
      ctx.restore();
      labelTop = isoY + 10 - h - 6 + hover;
    }

    ctx.textAlign = 'center';
    ctx.font = '600 10px "Noto Sans Thai", sans-serif';
    const label = `${pet.name} Lv.${pet.level}`;
    ctx.fillStyle = 'rgba(10,12,18,0.9)';
    ctx.fillText(label, isoX + 1, labelTop + 1);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillText(label, isoX, labelTop);
    ctx.restore();
  }

  private drawNpc(
    ctx: CanvasRenderingContext2D,
    npc: (typeof NPCS)[number],
    isoX: number,
    isoY: number,
    quests: QuestProgress[],
    nowPerf: number,
  ) {
    const npcImg = getNpcSpriteImage(npc.wikiImgUrl);
    const hasSprite = Boolean(npcImg && npcImg.complete && npcImg.naturalWidth > 0);
    const bob = hasSprite ? 0 : Math.sin(nowPerf * 0.003 + npc.x) * 1.5;

    ctx.save();
    const shadowImg = getShadowSpriteImage('player');
    if (shadowImg.complete && shadowImg.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(shadowImg, isoX - 16, isoY + 6);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(isoX, isoY + 12, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    let badgeAnchorY = isoY - 46 + bob;
    if (hasSprite && npcImg) {
      const drawH = Math.min(72, Math.max(52, npcImg.naturalHeight * 1.02));
      const drawW = drawH * (npcImg.naturalWidth / Math.max(1, npcImg.naturalHeight));
      ctx.save();
      ctx.imageSmoothingEnabled = this.zoom < 0.95;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(npcImg, isoX - drawW / 2, isoY + 14 - drawH, drawW, drawH);
      ctx.restore();
      badgeAnchorY = isoY + 14 - drawH - 8;
    }

    let badgeText = '[E] คุย';
    let badgeColor = '#fde68a';
    if (npc.role === 'quest') {
      const hasCompleted = quests.some((q) => q.status === 'completed');
      const hasActive = quests.some((q) => q.status === 'active');
      if (hasCompleted) {
        badgeText = '? ส่งเควส';
        badgeColor = '#4ade80';
      } else if (!hasActive) {
        badgeText = '! เควสใหม่';
        badgeColor = '#fbbf24';
      }
    } else if (npc.role === 'shop') {
      badgeText = 'ร้านค้า [E]';
      badgeColor = '#6ee7b7';
    } else if (npc.role === 'blacksmith') {
      badgeText = 'ตีบวก [E]';
      badgeColor = '#fdba74';
    } else if (npc.role === 'healer') {
      badgeText = 'ฟื้นพลัง [E]';
      badgeColor = '#93c5fd';
    } else if (npc.role === 'jobmaster') {
      badgeText = 'เปลี่ยนอาชีพ [E]';
      badgeColor = '#d8b4fe';
    } else if (npc.role === 'stylist') {
      badgeText = 'ห้องลองชุด [E]';
      badgeColor = '#f9a8d4';
    } else if (npc.role === 'teleporter') {
      badgeText = 'วาร์ปล่าบอส [E]';
      badgeColor = '#38bdf8';
    } else if (npc.role === 'crafter') {
      badgeText = 'การงาน & คราฟต์ [E]';
      badgeColor = '#34d399';
    } else if (npc.role === 'rebirth') {
      badgeText = 'พิธีจุติ [E]';
      badgeColor = '#7dd3fc';
    } else if (npc.role === 'storage') {
      badgeText = 'คลังเก็บของ [E]';
      badgeColor = '#fde047';
    } else if (npc.role === 'gacha') {
      badgeText = 'กาชาปอง [E]';
      badgeColor = '#f472b6';
    } else if (npc.role === 'mayor') {
      badgeText = 'กิลด์ & ปาร์ตี้ [E]';
      badgeColor = '#22d3ee';
    } else if (npc.role === 'exchange') {
      badgeText = 'แลกเปลี่ยน [E]';
      badgeColor = '#f472b6';
    }

    ctx.textAlign = 'center';
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(badgeText, isoX + 1, badgeAnchorY + 1);
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, isoX, badgeAnchorY);

    ctx.font = '600 12px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(npc.name, isoX + 1, isoY + 30);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(npc.name, isoX, isoY + 29);
    ctx.restore();
  }

  private drawMonsterTelegraph(ctx: CanvasRenderingContext2D, mob: MonsterEntity, nowEpoch: number) {
    ctx.save();
    const remaining = Math.max(0, mob.windupUntil - nowEpoch);
    const defaultTotal =
      mob.windupKind === 'nova'
        ? 1250
        : mob.windupKind === 'cross'
          ? 1150
          : mob.windupKind === 'aoe'
            ? 950
            : mob.windupKind === 'charge'
              ? 680
              : 520;
    const total = Math.max(120, mob.windupDurationMs ?? defaultTotal);
    const progress = 1 - Math.min(1, remaining / total);

    const paletteByElem: Record<string, { fill: string; sweep: string; stroke: string; text: string }> = {
      'ธาตุน้ำ': {
        fill: 'rgba(56, 189, 248, 0.16)',
        sweep: 'rgba(56, 189, 248, 0.34)',
        stroke: 'rgba(125, 211, 252, 0.92)',
        text: '#bae6fd',
      },
      'ธาตุลม': {
        fill: 'rgba(52, 211, 153, 0.16)',
        sweep: 'rgba(52, 211, 153, 0.32)',
        stroke: 'rgba(110, 231, 183, 0.92)',
        text: '#a7f3d0',
      },
      'ธาตุดิน': {
        fill: 'rgba(234, 179, 8, 0.17)',
        sweep: 'rgba(234, 179, 8, 0.34)',
        stroke: 'rgba(253, 224, 71, 0.92)',
        text: '#fef08a',
      },
      'ธาตุแสง': {
        fill: 'rgba(250, 204, 21, 0.18)',
        sweep: 'rgba(250, 204, 21, 0.36)',
        stroke: 'rgba(254, 240, 138, 0.95)',
        text: '#fef9c3',
      },
      'ธาตุมืด': {
        fill: 'rgba(168, 85, 247, 0.18)',
        sweep: 'rgba(168, 85, 247, 0.36)',
        stroke: 'rgba(216, 180, 254, 0.92)',
        text: '#e9d5ff',
      },
    };
    const pal = paletteByElem[mob.windupElement ?? ''] ?? {
      fill: 'rgba(220, 38, 38, 0.18)',
      sweep: 'rgba(239, 68, 68, 0.34)',
      stroke: 'rgba(248, 113, 113, 0.92)',
      text: '#fecaca',
    };

    const r = mob.windupRadius ?? (mob.windupKind === 'nova' ? 225 : mob.windupKind === 'cross' ? 215 : 175);

    if (mob.windupKind === 'aoe' || mob.windupKind === 'nova') {
      const cx = mob.windupKind === 'nova' ? mob.x : mob.windupX;
      const cy = mob.windupKind === 'nova' ? mob.y : mob.windupY;
      const ry = r * 0.58;

      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (mob.windupKind === 'nova') {
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = pal.sweep;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(8, r * progress), Math.max(5, ry * progress), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mob.windupKind === 'charge') {
      const dx = mob.windupX - mob.x;
      const dy = mob.windupY - mob.y;
      const dist = Math.hypot(dx, dy) || 1;
      const len = Math.min(r, dist + 45);
      const ang = Math.atan2(dy, dx);
      const halfW = 28;

      ctx.save();
      ctx.translate(mob.x, mob.y);
      ctx.rotate(ang);
      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.fillRect(0, -halfW, len, halfW * 2);
      ctx.strokeRect(0, -halfW, len, halfW * 2);
      ctx.setLineDash([]);

      ctx.fillStyle = pal.sweep;
      ctx.fillRect(0, -halfW, len * progress, halfW * 2);

      // Crisp directional arrow head
      ctx.fillStyle = pal.stroke;
      ctx.beginPath();
      ctx.moveTo(len + 14, 0);
      ctx.lineTo(len - 6, -15);
      ctx.lineTo(len - 6, 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (mob.windupKind === 'cross') {
      const vLen = r * 0.68;
      const hHalf = 28;
      const vHalf = 34;

      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      // Horizontal band
      ctx.fillRect(mob.x - r, mob.y - hHalf, r * 2, hHalf * 2);
      ctx.strokeRect(mob.x - r, mob.y - hHalf, r * 2, hHalf * 2);
      // Vertical band
      ctx.fillRect(mob.x - vHalf, mob.y - vLen, vHalf * 2, vLen * 2);
      ctx.strokeRect(mob.x - vHalf, mob.y - vLen, vHalf * 2, vLen * 2);
      ctx.setLineDash([]);

      // Progress fill sweep from center outward
      const pr = r * progress;
      const pv = vLen * progress;
      ctx.fillStyle = pal.sweep;
      ctx.fillRect(mob.x - pr, mob.y - hHalf, pr * 2, hHalf * 2);
      ctx.fillRect(mob.x - vHalf, mob.y - pv, vHalf * 2, pv * 2);
    } else if (mob.windupKind === 'orb') {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(mob.x, mob.y, 28 + progress * 14, 14 + progress * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (mob.windupSkillName) {
      const labelX = mob.windupKind === 'aoe' ? mob.windupX : mob.x;
      const labelY = (mob.windupKind === 'aoe' ? mob.windupY : mob.y) - 34;
      const secText = (remaining / 1000).toFixed(1);
      const labelText = `⚠ ${mob.windupSkillName} (${secText}s)`;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
      ctx.fillText(labelText, labelX + 1, labelY + 1);
      ctx.fillStyle = pal.text;
      ctx.fillText(labelText, labelX, labelY);
    }
    ctx.restore();
  }

  private drawMonster(
    ctx: CanvasRenderingContext2D,
    mob: MonsterEntity,
    mDef: (typeof MONSTERS)[string],
    isoX: number,
    isoY: number,
    isSelected: boolean,
    nowEpoch: number,
    nowPerf: number,
    koElapsed: number,
  ) {
    ctx.save();
    const isHitFlash = nowEpoch - mob.lastHitAt < 90;
    const koAlpha = mob.alive ? 1 : Math.max(0, 1 - koElapsed / 380);
    const koScale = mob.alive ? 1 : Math.max(0.2, 1 - (koElapsed / 380) * 0.7);

    ctx.globalAlpha = koAlpha;
    ctx.translate(isoX, isoY);
    ctx.scale(koScale, koScale);

    if (mDef.isBoss && mob.alive) {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.005 + mob.homeX);
      const isWorldBoss = mDef.rank === 'บอส';
      ctx.save();
      ctx.strokeStyle = isWorldBoss
        ? `rgba(251, 191, 36, ${0.48 + pulse * 0.35})`
        : `rgba(249, 115, 22, ${0.4 + pulse * 0.3})`;
      ctx.lineWidth = isWorldBoss ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(0, mDef.radius * 0.45, mDef.radius + 18, (mDef.radius + 18) * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (isSelected && mob.alive) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, mDef.radius * 0.48, mDef.radius + 10, (mDef.radius + 10) * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, mDef.radius * 0.48, mDef.radius * 0.95, mDef.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteFrame = getAnimatedGifFrame(toProxiedMonsterUrl(mDef.wikiImgUrl) ?? mDef.wikiImgUrl, nowPerf);
    const bounce = spriteFrame?.isAnimated ? 0 : Math.sin(nowPerf * 0.006 + mob.homeX) * 2;
    const squashX = 1 + bounce * 0.018;
    const squashY = 1 - bounce * 0.018;

    let topOffset = -mDef.radius - (mDef.isBoss ? 34 : 18);

    ctx.save();
    ctx.scale(squashX, squashY);

    if (spriteFrame) {
      const targetMaxH = mDef.rank === 'บอส' ? 114 : mDef.isBoss ? 86 : 62;
      const aspect = spriteFrame.width / Math.max(1, spriteFrame.height);
      const drawH = Math.min(targetMaxH, Math.max(46, spriteFrame.height * 1.15));
      const drawW = Math.min(targetMaxH * 1.45, drawH * aspect);
      const drawY = mDef.radius * 0.5 - drawH;
      topOffset = drawY - 12;

      const activeStatuses = (mob.statusEffects ?? []).filter((s) => s.until > nowEpoch);
      const isFrozen = activeStatuses.some((s) => s.kind === 'freeze');
      const isPoisoned = activeStatuses.some((s) => s.kind === 'poison');

      ctx.imageSmoothingEnabled = this.zoom < 0.95;
      ctx.imageSmoothingQuality = 'high';
      if (isHitFlash) {
        ctx.filter = 'brightness(2.2) saturate(0.4)';
      } else if (isFrozen) {
        ctx.filter = 'hue-rotate(175deg) saturate(1.8) brightness(1.15)';
      } else if (isPoisoned) {
        ctx.filter = 'hue-rotate(85deg) saturate(1.5)';
      }
      ctx.drawImage(spriteFrame.drawable, -drawW / 2, drawY, drawW, drawH);
      ctx.filter = 'none';
    } else {
      const r = mDef.radius * 0.8;
      ctx.fillStyle = isHitFlash ? 'rgba(255,255,255,0.6)' : 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.35, r * 0.72, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (mob.alive) {
      const barW = mDef.isBoss ? 92 : 56;
      const barY = topOffset;
      ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
      ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 7);
      const hpRatio = Math.max(0, Math.min(1, mob.hp / mob.maxHp));
      ctx.fillStyle = mDef.rank === 'บอส' ? '#fbbf24' : mDef.isBoss ? '#f97316' : '#ef4444';
      ctx.fillRect(-barW / 2, barY, barW * hpRatio, 5);

      if (mob.bossShieldHp && mob.bossShieldHp > 0) {
        const shieldRatio = Math.max(0.05, Math.min(1, mob.bossShieldHp / Math.max(1, mob.maxHp * 0.16)));
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-barW / 2, barY + 6, barW * shieldRatio, 3);
      }

      ctx.font = mDef.isBoss ? '700 13px "Noto Sans Thai", sans-serif' : '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      const elemTag = mDef.element && mDef.element !== 'ปกติ' ? ` [${mDef.element}]` : '';
      const phaseTag =
        mDef.isBoss && (mob.bossPhase ?? 1) >= 2
          ? ` (ระยะ ${mob.bossPhase}${mob.bossEnragedUntil && mob.bossEnragedUntil > nowEpoch ? ' คลั่ง!' : ''})`
          : '';
      const label = `Lv.${mDef.level} ${mDef.name}${elemTag}${phaseTag}`;
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(label, 1, barY - 5);
      ctx.fillStyle = mDef.rank === 'บอส' ? '#fde047' : mDef.isBoss ? '#fdba74' : '#f1f5f9';
      ctx.fillText(label, 0, barY - 6);

      const statusList = (mob.statusEffects ?? []).filter((s) => s.until > nowEpoch);
      if (statusList.length > 0) {
        const seenKinds = new Set<string>();
        const unique = statusList.filter((s) => {
          if (seenKinds.has(s.kind)) return false;
          seenKinds.add(s.kind);
          return true;
        });
        const badgeMeta: Record<string, { label: string; color: string }> = {
          stun: { label: 'มึนงง', color: '#fde047' },
          freeze: { label: 'แช่แข็ง', color: '#7dd3fc' },
          poison: { label: 'พิษ', color: '#4ade80' },
          bleed: { label: 'เลือดออก', color: '#f87171' },
          burn: { label: 'เผาไหม้', color: '#fb923c' },
          slow: { label: 'ช้า', color: '#94a3b8' },
          curse_mark: { label: 'ต้องสาป', color: '#c084fc' },
        };
        const statusText = unique.map((s) => badgeMeta[s.kind]?.label ?? s.kind).join(' · ');
        const firstCol = badgeMeta[unique[0].kind]?.color ?? '#f8fafc';
        ctx.font = '700 10px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = 'rgba(10,12,18,0.92)';
        ctx.fillText(statusText, 1, barY - 19);
        ctx.fillStyle = firstCol;
        ctx.fillText(statusText, 0, barY - 20);
      }
    }

    ctx.restore();
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: {
      id: string;
      name: string;
      race: RaceId;
      classId: PlayerState['classId'];
      fashion: FashionLoadout;
      wx: number;
      wy: number;
      dirX: number;
      dirY: number;
      level: number;
      hp: number;
      maxHp: number;
      weaponItemId?: string;
      weaponPlus: number;
      weaponColor?: DebiumColorId;
      armorItemId?: string;
      mountRank?: number;
      title?: string;
      guildName?: string | null;
      isGm?: boolean;
      isPartyMate?: boolean;
      isSelf: boolean;
      lastSwingAt: number;
      lastHurtAt?: number;
      lastCastAt?: number;
      lastAttackVfx?: SkillVfxStyle;
      buffActive: boolean;
      buffProfile?: BuffProfileId | null;
      c3Awakened?: boolean;
      c3DyeRow?: number;
      casting?: PlayerState['casting'];
      isInvuln?: boolean;
      rebirthCount?: number;
      activeEmote?: { kind: 'emotion' | 'sticker'; id: number; expiresAt: number } | null;
      nowEpoch: number;
      nowPerf: number;
    },
  ) {
    const cls = CLASSES[p.classId] ?? CLASSES.cadet;
    const prev = this.lastPositions.get(p.id) ?? { x: p.wx, y: p.wy };
    const distMoved = Math.hypot(p.wx - prev.x, p.wy - prev.y);
    this.lastPositions.set(p.id, { x: p.wx, y: p.wy });
    if (distMoved > 0.2) {
      this.lastMovedAt.set(p.id, p.nowPerf);
    }
    const isMoving = p.nowPerf - (this.lastMovedAt.get(p.id) ?? -1000) < 160;
    const prevWalk = this.walkDistances.get(p.id) ?? 0;
    const nextWalk = distMoved > 0.2 ? prevWalk + distMoved * 0.14 : prevWalk;
    this.walkDistances.set(p.id, nextWalk);
    const bob = distMoved > 0.2 ? Math.abs(Math.sin(nextWalk)) * 4 : 0;

    drawCharacterSprite(ctx, {
      x: p.wx,
      y: p.wy,
      scale: 1.0,
      bob,
      dirX: p.dirX,
      dirY: p.dirY,
      isMoving,
      race: p.race,
      classId: p.classId,
      fashion: p.fashion,
      weaponItemId: p.weaponItemId,
      weaponPlus: p.weaponPlus,
      weaponColor: p.weaponColor,
      armorItemId: p.armorItemId,
      mountRank: p.mountRank ?? 0,
      lastSwingAt: p.lastSwingAt,
      lastHurtAt: p.lastHurtAt,
      lastCastAt: p.lastCastAt,
      hp: p.hp,
      lastAttackVfx: p.lastAttackVfx,
      buffActive: p.buffActive,
      buffProfile: p.buffProfile,
      c3Awakened: p.c3Awakened,
      c3DyeRow: p.c3DyeRow,
      isInvuln: p.isInvuln,
      rebirthCount: p.rebirthCount ?? 0,
      nowEpoch: p.nowEpoch,
      nowPerf: p.nowPerf,
    });

    if (!p.isSelf && !this.showOtherNames) return;

    ctx.save();
    ctx.translate(p.wx, p.wy);

    // Overhead HP Bar
    const barW = 54;
    const barTop = p.fashion.mountId ? -80 : -60;
    ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
    ctx.fillRect(-barW / 2 - 1, barTop, barW + 2, 6);
    ctx.fillStyle = p.isSelf ? '#22c55e' : p.isPartyMate ? '#60a5fa' : '#38bdf8';
    ctx.fillRect(-barW / 2, barTop + 1, barW * Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp))), 4);

    ctx.textAlign = 'center';

    // Guild & Title above HP Bar if present
    let overheadY = barTop - 5;
    if (p.title) {
      ctx.font = '600 10px "Noto Sans Thai", sans-serif';
      ctx.fillStyle = 'rgba(10,12,18,0.9)';
      ctx.fillText(`«${p.title}»`, 1, overheadY + 1);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`«${p.title}»`, 0, overheadY);
      overheadY -= 12;
    }
    if (p.guildName) {
      ctx.font = '700 10px "Noto Sans Thai", sans-serif';
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(`[${p.guildName}]`, 1, overheadY + 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`[${p.guildName}]`, 0, overheadY);
      overheadY -= 12;
    }

    if (p.activeEmote && p.activeEmote.expiresAt > p.nowEpoch) {
      const strip = getEmoteStripImage(p.activeEmote.kind, p.activeEmote.id);
      if (strip.complete && strip.naturalWidth > 0 && strip.naturalHeight > 0) {
        const meta =
          p.activeEmote.kind === 'sticker'
            ? emoteCatalogMeta?.stickers.get(p.activeEmote.id)
            : emoteCatalogMeta?.emotions.get(p.activeEmote.id);
        const frameCount = meta?.frameCount ?? Math.max(1, Math.round(strip.naturalWidth / Math.max(16, strip.naturalHeight)));
        const cellW = meta?.cellW ?? Math.floor(strip.naturalWidth / frameCount);
        const cellH = meta?.cellH ?? strip.naturalHeight;
        const fIdx = Math.floor(p.nowPerf / 140) % Math.max(1, frameCount);
        const maxDraw = p.activeEmote.kind === 'sticker' ? 48 : 34;
        const scale = Math.min(1.5, maxDraw / Math.max(cellW, cellH));
        const dw = Math.round(cellW * scale);
        const dh = Math.round(cellH * scale);
        const bx = -dw / 2;
        const by = overheadY - dh - 8;
        ctx.save();
        ctx.fillStyle = 'rgba(12, 16, 26, 0.85)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx - 5, by - 4, dw + 10, dh + 8, 7);
        ctx.fill();
        ctx.stroke();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(strip, fIdx * cellW, 0, cellW, cellH, bx, by, dw, dh);
        ctx.restore();
      }
    }

    if (p.casting && p.casting.completesAt > p.nowEpoch) {
      const total = Math.max(1, p.casting.completesAt - p.casting.startedAt);
      const frac = Math.max(0, Math.min(1, (p.nowEpoch - p.casting.startedAt) / total));
      const castW = 64;
      const castY = overheadY - 10;
      ctx.fillStyle = 'rgba(10, 12, 18, 0.9)';
      ctx.fillRect(-castW / 2 - 1, castY - 1, castW + 2, 6);
      ctx.fillStyle = p.casting.color || '#38bdf8';
      ctx.fillRect(-castW / 2, castY, castW * frac, 4);
      ctx.font = '600 9px "Noto Sans Thai", sans-serif';
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(p.casting.skillName, 1, castY - 3);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(p.casting.skillName, 0, castY - 4);
    }

    // Underfoot Player Name + Level + Class (Asura-style)
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    const plusBadge = p.weaponPlus > 0 ? ` +${p.weaponPlus}` : '';
    const c3Badge = p.c3Awakened ? '[C3] ' : '';
    const rebBadge = (p.rebirthCount ?? 0) > 0 ? `[จุติ★${p.rebirthCount}] ` : '';
    const gmBadge = p.isGm ? '[GM] ' : '';
    const nameLine = `${gmBadge}${c3Badge}${rebBadge}Lv.${p.level} ${p.name}${plusBadge}`;
    ctx.fillStyle = 'rgba(10,12,18,0.94)';
    ctx.fillText(nameLine, 1, 31);
    ctx.fillStyle = p.isGm
      ? '#facc15'
      : (p.rebirthCount ?? 0) >= 6
        ? '#fca5a5'
        : (p.rebirthCount ?? 0) > 0
          ? '#7dd3fc'
          : p.isPartyMate
            ? '#93c5fd'
            : p.isSelf
              ? '#fef08a'
              : '#e2e8f0';
    ctx.fillText(nameLine, 0, 30);

    ctx.font = '600 10px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.9)';
    ctx.fillText(cls.name, 1, 43);
    ctx.fillStyle = cls.accentColor;
    ctx.fillText(cls.name, 0, 42);

    ctx.restore();
  }

  private updateAndDrawEffects(ctx: CanvasRenderingContext2D, nowPerf: number) {
    for (let i = this.activeEffects.length - 1; i >= 0; i -= 1) {
      const rawFx = this.activeEffects[i];
      const elapsed = nowPerf - rawFx.createdAt;
      if (elapsed >= rawFx.durationMs) {
        this.activeEffects.splice(i, 1);
        continue;
      }

      const spriteName = resolveAsuraEffectSpriteName(rawFx);
      const eff = getLoadedAsuraEffect(spriteName);
      if (!eff || !eff.ready) continue;

      const t = elapsed / rawFx.durationMs;
      const alpha = Math.max(0, Math.min(1, (1 - t) * 1.25));
      const radius = (rawFx.radius ?? 68) * 1.15;
      const isTargeted =
        (rawFx.kind === 'projectile' || rawFx.kind === 'dash') &&
        rawFx.targetX !== undefined &&
        rawFx.targetY !== undefined;
      const ox = isTargeted ? rawFx.targetX! : rawFx.x;
      const oy = isTargeted ? rawFx.targetY! + (rawFx.kind === 'projectile' ? 12 : 8) : rawFx.y + 8;
      const baseDim = Math.max(128, Math.max(eff.canvas[0] || 128, eff.canvas[1] || 128));
      const targetSpan = rawFx.weaponKind ? Math.max(108, radius * 1.25) : Math.max(132, radius * 1.48);
      const scale = Math.max(0.75, Math.min(1.65, targetSpan / baseDim));

      ctx.save();
      drawAsuraEffectOneShot(ctx, eff, elapsed, rawFx.durationMs, ox, oy, scale, alpha);
      ctx.restore();
    }
  }

  private updateAndDrawParticles(ctx: CanvasRenderingContext2D, dt: number) {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      const alpha = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.max(2, p.size * alpha), Math.max(2, p.size * alpha));
    }
    ctx.globalAlpha = 1;
  }

  private updateAndDrawTexts(ctx: CanvasRenderingContext2D, nowPerf: number) {
    for (let i = this.activeTexts.length - 1; i >= 0; i -= 1) {
      const tx = this.activeTexts[i];
      const elapsed = nowPerf - tx.createdAt;
      if (elapsed >= tx.durationMs) {
        this.activeTexts.splice(i, 1);
        continue;
      }
      const t = elapsed / tx.durationMs;
      const y = tx.y - 24 - t * 42;
      const alpha = t > 0.7 ? (1 - t) / 0.3 : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      if (tx.tone === 'crit') {
        ctx.font = '800 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fbbf24';
      } else if (tx.tone === 'elem_weak') {
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.fillStyle = '#38bdf8';
      } else if (tx.tone === 'elem_resist') {
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillStyle = '#d97706';
      } else if (tx.tone === 'elem_heal') {
        ctx.font = '800 17px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fb7185';
      } else if (tx.tone === 'magic') {
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = '#c084fc';
      } else if (tx.tone === 'heal') {
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = '#4ade80';
      } else if (tx.tone === 'player_hurt') {
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f87171';
      } else if (tx.tone === 'gold') {
        ctx.font = '700 14px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = '#fde047';
      } else if (tx.tone === 'exp') {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#38bdf8';
      } else if (tx.tone === 'miss') {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
      } else {
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f8fafc';
      }

      const fgColor = ctx.fillStyle;
      ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
      ctx.fillText(tx.text, tx.x + 1.5, y + 1.5);
      ctx.fillStyle = fgColor;
      ctx.fillText(tx.text, tx.x, y);
      ctx.restore();
    }
  }
}
