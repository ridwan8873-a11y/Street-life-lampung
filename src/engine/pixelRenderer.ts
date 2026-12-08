import {
  Building,
  GraphicsQuality,
  NPCEntity,
  OutfitId,
  Particle,
  PlayerState,
  SkidMark,
  StreetLamp,
  TileType,
  TimePhase,
  TrafficLight,
  TreeProp,
  WeatherType,
  WorldPickup,
  WorldVehicle,
} from '../types/game';
import { OUTFIT_CATALOG } from '../data/catalogData';
import { TILE_SIZE, WORLD_COLS, WORLD_ROWS, getTile } from '../data/worldData';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

export class PixelWorldRenderer {
  private tileCache: Map<string, HTMLCanvasElement> = new Map();
  private rainDrops: RainDrop[] = [];

  constructor() {
    this.initRain();
  }

  private initRain() {
    this.rainDrops = [];
    for (let i = 0; i < 160; i++) {
      this.rainDrops.push({
        x: Math.random() * 1600,
        y: Math.random() * 1000,
        len: 10 + Math.random() * 10,
        speed: 620 + Math.random() * 240,
      });
    }
  }

  private getTileVariantCanvas(type: TileType, variant: number, waterFrame: number): HTMLCanvasElement {
    const key = type === 'WATER' || type === 'DEEP_WATER' || type === 'RICE_FIELD'
      ? `${type}_${variant}_${waterFrame}`
      : `${type}_${variant}`;
    const cached = this.tileCache.get(key);
    if (cached) return cached;

    const c = document.createElement('canvas');
    c.width = TILE_SIZE;
    c.height = TILE_SIZE;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };

    switch (type) {
      case 'GRASS': {
        px(0, 0, 32, 32, '#2d6a3e');
        px(0, 0, 16, 16, variant % 2 === 0 ? '#317344' : '#2a633a');
        px(16, 16, 16, 16, variant % 2 === 0 ? '#2a633a' : '#317344');
        // Pixel grass tufts
        const ox = (variant * 7) % 20;
        const oy = (variant * 11) % 20;
        px(ox + 2, oy + 4, 2, 4, '#439656');
        px(ox + 5, oy + 2, 2, 6, '#4da861');
        px((ox + 15) % 28, (oy + 17) % 28, 2, 4, '#21502e');
        px((ox + 21) % 28, (oy + 9) % 28, 2, 2, '#65c477');
        break;
      }
      case 'HILL': {
        px(0, 0, 32, 32, '#1f4e2e');
        px(0, 0, 32, 6, '#2e6e42');
        px(2, 10, 12, 4, '#285e38');
        px(16, 18, 14, 4, '#183d24');
        px(6, 24, 18, 4, '#255835');
        break;
      }
      case 'SAND': {
        px(0, 0, 32, 32, '#e6c88a');
        px((variant * 9) % 26, (variant * 5) % 26, 4, 2, '#d8b775');
        px((variant * 13 + 7) % 26, (variant * 17 + 3) % 26, 2, 2, '#f2d9a2');
        px((variant * 3 + 14) % 26, (variant * 19 + 11) % 26, 2, 2, '#c9a663');
        break;
      }
      case 'WATER': {
        px(0, 0, 32, 32, '#0284c7');
        const shift = (waterFrame * 4 + variant * 6) % 32;
        px(shift, 6, 10, 2, '#38bdf8');
        px((shift + 16) % 28, 18, 8, 2, '#7dd3fc');
        px((shift + 8) % 28, 26, 12, 2, '#0369a1');
        break;
      }
      case 'DEEP_WATER': {
        px(0, 0, 32, 32, '#0c4a6e');
        const shift = (waterFrame * 3 + variant * 8) % 32;
        px(shift, 10, 8, 2, '#0369a1');
        px((shift + 14) % 26, 22, 10, 2, '#075985');
        break;
      }
      case 'ASPHALT': {
        px(0, 0, 32, 32, '#1e2430');
        // Subtle asphalt grain
        px((variant * 7) % 28, (variant * 11) % 28, 2, 2, '#272f3d');
        px((variant * 13 + 10) % 28, (variant * 5 + 15) % 28, 2, 2, '#161b24');
        px((variant * 17 + 4) % 28, (variant * 19 + 6) % 28, 2, 2, '#2e3748');
        break;
      }
      case 'SIDEWALK': {
        px(0, 0, 32, 32, '#64748b');
        px(0, 0, 30, 30, '#7c8ba1');
        px(1, 1, 13, 13, '#8897ad');
        px(16, 1, 13, 13, '#8291a7');
        px(1, 16, 13, 13, '#8291a7');
        px(16, 16, 13, 13, '#8897ad');
        break;
      }
      case 'CROSSWALK': {
        px(0, 0, 32, 32, '#1e2430');
        px(2, 4, 28, 6, '#e2e8f0');
        px(2, 18, 28, 6, '#e2e8f0');
        break;
      }
      case 'DIRT_ROAD': {
        px(0, 0, 32, 32, '#8b5e34');
        px((variant * 5) % 26, (variant * 9) % 26, 4, 2, '#a47143');
        px((variant * 11 + 8) % 26, (variant * 15 + 3) % 26, 3, 2, '#6f4723');
        px(4, 10, 24, 2, '#7c512a');
        px(4, 22, 24, 2, '#7c512a');
        break;
      }
      case 'BRIDGE': {
        px(0, 0, 32, 32, '#5c3d24');
        for (let y = 0; y < 32; y += 6) {
          px(0, y, 32, 4, '#7c5333');
          px(0, y + 4, 32, 2, '#432b18');
        }
        px(0, 0, 3, 32, '#cbd5e1');
        px(29, 0, 3, 32, '#cbd5e1');
        break;
      }
      case 'DOCK': {
        px(0, 0, 32, 32, '#6b4423');
        for (let x = 0; x < 32; x += 6) {
          px(x, 0, 4, 32, '#8c5a30');
          px(x + 4, 0, 2, 32, '#4a2e16');
        }
        px(2, 2, 4, 4, '#94a3b8');
        break;
      }
      case 'PLAZA': {
        px(0, 0, 32, 32, '#b45309');
        px(1, 1, 30, 30, '#d97706');
        px(4, 4, 24, 24, '#fef3c7');
        px(10, 10, 12, 12, '#991b1b');
        px(13, 13, 6, 6, '#f59e0b');
        break;
      }
      case 'RICE_FIELD': {
        px(0, 0, 32, 32, '#3f7d3a');
        const shimmer = (waterFrame + variant) % 4;
        px(0, 2, 32, 5, shimmer === 0 ? '#38bdf8' : '#2f6c5a');
        px(0, 14, 32, 5, shimmer === 2 ? '#38bdf8' : '#2f6c5a');
        for (let x = 2; x < 30; x += 6) {
          px(x, 6, 2, 6, '#65a30d');
          px(x + 2, 18, 2, 6, '#84cc16');
        }
        break;
      }
      case 'PLANTATION': {
        px(0, 0, 32, 32, '#3b5229');
        px(3, 3, 10, 10, '#2d6a3e');
        px(5, 5, 6, 6, '#4d9c5a');
        px(18, 16, 10, 10, '#2d6a3e');
        px(20, 18, 6, 6, '#84cc16');
        px(20, 4, 4, 4, '#dc2626'); // Coffee berries
        break;
      }
    }

    this.tileCache.set(key, c);
    return c;
  }

  public getTimeLighting(timeOfDay: number): {
    phase: TimePhase;
    tint: string;
    tintAlpha: number;
    shadowDx: number;
    shadowDy: number;
    lightsOn: boolean;
  } {
    if (timeOfDay >= 5.5 && timeOfDay < 9.5) {
      return {
        phase: 'PAGI',
        tint: '#fde68a',
        tintAlpha: 0.08,
        shadowDx: -8,
        shadowDy: 6,
        lightsOn: timeOfDay < 6.4,
      };
    } else if (timeOfDay >= 9.5 && timeOfDay < 15.5) {
      return {
        phase: 'SIANG',
        tint: '#ffffff',
        tintAlpha: 0,
        shadowDx: 4,
        shadowDy: 7,
        lightsOn: false,
      };
    } else if (timeOfDay >= 15.5 && timeOfDay < 18.8) {
      return {
        phase: 'SORE',
        tint: '#ea580c',
        tintAlpha: 0.2,
        shadowDx: 10,
        shadowDy: 5,
        lightsOn: timeOfDay > 17.3,
      };
    } else {
      return {
        phase: 'MALAM',
        tint: '#060c1f',
        tintAlpha: 0.56,
        shadowDx: 5,
        shadowDy: 5,
        lightsOn: true,
      };
    }
  }

  public renderWorld(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    camX: number,
    camY: number,
    timeSec: number,
    timeOfDay: number,
    weather: WeatherType,
    quality: GraphicsQuality,
    tiles: TileType[],
    buildings: Building[],
    trees: TreeProp[],
    lamps: StreetLamp[],
    trafficLights: TrafficLight[],
    vehicles: WorldVehicle[],
    npcs: NPCEntity[],
    player: PlayerState,
    pickups: WorldPickup[],
    particles: Particle[],
    skidMarks: SkidMark[],
    activeMissionTarget: { x: number; y: number; label: string } | null
  ) {
    ctx.imageSmoothingEnabled = false;
    const lighting = this.getTimeLighting(timeOfDay);
    const lightsActive = lighting.lightsOn || weather === 'HUJAN';
    const waterFrame = Math.floor(timeSec * 3) % 4;

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endCol = Math.min(WORLD_COLS - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endRow = Math.min(WORLD_ROWS - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    // 1. Render Terrain Tiles
    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = getTile(tiles, c, r);
        const variant = (c * 7 + r * 13) & 3;
        const sprite = this.getTileVariantCanvas(tile, variant, waterFrame);
        const wx = c * TILE_SIZE;
        const wy = r * TILE_SIZE;
        ctx.drawImage(sprite, wx, wy);

        // Road lane markings for ASPHALT
        if (tile === 'ASPHALT') {
          const up = getTile(tiles, c, r - 1);
          const down = getTile(tiles, c, r + 1);
          const left = getTile(tiles, c - 1, r);
          const right = getTile(tiles, c + 1, r);
          if (up === 'ASPHALT' && down === 'ASPHALT' && (left !== 'ASPHALT' || right !== 'ASPHALT')) {
            // Vertical road center yellow dashes
            if (r % 2 === 0) {
              ctx.fillStyle = '#eab308';
              ctx.fillRect(wx + 15, wy + 6, 2, 20);
            }
          } else if (left === 'ASPHALT' && right === 'ASPHALT' && (up !== 'ASPHALT' || down !== 'ASPHALT')) {
            // Horizontal road center yellow dashes
            if (c % 2 === 0) {
              ctx.fillStyle = '#eab308';
              ctx.fillRect(wx + 6, wy + 15, 20, 2);
            }
          }
        }
      }
    }

    // 2. Wet Road Reflections when raining (High/Medium quality)
    if (weather === 'HUJAN' && quality !== 'LOW') {
      ctx.save();
      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          if (getTile(tiles, c, r) === 'ASPHALT' && (c + r) % 3 === 0) {
            const wx = c * TILE_SIZE;
            const wy = r * TILE_SIZE;
            ctx.fillStyle = lightsActive
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(148, 163, 184, 0.12)';
            ctx.fillRect(wx + 4, wy + 8, 22, 10);
          }
        }
      }
      // Mirror vehicle/lamp light pools on wet asphalt
      if (lightsActive) {
        for (const lamp of lamps) {
          if (lamp.x < camX - 100 || lamp.x > camX + viewW + 100 || lamp.y < camY - 100 || lamp.y > camY + viewH + 100) {
            continue;
          }
          ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
          ctx.fillRect(lamp.x - 10, lamp.y + 8, 20, 34);
        }
      }
      ctx.restore();
    }

    // 3. Skid Marks
    for (const sm of skidMarks) {
      ctx.strokeStyle = `rgba(15, 23, 42, ${sm.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sm.x1, sm.y1);
      ctx.lineTo(sm.x2, sm.y2);
      ctx.stroke();
    }

    // 4. World Pickups
    for (const pk of pickups) {
      if (pk.collected) continue;
      if (pk.x < camX - 60 || pk.x > camX + viewW + 60 || pk.y < camY - 60 || pk.y > camY + viewH + 60) continue;
      const bob = Math.round(Math.sin(timeSec * 4 + pk.x) * 3);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(pk.x - 8, pk.y + 6, 16, 5);
      if (pk.kind === 'CASH') {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(pk.x - 9, pk.y - 6 + bob, 18, 12);
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(pk.x - 5, pk.y - 3 + bob, 10, 6);
      } else if (pk.kind === 'MEDKIT') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(pk.x - 9, pk.y - 7 + bob, 18, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(pk.x - 2, pk.y - 4 + bob, 4, 8);
        ctx.fillRect(pk.x - 4, pk.y - 2 + bob, 8, 4);
      } else {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(pk.x - 7, pk.y - 7 + bob, 14, 14);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(pk.x - 4, pk.y - 4 + bob, 8, 5);
      }
    }

    // 5. Active Mission Ground Beacon
    if (activeMissionTarget) {
      const pulse = 1 + Math.sin(timeSec * 5) * 0.14;
      const rad = 32 * pulse;
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(activeMissionTarget.x, activeMissionTarget.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.beginPath();
      ctx.arc(activeMissionTarget.x, activeMissionTarget.y, rad * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Building Drop Shadows & Structures
    const visibleBuildings = buildings.filter(
      (b) =>
        b.x + b.w + 80 >= camX &&
        b.x - 80 <= camX + viewW &&
        b.y + b.h + 80 >= camY &&
        b.y - 80 <= camY + viewH
    );

    if (quality !== 'LOW') {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      for (const b of visibleBuildings) {
        const mult = Math.min(2.4, 0.8 + b.floors * 0.28);
        ctx.fillRect(
          b.x + lighting.shadowDx * mult,
          b.y + lighting.shadowDy * mult,
          b.w,
          b.h
        );
      }
    }

    for (const b of visibleBuildings) {
      this.drawBuilding(ctx, b, lightsActive, timeSec);
    }

    // 7. Vehicles
    const visibleVehicles = vehicles.filter(
      (v) => v.x + 120 >= camX && v.x - 120 <= camX + viewW && v.y + 120 >= camY && v.y - 120 <= camY + viewH
    );
    for (const v of visibleVehicles) {
      this.drawVehicle(ctx, v, lightsActive, timeSec, quality);
    }

    // 8. NPCs
    for (const npc of npcs) {
      if (npc.x < camX - 60 || npc.x > camX + viewW + 60 || npc.y < camY - 60 || npc.y > camY + viewH + 60) {
        continue;
      }
      this.drawCharacter(
        ctx,
        npc.x,
        npc.y,
        npc.angle,
        npc.walkPhase,
        npc.shirtColor,
        npc.pantsColor,
        npc.role === 'POLICE' ? '#1e3a8a' : null,
        '#f5d0a9',
        npc.hairColor,
        npc.role === 'POLICE' ? '#facc15' : '#0f172a'
      );
      if (npc.speechText && npc.speechTimer > 0) {
        ctx.save();
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(npc.speechText).width;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(npc.x - tw / 2 - 6, npc.y - 34, tw + 12, 18);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.strokeRect(npc.x - tw / 2 - 6, npc.y - 34, tw + 12, 18);
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(npc.speechText, npc.x, npc.y - 21);
        ctx.restore();
      }
    }

    // 9. Player (if on foot)
    if (!player.inVehicleUid) {
      const outfit = OUTFIT_CATALOG.find((o) => o.id === player.equippedOutfit) || OUTFIT_CATALOG[0];
      this.drawCharacter(
        ctx,
        player.x,
        player.y,
        player.angle,
        player.walkPhase,
        outfit.shirtColor,
        outfit.pantsColor,
        outfit.hatColor,
        '#eec39a',
        '#18181b',
        outfit.accentColor,
        true
      );
    }

    // 10. Trees & Swaying Tropical Foliage
    for (const tree of trees) {
      if (tree.x < camX - 70 || tree.x > camX + viewW + 70 || tree.y < camY - 70 || tree.y > camY + viewH + 70) {
        continue;
      }
      this.drawTree(ctx, tree, timeSec, lighting.shadowDx, lighting.shadowDy, quality);
    }

    // 11. Traffic Lights & Street Lamps
    for (const tl of trafficLights) {
      if (tl.x < camX - 80 || tl.x > camX + viewW + 80 || tl.y < camY - 80 || tl.y > camY + viewH + 80) continue;
      this.drawTrafficLight(ctx, tl);
    }

    for (const lamp of lamps) {
      if (lamp.x < camX - 80 || lamp.x > camX + viewW + 80 || lamp.y < camY - 80 || lamp.y > camY + viewH + 80) continue;
      ctx.fillStyle = '#334155';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = lightsActive ? '#fef08a' : '#94a3b8';
      ctx.fillRect(lamp.x - 4, lamp.y - 19, 8, 5);
    }

    // 12. Particles (Smoke, Exhaust, Sparks, Dust)
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 13. Weather & Day/Night Ambient Overlay + Dynamic Light Cones
    if (weather === 'MENDUNG') {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.24)';
      ctx.fillRect(0, 0, viewW, viewH);
    } else if (weather === 'HUJAN') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    if (lighting.tintAlpha > 0) {
      ctx.fillStyle = lighting.tint;
      ctx.globalAlpha = lighting.tintAlpha;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.globalAlpha = 1;
    }

    // Additive Night/Rain Streetlamp Glow & Vehicle Headlights
    if (lightsActive && quality !== 'LOW') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(-Math.round(camX), -Math.round(camY));

      for (const lamp of lamps) {
        if (lamp.x < camX - 120 || lamp.x > camX + viewW + 120 || lamp.y < camY - 120 || lamp.y > camY + viewH + 120) {
          continue;
        }
        const grad = ctx.createRadialGradient(lamp.x, lamp.y - 14, 4, lamp.x, lamp.y - 14, 72);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y - 14, 72, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const v of visibleVehicles) {
        if (v.isTraffic || v.uid === player.inVehicleUid || v.sirenOn) {
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(v.angle);
          // Forward headlight beam
          const hGrad = ctx.createLinearGradient(0, 0, 145, 0);
          hGrad.addColorStop(0, 'rgba(254, 249, 195, 0.36)');
          hGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.moveTo(v.height * 0.45, -v.width * 0.32);
          ctx.lineTo(v.height * 0.45 + 145, -44);
          ctx.lineTo(v.height * 0.45 + 145, 44);
          ctx.lineTo(v.height * 0.45, v.width * 0.32);
          ctx.closePath();
          ctx.fill();

          if (v.sirenOn) {
            const flash = Math.floor(timeSec * 10) % 2 === 0;
            const sGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 80);
            sGrad.addColorStop(0, flash ? 'rgba(239, 68, 68, 0.45)' : 'rgba(59, 130, 246, 0.45)');
            sGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 80, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      ctx.restore();
    }

    // 14. Rain Particle Streaks
    if (weather === 'HUJAN') {
      const count = quality === 'HIGH' ? this.rainDrops.length : quality === 'MEDIUM' ? 95 : 45;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const d = this.rainDrops[i];
        d.x = (d.x - d.speed * 0.0055 + viewW) % viewW;
        d.y = (d.y + d.speed * 0.016) % viewH;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + d.len);
      }
      ctx.stroke();
    }
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    b: Building,
    lightsActive: boolean,
    timeSec: number
  ) {
    // Facade bottom wall (3/4 top-down depth)
    const wallH = Math.min(28, 10 + b.floors * 3);
    ctx.fillStyle = b.wallColor;
    ctx.fillRect(b.x, b.y + b.h - wallH, b.w, wallH);

    // Main Roof
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(b.x, b.y, b.w, b.h - wallH * 0.45);

    // Roof border / pixel trim
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

    // Roof details by building kind
    if (b.kind === 'MONUMENT') {
      // Iconic Menara Siger Lampung golden crown horns
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(b.x + 10, b.y + 16, b.w - 20, b.h - 32);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(b.x + 22, b.y + 24, b.w - 44, b.h - 48);
      // Horn peaks
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(b.x + 6, b.y + 8, 16, 16);
      ctx.fillRect(b.x + b.w - 22, b.y + 8, 16, 16);
      ctx.fillRect(b.x + b.w / 2 - 8, b.y + 4, 16, 20);
    } else if (b.kind === 'SKYSCRAPER' || b.kind === 'MALL') {
      // Rooftop AC units & helipad/skylight
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.fillRect(b.x + 14, b.y + 14, b.w - 28, b.h - wallH - 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(b.x + 22, b.y + 22, 24, 18);
      ctx.fillRect(b.x + 56, b.y + 22, 20, 18);
      if (b.kind === 'MALL') {
        ctx.fillStyle = lightsActive ? '#38bdf8' : '#7dd3fc';
        ctx.fillRect(b.x + b.w / 2 - 42, b.y + 28, 84, 34);
      }
    } else if (b.kind === 'SPBU') {
      // Gas station pumps under red/white canopy
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(b.x + 20, b.y + b.h - 36, 16, 18);
      ctx.fillRect(b.x + b.w - 36, b.y + b.h - 36, 16, 18);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(b.x + 10, b.y + 10, b.w - 20, 12);
    } else if (b.kind === 'MARKET') {
      // Colorful traditional market stall awnings
      const colors = ['#dc2626', '#f59e0b', '#10b981', '#0284c7'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(b.x + 12 + i * 68, b.y + 14, 56, 36);
      }
    } else {
      // Gabled pixel roof ridge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(b.x + 8, b.y + Math.floor((b.h - wallH) / 2) - 3, b.w - 16, 6);
    }

    // Facade Windows (lit warmly at night!)
    const winCols = Math.max(2, Math.floor((b.w - 24) / 22));
    for (let i = 0; i < winCols; i++) {
      const wx = b.x + 14 + i * 22;
      const wy = b.y + b.h - wallH + 6;
      const lit = lightsActive && (i + b.floors) % 3 !== 0;
      ctx.fillStyle = lit ? '#fde047' : '#1e293b';
      ctx.fillRect(wx, wy, 10, 10);
    }

    // Accent Sign Strip
    if (b.hasNeonSign) {
      ctx.fillStyle = b.accentColor;
      ctx.fillRect(b.x + 12, b.y + b.h - wallH - 4, Math.min(90, b.w - 24), 5);
    }

    // Interactive Door Marker
    if (b.interaction !== 'NONE') {
      const pulse = 0.65 + Math.sin(timeSec * 4) * 0.25;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(b.doorX - 10, b.y + b.h - 14, 20, 14);
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.fillRect(b.doorX - 11, b.doorY - 6, 22, 12);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.doorX - 11, b.doorY - 6, 22, 12);
    }
  }

  private drawVehicle(
    ctx: CanvasRenderingContext2D,
    v: WorldVehicle,
    lightsActive: boolean,
    timeSec: number,
    quality: GraphicsQuality
  ) {
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(v.angle);

    const len = v.height;
    const wid = v.width;

    // Ground shadow
    if (quality !== 'LOW') {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
      ctx.fillRect(-len / 2 + 4, -wid / 2 + 4, len, wid);
    }

    // Underglow neon (if upgraded)
    if (v.upgrades.underglowColor) {
      ctx.fillStyle = v.upgrades.underglowColor;
      ctx.globalAlpha = 0.38;
      ctx.fillRect(-len / 2 - 4, -wid / 2 - 4, len + 8, wid + 8);
      ctx.globalAlpha = 1;
    }

    // Animated Wheels
    const drawWheel = (wx: number, wy: number, steer: number) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(steer);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-5, -3, 10, 6);
      const tread = Math.floor(v.wheelSpin) % 2 === 0 ? '#27272a' : '#3f3f46';
      ctx.fillStyle = tread;
      ctx.fillRect(-2, -3, 4, 6);
      ctx.restore();
    };

    if (v.vehicleClass === 'MOTOR') {
      // 2 wheels
      drawWheel(len * 0.34, 0, v.steerAngle);
      drawWheel(-len * 0.34, 0, 0);
      // Motorcycle body
      ctx.fillStyle = v.color;
      ctx.fillRect(-len * 0.38, -wid * 0.32, len * 0.76, wid * 0.64);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-len * 0.25, -wid * 0.24, len * 0.36, wid * 0.48); // seat
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(len * 0.18, -wid * 0.45, 4, wid * 0.9); // handlebars
    } else {
      // 4 wheels
      drawWheel(len * 0.32, -wid * 0.48, v.steerAngle);
      drawWheel(len * 0.32, wid * 0.48, v.steerAngle);
      drawWheel(-len * 0.32, -wid * 0.48, 0);
      drawWheel(-len * 0.32, wid * 0.48, 0);

      // Chassis
      ctx.fillStyle = v.color;
      ctx.fillRect(-len / 2, -wid / 2, len, wid);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-len / 2, -wid / 2, len, wid);

      // Class-specific pixel roof & details
      if (v.vehicleClass === 'PIKAP') {
        // Cab + dark cargo bed
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-len * 0.44, -wid * 0.38, len * 0.42, wid * 0.76);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(len * 0.14, -wid * 0.38, len * 0.16, wid * 0.76);
      } else if (v.vehicleClass === 'TRUK' || v.vehicleClass === 'KURIR') {
        // Long cargo box + front cabin
        ctx.fillStyle = v.vehicleClass === 'TRUK' ? '#f8fafc' : '#fed7aa';
        ctx.fillRect(-len * 0.46, -wid * 0.44, len * 0.62, wid * 0.88);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-len * 0.42, -wid * 0.44, 2, wid * 0.88);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(len * 0.24, -wid * 0.4, len * 0.14, wid * 0.8);
      } else {
        // Windshield & Rear glass + roof
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(len * 0.1, -wid * 0.38, len * 0.16, wid * 0.76);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-len * 0.34, -wid * 0.34, len * 0.12, wid * 0.68);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(-len * 0.16, -wid * 0.34, len * 0.22, wid * 0.68);

        if (v.vehicleClass === 'SPORT') {
          // Racing stripes & rear spoiler
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-len * 0.45, -3, len * 0.9, 6);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(-len * 0.48, -wid * 0.46, 5, wid * 0.92);
        }

        if (v.isPolice) {
          // Police stripes & flashing lightbar
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(-len * 0.18, -wid * 0.48, len * 0.36, wid * 0.96);
          const flash = Math.floor(timeSec * 10) % 2 === 0;
          ctx.fillStyle = v.sirenOn ? (flash ? '#ef4444' : '#7f1d1d') : '#ef4444';
          ctx.fillRect(-3, -wid * 0.36, 6, wid * 0.34);
          ctx.fillStyle = v.sirenOn ? (!flash ? '#3b82f6' : '#1e3a8a') : '#3b82f6';
          ctx.fillRect(-3, 2, 6, wid * 0.34);
        }
      }
    }

    // Headlights
    ctx.fillStyle = lightsActive ? '#fef08a' : '#e2e8f0';
    ctx.fillRect(len * 0.46, -wid * 0.36, 3, 4);
    ctx.fillRect(len * 0.46, wid * 0.36 - 4, 3, 4);

    // Brake tail-lights
    ctx.fillStyle = v.braking ? '#ff1e1e' : '#7f1d1d';
    ctx.fillRect(-len * 0.5, -wid * 0.36, 3, 4);
    ctx.fillRect(-len * 0.5, wid * 0.36 - 4, 3, 4);

    ctx.restore();
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    walkPhase: number,
    shirtColor: string,
    pantsColor: string,
    hatColor: string | null,
    skinColor: string,
    hairColor: string,
    accentColor: string,
    isPlayer = false
  ) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
    ctx.fillRect(-7, 4, 14, 6);

    if (isPlayer) {
      // Subtle ring under player for visibility
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 2, 11, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(angle);

    const legSwing = Math.sin(walkPhase) * 4;

    // Legs
    ctx.fillStyle = pantsColor;
    ctx.fillRect(-4 + legSwing, -6, 6, 5);
    ctx.fillRect(-4 - legSwing, 1, 6, 5);

    // Arms
    ctx.fillStyle = skinColor;
    ctx.fillRect(-2 - legSwing * 0.7, -9, 5, 3);
    ctx.fillRect(-2 + legSwing * 0.7, 6, 5, 3);

    // Torso / Outfit
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-5, -6, 10, 12);
    ctx.fillStyle = accentColor;
    ctx.fillRect(-1, -5, 4, 10);

    // Head
    ctx.fillStyle = skinColor;
    ctx.fillRect(-3, -4, 8, 8);

    // Hair or Hat
    ctx.fillStyle = hatColor || hairColor;
    ctx.fillRect(-5, -4, 5, 8);
    if (hatColor) {
      ctx.fillRect(-3, -4, 8, 8);
      ctx.fillStyle = accentColor;
      ctx.fillRect(3, -3, 3, 6);
    }

    ctx.restore();
  }

  private drawTree(
    ctx: CanvasRenderingContext2D,
    t: TreeProp,
    timeSec: number,
    sdx: number,
    sdy: number,
    quality: GraphicsQuality
  ) {
    const sway = Math.sin(timeSec * 2 + t.phase) * 2.4;
    const s = t.scale;

    ctx.save();
    ctx.translate(t.x, t.y);

    if (quality !== 'LOW') {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
      ctx.beginPath();
      ctx.arc(sdx * 1.1, sdy * 1.1, 13 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    if (t.kind === 'PALM') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -6, 5, 14);
      ctx.translate(sway, -8 * s);
      ctx.fillStyle = '#15803d';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5);
        ctx.fillRect(0, -3, 16 * s, 5);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(4, -2, 10 * s, 3);
        ctx.restore();
      }
    } else if (t.kind === 'PINE') {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-11 * s + sway * 0.5, -11 * s, 22 * s, 22 * s);
      ctx.fillStyle = '#166534';
      ctx.fillRect(-8 * s + sway, -8 * s, 16 * s, 16 * s);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-4 * s + sway, -4 * s, 8 * s, 8 * s);
    } else if (t.kind === 'COFFEE') {
      ctx.fillStyle = '#166534';
      ctx.fillRect(-9 * s + sway * 0.4, -9 * s, 18 * s, 18 * s);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-4, -3, 3, 3);
      ctx.fillRect(2, 1, 3, 3);
    } else {
      // Banyan / Tropical Shade Tree
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-13 * s + sway * 0.3, -13 * s, 26 * s, 26 * s);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(-10 * s + sway * 0.6, -10 * s, 20 * s, 20 * s);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-6 * s + sway * 0.8, -7 * s, 9 * s, 8 * s);
    }

    ctx.restore();
  }

  private drawTrafficLight(ctx: CanvasRenderingContext2D, tl: TrafficLight) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tl.x - 5, tl.y - 5, 10, 10);
    const nsColor =
      tl.state === 'GREEN' ? '#22c55e' : tl.state === 'YELLOW' ? '#eab308' : '#ef4444';
    ctx.fillStyle = nsColor;
    ctx.fillRect(tl.x - 3, tl.y - 3, 6, 6);
  }
}
