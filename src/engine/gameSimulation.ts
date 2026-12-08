import {
  Building,
  ContextPrompt,
  DistrictId,
  NPCEntity,
  Particle,
  PlayerJobType,
  PlayerState,
  SkidMark,
  TouchInputState,
  TrafficLight,
  WeatherType,
  WorldPickup,
  WorldVehicle,
} from '../types/game';
import { MISSION_CATALOG, VEHICLE_CATALOG } from '../data/catalogData';
import {
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WorldData,
  getDistrictAt,
  getTile,
  isDrivableRoadTile,
  isWaterTile,
} from '../data/worldData';
import { soundEngine } from '../audio/soundEngine';

export interface SimCallbacks {
  onToast: (msg: string, tone?: 'info' | 'success' | 'warn' | 'danger') => void;
  onMissionComplete: (title: string, money: number, rep: number) => void;
  onMissionFailed: (title: string) => void;
  onDistrictChanged: (district: DistrictId) => void;
  onPlayerWasted: () => void;
}

export interface KeyInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  brake: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function dist(x1: number, y1: number, x2: number, y2: number) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

const GREETINGS = [
  'Selamat datang di Lampung!',
  'Kopi robusta hari ini mantap!',
  'Hati-hati di jalan raya ya.',
  'Cuaca Lampung lagi asyik buat keliling.',
  'Mau ke Pasar Metro atau Pantai?',
  'Tugu Siger selalu ramai sore hari.',
  'Mampir makan Bakso Sony dulu bang!',
];

const VENDOR_SLOGANS = [
  'Bakso Sony asli daging sapi segar!',
  'Es kelapa muda pesisir dingin!',
  'Kopi robusta seduh panas!',
  'Nasi uduk sambal seruit komplit!',
];

const CLIENT_NAMES = [
  'Pak Ridwan',
  'Mbak Ayu',
  'Mas Budi',
  'Ibu Dewi',
  'Bagas Pratama',
  'Siti Nurhaliza',
  'Toko Maju Jaya',
  'Keluarga Santoso',
  'Gudang Kargo 33',
];

export class GameSimulation {
  public world: WorldData;
  public vehicles: WorldVehicle[];
  public npcs: NPCEntity[];
  public trafficLights: TrafficLight[];
  public pickups: WorldPickup[];
  public particles: Particle[] = [];
  public skidMarks: SkidMark[] = [];
  public timeSec = 0;
  public weatherTimer = 95;
  public lastDistrict: DistrictId = 'BANDAR_LAMPUNG';

  constructor(world: WorldData) {
    this.world = world;
    this.vehicles = world.initialVehicles.map((v) => ({
      ...v,
      upgrades: { ...v.upgrades },
    }));
    this.npcs = world.initialNPCs.map((n) => ({ ...n }));
    this.trafficLights = world.trafficLights.map((t) => ({ ...t }));
    this.pickups = world.pickups.map((p) => ({ ...p }));
  }

  public isBlockedPoint(x: number, y: number, radius: number): boolean {
    if (x < radius + 16 || y < radius + 16 || x > WORLD_WIDTH - radius - 16 || y > WORLD_HEIGHT - radius - 16) {
      return true;
    }
    const c1 = Math.floor((x - radius) / TILE_SIZE);
    const c2 = Math.floor((x + radius) / TILE_SIZE);
    const r1 = Math.floor((y - radius) / TILE_SIZE);
    const r2 = Math.floor((y + radius) / TILE_SIZE);
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (isWaterTile(getTile(this.world.tiles, c, r))) {
          return true;
        }
      }
    }
    for (const b of this.world.buildings) {
      if (
        x + radius > b.x &&
        x - radius < b.x + b.w &&
        y + radius > b.y &&
        y - radius < b.y + b.h
      ) {
        return true;
      }
    }
    return false;
  }

  public moveWithSlide(
    x: number,
    y: number,
    dx: number,
    dy: number,
    radius: number
  ): { x: number; y: number; collided: boolean } {
    let nx = x + dx;
    let ny = y + dy;
    let collided = false;

    if (this.isBlockedPoint(nx, ny, radius)) {
      collided = true;
      // Try X slide
      if (!this.isBlockedPoint(nx, y, radius)) {
        ny = y;
      } else if (!this.isBlockedPoint(x, ny, radius)) {
        // Try Y slide
        nx = x;
      } else {
        nx = x;
        ny = y;
      }
    }
    return { x: nx, y: ny, collided };
  }

  public findSafeExitSpot(vehicle: WorldVehicle): { x: number; y: number } {
    const offsets = [
      { x: -vehicle.width * 1.1, y: 0 },
      { x: vehicle.width * 1.1, y: 0 },
      { x: 0, y: vehicle.height * 0.9 },
      { x: 0, y: -vehicle.height * 0.9 },
    ];
    for (const off of offsets) {
      const cos = Math.cos(vehicle.angle);
      const sin = Math.sin(vehicle.angle);
      const ex = vehicle.x + (off.x * cos - off.y * sin);
      const ey = vehicle.y + (off.x * sin + off.y * cos);
      if (!this.isBlockedPoint(ex, ey, 14)) {
        return { x: ex, y: ey };
      }
    }
    return { x: vehicle.x + 36, y: vehicle.y };
  }

  public update(
    dt: number,
    player: PlayerState,
    timeState: { timeOfDay: number; weather: WeatherType; timeSpeed: number },
    keys: KeyInputState,
    touch: TouchInputState,
    callbacks: SimCallbacks
  ) {
    this.timeSec += dt;

    // 1. Day / Night Clock
    timeState.timeOfDay = (timeState.timeOfDay + (dt / 60) * 0.65 * timeState.timeSpeed) % 24;

    // 2. Weather Cycle
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const weathers: WeatherType[] = ['CERAH', 'CERAH', 'MENDUNG', 'HUJAN'];
      timeState.weather = weathers[Math.floor(Math.random() * weathers.length)];
      this.weatherTimer = 90 + Math.random() * 80;
    }

    // 3. District Check & Notification
    const curDistrict = getDistrictAt(player.x, player.y);
    if (curDistrict !== this.lastDistrict) {
      this.lastDistrict = curDistrict;
      callbacks.onDistrictChanged(curDistrict);
    }

    // 4. Traffic Lights Cycle
    for (const tl of this.trafficLights) {
      tl.timer += dt;
      if (tl.timer >= 7.5) {
        tl.timer = 0;
        tl.state = tl.state === 'GREEN' ? 'YELLOW' : tl.state === 'YELLOW' ? 'RED' : 'GREEN';
      }
    }

    // 5. Player Physics (On Foot vs In Vehicle)
    let activeVehicle: WorldVehicle | undefined;
    if (player.inVehicleUid) {
      activeVehicle = this.vehicles.find((v) => v.uid === player.inVehicleUid);
      if (activeVehicle) {
        this.updatePlayerVehicle(dt, player, activeVehicle, keys, touch, callbacks);
        player.x = activeVehicle.x;
        player.y = activeVehicle.y;
        player.angle = activeVehicle.angle;
      } else {
        player.inVehicleUid = null;
      }
    } else {
      this.updatePlayerOnFoot(dt, player, keys, touch);
    }

    // 6. Living AI Vehicles & Police Pursuers
    let anySirenNearby = false;
    for (const v of this.vehicles) {
      if (v.uid === player.inVehicleUid) continue;
      this.updateAIVehicle(dt, v, player, callbacks);
      if (v.sirenOn && dist(v.x, v.y, player.x, player.y) < 700) {
        anySirenNearby = true;
      }
    }

    // 7. Living NPCs across Lampung
    this.updateNPCs(dt, player, activeVehicle, callbacks);

    // 8. Systems: Wanted, Pickups, Missions, and Jobs
    this.updateWantedSystem(dt, player, callbacks);
    this.updatePickups(dt, player, callbacks);
    this.updateMission(dt, player, activeVehicle, callbacks);
    this.updateJob(dt, player, activeVehicle, callbacks);

    // 9. Particles & Skidmarks cleanup
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].alpha -= dt * 0.08;
      if (this.skidMarks[i].alpha <= 0) {
        this.skidMarks.splice(i, 1);
      }
    }

    // 10. Continuous Engine/Rain/Siren Audio
    const spec = activeVehicle
      ? VEHICLE_CATALOG.find((s) => s.id === activeVehicle!.specId)
      : null;
    soundEngine.updateContinuous({
      driving: !!activeVehicle,
      speedRatio: activeVehicle && spec ? Math.abs(activeVehicle.speed) / spec.maxSpeed : 0,
      vehicleClass: activeVehicle ? activeVehicle.vehicleClass : 'SEDAN',
      hasTurbo: !!(activeVehicle && activeVehicle.upgrades.turbo),
      sirenActive: anySirenNearby || !!(activeVehicle && activeVehicle.sirenOn),
      raining: timeState.weather === 'HUJAN',
      timeSec: this.timeSec,
    });
  }

  private updatePlayerOnFoot(
    dt: number,
    player: PlayerState,
    keys: KeyInputState,
    touch: TouchInputState
  ) {
    let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + touch.moveX;
    let my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + touch.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }

    const wantsSprint = keys.sprint || touch.sprint;
    const sprinting = wantsSprint && mag > 0.1 && player.stamina > 4;
    if (sprinting) {
      player.stamina = Math.max(0, player.stamina - dt * 24);
    } else {
      player.stamina = Math.min(player.maxStamina, player.stamina + dt * 16);
    }

    const speed = sprinting ? 215 : 132;
    if (mag > 0.08) {
      player.vx = mx * speed;
      player.vy = my * speed;
      player.angle = Math.atan2(my, mx);
      player.walkPhase += dt * (sprinting ? 14 : 9);
    } else {
      player.vx = 0;
      player.vy = 0;
    }

    const moved = this.moveWithSlide(player.x, player.y, player.vx * dt, player.vy * dt, 10);
    player.x = moved.x;
    player.y = moved.y;
  }

  private updatePlayerVehicle(
    dt: number,
    player: PlayerState,
    v: WorldVehicle,
    keys: KeyInputState,
    touch: TouchInputState,
    callbacks: SimCallbacks
  ) {
    const spec = VEHICLE_CATALOG.find((s) => s.id === v.specId) || VEHICLE_CATALOG[0];
    const maxSpeed = spec.maxSpeed * (1 + v.upgrades.engineLevel * 0.14) * (v.upgrades.turbo ? 1.15 : 1);
    const accel = spec.accel * (1 + v.upgrades.engineLevel * 0.18);
    const handling = spec.handling * (1 + v.upgrades.handlingLevel * 0.14);

    // Fuel Consumption & Depletion logic
    if (v.fuel > 0) {
      const burnRate = (0.025 + (Math.abs(v.speed) / spec.maxSpeed) * 0.09) * (40 / spec.fuelEconomy);
      v.fuel = Math.max(0, v.fuel - burnRate * dt);
      if (v.fuel <= 0) {
        callbacks.onToast('Bensin habis! Isi ulang di SPBU Pertamina terdekat atau gunakan Jeriken Bensin.', 'warn');
      }
    }

    // Input mapping: WASD / Arrows + Touch Pedals & Virtual Joystick
    const throttle = (keys.up ? 1 : 0) + (touch.gas ? 1 : 0) + (touch.moveY < -0.25 ? -touch.moveY : 0);
    const reverseOrBrake = (keys.down ? 1 : 0) + (touch.brake ? 1 : 0) + (touch.moveY > 0.35 ? touch.moveY : 0);
    const handbrake = keys.brake;
    let steerInput =
      (keys.right ? 1 : 0) -
      (keys.left ? 1 : 0) +
      (touch.steerRight ? 1 : 0) -
      (touch.steerLeft ? 1 : 0);
    if (Math.abs(touch.moveX) > 0.15) {
      steerInput += touch.moveX;
    }
    steerInput = clamp(steerInput, -1, 1);

    const tileUnder = getTile(
      this.world.tiles,
      Math.floor(v.x / TILE_SIZE),
      Math.floor(v.y / TILE_SIZE)
    );
    const offRoad = !isDrivableRoadTile(tileUnder) && tileUnder !== 'SIDEWALK';
    const surfaceCap = offRoad
      ? v.vehicleClass === 'PIKAP' || v.vehicleClass === 'MOTOR' || v.vehicleClass === 'TRUK'
        ? 0.78
        : 0.56
      : 1;

    v.braking = false;

    // Fuel-empty crawl speed cap
    const fuelMultiplier = v.fuel > 0 ? 1 : 0.18;

    if (handbrake) {
      v.braking = true;
      v.speed *= Math.pow(0.08, dt);
      if (Math.abs(v.speed) > 90) {
        soundEngine.playTireSkid();
        if (this.skidMarks.length < 240) {
          this.skidMarks.push({
            x1: v.x,
            y1: v.y,
            x2: v.x - Math.cos(v.angle) * 10,
            y2: v.y - Math.sin(v.angle) * 10,
            alpha: 0.55,
          });
        }
      }
    } else if (throttle > 0.1) {
      v.speed += accel * Math.min(1, throttle) * fuelMultiplier * dt;
      // Suspension squats back on acceleration
      v.suspensionOffset = clamp(v.suspensionOffset + dt * 1.8, -0.25, 0.35);
    } else if (reverseOrBrake > 0.1) {
      v.braking = true;
      if (v.speed > 15) {
        v.speed -= (spec.brake + v.upgrades.brakesLevel * 80) * dt;
      } else {
        v.speed -= accel * 0.65 * fuelMultiplier * dt;
      }
      // Suspension pitches forward on brake
      v.suspensionOffset = clamp(v.suspensionOffset - dt * 2.5, -0.4, 0.15);
    } else {
      // Natural rolling drag
      v.speed *= Math.pow(0.32, dt);
      if (Math.abs(v.speed) < 3) v.speed = 0;
      v.suspensionOffset *= Math.pow(0.08, dt);
    }

    const effectiveMax = maxSpeed * surfaceCap * fuelMultiplier;
    v.speed = clamp(v.speed, -effectiveMax * 0.42, effectiveMax);

    // Steering proportional to forward/backward movement
    const speedFactor = clamp(Math.abs(v.speed) / 95, 0, 1);
    const dirSign = v.speed >= -5 ? 1 : -1;
    v.steerAngle = steerInput * 0.45;
    v.angle = normalizeAngle(v.angle + steerInput * handling * speedFactor * dirSign * dt);
    v.wheelSpin += (v.speed * dt) * 0.25;

    v.vx = Math.cos(v.angle) * v.speed;
    v.vy = Math.sin(v.angle) * v.speed;

    const hitRadius = Math.max(12, v.width * 0.52);
    const moved = this.moveWithSlide(v.x, v.y, v.vx * dt, v.vy * dt, hitRadius);
    v.x = moved.x;
    v.y = moved.y;

    if (moved.collided && Math.abs(v.speed) > 95) {
      const dmg = Math.round((Math.abs(v.speed) - 80) * 0.08 * (1 - v.upgrades.armorLevel * 0.18));
      v.hp = Math.max(0, v.hp - Math.max(1, dmg));
      soundEngine.playCrash();
      for (let i = 0; i < 5; i++) {
        this.spawnParticle(
          v.x,
          v.y,
          (Math.random() - 0.5) * 110,
          (Math.random() - 0.5) * 110,
          0.35,
          4,
          '#fbbf24',
          'SPARK'
        );
      }
      v.speed *= -0.35;
      if (v.hp <= 0) {
        player.hp = Math.max(0, player.hp - 25);
        v.hp = 15;
        const spot = this.findSafeExitSpot(v);
        player.inVehicleUid = null;
        player.x = spot.x;
        player.y = spot.y;
        callbacks.onToast('Kendaraan rusak parah! Segera perbaiki di Bengkel Krakatau.', 'danger');
        if (player.hp <= 0) callbacks.onPlayerWasted();
      }
    } else if (moved.collided) {
      v.speed *= 0.35;
    }

    // Vehicle-to-Vehicle collision
    for (const other of this.vehicles) {
      if (other.uid === v.uid) continue;
      const d = dist(v.x, v.y, other.x, other.y);
      const minDist = (v.width + other.width) * 0.65;
      if (d < minDist && d > 0.01) {
        const nx = (v.x - other.x) / d;
        const ny = (v.y - other.y) / d;
        const overlap = minDist - d;
        if (!this.isBlockedPoint(v.x + nx * overlap * 0.5, v.y + ny * overlap * 0.5, hitRadius)) {
          v.x += nx * overlap * 0.5;
          v.y += ny * overlap * 0.5;
        }
        if (!this.isBlockedPoint(other.x - nx * overlap * 0.5, other.y - ny * overlap * 0.5, 14)) {
          other.x -= nx * overlap * 0.5;
          other.y -= ny * overlap * 0.5;
        }
        if (Math.abs(v.speed) > 120) {
          soundEngine.playCrash();
          v.speed *= 0.55;
          other.speed = Math.min(180, Math.abs(v.speed) * 0.5);
          if (other.isPolice) {
            this.addWantedHeat(player, 60, callbacks);
          }
        }
      }
    }
  }

  private updateAIVehicle(
    dt: number,
    v: WorldVehicle,
    player: PlayerState,
    callbacks: SimCallbacks
  ) {
    if (v.isPolice && player.wantedLevel > 0) {
      v.sirenOn = true;
      v.lightsOn = true;
      const dToPlayer = dist(v.x, v.y, player.x, player.y);
      const targetAngle = Math.atan2(player.y - v.y, player.x - v.x);
      const diff = normalizeAngle(targetAngle - v.angle);
      v.angle = normalizeAngle(v.angle + clamp(diff, -3.2 * dt, 3.2 * dt));
      const targetSpeed = Math.min(340, 200 + player.wantedLevel * 28);
      v.speed = Math.min(targetSpeed, v.speed + 175 * dt);
      v.vx = Math.cos(v.angle) * v.speed;
      v.vy = Math.sin(v.angle) * v.speed;
      const moved = this.moveWithSlide(
        v.x,
        v.y,
        v.vx * dt,
        v.vy * dt,
        Math.max(12, v.width * 0.5)
      );
      v.x = moved.x;
      v.y = moved.y;
      if (moved.collided) {
        v.angle = normalizeAngle(v.angle + (Math.random() > 0.5 ? 1.1 : -1.1));
        v.speed *= 0.4;
      }

      if (dToPlayer < 28 && !player.inVehicleUid) {
        player.hp = Math.max(0, player.hp - dt * (18 + player.wantedLevel * 4));
        if (player.hp <= 0) {
          callbacks.onPlayerWasted();
        }
      }
      return;
    }

    // Normal Traffic AI
    const personalityMult =
      v.aiPersonality === 'FAST' ? 1.2 : v.aiPersonality === 'HEAVY' ? 0.72 : 1.0;
    let targetSpeed = v.aiSpeedLimit * personalityMult;

    // Check traffic lights ahead
    for (const tl of this.trafficLights) {
      const d = dist(v.x, v.y, tl.x, tl.y);
      if (d < 85 && d > 24) {
        const dot = (tl.x - v.x) * Math.cos(v.angle) + (tl.y - v.y) * Math.sin(v.angle);
        if (dot > 0 && tl.state !== 'GREEN') {
          targetSpeed = 0;
          break;
        }
      }
    }

    // Avoid vehicle or player ahead
    const lookX = v.x + Math.cos(v.angle) * 58;
    const lookY = v.y + Math.sin(v.angle) * 58;
    if (dist(lookX, lookY, player.x, player.y) < 42) {
      targetSpeed = 0;
    } else {
      for (const other of this.vehicles) {
        if (other.uid === v.uid) continue;
        if (dist(lookX, lookY, other.x, other.y) < 44) {
          targetSpeed = 0;
          break;
        }
      }
    }

    // Road steering & turns
    const aheadX = v.x + Math.cos(v.angle) * 44;
    const aheadY = v.y + Math.sin(v.angle) * 44;
    const aheadTile = getTile(
      this.world.tiles,
      Math.floor(aheadX / TILE_SIZE),
      Math.floor(aheadY / TILE_SIZE)
    );
    if (!isDrivableRoadTile(aheadTile) || this.isBlockedPoint(aheadX, aheadY, 15)) {
      const dirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      const valid = dirs.filter((ang) => {
        const tx = v.x + Math.cos(ang) * 48;
        const ty = v.y + Math.sin(ang) * 48;
        const t = getTile(this.world.tiles, Math.floor(tx / TILE_SIZE), Math.floor(ty / TILE_SIZE));
        return isDrivableRoadTile(t) && !this.isBlockedPoint(tx, ty, 15);
      });
      if (valid.length > 0) {
        const nonReverse = valid.filter((a) => Math.abs(normalizeAngle(a - v.angle)) < 2.4);
        const pick = nonReverse.length > 0 ? nonReverse : valid;
        v.angle = pick[Math.floor(Math.random() * pick.length)];
      } else {
        v.angle = normalizeAngle(v.angle + Math.PI);
      }
    }

    v.braking = targetSpeed === 0 && v.speed > 10;
    if (v.speed < targetSpeed) {
      v.speed = Math.min(targetSpeed, v.speed + 130 * dt);
    } else {
      v.speed = Math.max(targetSpeed, v.speed - 210 * dt);
    }

    v.vx = Math.cos(v.angle) * v.speed;
    v.vy = Math.sin(v.angle) * v.speed;
    const moved = this.moveWithSlide(
      v.x,
      v.y,
      v.vx * dt,
      v.vy * dt,
      Math.max(12, v.width * 0.48)
    );
    v.x = moved.x;
    v.y = moved.y;
    if (moved.collided) {
      v.angle = normalizeAngle(v.angle + Math.PI * 0.5);
      v.speed *= 0.5;
    }
  }

  private updateNPCs(
    dt: number,
    player: PlayerState,
    activeVehicle: WorldVehicle | undefined,
    callbacks: SimCallbacks
  ) {
    for (const npc of this.npcs) {
      if (npc.speechTimer > 0) {
        npc.speechTimer -= dt;
        if (npc.speechTimer <= 0) npc.speechText = null;
      }
      if (npc.reactionTimer && npc.reactionTimer > 0) {
        npc.reactionTimer -= dt;
        if (npc.reactionTimer <= 0) npc.reactionIcon = null;
      }

      const dPlayer = dist(npc.x, npc.y, player.x, player.y);

      // Police on foot chase wanted player
      if (npc.role === 'POLICE' && player.wantedLevel > 0 && dPlayer < 460) {
        npc.state = 'CHASE';
        const ang = Math.atan2(player.y - npc.y, player.x - npc.x);
        npc.angle = ang;
        const speed = 138;
        const moved = this.moveWithSlide(
          npc.x,
          npc.y,
          Math.cos(ang) * speed * dt,
          Math.sin(ang) * speed * dt,
          9
        );
        npc.x = moved.x;
        npc.y = moved.y;
        npc.walkPhase += dt * 11;
        if (dPlayer < 24 && !player.inVehicleUid) {
          player.hp = Math.max(0, player.hp - dt * 15);
          if (player.hp <= 0) callbacks.onPlayerWasted();
        }
        continue;
      }

      // Pedestrians flee from fast vehicle near miss
      if (activeVehicle && Math.abs(activeVehicle.speed) > 85 && dPlayer < 36) {
        npc.state = 'FLEE';
        npc.stateTimer = 3.5;
        npc.reactionIcon = 'SCARED';
        npc.reactionTimer = 2.5;
        npc.speechText = 'Awas woy!';
        npc.speechTimer = 2.0;
        const pushAng = Math.atan2(npc.y - activeVehicle.y, npc.x - activeVehicle.x);
        npc.x += Math.cos(pushAng) * 16;
        npc.y += Math.sin(pushAng) * 16;
        if (dPlayer < 22) {
          soundEngine.playCrash();
          this.addWantedHeat(player, 45, callbacks);
        }
      }

      // Vendor ambient slogan shout
      if (npc.role === 'VENDOR' && Math.random() < 0.003 && !npc.speechText) {
        npc.speechText = VENDOR_SLOGANS[Math.floor(Math.random() * VENDOR_SLOGANS.length)];
        npc.speechTimer = 3.5;
      }

      npc.stateTimer -= dt;
      if (npc.state === 'FLEE') {
        const ang = Math.atan2(npc.y - player.y, npc.x - player.x);
        npc.angle = ang;
        const moved = this.moveWithSlide(
          npc.x,
          npc.y,
          Math.cos(ang) * 135 * dt,
          Math.sin(ang) * 135 * dt,
          8
        );
        npc.x = moved.x;
        npc.y = moved.y;
        npc.walkPhase += dt * 12;
        if (npc.stateTimer <= 0) npc.state = 'WALK';
        continue;
      }

      if (npc.stateTimer <= 0) {
        // Crosswalk crossing behavior
        const tile = getTile(this.world.tiles, Math.floor(npc.x / TILE_SIZE), Math.floor(npc.y / TILE_SIZE));
        if (tile === 'CROSSWALK') {
          npc.state = 'CROSSING';
          npc.stateTimer = 4;
        } else if (npc.state === 'IDLE') {
          npc.state = 'WALK';
          npc.stateTimer = 3 + Math.random() * 5;
          npc.angle = Math.random() * Math.PI * 2;
        } else {
          npc.state = Math.random() < 0.35 ? 'IDLE' : 'WALK';
          npc.stateTimer = 2.5 + Math.random() * 4;
          npc.angle += (Math.random() - 0.5) * 1.8;
        }
      }

      if (npc.state === 'WALK' || npc.state === 'CROSSING') {
        const speed = npc.state === 'CROSSING' ? 62 : 44;
        const moved = this.moveWithSlide(
          npc.x,
          npc.y,
          Math.cos(npc.angle) * speed * dt,
          Math.sin(npc.angle) * speed * dt,
          8
        );
        npc.x = moved.x;
        npc.y = moved.y;
        npc.walkPhase += dt * (npc.state === 'CROSSING' ? 8 : 5);
        if (moved.collided) {
          npc.angle = normalizeAngle(npc.angle + Math.PI * 0.75);
        }
      }
    }
  }

  public addWantedHeat(player: PlayerState, amount: number, callbacks: SimCallbacks) {
    const prevLevel = player.wantedLevel;
    player.wantedHeat = Math.min(100, player.wantedHeat + amount);
    player.wantedLevel = Math.min(5, Math.max(1, Math.ceil(player.wantedHeat / 20)));
    player.wantedCooldown = 14 + player.wantedLevel * 4;
    if (player.wantedLevel > prevLevel) {
      callbacks.onToast(
        `Tingkat Buronan Naik: ${player.wantedLevel} Bintang! Polisi mengejarmu!`,
        'danger'
      );
    }
  }

  private updateWantedSystem(dt: number, player: PlayerState, callbacks: SimCallbacks) {
    if (player.wantedLevel <= 0) return;

    let policeClose = false;
    for (const v of this.vehicles) {
      if (v.isPolice && dist(v.x, v.y, player.x, player.y) < 480) {
        policeClose = true;
        break;
      }
    }
    if (!policeClose) {
      for (const n of this.npcs) {
        if (n.role === 'POLICE' && dist(n.x, n.y, player.x, player.y) < 360) {
          policeClose = true;
          break;
        }
      }
    }

    if (policeClose) {
      player.wantedCooldown = 12 + player.wantedLevel * 3;
    } else {
      player.wantedCooldown -= dt;
      if (player.wantedCooldown <= 0) {
        player.wantedLevel = 0;
        player.wantedHeat = 0;
        callbacks.onToast('Berhasil lolos dari pencarian polisi!', 'success');
      }
    }
  }

  private updatePickups(dt: number, player: PlayerState, callbacks: SimCallbacks) {
    for (const pk of this.pickups) {
      if (pk.collected) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.collected = false;
        }
        continue;
      }
      if (dist(player.x, player.y, pk.x, pk.y) < 28) {
        pk.collected = true;
        pk.respawnTimer = 60;
        soundEngine.playPickup();
        if (pk.kind === 'CASH') {
          player.money += pk.amount;
          callbacks.onToast(`Menemukan ${pk.label}!`, 'success');
        } else if (pk.kind === 'MEDKIT') {
          this.addItemToInventory(player, 'medkit', 1);
          callbacks.onToast('Mengambil Kotak P3K ke Inventaris.', 'info');
        } else if (pk.kind === 'FUEL_CAN') {
          this.addItemToInventory(player, 'fuel_can_5l', 1);
          callbacks.onToast('Mengambil Jeriken Bensin 5L ke Inventaris.', 'info');
        } else {
          this.addItemToInventory(player, 'kopi_lampung', 1);
          callbacks.onToast('Mengambil Kopi Robusta Lampung ke Inventaris.', 'info');
        }
      }
    }
  }

  public addItemToInventory(player: PlayerState, itemId: string, qty: number) {
    const existing = player.inventory.find((i) => i.itemId === itemId);
    if (existing) {
      existing.qty += qty;
    } else {
      player.inventory.push({ itemId, qty });
    }
  }

  private updateMission(
    dt: number,
    player: PlayerState,
    activeVehicle: WorldVehicle | undefined,
    callbacks: SimCallbacks
  ) {
    if (!player.activeMission) return;
    const def = MISSION_CATALOG.find((m) => m.id === player.activeMission!.missionId);
    if (!def) {
      player.activeMission = null;
      return;
    }

    if (player.activeMission.timerRemaining !== null) {
      player.activeMission.timerRemaining -= dt;
      if (player.activeMission.timerRemaining <= 0) {
        player.activeMission = null;
        callbacks.onMissionFailed(def.title);
        return;
      }
    }

    const cp = def.checkpoints[player.activeMission.stepIndex];
    if (!cp) return;

    if (dist(player.x, player.y, cp.x, cp.y) <= cp.radius) {
      if (def.requiresVehicleClass && def.requiresVehicleClass.length > 0) {
        if (!activeVehicle || !def.requiresVehicleClass.includes(activeVehicle.vehicleClass)) {
          return;
        }
      }

      if (player.activeMission.stepIndex + 1 < def.checkpoints.length) {
        player.activeMission.stepIndex += 1;
        soundEngine.playPickup();
        const nextCp = def.checkpoints[player.activeMission.stepIndex];
        player.gpsWaypoint = { x: nextCp.x, y: nextCp.y, label: nextCp.label };
        callbacks.onToast(`Tujuan berikutnya: ${nextCp.label}`, 'info');
      } else {
        // Mission Completed!
        player.money += def.rewardMoney;
        player.reputation += def.rewardRep;
        if (!player.completedMissions.includes(def.id)) {
          player.completedMissions.push(def.id);
        }
        player.activeMission = null;
        player.gpsWaypoint = null;
        soundEngine.playJobSuccess();
        callbacks.onMissionComplete(def.title, def.rewardMoney, def.rewardRep);
      }
    }
  }

  // Active Job (Pekerjaan) Simulation
  private updateJob(
    dt: number,
    player: PlayerState,
    activeVehicle: WorldVehicle | undefined,
    callbacks: SimCallbacks
  ) {
    if (!player.activeJob) return;
    const job = player.activeJob;

    if (job.timerRemaining !== null && job.timerRemaining !== undefined) {
      job.timerRemaining -= dt;
      if (job.timerRemaining <= 0) {
        callbacks.onToast(`Waktu pekerjaan ${job.title} habis!`, 'warn');
        player.activeJob = null;
        player.gpsWaypoint = null;
        return;
      }
    }

    if (job.stage === 'PICKUP') {
      const d = dist(player.x, player.y, job.pickupX, job.pickupY);
      if (d < 45) {
        // Slow down to pick up passenger/cargo
        if (!activeVehicle || Math.abs(activeVehicle.speed) < 55) {
          job.stage = 'DELIVER';
          soundEngine.playPickup();
          player.gpsWaypoint = { x: job.dropX, y: job.dropY, label: job.dropLabel };
          callbacks.onToast(
            `Klien ${job.clientName} naik! Antar sekarang ke: ${job.dropLabel}`,
            'success'
          );
        }
      }
    } else if (job.stage === 'DELIVER') {
      const d = dist(player.x, player.y, job.dropX, job.dropY);
      if (d < 48) {
        if (!activeVehicle || Math.abs(activeVehicle.speed) < 55) {
          player.money += job.payout;
          player.reputation += 8;
          job.shiftEarnings += job.payout;
          job.completedJobsCount += 1;
          soundEngine.playJobSuccess();
          callbacks.onToast(
            `Antaran sukses! Menerima bayaran Rp ${job.payout.toLocaleString('id-ID')} (+8 Rep)`,
            'success'
          );
          // Auto generate next order on current shift
          this.generateNextJobOrder(player, job.type, callbacks);
        }
      }
    }
  }

  public startJob(type: PlayerJobType, player: PlayerState, callbacks: SimCallbacks) {
    const clients = CLIENT_NAMES;
    const client = clients[Math.floor(Math.random() * clients.length)];
    const pNode = this.world.sidewalkNodes[Math.floor(Math.random() * this.world.sidewalkNodes.length)] || {
      x: 1400,
      y: 800,
      district: 'BANDAR_LAMPUNG',
    };
    const dNode = this.world.sidewalkNodes[Math.floor(Math.random() * this.world.sidewalkNodes.length)] || {
      x: 4500,
      y: 1200,
      district: 'METRO',
    };

    let title = 'Ojek Online';
    let basePay = 45000;
    if (type === 'TAKSI') {
      title = 'Sopir Taksi Lampung';
      basePay = 85000;
    } else if (type === 'KURIR_PAKET') {
      title = 'Kurir Paket Kilat';
      basePay = 65000;
    } else if (type === 'SOPIR_TRUK') {
      title = 'Sopir Kargo Pelabuhan';
      basePay = 160000;
    }

    const tripDistance = dist(pNode.x, pNode.y, dNode.x, dNode.y);
    const payout = Math.round(basePay + (tripDistance / 100) * 2200);

    player.activeJob = {
      type,
      title,
      clientName: client,
      pickupLabel: `Titik Jemput (${client})`,
      pickupX: pNode.x,
      pickupY: pNode.y,
      dropLabel: `Tujuan Pengantaran (${dNode.district.replace('_', ' ')})`,
      dropX: dNode.x,
      dropY: dNode.y,
      stage: 'PICKUP',
      payout,
      timerRemaining: 240,
      shiftEarnings: 0,
      completedJobsCount: 0,
    };
    player.gpsWaypoint = { x: pNode.x, y: pNode.y, label: `Jemput ${client}` };
    soundEngine.playClick();
    callbacks.onToast(`Shift kerja ${title} dimulai! Menuju titik jemput: ${client}`, 'info');
  }

  private generateNextJobOrder(player: PlayerState, type: PlayerJobType, callbacks: SimCallbacks) {
    if (!player.activeJob) return;
    const client = CLIENT_NAMES[Math.floor(Math.random() * CLIENT_NAMES.length)];
    const pNode = this.world.sidewalkNodes[Math.floor(Math.random() * this.world.sidewalkNodes.length)];
    const dNode = this.world.sidewalkNodes[Math.floor(Math.random() * this.world.sidewalkNodes.length)];

    const basePay = type === 'TAKSI' ? 85000 : type === 'SOPIR_TRUK' ? 160000 : 55000;
    const payout = Math.round(basePay + (dist(pNode.x, pNode.y, dNode.x, dNode.y) / 100) * 2200);

    player.activeJob.clientName = client;
    player.activeJob.pickupX = pNode.x;
    player.activeJob.pickupY = pNode.y;
    player.activeJob.pickupLabel = `Titik Jemput (${client})`;
    player.activeJob.dropX = dNode.x;
    player.activeJob.dropY = dNode.y;
    player.activeJob.dropLabel = `Tujuan Pengantaran (${dNode.district.replace('_', ' ')})`;
    player.activeJob.stage = 'PICKUP';
    player.activeJob.payout = payout;
    player.activeJob.timerRemaining = 260;
    player.gpsWaypoint = { x: pNode.x, y: pNode.y, label: `Jemput ${client}` };

    callbacks.onToast(`Pesanan baru masuk dari ${client}! Ikuti petunjuk GPS.`, 'info');
  }

  public getNearestContextPrompt(player: PlayerState): ContextPrompt | null {
    if (player.inVehicleUid) return null;

    // 1. Nearby Vehicle
    let bestVehicle: WorldVehicle | null = null;
    let bestVDist = 56;
    for (const v of this.vehicles) {
      const d = dist(player.x, player.y, v.x, v.y);
      if (d < bestVDist) {
        bestVDist = d;
        bestVehicle = v;
      }
    }
    if (bestVehicle) {
      return {
        label: `Naik ${bestVehicle.name}`,
        sublabel: bestVehicle.isPolice ? 'Kendaraan Patroli' : `${bestVehicle.vehicleClass} · ⛽ ${Math.round(bestVehicle.fuel)}%`,
        actionType: 'ENTER_VEHICLE',
        targetId: bestVehicle.uid,
      };
    }

    // 2. Nearby Building Door
    let bestBuilding: Building | null = null;
    let bestBDist = 48;
    for (const b of this.world.buildings) {
      if (b.interaction === 'NONE') continue;
      const d = dist(player.x, player.y, b.doorX, b.doorY);
      if (d < bestBDist) {
        bestBDist = d;
        bestBuilding = b;
      }
    }
    if (bestBuilding) {
      const isInterior = bestBuilding.interaction === 'ENTER_INTERIOR';
      return {
        label: isInterior ? `Masuk Interior ${bestBuilding.name}` : `Kunjungi ${bestBuilding.name}`,
        sublabel: this.getInteractionHint(bestBuilding.interaction),
        actionType: isInterior ? 'ENTER_INTERIOR' : 'INTERACT_BUILDING',
        targetId: bestBuilding.id,
      };
    }

    // 3. Nearby NPC to Talk
    for (const npc of this.npcs) {
      if (dist(player.x, player.y, npc.x, npc.y) < 38) {
        return {
          label: `Bicara dengan ${npc.name}`,
          sublabel: npc.role === 'VENDOR' ? 'Pedagang Makanan' : npc.role === 'POLICE' ? 'Polisi' : 'Warga Lokal',
          actionType: 'TALK_NPC',
          targetId: npc.id,
        };
      }
    }

    return null;
  }

  private getInteractionHint(kind: Building['interaction']): string {
    switch (kind) {
      case 'DEALER':
        return 'Showroom & Dealer Otomotif';
      case 'WORKSHOP':
        return 'Bengkel Krakatau & Modifikasi';
      case 'CLOTHING_SHOP':
        return 'Distro & Toko Pakaian';
      case 'WARUNG':
        return 'Kuliner & Belanja';
      case 'SPBU':
        return 'SPBU Pertamina · Refuel & Servis';
      case 'HOUSE_BUY':
        return 'Properti & Rumah Pribadi';
      case 'JOB_CENTER':
        return 'Pangkalan Ojol & Lowongan Kerja';
      case 'MISSION_BOARD':
        return 'Papan Misi Cerita Lampung';
      case 'POLICE_BRIBE':
        return 'Polresta Bandar Lampung';
      case 'ENTER_INTERIOR':
        return 'Masuk ke Ruangan Interior [E]';
      default:
        return 'Interaksi';
    }
  }

  public greetNPC(npcId: string) {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc) return;
    npc.speechText =
      npc.role === 'POLICE'
        ? 'Tetap patuhi rambu dan lalu lintas Lampung!'
        : npc.role === 'VENDOR'
        ? VENDOR_SLOGANS[Math.floor(Math.random() * VENDOR_SLOGANS.length)]
        : GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    npc.speechTimer = 3.2;
    soundEngine.playClick();
  }

  public honkFromPlayer(player: PlayerState) {
    const v = player.inVehicleUid
      ? this.vehicles.find((veh) => veh.uid === player.inVehicleUid)
      : null;
    soundEngine.playHonk(v?.vehicleClass === 'MOTOR');
    for (const npc of this.npcs) {
      if (dist(npc.x, npc.y, player.x, player.y) < 160) {
        npc.reactionIcon = 'EXCLAMATION';
        npc.reactionTimer = 2.2;
        npc.speechText = npc.role === 'VENDOR' ? 'Awas dagangan!' : 'Woi, kaget!';
        npc.speechTimer = 2.0;
      }
    }
  }

  public spawnPlayerVehicle(specId: string, color: string, upgrades: WorldVehicle['upgrades'], player: PlayerState): WorldVehicle {
    const spec = VEHICLE_CATALOG.find((s) => s.id === specId) || VEHICLE_CATALOG[0];
    const spawnX = clamp(player.x + 56, 60, WORLD_WIDTH - 60);
    const spawnY = clamp(player.y + 12, 60, WORLD_HEIGHT - 60);
    const v: WorldVehicle = {
      uid: `owned_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      specId: spec.id,
      vehicleClass: spec.vehicleClass,
      name: spec.name,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      angle: 0,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      width: spec.width,
      height: spec.height,
      color,
      hp: Math.round(spec.maxHp * (1 + upgrades.armorLevel * 0.25)),
      maxHp: Math.round(spec.maxHp * (1 + upgrades.armorLevel * 0.25)),
      fuel: 100,
      maxFuel: spec.maxFuel || 100,
      suspensionOffset: 0,
      radioStation: 'OFF',
      isPlayerOwned: true,
      isTraffic: false,
      isPolice: spec.vehicleClass === 'POLISI',
      isLocked: false,
      sirenOn: false,
      lightsOn: false,
      braking: false,
      upgrades: { ...upgrades },
      aiDirX: 1,
      aiDirY: 0,
      aiSpeedLimit: spec.maxSpeed * 0.45,
      aiPersonality: 'CALM',
      aiWaitTimer: 0,
      smokeTimer: 0,
    };
    this.vehicles.push(v);
    return v;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    size: number,
    color: string,
    kind: Particle['kind']
  ) {
    if (this.particles.length > 220) return;
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, kind });
  }
}
