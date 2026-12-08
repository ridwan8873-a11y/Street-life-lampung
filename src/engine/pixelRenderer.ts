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
        px((variant * 7) % 28, (variant * 11) % 28, 2, 2, '#272f3d');
        px((variant * 13 + 10) % 28, (variant * 5 + 15) % 28, 2, 2, '#161b24');
        px((variant * 17 + 4) % 28, (variant * 19 + 6) % 28, 2, 2, '#2e3748');
        break;
      }
      case 'PARKING_BAY': {
        px(0, 0, 32, 32, '#1e2430');
        px(2, 2, 28, 2, '#f8fafc');
        px(2, 2, 2, 28, '#f8fafc');
        px(28, 2, 2, 28, '#f8fafc');
        break;
      }
      case 'SIDEWALK': {
        px(0, 0, 32, 32, '#64748b');
        px(0, 0, 30, 30, '#7c8ba1');
        px(1, 1, 14, 14, '#94a3b8');
        px(16, 16, 14, 14, '#94a3b8');
        break;
      }
      case 'CROSSWALK': {
        px(0, 0, 32, 32, '#1e2430');
        px(2, 6, 28, 6, '#e2e8f0');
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

    // Check if player is inside an Interior Room
    if (player.currentInterior) {
      this.renderInterior(ctx, viewW, viewH, player, timeSec);
      return;
    }

    const lighting = this.getTimeLighting(timeOfDay);
    const lightsActive = lighting.lightsOn || weather === 'HUJAN';
    const waterFrame = Math.floor(timeSec * 3) % 4;

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endCol = Math.min(WORLD_COLS - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endRow = Math.min(WORLD_ROWS - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    // 1. Terrain Tiles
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
            if (r % 2 === 0) {
              ctx.fillStyle = '#eab308';
              ctx.fillRect(wx + 15, wy + 6, 2, 20);
            }
          } else if (left === 'ASPHALT' && right === 'ASPHALT' && (up !== 'ASPHALT' || down !== 'ASPHALT')) {
            if (c % 2 === 0) {
              ctx.fillStyle = '#eab308';
              ctx.fillRect(wx + 6, wy + 15, 20, 2);
            }
          }
        }
      }
    }

    // 2. Wet Road Reflections when raining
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
      ctx.restore();
    }

    // 3. Skid Marks
    for (const sm of skidMarks) {
      ctx.strokeStyle = `rgba(15, 23, 42, ${sm.alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sm.x1, sm.y1);
      ctx.lineTo(sm.x2, sm.y2);
      ctx.stroke();
    }

    // 4. GPS Route Waypoint Line
    const activeTarget = player.gpsWaypoint || activeMissionTarget;
    if (activeTarget) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(activeTarget.x, activeTarget.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waypoint Beacon Beacon Pulse
      const pulse = 14 + Math.sin(timeSec * 6) * 4;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.beginPath();
      ctx.arc(activeTarget.x, activeTarget.y, pulse + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(activeTarget.x, activeTarget.y, 6, 0, Math.PI * 2);
      ctx.fill();

      // Waypoint text
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(activeTarget.x - 30, activeTarget.y - 24, 60, 16);
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(activeTarget.label.slice(0, 10), activeTarget.x, activeTarget.y - 12);
      ctx.restore();
    }

    // 5. World Pickups
    for (const pk of pickups) {
      if (pk.collected) continue;
      if (pk.x < camX - 40 || pk.x > camX + viewW + 40 || pk.y < camY - 40 || pk.y > camY + viewH + 40) continue;
      const bob = Math.sin(timeSec * 4 + pk.x) * 3;
      ctx.fillStyle = pk.kind === 'CASH' ? '#10b981' : pk.kind === 'FUEL_CAN' ? '#ef4444' : '#f59e0b';
      ctx.fillRect(pk.x - 7, pk.y - 7 + bob, 14, 14);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pk.kind === 'CASH' ? 'Rp' : pk.kind === 'FUEL_CAN' ? '⛽' : '☕', pk.x, pk.y + 3 + bob);
    }

    // 6. Building Drop Shadows
    if (quality !== 'LOW') {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
      for (const b of buildings) {
        if (b.x > camX + viewW + 60 || b.x + b.w < camX - 60 || b.y > camY + viewH + 60 || b.y + b.h < camY - 60) continue;
        ctx.fillRect(b.x + lighting.shadowDx, b.y + lighting.shadowDy, b.w, b.h);
      }
    }

    // 7. Buildings
    for (const b of buildings) {
      if (b.x > camX + viewW + 60 || b.x + b.w < camX - 60 || b.y > camY + viewH + 60 || b.y + b.h < camY - 60) continue;
      this.drawBuilding(ctx, b, lightsActive, timeSec);
    }

    // 8. Vehicles
    const visibleVehicles = vehicles.filter(
      (v) => v.x > camX - 90 && v.x < camX + viewW + 90 && v.y > camY - 90 && v.y < camY + viewH + 90
    );
    for (const v of visibleVehicles) {
      this.drawVehicle(ctx, v, lightsActive, timeSec);
    }

    // 9. NPCs
    for (const npc of npcs) {
      if (npc.x < camX - 50 || npc.x > camX + viewW + 50 || npc.y < camY - 50 || npc.y > camY + viewH + 50) continue;
      this.drawCharacter(
        ctx,
        npc.x,
        npc.y,
        npc.angle,
        npc.walkPhase,
        npc.shirtColor,
        npc.pantsColor,
        null,
        '#fbd29e',
        npc.hairColor,
        '#f59e0b',
        false,
        npc.speechText,
        npc.reactionIcon
      );
    }

    // 10. Player Character (if on foot)
    if (!player.inVehicleUid) {
      const outfitSpec = OUTFIT_CATALOG.find((o) => o.id === player.equippedOutfit) || OUTFIT_CATALOG[0];
      this.drawCharacter(
        ctx,
        player.x,
        player.y,
        player.angle,
        player.walkPhase,
        outfitSpec.shirtColor,
        outfitSpec.pantsColor,
        outfitSpec.hatColor,
        '#fbd29e',
        '#0f172a',
        outfitSpec.accentColor,
        true
      );
    }

    // 11. Trees & Tropical Foliage
    for (const tree of trees) {
      if (tree.x < camX - 70 || tree.x > camX + viewW + 70 || tree.y < camY - 70 || tree.y > camY + viewH + 70) continue;
      this.drawTree(ctx, tree, timeSec, lighting.shadowDx, lighting.shadowDy, quality);
    }

    // 12. Traffic Lights & Street Lamps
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

    // 13. Particles
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 14. Weather & Day/Night Ambient Tint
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

    // 15. Night Streetlamp Glow & Vehicle Headlight Cones
    if (lightsActive && quality !== 'LOW') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(-Math.round(camX), -Math.round(camY));

      for (const lamp of lamps) {
        if (lamp.x < camX - 120 || lamp.x > camX + viewW + 120 || lamp.y < camY - 120 || lamp.y > camY + viewH + 120) continue;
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
          const hGrad = ctx.createLinearGradient(0, 0, 150, 0);
          hGrad.addColorStop(0, 'rgba(254, 249, 195, 0.38)');
          hGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.moveTo(v.height * 0.45, -v.width * 0.32);
          ctx.lineTo(v.height * 0.45 + 150, -46);
          ctx.lineTo(v.height * 0.45 + 150, 46);
          ctx.lineTo(v.height * 0.45, v.width * 0.32);
          ctx.closePath();
          ctx.fill();

          if (v.sirenOn) {
            const flash = Math.floor(timeSec * 10) % 2 === 0;
            const sGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 85);
            sGrad.addColorStop(0, flash ? 'rgba(239, 68, 68, 0.45)' : 'rgba(59, 130, 246, 0.45)');
            sGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 16. Rain Particle Streaks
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

  // High Detail Enterable Interior Room Renderer
  private renderInterior(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    player: PlayerState,
    timeSec: number
  ) {
    const interior = player.currentInterior!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, viewW, viewH);

    const roomW = 520;
    const roomH = 360;
    const rx = (viewW - roomW) / 2;
    const ry = (viewH - roomH) / 2;

    // Room Drop Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(rx + 8, ry + 8, roomW, roomH);

    // Floor Tiles (Ceramic Checker)
    for (let x = rx; x < rx + roomW; x += 32) {
      for (let y = ry; y < ry + roomH; y += 32) {
        const check = (Math.floor((x - rx) / 32) + Math.floor((y - ry) / 32)) % 2 === 0;
        ctx.fillStyle = check ? '#f1f5f9' : '#e2e8f0';
        ctx.fillRect(x, y, 32, 32);
      }
    }

    // Perimeter Walls
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(rx, ry, roomW, 20); // Top wall
    ctx.fillRect(rx, ry, 20, roomH); // Left wall
    ctx.fillRect(rx + roomW - 20, ry, 20, roomH); // Right wall
    ctx.fillRect(rx, ry + roomH - 20, roomW, 20); // Bottom wall

    // Exit Doorway Mat at Bottom Center
    const doorX = rx + roomW / 2;
    const doorY = ry + roomH - 14;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(doorX - 32, doorY - 6, 64, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚪 KELUAR [E]', doorX, doorY + 6);

    // Room-specific Interior Furniture & Props
    if (interior.type === 'WARUNG_BAKSO') {
      // Counter with steaming pots
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(rx + 40, ry + 40, 180, 40);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx + 60, ry + 44, 28, 28);
      // Steam
      const steamY = Math.sin(timeSec * 5) * 6;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(rx + 72, ry + 28 + steamY, 4, 12);

      // Dining tables & stools
      for (let i = 0; i < 3; i++) {
        const tx = rx + 80 + i * 130;
        const ty = ry + 160;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx, ty, 65, 45);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(tx - 12, ty + 12, 10, 20);
        ctx.fillRect(tx + 67, ty + 12, 10, 20);
      }
    } else if (interior.type === 'MINIMARKET') {
      // Drink refrigerators on top wall
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(rx + 40, ry + 24, roomW - 80, 25);
      ctx.fillStyle = '#38bdf8';
      for (let x = rx + 50; x < rx + roomW - 60; x += 40) {
        ctx.fillRect(x, ry + 26, 32, 20);
      }
      // Shelves aisles
      ctx.fillStyle = '#64748b';
      ctx.fillRect(rx + 60, ry + 110, 160, 36);
      ctx.fillRect(rx + 60, ry + 180, 160, 36);
      // Cashier counter
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(rx + roomW - 140, ry + 110, 80, 70);
    } else if (interior.type === 'BENGKEL') {
      // Hydraulic lift with car chassis
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx + 60, ry + 80, 140, 180);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(rx + 70, ry + 95, 120, 150);
      // Tool racks
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(rx + roomW - 120, ry + 40, 90, 120);
    } else if (interior.type === 'SHOWROOM') {
      // Marble floor shine & spotlight
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(rx + roomW / 2, ry + roomH / 2 - 20, 90, 0, Math.PI * 2);
      ctx.fill();
      // Podium car
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(rx + roomW / 2 - 40, ry + roomH / 2 - 50, 80, 45);
    }

    // Room Header Title
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rx + roomW / 2 - 120, ry - 32, 240, 28);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(rx + roomW / 2 - 120, ry - 32, 240, 28);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(interior.name, rx + roomW / 2, ry - 14);

    // Player inside the room
    const outfitSpec = OUTFIT_CATALOG.find((o) => o.id === player.equippedOutfit) || OUTFIT_CATALOG[0];
    this.drawCharacter(
      ctx,
      player.x,
      player.y,
      player.angle,
      player.walkPhase,
      outfitSpec.shirtColor,
      outfitSpec.pantsColor,
      outfitSpec.hatColor,
      '#fbd29e',
      '#0f172a',
      outfitSpec.accentColor,
      true
    );
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    b: Building,
    lightsActive: boolean,
    timeSec: number
  ) {
    const wallH = Math.min(28, 10 + b.floors * 3);
    ctx.fillStyle = b.wallColor;
    ctx.fillRect(b.x, b.y + b.h - wallH, b.w, wallH);

    // Roof
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(b.x, b.y, b.w, b.h - wallH * 0.45);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

    // Kind details
    if (b.kind === 'MONUMENT') {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(b.x + 10, b.y + 16, b.w - 20, b.h - 32);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(b.x + 22, b.y + 24, b.w - 44, b.h - 48);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(b.x + 6, b.y + 8, 16, 16);
      ctx.fillRect(b.x + b.w - 22, b.y + 8, 16, 16);
      ctx.fillRect(b.x + b.w / 2 - 8, b.y + 4, 16, 20);
    } else if (b.kind === 'SKYSCRAPER' || b.kind === 'MALL') {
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
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(b.x + 20, b.y + b.h - 36, 16, 18);
      ctx.fillRect(b.x + b.w - 36, b.y + b.h - 36, 16, 18);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(b.x + 10, b.y + 10, b.w - 20, 12);
    } else if (b.kind === 'JOB_CENTER') {
      // Ojol shelter canopy
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(b.x + 8, b.y + b.h - 18, b.w - 16, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x + b.w / 2 - 16, b.y + b.h - 16, 32, 8);
    }

    // Windows
    const cols = Math.max(2, Math.floor(b.w / 26));
    const winW = 8;
    const winH = 7;
    const spacing = b.w / (cols + 1);
    ctx.fillStyle = lightsActive ? '#fef08a' : '#94a3b8';
    for (let c = 1; c <= cols; c++) {
      ctx.fillRect(b.x + c * spacing - winW / 2, b.y + b.h - wallH + 5, winW, winH);
    }

    // Enterable doorway mat glow
    if (b.interaction === 'ENTER_INTERIOR') {
      const pulse = Math.sin(timeSec * 6) * 0.2 + 0.8;
      ctx.fillStyle = `rgba(245, 158, 11, ${0.45 * pulse})`;
      ctx.fillRect(b.doorX - 16, b.doorY - 6, 32, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MASUK', b.doorX, b.doorY + 4);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(b.doorX - 8, b.doorY - 14, 16, 16);
    }
  }

  private drawVehicle(
    ctx: CanvasRenderingContext2D,
    v: WorldVehicle,
    lightsActive: boolean,
    timeSec: number
  ) {
    ctx.save();
    ctx.translate(v.x, v.y);

    // Dynamic Suspension Pitch/Bounce Offset
    ctx.translate(0, v.suspensionOffset * 4);

    // Underglow Neon Glow
    if (v.upgrades.underglowColor) {
      ctx.save();
      ctx.fillStyle = v.upgrades.underglowColor;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, v.height * 0.65, v.width * 0.75, v.angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.rotate(v.angle);

    const len = v.height;
    const wid = v.width;

    // Vehicle Shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.fillRect(-len / 2 + 3, -wid / 2 + 4, len, wid);

    // Wheels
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
      drawWheel(len * 0.34, 0, v.steerAngle);
      drawWheel(-len * 0.34, 0, 0);
      ctx.fillStyle = v.color;
      ctx.fillRect(-len * 0.38, -wid * 0.32, len * 0.76, wid * 0.64);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-len * 0.25, -wid * 0.24, len * 0.36, wid * 0.48);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(len * 0.18, -wid * 0.45, 4, wid * 0.9);
    } else {
      drawWheel(len * 0.32, -wid * 0.48, v.steerAngle);
      drawWheel(len * 0.32, wid * 0.48, v.steerAngle);
      drawWheel(-len * 0.32, -wid * 0.48, 0);
      drawWheel(-len * 0.32, wid * 0.48, 0);

      // Body chassis
      ctx.fillStyle = v.color;
      ctx.fillRect(-len / 2, -wid / 2, len, wid);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-len / 2, -wid / 2, len, wid);

      if (v.vehicleClass === 'PIKAP') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-len * 0.44, -wid * 0.38, len * 0.42, wid * 0.76);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(len * 0.14, -wid * 0.38, len * 0.16, wid * 0.76);
      } else if (v.vehicleClass === 'TRUK' || v.vehicleClass === 'KURIR') {
        ctx.fillStyle = v.vehicleClass === 'TRUK' ? '#f8fafc' : '#fed7aa';
        ctx.fillRect(-len * 0.46, -wid * 0.44, len * 0.62, wid * 0.88);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-len * 0.42, -wid * 0.44, 2, wid * 0.88);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(len * 0.24, -wid * 0.4, len * 0.14, wid * 0.8);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(len * 0.1, -wid * 0.38, len * 0.16, wid * 0.76);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-len * 0.34, -wid * 0.34, len * 0.12, wid * 0.68);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(-len * 0.16, -wid * 0.34, len * 0.22, wid * 0.68);

        if (v.vehicleClass === 'SPORT') {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-len * 0.45, -3, len * 0.9, 6);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(-len * 0.48, -wid * 0.46, 5, wid * 0.92);
        }

        if (v.isPolice) {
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

    // Brake lights
    ctx.fillStyle = v.braking ? '#ff1e1e' : '#7f1d1d';
    ctx.fillRect(-len * 0.5, -wid * 0.36, 3, 4);
    ctx.fillRect(-len * 0.5, wid * 0.36 - 4, 3, 4);

    // Brake ground glow reflection
    if (v.braking) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.fillRect(-len * 0.5 - 14, -wid * 0.4, 14, wid * 0.8);
    }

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
    isPlayer = false,
    speechText: string | null = null,
    reactionIcon?: 'EXCLAMATION' | 'TALK' | 'SCARED' | null
  ) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
    ctx.fillRect(-7, 4, 14, 6);

    if (isPlayer) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 2, 12, 0, Math.PI * 2);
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

    // Reaction Icons (Floating above character)
    if (reactionIcon === 'EXCLAMATION') {
      ctx.save();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(x, y - 24, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 20);
      ctx.restore();
    } else if (reactionIcon === 'SCARED') {
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💦', x, y - 22);
      ctx.restore();
    }

    // Speech Bubble
    if (speechText) {
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      const textW = ctx.measureText(speechText).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.fillRect(x - textW / 2 - 6, y - 38, textW + 12, 16);
      ctx.strokeRect(x - textW / 2 - 6, y - 38, textW + 12, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(speechText, x, y - 26);
      ctx.restore();
    }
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
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-13 * s + sway * 0.3, -13 * s, 26 * s, 26 * s);
      ctx.fillStyle = '#166534';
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
