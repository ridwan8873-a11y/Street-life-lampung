import {
  Building,
  ContextPrompt,
  DistrictId,
  NPCEntity,
  Particle,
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

    if (this.isBlockedPoint(nx, y, radius)) {
      nx = x;
      collided = true;
    }
    if (this.isBlockedPoint(nx, ny, radius)) {
      ny = y;
      collided = true;
    }
    return { x: nx, y: ny, collided };
  }

  public findSafeExitSpot(v: WorldVehicle): { x: number; y: number } {
    const offsets = [
      { dx: -Math.sin(v.angle) * (v.width + 18), dy: Math.cos(v.angle) * (v.width + 18) },
      { dx: Math.sin(v.angle) * (v.width + 18), dy: -Math.cos(v.angle) * (v.width + 18) },
      { dx: -Math.cos(v.angle) * (v.height + 16), dy: -Math.sin(v.angle) * (v.height + 16) },
      { dx: Math.cos(v.angle) * (v.height + 16), dy: Math.sin(v.angle) * (v.height + 16) },
    ];
    for (const o of offsets) {
      if (!this.isBlockedPoint(v.x + o.dx, v.y + o.dy, 10)) {
        return { x: v.x + o.dx, y: v.y + o.dy };
      }
    }
    return { x: v.x, y: v.y };
  }

  public step(
    dt: number,
    player: PlayerState,
    keys: KeyInputState,
    touch: TouchInputState,
    timeState: { timeOfDay: number; weather: WeatherType; timeSpeed: number },
    callbacks: SimCallbacks
  ) {
    this.timeSec += dt;

    // 1. Time & Weather progression
    timeState.timeOfDay = (timeState.timeOfDay + dt * 0.045 * timeState.timeSpeed) % 24;
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 85 + Math.random() * 75;
      const roll = Math.random();
      timeState.weather = roll < 0.55 ? 'CERAH' : roll < 0.8 ? 'MENDUNG' : 'HUJAN';
    }

    // 2. Traffic lights cycle
    for (const tl of this.trafficLights) {
      tl.timer += dt;
      const cycle = tl.timer % 12;
      if (cycle < 5.5) tl.state = 'GREEN';
      else if (cycle < 7) tl.state = 'YELLOW';
      else tl.state = 'RED';
    }

    // 3. Player movement (on foot or driving)
    let activeVehicle: WorldVehicle | undefined;
    if (player.inVehicleUid) {
      activeVehicle = this.vehicles.find((v) => v.uid === player.inVehicleUid);
      if (!activeVehicle) {
        player.inVehicleUid = null;
      }
    }

    if (activeVehicle) {
      this.updatePlayerVehicle(dt, player, activeVehicle, keys, touch, callbacks);
      player.x = activeVehicle.x;
      player.y = activeVehicle.y;
      player.stamina = Math.min(player.maxStamina, player.stamina + dt * 14);
    } else {
      this.updatePlayerOnFoot(dt, player, keys, touch);
    }

    // District change notification
    const currDistrict = getDistrictAt(player.x, player.y);
    if (currDistrict !== this.lastDistrict) {
      this.lastDistrict = currDistrict;
      callbacks.onDistrictChanged(currDistrict);
    }

    // 4. Update AI Traffic & Police Vehicles
    let anySirenNearby = false;
    for (const v of this.vehicles) {
      if (v.uid === player.inVehicleUid) continue;
      if (v.isTraffic || v.isPolice) {
        this.updateAIVehicle(dt, v, player, callbacks);
      } else {
        // Parked vehicle friction
        v.speed *= Math.pow(0.05, dt);
        v.braking = false;
      }
      if (v.hp < v.maxHp * 0.42) {
        v.smokeTimer -= dt;
        if (v.smokeTimer <= 0) {
          v.smokeTimer = 0.14;
          this.spawnParticle(v.x, v.y, (Math.random() - 0.5) * 18, -14, 0.7, 7, '#64748b', 'SMOKE');
        }
      }
      if (v.sirenOn && dist(v.x, v.y, player.x, player.y) < 750) {
        anySirenNearby = true;
      }
    }

    // 5. Update NPCs & Police Foot Patrols
    this.updateNPCs(dt, player, activeVehicle, callbacks);

    // 6. Wanted Level & Police Evasion
    this.updateWantedSystem(dt, player, callbacks);

    // 7. Pickups & Mission Checkpoints
    this.updatePickups(dt, player, callbacks);
    this.updateMission(dt, player, activeVehicle, callbacks);

    // 8. Particles & Skidmarks cleanup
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

    // 9. Continuous Engine/Rain/Siren Audio
    const spec = activeVehicle
      ? VEHICLE_CATALOG.find((s) => s.id === activeVehicle!.specId)
      : null;
    soundEngine.updateContinuous({
      driving: !!activeVehicle,
      speedRatio: activeVehicle && spec ? Math.abs(activeVehicle.speed) / spec.maxSpeed : 0,
      isMotor: activeVehicle?.vehicleClass === 'MOTOR',
      isTruck: activeVehicle?.vehicleClass === 'TRUK' || activeVehicle?.vehicleClass === 'KURIR',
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
    const maxSpeed = spec.maxSpeed * (1 + v.upgrades.engineLevel * 0.14) * (v.upgrades.turbo ? 1.12 : 1);
    const accel = spec.accel * (1 + v.upgrades.engineLevel * 0.18);
    const handling = spec.handling * (1 + v.upgrades.handlingLevel * 0.14);

    // Input mapping: supports WASD/Arrows + Touch Pedals/Joystick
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

    if (handbrake) {
      v.braking = true;
      v.speed *= Math.pow(0.08, dt);
      if (Math.abs(v.speed) > 90 && this.skidMarks.length < 180) {
        this.skidMarks.push({
          x1: v.x,
          y1: v.y,
          x2: v.x - Math.cos(v.angle) * 8,
          y2: v.y - Math.sin(v.angle) * 8,
          alpha: 0.48,
        });
      }
    } else if (throttle > 0.1) {
      v.speed += accel * Math.min(1, throttle) * dt;
    } else if (reverseOrBrake > 0.1) {
      v.braking = true;
      if (v.speed > 15) {
        v.speed -= spec.brake * dt;
      } else {
        v.speed -= accel * 0.65 * dt;
      }
    } else {
      // Natural rolling drag
      v.speed *= Math.pow(0.32, dt);
      if (Math.abs(v.speed) < 3) v.speed = 0;
    }

    const effectiveMax = maxSpeed * surfaceCap;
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

    if (moved.collided && Math.abs(v.speed) > 105) {
      const dmg = Math.round((Math.abs(v.speed) - 90) * 0.06 * (1 - v.upgrades.armorLevel * 0.18));
      v.hp = Math.max(0, v.hp - Math.max(1, dmg));
      soundEngine.playCrash(Math.abs(v.speed) / maxSpeed);
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          v.x,
          v.y,
          (Math.random() - 0.5) * 90,
          (Math.random() - 0.5) * 90,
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
        callbacks.onToast('Kendaraan rusak parah! Segera perbaiki di Bengkel.', 'danger');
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
        if (Math.abs(v.speed) > 130) {
          soundEngine.playCrash(0.5);
          v.speed *= 0.55;
          other.speed = Math.min(180, Math.abs(v.speed) * 0.5);
          if (other.isPolice) {
            this.addWantedHeat(player, 35, callbacks);
          }
        }
      }
    }

    // Exhaust particles when accelerating fast
    if (throttle > 0.3 && Math.random() < 0.25) {
      this.spawnParticle(
        v.x - Math.cos(v.angle) * (v.height * 0.5),
        v.y - Math.sin(v.angle) * (v.height * 0.5),
        -Math.cos(v.angle) * 20 + (Math.random() - 0.5) * 14,
        -Math.sin(v.angle) * 20 + (Math.random() - 0.5) * 14,
        0.4,
        v.upgrades.turbo ? 6 : 4,
        v.upgrades.turbo ? '#38bdf8' : '#94a3b8',
        'EXHAUST'
      );
    }
  }

  private updateAIVehicle(
    dt: number,
    v: WorldVehicle,
    player: PlayerState,
    callbacks: SimCallbacks
  ) {
    const chasingPlayer = v.isPolice && player.wantedLevel > 0;
    v.sirenOn = chasingPlayer;

    if (chasingPlayer) {
      // Police pursuit AI
      const dToPlayer = dist(v.x, v.y, player.x, player.y);
      const targetAngle = Math.atan2(player.y - v.y, player.x - v.x);
      const diff = normalizeAngle(targetAngle - v.angle);
      const steer = clamp(diff * 2.5, -1, 1);
      const chaseSpeed = 240 + player.wantedLevel * 38;
      v.speed = Math.min(chaseSpeed, v.speed + 240 * dt);
      v.steerAngle = steer * 0.4;
      v.angle = normalizeAngle(v.angle + steer * 2.8 * dt);
      v.wheelSpin += v.speed * dt * 0.25;
      v.braking = false;

      const moved = this.moveWithSlide(
        v.x,
        v.y,
        Math.cos(v.angle) * v.speed * dt,
        Math.sin(v.angle) * v.speed * dt,
        14
      );
      v.x = moved.x;
      v.y = moved.y;
      if (moved.collided) {
        v.angle = normalizeAngle(v.angle + (Math.random() > 0.5 ? 1.1 : -1.1));
        v.speed *= 0.4;
      }

      // If police rams player on foot or catches player stopped
      if (dToPlayer < 26 && !player.inVehicleUid) {
        player.hp = Math.max(0, player.hp - dt * (18 + player.wantedLevel * 4));
        if (player.hp <= 0) {
          callbacks.onPlayerWasted();
        }
      }
      return;
    }

    // Normal Traffic AI: follow roads, respect traffic lights, avoid collisions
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

    // Check vehicle or player ahead to avoid collision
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

    // Check if road continues ahead; if not, choose an open cardinal direction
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

    v.wheelSpin += v.speed * dt * 0.25;
    const moved = this.moveWithSlide(
      v.x,
      v.y,
      Math.cos(v.angle) * v.speed * dt,
      Math.sin(v.angle) * v.speed * dt,
      14
    );
    v.x = moved.x;
    v.y = moved.y;
    if (moved.collided) {
      v.angle = normalizeAngle(v.angle + Math.PI / 2);
      v.speed = 0;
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

      // Vehicle hit check against NPC
      if (activeVehicle && Math.abs(activeVehicle.speed) > 95 && dPlayer < 24) {
        npc.state = 'FLEE';
        npc.stateTimer = 4;
        npc.speechText = 'Aduh! Hati-hati!';
        npc.speechTimer = 2.4;
        const pushAng = Math.atan2(npc.y - activeVehicle.y, npc.x - activeVehicle.x);
        npc.x += Math.cos(pushAng) * 18;
        npc.y += Math.sin(pushAng) * 18;
        soundEngine.playCrash(0.35);
        this.addWantedHeat(player, 48, callbacks);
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
        if (npc.state === 'IDLE') {
          npc.state = 'WALK';
          npc.stateTimer = 3 + Math.random() * 5;
          npc.angle = Math.random() * Math.PI * 2;
        } else {
          npc.state = Math.random() < 0.3 ? 'IDLE' : 'WALK';
          npc.stateTimer = 2 + Math.random() * 4;
          npc.angle += (Math.random() - 0.5) * 1.8;
        }
      }

      if (npc.state === 'WALK') {
        const speed = 44;
        const moved = this.moveWithSlide(
          npc.x,
          npc.y,
          Math.cos(npc.angle) * speed * dt,
          Math.sin(npc.angle) * speed * dt,
          8
        );
        npc.x = moved.x;
        npc.y = moved.y;
        npc.walkPhase += dt * 5;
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

    // Check if any police unit is close enough to maintain sight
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
        } else {
          this.addItemToInventory(player, 'kopi_lampung', 1);
          callbacks.onToast('Mengambil Kopi Lampung ke Inventaris.', 'info');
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
        callbacks.onToast(`Tujuan berikutnya: ${nextCp.label}`, 'info');
      } else {
        // Mission Completed!
        player.money += def.rewardMoney;
        player.reputation += def.rewardRep;
        if (!player.completedMissions.includes(def.id)) {
          player.completedMissions.push(def.id);
        }
        player.activeMission = null;
        soundEngine.playMissionComplete();
        callbacks.onMissionComplete(def.title, def.rewardMoney, def.rewardRep);
      }
    }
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
        sublabel: bestVehicle.isPolice ? 'Kendaraan Patroli' : bestVehicle.vehicleClass,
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
      return {
        label: `Masuk ${bestBuilding.name}`,
        sublabel: this.getInteractionHint(bestBuilding.interaction),
        actionType: 'INTERACT_BUILDING',
        targetId: bestBuilding.id,
      };
    }

    // 3. Nearby NPC to Talk
    for (const npc of this.npcs) {
      if (dist(player.x, player.y, npc.x, npc.y) < 38) {
        return {
          label: `Bicara dengan ${npc.name}`,
          sublabel: npc.role === 'POLICE' ? 'Petugas Kepolisian' : 'Warga Lokal',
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
        return 'Dealer & Garasi Kendaraan';
      case 'WORKSHOP':
        return 'Bengkel & Modifikasi';
      case 'CLOTHING_SHOP':
        return 'Toko Pakaian';
      case 'WARUNG':
        return 'Kuliner & Belanja';
      case 'SPBU':
        return 'Perbaikan & Isi Daya';
      case 'HOUSE_BUY':
        return 'Properti & Rumah';
      case 'MISSION_BOARD':
        return 'Papan Misi & Pekerjaan';
      case 'POLICE_BRIBE':
        return 'Polresta Lampung';
      default:
        return 'Interaksi';
    }
  }

  public greetNPC(npcId: string) {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc) return;
    npc.speechText =
      npc.role === 'POLICE'
        ? 'Tetap patuhi lalu lintas Lampung!'
        : GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    npc.speechTimer = 3.2;
    soundEngine.playClick();
  }

  public honkFromPlayer(player: PlayerState) {
    const v = player.inVehicleUid
      ? this.vehicles.find((veh) => veh.uid === player.inVehicleUid)
      : null;
    if (!v) return;
    soundEngine.playHorn(v.vehicleClass === 'TRUK');
    for (const npc of this.npcs) {
      if (dist(npc.x, npc.y, v.x, v.y) < 160 && !npc.speechText) {
        npc.speechText = Math.random() > 0.5 ? 'Minggir woy!' : 'Klakson mantap!';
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
    if (this.particles.length > 180) return;
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, kind });
  }
}
