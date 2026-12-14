import { CLASSES, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import { createDefaultFashion, getItemDef } from '../shared/rules';
import { drawCharacterSprite } from './characterSprite';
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
  private monsterImgCache = new Map<string, HTMLImageElement>();

  private getMonsterImage(url?: string): HTMLImageElement | null {
    if (!url || typeof Image === 'undefined') return null;
    let img = this.monsterImgCache.get(url);
    if (!img) {
      img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      this.monsterImgCache.set(url, img);
    }
    return img;
  }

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

    // Subtle cobblestone or terrain tile grid
    const tileSize = 64;
    ctx.strokeStyle = mapDef.id === 'town' ? 'rgba(255, 240, 200, 0.06)' : 'rgba(255, 255, 255, 0.03)';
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

    // Dirt/stone main road connecting portals
    ctx.save();
    if (mapDef.id === 'town') {
      ctx.fillStyle = '#3f382e';
      ctx.fillRect(280, 480, 1100, 120);
      ctx.fillRect(680, 290, 120, 440);
      // Flagstone border curb
      ctx.strokeStyle = 'rgba(217, 160, 72, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(280, 480, 1100, 120);
      // Plaza medallion
      ctx.strokeStyle = 'rgba(217, 160, 72, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(740, 540, 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(740, 540, 96, 0, Math.PI * 2);
      ctx.stroke();
      // Warm glowing paper lanterns along main town avenue
      const lanternSpots = [
        [360, 470],
        [560, 470],
        [920, 470],
        [1140, 470],
        [360, 610],
        [560, 610],
        [920, 610],
        [1140, 610],
      ];
      for (const [lx, ly] of lanternSpots) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(lx - 2, ly - 10, 4, 14);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(lx, ly - 12, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mapDef.id === 'meadow') {
      ctx.fillStyle = '#384b32';
      ctx.fillRect(80, 595, 1740, 90);
      // Grass tufts & wildflowers
      for (let i = 0; i < 64; i += 1) {
        const fx = ((i * 293) % (mapDef.width - 120)) + 60;
        const fy = ((i * 179) % (mapDef.height - 120)) + 60;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(250, 204, 21, 0.42)' : 'rgba(74, 222, 128, 0.25)';
        ctx.beginPath();
        ctx.arc(fx, fy, i % 3 === 0 ? 3.2 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mapDef.id === 'forest') {
      ctx.fillStyle = '#26253b';
      ctx.fillRect(80, 710, 1540, 100);
      // Boss Altar Rune Circle
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.003);
      ctx.strokeStyle = `rgba(220, 38, 38, ${0.32 + pulse * 0.25})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1620, 750, 180, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1620, 750, 120, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'ruins') {
      ctx.fillStyle = '#332030';
      ctx.fillRect(80, 700, 1560, 100);
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.0035);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + pulse * 0.28})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1650, 750, 190, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1650, 750, 125, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'snowfield') {
      ctx.fillStyle = '#243d58';
      ctx.fillRect(80, 750, 2020, 100);
      for (let i = 0; i < 80; i += 1) {
        const fx = ((i * 313) % (mapDef.width - 120)) + 60;
        const fy = ((i * 197) % (mapDef.height - 120)) + 60;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.32)' : 'rgba(125, 211, 252, 0.22)';
        ctx.beginPath();
        ctx.arc(fx, fy, i % 3 === 0 ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.003);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 + pulse * 0.25})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1720, 780, 175, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'volcano') {
      ctx.fillStyle = '#3d1e1e';
      ctx.fillRect(80, 750, 2020, 100);
      for (let i = 0; i < 42; i += 1) {
        const lx = ((i * 347) % (mapDef.width - 160)) + 80;
        const ly = ((i * 229) % (mapDef.height - 160)) + 80;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 24, 8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.004);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + pulse * 0.3})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1720, 780, 185, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapDef.id === 'boss_sanctum') {
      ctx.fillStyle = '#2d2045';
      ctx.fillRect(90, 845, 2220, 110);
      ctx.fillRect(1145, 140, 110, 1520);
      const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.0035);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.36 + pulse * 0.28})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1200, 900, 320, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1200, 900, 210, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Procedural roads radiating from center toward every connected portal
      ctx.strokeStyle = mapDef.groundAccent;
      ctx.lineWidth = 44;
      ctx.lineCap = 'round';
      for (const pt of mapDef.portals) {
        ctx.beginPath();
        ctx.moveTo(mapDef.spawnX, mapDef.spawnY);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      // Subtle ambient terrain accents
      for (let i = 0; i < 40; i += 1) {
        const fx = ((i * 293 + mapDef.width) % (mapDef.width - 140)) + 70;
        const fy = ((i * 197 + mapDef.height) % (mapDef.height - 140)) + 70;
        ctx.fillStyle = mapDef.isSafeZone
          ? 'rgba(251, 191, 36, 0.14)'
          : 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.arc(fx, fy, i % 3 === 0 ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Center medallion
      ctx.strokeStyle = mapDef.isSafeZone ? 'rgba(251, 191, 36, 0.36)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mapDef.spawnX, mapDef.spawnY, 88, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Outer map border frame
    ctx.strokeStyle = '#926c35';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, mapDef.width - 16, mapDef.height - 16);
  }

  private drawObstacles(ctx: CanvasRenderingContext2D, mapDef: (typeof MAPS)[MapId], nowPerf: number) {
    for (const obs of mapDef.obstacles) {
      ctx.save();
      if (obs.kind === 'water') {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
        ctx.lineWidth = 3;
        ctx.stroke();
        const wave = Math.sin(nowPerf * 0.003 + obs.x) * 4;
        ctx.strokeStyle = 'rgba(219, 234, 254, 0.35)';
        ctx.beginPath();
        ctx.moveTo(obs.x + 24, obs.y + obs.h * 0.45 + wave);
        ctx.lineTo(obs.x + obs.w - 24, obs.y + obs.h * 0.45 - wave);
        ctx.stroke();
      } else if (obs.kind === 'shrine') {
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(obs.x + 8, obs.y + 12, obs.w, obs.h);
        // Stone plinth & timber wall base
        ctx.fillStyle = '#383129';
        ctx.fillRect(obs.x, obs.y + 24, obs.w, obs.h - 24);
        ctx.strokeStyle = '#785a32';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y + 24, obs.w, obs.h - 24);
        // Wooden pillars & warm doorway
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(obs.x + 14, obs.y + 30, 10, obs.h - 32);
        ctx.fillRect(obs.x + obs.w - 24, obs.y + 30, 10, obs.h - 32);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(obs.x + obs.w / 2 - 16, obs.y + obs.h - 38, 32, 36);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(obs.x + obs.w / 2 - 12, obs.y + obs.h - 34, 24, 32);
        // Thai tiered roof with golden gable trim & spire
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.moveTo(obs.x - 16, obs.y + 28);
        ctx.lineTo(obs.x + obs.w / 2, obs.y - 24);
        ctx.lineTo(obs.x + obs.w + 16, obs.y + 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Roof spire ornament
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.w / 2 - 5, obs.y - 22);
        ctx.lineTo(obs.x + obs.w / 2, obs.y - 36);
        ctx.lineTo(obs.x + obs.w / 2 + 5, obs.y - 22);
        ctx.fill();
        if (obs.label) {
          ctx.font = '700 13px "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(10,12,18,0.9)';
          ctx.fillText(obs.label, obs.x + obs.w / 2 + 1, obs.y + 53);
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + 52);
        }
      } else if (obs.kind === 'tree') {
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(cx, obs.y + obs.h - 6, obs.w * 0.44, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(cx - 10, cy, 20, obs.h * 0.45);
        ctx.fillStyle = mapDef.id === 'forest' ? '#312e81' : '#166534';
        ctx.beginPath();
        ctx.arc(cx, cy - 8, obs.w * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mapDef.id === 'forest' ? '#4f46e5' : '#22c55e';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Carved Thai stone stupa / rock monument
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
        ctx.fillStyle = '#47423c';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
        ctx.fill();
        ctx.strokeStyle = '#927850';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#635b52';
        ctx.beginPath();
        ctx.roundRect(obs.x + 14, obs.y + 14, obs.w - 28, obs.h - 28, 6);
        ctx.fill();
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
      ctx.lineWidth = 2;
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
      ctx.fillStyle = itemDef?.color ?? '#38bdf8';
      ctx.strokeStyle = drop.isMvp ? '#fde047' : '#0f172a';
      ctx.lineWidth = drop.isMvp ? 2.5 : 2;
      ctx.beginPath();
      ctx.roundRect(drop.x - 9, drop.y - 9 + bob, 18, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.font = drop.isMvp ? '700 12px "Noto Sans Thai", sans-serif' : '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,12,18,0.92)';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', drop.x + 1, drop.y - 13 + bob);
      ctx.fillStyle = drop.isMvp ? '#fde047' : '#f8fafc';
      ctx.fillText(itemDef?.name ?? 'ไอเทม', drop.x, drop.y - 14 + bob);
    }
    ctx.restore();
  }

  private drawGatheringNode(ctx: CanvasRenderingContext2D, node: GatheringNodeEntity, nowPerf: number) {
    const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.004 + node.x * 0.03);
    const palette: Record<number, { fill: string; stroke: string; glyph: string }> = {
      9002: { fill: '#15803d', stroke: '#86efac', glyph: 'สมุนไพร' },
      9003: { fill: '#475569', stroke: '#cbd5e1', glyph: 'แร่' },
      9005: { fill: '#7e22ce', stroke: '#e9d5ff', glyph: 'อัญมณี' },
      9006: { fill: '#92400e', stroke: '#fcd34d', glyph: 'ไม้' },
      9007: { fill: '#ca8a04', stroke: '#fef08a', glyph: 'ผลผลิต' },
    };
    const st = palette[node.profId] ?? palette[9003];
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(node.x, node.y + 14, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${0.25 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 20 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = st.fill;
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (node.profId === 9003 || node.profId === 9005) {
      ctx.moveTo(node.x, node.y - 16);
      ctx.lineTo(node.x + 15, node.y - 2);
      ctx.lineTo(node.x + 10, node.y + 13);
      ctx.lineTo(node.x - 10, node.y + 13);
      ctx.lineTo(node.x - 15, node.y - 2);
      ctx.closePath();
    } else {
      ctx.arc(node.x, node.y - 1, 14, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    const label = `[E] ${node.label}`;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(label, node.x + 1, node.y - 22);
    ctx.fillStyle = st.stroke;
    ctx.fillText(label, node.x, node.y - 23);
    ctx.restore();
  }

  private drawCompanionPet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    pet: { petId: number; name: string; imgUrl: string; level: number },
    nowPerf: number,
  ) {
    const hover = Math.sin(nowPerf * 0.006 + pet.petId) * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = this.getMonsterImage(pet.imgUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      const h = 34;
      const w = Math.min(44, h * (img.naturalWidth / Math.max(1, img.naturalHeight)));
      ctx.drawImage(img, x - w / 2, y + 12 - h + hover, w, h);
    } else {
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y + hover, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = '600 10px "Noto Sans Thai", sans-serif';
    const label = `${pet.name} Lv.${pet.level}`;
    ctx.fillStyle = 'rgba(10,12,18,0.9)';
    ctx.fillText(label, x + 1, y - 24 + hover);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillText(label, x, y - 25 + hover);
    ctx.restore();
  }

  private drawNpc(
    ctx: CanvasRenderingContext2D,
    npc: (typeof NPCS)[number],
    quests: QuestProgress[],
    nowPerf: number,
  ) {
    const bob = Math.sin(nowPerf * 0.003 + npc.x) * 1.5;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 18, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Robe body
    ctx.fillStyle = npc.color;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(npc.x - 13, npc.y - 12 + bob, 26, 28, 7);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f5cfa0';
    ctx.beginPath();
    ctx.arc(npc.x, npc.y - 20 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes on NPC
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(npc.x - 3.5, npc.y - 19 + bob, 1.5, 0, Math.PI * 2);
    ctx.arc(npc.x + 3.5, npc.y - 19 + bob, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Hat / Crown accent
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(npc.x - 13, npc.y - 24 + bob);
    ctx.lineTo(npc.x, npc.y - 36 + bob);
    ctx.lineTo(npc.x + 13, npc.y - 24 + bob);
    ctx.closePath();
    ctx.fill();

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
    ctx.fillText(badgeText, npc.x + 1, npc.y - 43 + bob);
    ctx.fillStyle = badgeColor;
    ctx.fillText(badgeText, npc.x, npc.y - 44 + bob);

    ctx.font = '600 12px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    ctx.fillText(npc.name, npc.x + 1, npc.y + 35);
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(npc.name, npc.x, npc.y + 34);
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

    const bounce = Math.sin(nowPerf * 0.006 + mob.homeX) * 2.2;
    const squashX = 1 + bounce * 0.02;
    const squashY = 1 - bounce * 0.02;

    const spriteImg = this.getMonsterImage(mDef.wikiImgUrl);
    const hasLoadedSprite = Boolean(spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0);
    let topOffset = -mDef.radius - (mDef.isBoss ? 34 : 18);

    ctx.save();
    ctx.scale(squashX, squashY);

    if (hasLoadedSprite && spriteImg) {
      const targetMaxH = mDef.rank === 'บอส' ? 114 : mDef.isBoss ? 86 : 62;
      const aspect = spriteImg.naturalWidth / Math.max(1, spriteImg.naturalHeight);
      const drawH = Math.min(targetMaxH, Math.max(46, spriteImg.naturalHeight * 1.15));
      const drawW = Math.min(targetMaxH * 1.45, drawH * aspect);
      const drawY = mDef.radius * 0.62 - drawH;
      topOffset = drawY - 12;

      if (isHitFlash) {
        ctx.filter = 'brightness(2.2) saturate(0.4)';
      }
      ctx.drawImage(spriteImg, -drawW / 2, drawY, drawW, drawH);
      ctx.filter = 'none';
    } else if (mDef.id === 'slime_green' || mDef.id === 'slime_fire') {
      ctx.fillStyle = isHitFlash ? '#ffffff' : mDef.color;
      ctx.strokeStyle = mDef.accentColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, mDef.radius, Math.PI, 0);
      ctx.quadraticCurveTo(mDef.radius, mDef.radius * 0.68, 0, mDef.radius * 0.68);
      ctx.quadraticCurveTo(-mDef.radius, mDef.radius * 0.68, -mDef.radius, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-7, -8, 6, 3.5, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-6, 1, 2.6, 0, Math.PI * 2);
      ctx.arc(6, 1, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (mDef.id === 'rabbit') {
      ctx.fillStyle = isHitFlash ? '#ffffff' : mDef.color;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-7, -20, 4, 12, -0.2, 0, Math.PI * 2);
      ctx.ellipse(7, -20, 4, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, mDef.radius * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mDef.accentColor;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(0, -28);
      ctx.lineTo(4, -14);
      ctx.fill();
    } else if (mDef.id === 'boar') {
      ctx.fillStyle = isHitFlash ? '#ffffff' : mDef.color;
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, mDef.radius, mDef.radius * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(-14, 6);
      ctx.lineTo(-24, -4);
      ctx.lineTo(-10, 12);
      ctx.moveTo(14, 6);
      ctx.lineTo(24, -4);
      ctx.lineTo(10, 12);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-8, -4, 3, 0, Math.PI * 2);
      ctx.arc(8, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (mDef.isBoss) {
      ctx.fillStyle = isHitFlash ? '#ffffff' : mDef.color;
      ctx.strokeStyle = mDef.accentColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-30, -34, 60, 62, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mDef.accentColor;
      ctx.beginPath();
      ctx.moveTo(-20, -32);
      ctx.lineTo(0, -58);
      ctx.lineTo(20, -32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-10, -10, 4, 0, Math.PI * 2);
      ctx.arc(10, -10, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isHitFlash ? '#ffffff' : mDef.color;
      ctx.strokeStyle = mDef.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, mDef.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-6, -3, 2.5, 0, Math.PI * 2);
      ctx.arc(6, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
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
    const barTop = p.fashion.mountId ? -56 : -48;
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
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'dash' && fx.targetX !== undefined && fx.targetY !== undefined) {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.targetX, fx.targetY);
        ctx.stroke();
      } else if (fx.kind === 'level_up') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.fillRect(fx.x - 28 * (1 - t * 0.4), fx.y - 180, 56 * (1 - t * 0.4), 190);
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
