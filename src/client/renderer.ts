import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { CLASSES, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import { createDefaultFashion, getGatherItemsForNode, getItemDef } from '../shared/rules';
import { drawCharacterSprite } from './characterSprite';
import { getAnimatedGifFrame } from './gifSpriteCache';
import {
  drawAsuraItemOnCanvas,
  getMapBigSpriteImage,
  getNpcSpriteImage,
  getShadowSpriteImage,
} from './itemSpriteCache';
import type {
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

const PARTICLE_POOL_SIZE = 280;

export class WorldRenderer {
  private particles: Particle[] = [];
  private particleCursor = 0;
  private activeEffects: ActiveEffect[] = [];
  private activeTexts: ActiveFloatText[] = [];
  private camX = 0;
  private camY = 0;
  private camInitialized = false;
  private trauma = 0;
  private walkDistances = new Map<string, number>();
  private lastPositions = new Map<string, { x: number; y: number }>();
  private lastMovedAt = new Map<string, number>();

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

  public resetCamera(x: number, y: number) {
    this.camX = x;
    this.camY = y;
    this.camInitialized = true;
  }

  public addShake(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  public spawnBurst(x: number, y: number, color: string, count = 12, speed = 130) {
    for (let i = 0; i < count; i += 1) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 20;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = color;
    }
  }

  public pushEffects(effects: CombatEffectEvent[], texts: FloatingTextEvent[]) {
    const now = performance.now();
    for (const fx of effects) {
      this.activeEffects.push({
        ...fx,
        createdAt: now,
        durationMs:
          fx.kind === 'level_up'
            ? 1100
            : fx.kind === 'firestorm' || fx.kind === 'arrow_rain' || fx.kind === 'boss_slam'
              ? 650
              : 380,
      });

      if (fx.kind === 'slash') {
        this.spawnBurst(fx.x, fx.y, fx.color, 10, 140);
      } else if (fx.kind === 'firestorm' || fx.kind === 'boss_slam') {
        this.spawnBurst(fx.x, fx.y, fx.color, 24, 190);
        this.addShake(fx.kind === 'boss_slam' ? 0.55 : 0.32);
      } else if (fx.kind === 'arrow_rain' || fx.kind === 'holy_nova') {
        this.spawnBurst(fx.x, fx.y, fx.color, 18, 165);
        this.addShake(0.2);
      } else if (fx.kind === 'level_up') {
        this.spawnBurst(fx.x, fx.y - 10, '#fbbf24', 28, 200);
      } else if (fx.kind === 'heal' || fx.kind === 'buff') {
        this.spawnBurst(fx.x, fx.y, fx.color, 12, 95);
      }
    }

    for (const tx of texts) {
      this.activeTexts.push({
        ...tx,
        createdAt: now,
        durationMs: tx.tone === 'crit' ? 1050 : 850,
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
      x: this.camX - canvasRect.width / 2 + viewX,
      y: this.camY - canvasRect.height / 2 + viewY,
    };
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
    },
  ) {
    const nowPerf = performance.now();
    const nowEpoch = Date.now();
    const mapDef = MAPS[params.mapId];

    // Smooth camera follow
    if (!this.camInitialized) {
      this.camX = params.localX;
      this.camY = params.localY;
      this.camInitialized = true;
    } else {
      const lerp = 1 - Math.exp(-9 * dt);
      this.camX += (params.localX - this.camX) * lerp;
      this.camY += (params.localY - this.camY) * lerp;
    }

    // Clamp camera to map bounds when viewport smaller than map
    const halfW = width / 2;
    const halfH = height / 2;
    if (mapDef.width > width) {
      this.camX = Math.max(halfW, Math.min(mapDef.width - halfW, this.camX));
    } else {
      this.camX = mapDef.width / 2;
    }
    if (mapDef.height > height) {
      this.camY = Math.max(halfH, Math.min(mapDef.height - halfH, this.camY));
    } else {
      this.camY = mapDef.height / 2;
    }

    // Decaying trauma shake
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const shakeAmt = this.trauma * this.trauma * 12;
    const shakeX = shakeAmt > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmt : 0;
    const shakeY = shakeAmt > 0.1 ? (Math.random() - 0.5) * 2 * shakeAmt : 0;

    ctx.save();
    ctx.fillStyle = '#0b0e16';
    ctx.fillRect(0, 0, width, height);

    const offsetX = Math.round(halfW - this.camX + shakeX);
    const offsetY = Math.round(halfH - this.camY + shakeY);
    ctx.translate(offsetX, offsetY);

    // 1. Ground & Terrain
    this.drawMapGround(ctx, mapDef, nowPerf);

    // 2. Portals
    for (const portal of mapDef.portals) {
      this.drawPortal(ctx, portal, nowPerf);
    }

    // 3. Move Target Marker
    if (params.moveTarget) {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.01);
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(params.moveTarget.x, params.moveTarget.y, 12 + pulse * 5, 7 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Obstacles (Buildings, Trees, Ponds, Pillars)
    this.drawObstacles(ctx, mapDef, nowPerf);

    // 5. Healing Fountain in Town
    if (params.mapId === 'town') {
      this.drawTownFountain(ctx, 740, 620, nowPerf);
    }

    // 6. Loot Drops
    for (const drop of params.loot) {
      this.drawLootDrop(ctx, drop, nowPerf);
    }

    // 7. Monster Windup Telegraphs (drawn on ground below entities)
    for (const mob of params.monsters) {
      if (!mob.alive || mob.aiState !== 'windup') continue;
      this.drawMonsterTelegraph(ctx, mob, nowEpoch);
    }

    // 8. Y-Sorted Actors (NPCs, Monsters, Other Players, Self)
    type DrawItem = { y: number; draw: () => void };
    const drawList: DrawItem[] = [];

    for (const npc of NPCS) {
      if (npc.mapId !== params.mapId) continue;
      drawList.push({
        y: npc.y,
        draw: () => this.drawNpc(ctx, npc, params.quests, nowPerf),
      });
    }

    for (const mob of params.monsters) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef) continue;
      const koElapsed = !mob.alive ? nowEpoch - mob.koAt : 0;
      if (!mob.alive && koElapsed > 380) continue;
      drawList.push({
        y: mob.y,
        draw: () =>
          this.drawMonster(
            ctx,
            mob,
            mDef,
            mob.uid === params.selectedMonsterUid,
            nowEpoch,
            nowPerf,
            koElapsed,
          ),
      });
    }

    for (const node of params.gatheringNodes ?? []) {
      if (!node.alive) continue;
      drawList.push({
        y: node.y,
        draw: () => this.drawGatheringNode(ctx, node, nowPerf),
      });
    }

    for (const peer of params.players) {
      if (peer.id === params.self.id) continue;
      if (peer.activePet) {
        drawList.push({
          y: peer.y - 6,
          draw: () =>
            this.drawCompanionPet(
              ctx,
              peer.x - peer.dirX * 34 - 16,
              peer.y - peer.dirY * 22 - 8,
              peer.activePet!,
              nowPerf,
            ),
        });
      }
      drawList.push({
        y: peer.y,
        draw: () =>
          this.drawPlayer(ctx, {
            id: peer.id,
            name: peer.name,
            race: peer.race,
            classId: peer.classId,
            fashion: peer.fashion ?? createDefaultFashion(),
            x: peer.x,
            y: peer.y,
            dirX: peer.dirX,
            dirY: peer.dirY,
            level: peer.level,
            hp: peer.hp,
            maxHp: peer.maxHp,
            weaponPlus: peer.weaponPlus,
            weaponColor: peer.weaponColor,
            mountRank: peer.mountRank ?? 0,
            rebirthCount: peer.rebirthCount ?? 0,
            isSelf: false,
            lastSwingAt: peer.lastSwingAt,
            buffActive: peer.buffActive,
            nowEpoch,
            nowPerf,
          }),
      });
    }

    if (params.self.activePet) {
      drawList.push({
        y: params.localY - 6,
        draw: () =>
          this.drawCompanionPet(
            ctx,
            params.localX - params.localDirX * 34 - 16,
            params.localY - params.localDirY * 22 - 8,
            params.self.activePet!,
            nowPerf,
          ),
      });
    }

    drawList.push({
      y: params.localY,
      draw: () =>
        this.drawPlayer(ctx, {
          id: params.self.id,
          name: params.self.name,
          race: params.self.race,
          classId: params.self.classId,
          fashion: params.self.fashion ?? createDefaultFashion(),
          x: params.localX,
          y: params.localY,
          dirX: params.localDirX,
          dirY: params.localDirY,
          level: params.self.level,
          hp: params.self.hp,
          maxHp: params.self.maxHp,
          weaponPlus: params.self.equipped.weapon?.plusLevel ?? 0,
          weaponColor: params.self.equipped.weapon?.debiumColor,
          mountRank: params.self.mountRank ?? 0,
          rebirthCount: params.self.rebirthCount ?? 0,
          isSelf: true,
          lastSwingAt: params.self.lastAttackAt,
          buffActive: params.self.buffUntil > nowEpoch,
          nowEpoch,
          nowPerf,
        }),
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 9. Combat Effects & Pooled Particles
    this.updateAndDrawEffects(ctx, nowPerf);
    this.updateAndDrawParticles(ctx, dt);
    this.updateAndDrawTexts(ctx, nowPerf);

    ctx.restore();
  }

  private drawMapGround(ctx: CanvasRenderingContext2D, mapDef: (typeof MAPS)[MapId], nowPerf: number) {
    ctx.fillStyle = mapDef.groundColor;
    ctx.fillRect(0, 0, mapDef.width, mapDef.height);

    const mapImg = getMapBigSpriteImage(mapDef.id);
    if (mapImg.complete && mapImg.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(mapImg, 0, 0, mapDef.width, mapDef.height);
      // Slight atmospheric darkening so characters, monsters, loot, and UI labels read clearly
      ctx.fillStyle = mapDef.isSafeZone ? 'rgba(10, 14, 22, 0.16)' : 'rgba(8, 11, 18, 0.24)';
      ctx.fillRect(0, 0, mapDef.width, mapDef.height);
      ctx.restore();
    } else {
      // Subtle grid while real Asura map texture finishes downloading
      const tileSize = 64;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= mapDef.width; x += tileSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, mapDef.height);
      }
      for (let y = 0; y <= mapDef.height; y += tileSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(mapDef.width, y);
      }
      ctx.stroke();
    }

    // Subtle Boss Altar / Sanctuary Rune Circle overlays where relevant
    ctx.save();
    if (mapDef.id === 'forest' || mapDef.id === 'ruins' || mapDef.id === 'snowfield' || mapDef.id === 'volcano') {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.003);
      const altarPos: Record<string, [number, number, number, string]> = {
        forest: [1620, 750, 175, `rgba(220, 38, 38, ${0.26 + pulse * 0.2})`],
        ruins: [1650, 750, 185, `rgba(244, 63, 94, ${0.26 + pulse * 0.22})`],
        snowfield: [1720, 780, 175, `rgba(56, 189, 248, ${0.26 + pulse * 0.2})`],
        volcano: [1720, 780, 185, `rgba(239, 68, 68, ${0.28 + pulse * 0.22})`],
      };
      const [ax, ay, ar, col] = altarPos[mapDef.id];
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'boss_sanctum') {
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.0035);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.28 + pulse * 0.22})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(1200, 900, 310, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Outer map border frame
    ctx.strokeStyle = 'rgba(146, 108, 53, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, mapDef.width - 16, mapDef.height - 16);
  }

  private drawObstacles(ctx: CanvasRenderingContext2D, mapDef: (typeof MAPS)[MapId], nowPerf: number) {
    for (const obs of mapDef.obstacles) {
      if (obs.kind === 'void') continue;
      ctx.save();
      if (obs.kind === 'water') {
        const g = ctx.createRadialGradient(
          obs.x + obs.w / 2,
          obs.y + obs.h / 2,
          10,
          obs.x + obs.w / 2,
          obs.y + obs.h / 2,
          Math.max(obs.w, obs.h) * 0.65,
        );
        g.addColorStop(0, 'rgba(30, 64, 175, 0.62)');
        g.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        const wave = Math.sin(nowPerf * 0.003 + obs.x) * 4;
        ctx.strokeStyle = 'rgba(219, 234, 254, 0.25)';
        ctx.beginPath();
        ctx.moveTo(obs.x + 24, obs.y + obs.h * 0.45 + wave);
        ctx.lineTo(obs.x + obs.w - 24, obs.y + obs.h * 0.45 - wave);
        ctx.stroke();
      } else if (obs.kind === 'shrine') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.roundRect(obs.x + 6, obs.y + 8, obs.w, obs.h, 8);
        ctx.fill();
        const wallGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
        wallGrad.addColorStop(0, '#44362a');
        wallGrad.addColorStop(1, '#261e17');
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y + 18, obs.w, obs.h - 18, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(217, 160, 72, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
        const roofGrad = ctx.createLinearGradient(obs.x, obs.y - 20, obs.x, obs.y + 26);
        roofGrad.addColorStop(0, '#9a3412');
        roofGrad.addColorStop(1, '#451a03');
        ctx.fillStyle = roofGrad;
        ctx.beginPath();
        ctx.moveTo(obs.x - 12, obs.y + 24);
        ctx.lineTo(obs.x + obs.w / 2, obs.y - 18);
        ctx.lineTo(obs.x + obs.w + 12, obs.y + 24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (obs.label) {
          ctx.font = '700 12px "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(10,12,18,0.92)';
          ctx.fillText(obs.label, obs.x + obs.w / 2 + 1, obs.y + obs.h - 11);
          ctx.fillStyle = '#fde68a';
          ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h - 12);
        }
      } else if (obs.kind === 'tree') {
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(cx, obs.y + obs.h - 6, obs.w * 0.44, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        const canopy = ctx.createRadialGradient(cx - 6, cy - 14, 4, cx, cy - 8, obs.w * 0.5);
        canopy.addColorStop(0, mapDef.id === 'forest' ? '#3b3778' : '#1e5e32');
        canopy.addColorStop(1, mapDef.id === 'forest' ? '#171530' : '#0c2b17');
        ctx.fillStyle = canopy;
        ctx.beginPath();
        ctx.arc(cx, cy - 8, obs.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mapDef.id === 'forest' ? 'rgba(129, 140, 248, 0.35)' : 'rgba(74, 222, 128, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.roundRect(obs.x + 5, obs.y + 7, obs.w, obs.h, 8);
        ctx.fill();
        const rockGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
        rockGrad.addColorStop(0, '#524b44');
        rockGrad.addColorStop(1, '#2d2925');
        ctx.fillStyle = rockGrad;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 152, 108, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawTownFountain(ctx: CanvasRenderingContext2D, x: number, y: number, nowPerf: number) {
    ctx.save();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(x, y, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(x, y, 33, 0, Math.PI * 2);
    ctx.fill();
    const r = 12 + ((nowPerf * 0.02) % 18);
    ctx.strokeStyle = `rgba(191, 219, 254, ${1 - (r - 12) / 18})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawPortal(ctx: CanvasRenderingContext2D, portal: (typeof MAPS)[MapId]['portals'][number], nowPerf: number) {
    ctx.save();
    const rot = nowPerf * 0.0022;
    const grad = ctx.createRadialGradient(portal.x, portal.y, 6, portal.x, portal.y, portal.radius);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
    grad.addColorStop(0.55, 'rgba(99, 102, 241, 0.45)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(portal.x, portal.y, portal.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(portal.x, portal.y, portal.radius - 8, rot, rot + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    const labelY = portal.y < 115 ? portal.y + portal.radius + 18 : portal.y - portal.radius - 10;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(portal.label, portal.x + 1, labelY + 1);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(portal.label, portal.x, labelY);
    ctx.restore();
  }

  private drawLootDrop(ctx: CanvasRenderingContext2D, drop: LootDrop, nowPerf: number) {
    const bob = Math.sin(nowPerf * 0.005 + drop.x) * 3;
    ctx.save();
    if (drop.isMvp) {
      const pulse = 0.55 + 0.45 * Math.sin(nowPerf * 0.007 + drop.x);
      const beamGrad = ctx.createLinearGradient(drop.x, drop.y + 8, drop.x, drop.y - 95);
      beamGrad.addColorStop(0, `rgba(251, 191, 36, ${0.55 * pulse})`);
      beamGrad.addColorStop(0.5, `rgba(244, 63, 94, ${0.32 * pulse})`);
      beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(drop.x - 10, drop.y - 95, 20, 103);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.7 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(drop.x, drop.y + 8, 16, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (drop.gold > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(drop.x, drop.y + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('G', drop.x, drop.y + bob + 3.5);
    } else if (drop.itemId) {
      const itemDef = getItemDef(drop.itemId);
      const drewSprite = drawAsuraItemOnCanvas(
        ctx,
        drop.itemId,
        itemDef?.wikiId,
        drop.x,
        drop.y - 4 + bob,
        28,
      );
      if (!drewSprite) {
        ctx.fillStyle = itemDef?.color ?? '#38bdf8';
        ctx.strokeStyle = drop.isMvp ? '#fde047' : '#0f172a';
        ctx.lineWidth = drop.isMvp ? 2.5 : 2;
        ctx.beginPath();
        ctx.roundRect(drop.x - 9, drop.y - 9 + bob, 18, 18, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = drop.isMvp ? '700 12px "Noto Sans Thai", sans-serif' : '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', drop.x + 1, drop.y - 20 + bob);
      ctx.fillStyle = drop.isMvp ? '#fde047' : '#f8fafc';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', drop.x, drop.y - 21 + bob);
    }
    ctx.restore();
  }

  private drawGatheringNode(ctx: CanvasRenderingContext2D, node: GatheringNodeEntity, nowPerf: number) {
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
    ctx.ellipse(node.x, node.y + 14, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${0.25 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 19 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();

    const drewItem = drawAsuraItemOnCanvas(
      ctx,
      firstItemId,
      sampleWikiId,
      node.x,
      node.y - 2,
      30,
    );
    if (!drewItem) {
      ctx.fillStyle = st.fill;
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(node.x, node.y - 1, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    const label = `[E] ${node.label}`;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(label, node.x + 1, node.y - 23);
    ctx.fillStyle = st.stroke;
    ctx.fillText(label, node.x, node.y - 24);
    ctx.restore();
  }

  private drawCompanionPet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    pet: { petId: number; name: string; imgUrl: string; level: number },
    nowPerf: number,
  ) {
    const proxied = toProxiedMonsterUrl(pet.imgUrl) ?? pet.imgUrl;
    const frame = getAnimatedGifFrame(proxied, nowPerf);
    const hover = frame?.isAnimated ? 0 : Math.sin(nowPerf * 0.006 + pet.petId) * 3.5;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    let labelTop = y - 24;
    if (frame) {
      const h = Math.min(46, Math.max(30, frame.height));
      const w = Math.min(54, h * (frame.width / Math.max(1, frame.height)));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame.drawable, x - w / 2, y + 12 - h + hover, w, h);
      ctx.restore();
      labelTop = y + 12 - h - 6 + hover;
    }

    ctx.textAlign = 'center';
    ctx.font = '600 10px "Noto Sans Thai", sans-serif';
    const label = `${pet.name} Lv.${pet.level}`;
    ctx.fillStyle = 'rgba(10,12,18,0.9)';
    ctx.fillText(label, x + 1, labelTop + 1);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillText(label, x, labelTop);
    ctx.restore();
  }

  private drawNpc(
    ctx: CanvasRenderingContext2D,
    npc: (typeof NPCS)[number],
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
      ctx.drawImage(shadowImg, npc.x - 16, npc.y + 8);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 16, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    let badgeAnchorY = npc.y - 44 + bob;
    if (hasSprite && npcImg) {
      const drawH = Math.min(82, Math.max(54, npcImg.naturalHeight * 1.1));
      const drawW = drawH * (npcImg.naturalWidth / Math.max(1, npcImg.naturalHeight));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(npcImg, npc.x - drawW / 2, npc.y + 16 - drawH, drawW, drawH);
      ctx.restore();
      badgeAnchorY = npc.y + 16 - drawH - 8;
    }

    // Quest indicator or role tag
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
    }

    ctx.textAlign = 'center';
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(badgeText, npc.x + 1, badgeAnchorY + 1);
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, npc.x, badgeAnchorY);

    ctx.font = '600 12px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(npc.name, npc.x + 1, npc.y + 34);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(npc.name, npc.x, npc.y + 33);
    ctx.restore();
  }

  private drawMonsterTelegraph(ctx: CanvasRenderingContext2D, mob: MonsterEntity, nowEpoch: number) {
    ctx.save();
    const remaining = Math.max(0, mob.windupUntil - nowEpoch);
    const total = mob.windupKind === 'aoe' ? 780 : mob.windupKind === 'charge' ? 680 : 520;
    const progress = 1 - Math.min(1, remaining / total);

    if (mob.windupKind === 'aoe') {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mob.windupX, mob.windupY, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(mob.windupX, mob.windupY, 165 * progress, 0, Math.PI * 2);
      ctx.fill();
    } else if (mob.windupKind === 'charge') {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mob.x, mob.y);
      ctx.lineTo(mob.windupX, mob.windupY);
      ctx.stroke();
    } else if (mob.windupKind === 'orb') {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mob.x, mob.y - 8, 22 + progress * 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMonster(
    ctx: CanvasRenderingContext2D,
    mob: MonsterEntity,
    mDef: (typeof MONSTERS)[string],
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
    ctx.translate(mob.x, mob.y);
    ctx.scale(koScale, koScale);

    // Boss Aura Ring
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
      ctx.ellipse(0, mDef.radius * 0.58, mDef.radius + 14, (mDef.radius + 14) * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Selected target ring
    if (isSelected && mob.alive) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, mDef.radius * 0.65, mDef.radius + 8, (mDef.radius + 8) * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, mDef.radius * 0.65, mDef.radius * 0.9, mDef.radius * 0.38, 0, 0, Math.PI * 2);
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
      const drawY = mDef.radius * 0.62 - drawH;
      topOffset = drawY - 12;

      ctx.imageSmoothingEnabled = false;
      if (isHitFlash) {
        ctx.filter = 'brightness(2.2) saturate(0.4)';
      }
      ctx.drawImage(spriteFrame.drawable, -drawW / 2, drawY, drawW, drawH);
      ctx.filter = 'none';
    } else {
      // Minimal summoning silhouette only while real monster GIF finishes decoding on first appearance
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

      ctx.font = mDef.isBoss ? '700 13px "Noto Sans Thai", sans-serif' : '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      const elemTag = mDef.element && mDef.element !== 'ปกติ' ? ` [${mDef.element}]` : '';
      const label = `Lv.${mDef.level} ${mDef.name}${elemTag}`;
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(label, 1, barY - 5);
      ctx.fillStyle = mDef.rank === 'บอส' ? '#fde047' : mDef.isBoss ? '#fdba74' : '#f1f5f9';
      ctx.fillText(label, 0, barY - 6);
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
      x: number;
      y: number;
      dirX: number;
      dirY: number;
      level: number;
      hp: number;
      maxHp: number;
      weaponPlus: number;
      weaponColor?: DebiumColorId;
      mountRank?: number;
      isSelf: boolean;
      lastSwingAt: number;
      buffActive: boolean;
      rebirthCount?: number;
      nowEpoch: number;
      nowPerf: number;
    },
  ) {
    const cls = CLASSES[p.classId] ?? CLASSES.cadet;
    const prev = this.lastPositions.get(p.id) ?? { x: p.x, y: p.y };
    const distMoved = Math.hypot(p.x - prev.x, p.y - prev.y);
    this.lastPositions.set(p.id, { x: p.x, y: p.y });
    if (distMoved > 0.2) {
      this.lastMovedAt.set(p.id, p.nowPerf);
    }
    const isMoving = p.nowPerf - (this.lastMovedAt.get(p.id) ?? -1000) < 160;
    const prevWalk = this.walkDistances.get(p.id) ?? 0;
    const nextWalk = distMoved > 0.2 ? prevWalk + distMoved * 0.14 : prevWalk;
    this.walkDistances.set(p.id, nextWalk);
    const bob = distMoved > 0.2 ? Math.abs(Math.sin(nextWalk)) * 4 : 0;

    drawCharacterSprite(ctx, {
      x: p.x,
      y: p.y,
      scale: 1,
      bob,
      dirX: p.dirX,
      dirY: p.dirY,
      isMoving,
      race: p.race,
      classId: p.classId,
      fashion: p.fashion,
      weaponPlus: p.weaponPlus,
      weaponColor: p.weaponColor,
      mountRank: p.mountRank ?? 0,
      lastSwingAt: p.lastSwingAt,
      buffActive: p.buffActive,
      rebirthCount: p.rebirthCount ?? 0,
      nowEpoch: p.nowEpoch,
      nowPerf: p.nowPerf,
    });

    ctx.save();
    ctx.translate(p.x, p.y);
    // Nameplate & HP Bar
    const barW = 50;
    const barTop = p.fashion.mountId ? -76 : -58;
    ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
    ctx.fillRect(-barW / 2 - 1, barTop, barW + 2, 6);
    ctx.fillStyle = p.isSelf ? '#22c55e' : '#38bdf8';
    ctx.fillRect(-barW / 2, barTop + 1, barW * Math.max(0, Math.min(1, p.hp / p.maxHp)), 4);

    ctx.textAlign = 'center';
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    const plusBadge = p.weaponPlus > 0 ? ` +${p.weaponPlus}` : '';
    const rebBadge = (p.rebirthCount ?? 0) > 0 ? `[จุติ★${p.rebirthCount}] ` : '';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(`${rebBadge}Lv.${p.level} ${p.name}${plusBadge}`, 1, 33);
    ctx.fillStyle = (p.rebirthCount ?? 0) >= 6 ? '#fca5a5' : (p.rebirthCount ?? 0) > 0 ? '#7dd3fc' : p.isSelf ? '#fef08a' : '#e2e8f0';
    ctx.fillText(`${rebBadge}Lv.${p.level} ${p.name}${plusBadge}`, 0, 32);
    ctx.font = '600 10px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.88)';
    ctx.fillText(cls.name, 1, 45);
    ctx.fillStyle = cls.accentColor;
    ctx.fillText(cls.name, 0, 44);

    ctx.restore();
  }

  private updateAndDrawEffects(ctx: CanvasRenderingContext2D, nowPerf: number) {
    for (let i = this.activeEffects.length - 1; i >= 0; i -= 1) {
      const fx = this.activeEffects[i];
      const elapsed = nowPerf - fx.createdAt;
      if (elapsed >= fx.durationMs) {
        this.activeEffects.splice(i, 1);
        continue;
      }
      const t = elapsed / fx.durationMs;
      const alpha = 1 - t;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.kind === 'projectile' && fx.targetX !== undefined && fx.targetY !== undefined) {
        const px = fx.x + (fx.targetX - fx.x) * t;
        const py = fx.y + (fx.targetY - fx.y) * t;
        const tx = fx.x + (fx.targetX - fx.x) * Math.max(0, t - 0.16);
        const ty = fx.y + (fx.targetY - fx.y) * Math.max(0, t - 0.16);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'dash' && fx.targetX !== undefined && fx.targetY !== undefined) {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 7 * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.targetX, fx.targetY);
        ctx.stroke();
      } else if (fx.kind === 'slash') {
        const r = (fx.radius ?? 46) * (0.65 + t * 0.45);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 5 * alpha + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx.x, fx.y - 10, r, -Math.PI * 0.72, Math.PI * 0.28);
        ctx.stroke();
      } else if (fx.kind === 'level_up') {
        const beamGrad = ctx.createLinearGradient(fx.x, fx.y + 12, fx.x, fx.y - 190);
        beamGrad.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(fx.x - 26 * (1 - t * 0.35), fx.y - 190, 52 * (1 - t * 0.35), 202);
      } else {
        const r = (fx.radius ?? 56) * (0.45 + t * 0.65);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4 * alpha + 1;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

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
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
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
      const y = tx.y - t * 38;
      const alpha = t > 0.7 ? (1 - t) / 0.3 : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      if (tx.tone === 'crit') {
        ctx.font = '800 20px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fbbf24';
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
