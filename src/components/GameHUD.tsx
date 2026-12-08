import React, { useEffect, useRef, useState } from 'react';
import {
  Map as MapIcon,
  Briefcase,
  Package,
  Pause,
  Car,
  Star,
  Volume2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Footprints,
  Hand,
  LogOut,
  Zap,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  ContextPrompt,
  DistrictId,
  PlayerState,
  TouchInputState,
  WeatherType,
  WorldVehicle,
} from '../types/game';
import { DISTRICT_INFO, MISSION_CATALOG } from '../data/catalogData';
import { TILE_SIZE, WORLD_COLS, WORLD_ROWS, WorldData } from '../data/worldData';

interface GameHUDProps {
  player: PlayerState;
  activeVehicle: WorldVehicle | null;
  district: DistrictId;
  timeOfDay: number;
  weather: WeatherType;
  world: WorldData;
  vehicles: WorldVehicle[];
  contextPrompt: ContextPrompt | null;
  showTouchControls: boolean;
  isFullscreen: boolean;
  touchRef: React.MutableRefObject<TouchInputState>;
  toast: { message: string; tone: 'info' | 'success' | 'warn' | 'danger' } | null;
  onOpenMap: () => void;
  onOpenMissions: () => void;
  onOpenInventory: () => void;
  onOpenGarage: () => void;
  onPause: () => void;
  onToggleFullscreen: () => void;
  onInteract: () => void;
  onExitVehicle: () => void;
  onHonk: () => void;
}

function formatTime(hours: number): { clock: string; phase: string } {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const phase =
    hours >= 5.5 && hours < 9.5
      ? 'Pagi'
      : hours >= 9.5 && hours < 15.5
      ? 'Siang'
      : hours >= 15.5 && hours < 18.8
      ? 'Sore'
      : 'Malam';
  return { clock, phase };
}

export const GameHUD: React.FC<GameHUDProps> = ({
  player,
  activeVehicle,
  district,
  timeOfDay,
  weather,
  world,
  vehicles,
  contextPrompt,
  showTouchControls,
  touchRef,
  toast,
  onOpenMap,
  onOpenMissions,
  onOpenInventory,
  onOpenGarage,
  onPause,
  onInteract,
  onExitVehicle,
  onHonk,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);

  const activeMission = player.activeMission
    ? MISSION_CATALOG.find((m) => m.id === player.activeMission!.missionId)
    : null;
  const activeCheckpoint =
    activeMission && player.activeMission
      ? activeMission.checkpoints[player.activeMission.stepIndex]
      : null;

  const { clock, phase } = formatTime(timeOfDay);
  const weatherLabel =
    weather === 'CERAH' ? 'Cerah' : weather === 'MENDUNG' ? 'Mendung' : 'Hujan';

  // Render live crisp Minimap
  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 112;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    const viewRangeTiles = 46;
    const pCol = player.x / TILE_SIZE;
    const pRow = player.y / TILE_SIZE;
    const scale = size / (viewRangeTiles * 2);

    const cStart = Math.max(0, Math.floor(pCol - viewRangeTiles));
    const cEnd = Math.min(WORLD_COLS - 1, Math.ceil(pCol + viewRangeTiles));
    const rStart = Math.max(0, Math.floor(pRow - viewRangeTiles));
    const rEnd = Math.min(WORLD_ROWS - 1, Math.ceil(pRow + viewRangeTiles));

    for (let r = rStart; r <= rEnd; r += 2) {
      for (let c = cStart; c <= cEnd; c += 2) {
        const t = world.tiles[r * WORLD_COLS + c];
        if (t === 'ASPHALT' || t === 'CROSSWALK' || t === 'BRIDGE') ctx.fillStyle = '#334155';
        else if (t === 'DIRT_ROAD') ctx.fillStyle = '#78350f';
        else if (t === 'WATER' || t === 'DEEP_WATER') ctx.fillStyle = '#0284c7';
        else if (t === 'SAND') ctx.fillStyle = '#d6b672';
        else if (t === 'SIDEWALK' || t === 'PLAZA') ctx.fillStyle = '#64748b';
        else ctx.fillStyle = '#1e462a';

        const sx = (c - (pCol - viewRangeTiles)) * scale;
        const sy = (r - (pRow - viewRangeTiles)) * scale;
        ctx.fillRect(sx, sy, scale * 2.2, scale * 2.2);
      }
    }

    // Buildings on minimap
    ctx.fillStyle = '#94a3b8';
    for (const b of world.buildings) {
      const bc = b.x / TILE_SIZE;
      const br = b.y / TILE_SIZE;
      if (Math.abs(bc - pCol) > viewRangeTiles || Math.abs(br - pRow) > viewRangeTiles) continue;
      const sx = (bc - (pCol - viewRangeTiles)) * scale;
      const sy = (br - (pRow - viewRangeTiles)) * scale;
      ctx.fillRect(sx, sy, (b.w / TILE_SIZE) * scale, (b.h / TILE_SIZE) * scale);
    }

    // Police indicators
    for (const v of vehicles) {
      if (!v.isPolice) continue;
      const vc = v.x / TILE_SIZE;
      const vr = v.y / TILE_SIZE;
      if (Math.abs(vc - pCol) > viewRangeTiles || Math.abs(vr - pRow) > viewRangeTiles) continue;
      const sx = (vc - (pCol - viewRangeTiles)) * scale;
      const sy = (vr - (pRow - viewRangeTiles)) * scale;
      ctx.fillStyle = v.sirenOn ? '#ef4444' : '#3b82f6';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }

    // Mission Waypoint (or edge arrow if far)
    if (activeCheckpoint) {
      const mc = activeCheckpoint.x / TILE_SIZE;
      const mr = activeCheckpoint.y / TILE_SIZE;
      let sx = (mc - (pCol - viewRangeTiles)) * scale;
      let sy = (mr - (pRow - viewRangeTiles)) * scale;
      sx = Math.max(6, Math.min(size - 6, sx));
      sy = Math.max(6, Math.min(size - 6, sy));
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Player Center Marker
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [player.x, player.y, activeCheckpoint, vehicles, world]);

  // Joystick pointer handlers
  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    touchRef.current.moveX = dx / maxR;
    touchRef.current.moveY = dy / maxR;
  };

  const resetJoy = () => {
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    touchRef.current.moveX = 0;
    touchRef.current.moveY = 0;
  };

  const speedKmh = activeVehicle ? Math.round(Math.abs(activeVehicle.speed) * 0.32) : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR: Minimap + Location (Left) & Stats + Toolbar (Right) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Minimap & District */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          <button
            onClick={onOpenMap}
            title="Buka Peta Utama (M)"
            className="relative rounded-lg overflow-hidden border-2 border-slate-700 hover:border-amber-400 transition-colors shadow-xl bg-slate-900 cursor-pointer shrink-0"
          >
            <canvas ref={minimapRef} width={112} height={112} className="block w-24 h-24 sm:w-28 sm:h-28" />
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[10px] font-bold bg-slate-950/85 text-amber-400 rounded">
              PETA
            </span>
          </button>

          <div className="bg-slate-950/80 backdrop-blur-sm border border-slate-800 rounded-lg px-3 py-2 text-xs shadow-lg max-w-[175px] sm:max-w-xs">
            <div className="font-display font-bold text-amber-400 text-xs sm:text-sm truncate">
              {DISTRICT_INFO[district].name}
            </div>
            <div className="text-slate-300 font-mono-num flex items-center gap-1.5 mt-0.5">
              <span>{clock}</span>
              <span aria-hidden="true">·</span>
              <span>{phase}</span>
              <span aria-hidden="true">·</span>
              <span>{weatherLabel}</span>
            </div>

            {activeMission && activeCheckpoint && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-800 text-[11px] text-slate-200">
                <div className="font-semibold text-amber-300 truncate">{activeMission.title}</div>
                <div className="text-slate-400 truncate">{activeCheckpoint.label}</div>
                {player.activeMission?.timerRemaining !== null &&
                  player.activeMission?.timerRemaining !== undefined && (
                    <div className="font-mono-num text-red-400 font-bold mt-0.5">
                      Sisa waktu: {Math.ceil(player.activeMission.timerRemaining)} dtk
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Money, HP, Wanted & Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="bg-slate-950/85 backdrop-blur-sm border border-slate-800 rounded-lg px-3 py-2 shadow-lg flex flex-col items-end gap-1.5 min-w-[165px] sm:min-w-[210px]">
            <div className="font-mono-num font-bold text-emerald-400 text-sm sm:text-base">
              Rp {player.money.toLocaleString('id-ID')}
            </div>

            {/* Health & Stamina */}
            <div className="w-full flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-mono-num">
                <span>HP</span>
                <span>{Math.ceil(player.hp)}/{player.maxHp}</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-150"
                  style={{ width: `${Math.max(0, (player.hp / player.maxHp) * 100)}%` }}
                />
              </div>
              <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-150"
                  style={{ width: `${Math.max(0, (player.stamina / player.maxStamina) * 100)}%` }}
                />
              </div>
            </div>

            {/* Wanted Stars */}
            {player.wantedLevel > 0 && (
              <div className="flex items-center gap-1 pt-0.5">
                <span className="text-[10px] font-bold text-red-400 mr-1">BURONAN</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${
                      s <= player.wantedLevel
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Compact HUD Menu Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenMissions}
              className="flex items-center gap-1.5 px-2.5 py-2 bg-slate-950/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              title="Daftar Misi (J)"
            >
              <Briefcase className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Misi</span>
            </button>
            <button
              onClick={onOpenInventory}
              className="flex items-center gap-1.5 px-2.5 py-2 bg-slate-950/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              title="Inventaris (I)"
            >
              <Package className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Tas</span>
            </button>
            <button
              onClick={onOpenGarage}
              className="flex items-center gap-1.5 px-2.5 py-2 bg-slate-950/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              title="Garasi Kendaraan (G)"
            >
              <Car className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Garasi</span>
            </button>
            <button
              onClick={onOpenMap}
              className="flex items-center gap-1.5 px-2.5 py-2 bg-slate-950/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              title="Peta Utama (M)"
            >
              <MapIcon className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Peta</span>
            </button>
            <button
              onClick={onPause}
              className="flex items-center justify-center p-2 bg-slate-950/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-100 cursor-pointer"
              title="Pengaturan / Jeda (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* TOAST BANNER */}
      {toast && (
        <div className="pointer-events-none self-center my-auto -translate-y-24">
          <div
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold shadow-xl border backdrop-blur-sm ${
              toast.tone === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200'
                : toast.tone === 'danger'
                ? 'bg-red-950/90 border-red-500/60 text-red-200'
                : toast.tone === 'warn'
                ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                : 'bg-slate-950/90 border-slate-600 text-slate-100'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* BOTTOM AREA: Context Prompt, Vehicle Speedometer & Touch Controls */}
      <div className="flex flex-col gap-3">
        {/* Contextual Prompt or Vehicle Speedometer */}
        <div className="flex items-end justify-center">
          {contextPrompt && !activeVehicle && (
            <button
              onClick={onInteract}
              className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-xl font-bold text-xs sm:text-sm cursor-pointer transition-transform active:scale-95"
            >
              <span className="px-1.5 py-0.5 bg-slate-950 text-amber-400 rounded text-[11px] font-mono-num">
                E
              </span>
              <span>{contextPrompt.label}</span>
              {contextPrompt.sublabel && (
                <span className="text-slate-900/75 font-medium hidden sm:inline">
                  · {contextPrompt.sublabel}
                </span>
              )}
            </button>
          )}

          {activeVehicle && (
            <div className="pointer-events-auto flex items-center gap-4 px-4 py-2 bg-slate-950/85 border border-slate-800 rounded-lg text-xs shadow-lg">
              <div>
                <div className="text-slate-400 text-[10px]">{activeVehicle.name}</div>
                <div className="font-mono-num font-bold text-amber-400 text-base">
                  {speedKmh} <span className="text-xs text-slate-400">km/j</span>
                </div>
              </div>
              <div className="w-24">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                  <span>Bodi</span>
                  <span>{Math.ceil((activeVehicle.hp / activeVehicle.maxHp) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${
                      activeVehicle.hp / activeVehicle.maxHp > 0.4 ? 'bg-emerald-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.max(0, (activeVehicle.hp / activeVehicle.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
              {!showTouchControls && (
                <button
                  onClick={onExitVehicle}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-semibold cursor-pointer"
                >
                  Keluar [E]
                </button>
              )}
            </div>
          )}
        </div>

        {/* ANDROID TOUCH CONTROLS */}
        {showTouchControls && (
          <div className="flex items-end justify-between w-full pt-1">
            {/* LEFT SIDE: Joystick on foot OR Steer Left/Right when driving */}
            {!activeVehicle ? (
              <div
                ref={joyBaseRef}
                onPointerDown={(e) => {
                  joyPointerId.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handleJoyMove(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (joyPointerId.current === e.pointerId) {
                    handleJoyMove(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={resetJoy}
                onPointerCancel={resetJoy}
                className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-900/55 border-2 border-slate-600/70 backdrop-blur-sm flex items-center justify-center touch-none"
              >
                <div
                  className="w-12 h-12 rounded-full bg-amber-400/90 border-2 border-white shadow-lg"
                  style={{
                    transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                  }}
                />
              </div>
            ) : (
              <div className="pointer-events-auto flex items-center gap-3">
                <button
                  onPointerDown={() => (touchRef.current.steerLeft = true)}
                  onPointerUp={() => (touchRef.current.steerLeft = false)}
                  onPointerLeave={() => (touchRef.current.steerLeft = false)}
                  onPointerCancel={() => (touchRef.current.steerLeft = false)}
                  className="w-16 h-16 rounded-xl bg-slate-900/75 active:bg-amber-500 active:text-slate-950 border-2 border-slate-600 text-white flex items-center justify-center touch-none"
                  aria-label="Belok Kiri"
                >
                  <ArrowLeft className="w-7 h-7" />
                </button>
                <button
                  onPointerDown={() => (touchRef.current.steerRight = true)}
                  onPointerUp={() => (touchRef.current.steerRight = false)}
                  onPointerLeave={() => (touchRef.current.steerRight = false)}
                  onPointerCancel={() => (touchRef.current.steerRight = false)}
                  className="w-16 h-16 rounded-xl bg-slate-900/75 active:bg-amber-500 active:text-slate-950 border-2 border-slate-600 text-white flex items-center justify-center touch-none"
                  aria-label="Belok Kanan"
                >
                  <ArrowRight className="w-7 h-7" />
                </button>
              </div>
            )}

            {/* RIGHT SIDE: Action Buttons */}
            {!activeVehicle ? (
              <div className="pointer-events-auto flex items-end gap-2.5">
                <button
                  onPointerDown={() => (touchRef.current.sprint = true)}
                  onPointerUp={() => (touchRef.current.sprint = false)}
                  onPointerLeave={() => (touchRef.current.sprint = false)}
                  onPointerCancel={() => (touchRef.current.sprint = false)}
                  className="w-14 h-14 rounded-full bg-slate-900/80 active:bg-sky-500 border-2 border-sky-400/70 text-sky-300 active:text-slate-950 flex flex-col items-center justify-center text-[10px] font-bold touch-none"
                >
                  <Footprints className="w-5 h-5" />
                  <span>LARI</span>
                </button>

                <button
                  onClick={onInteract}
                  className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center text-[10px] font-bold touch-none transition-colors ${
                    contextPrompt
                      ? 'bg-amber-500 border-white text-slate-950 shadow-lg shadow-amber-500/30'
                      : 'bg-slate-900/75 border-slate-600 text-slate-300'
                  }`}
                >
                  {contextPrompt?.actionType === 'ENTER_VEHICLE' ? (
                    <>
                      <Car className="w-5 h-5" />
                      <span>NAIK</span>
                    </>
                  ) : (
                    <>
                      <Hand className="w-5 h-5" />
                      <span>AKSI</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto flex items-end gap-2.5">
                <div className="flex flex-col gap-2">
                  <button
                    onClick={onHonk}
                    className="w-12 h-12 rounded-full bg-slate-900/80 active:bg-amber-400 border border-slate-600 text-slate-200 flex items-center justify-center touch-none"
                    title="Klakson"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={onExitVehicle}
                    className="w-12 h-12 rounded-full bg-slate-900/80 active:bg-red-500 border border-red-400/60 text-red-300 flex flex-col items-center justify-center text-[9px] font-bold touch-none"
                    title="Keluar Kendaraan"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>KELUAR</span>
                  </button>
                </div>

                <button
                  onPointerDown={() => (touchRef.current.brake = true)}
                  onPointerUp={() => (touchRef.current.brake = false)}
                  onPointerLeave={() => (touchRef.current.brake = false)}
                  onPointerCancel={() => (touchRef.current.brake = false)}
                  className="w-16 h-20 rounded-xl bg-red-950/85 active:bg-red-500 border-2 border-red-500/80 text-red-200 active:text-white flex flex-col items-center justify-center text-xs font-bold touch-none"
                >
                  <ArrowDown className="w-6 h-6" />
                  <span>REM</span>
                </button>

                <button
                  onPointerDown={() => (touchRef.current.gas = true)}
                  onPointerUp={() => (touchRef.current.gas = false)}
                  onPointerLeave={() => (touchRef.current.gas = false)}
                  onPointerCancel={() => (touchRef.current.gas = false)}
                  className="w-16 h-24 rounded-xl bg-emerald-950/85 active:bg-emerald-500 border-2 border-emerald-400 text-emerald-200 active:text-slate-950 flex flex-col items-center justify-center text-xs font-bold touch-none"
                >
                  <Zap className="w-5 h-5" />
                  <ArrowUp className="w-5 h-5" />
                  <span>GAS</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Desktop control hint bar (only when touch controls hidden) */}
        {!showTouchControls && (
          <div className="hidden md:flex items-center justify-center gap-4 text-[11px] text-slate-400">
            <span>WASD / Panah: Gerak</span>
            <span aria-hidden="true">·</span>
            <span>Shift: Lari</span>
            <span aria-hidden="true">·</span>
            <span>E: Naik / Masuk / Bicara</span>
            <span aria-hidden="true">·</span>
            <span>Spasi: Rem Tangan</span>
            <span aria-hidden="true">·</span>
            <span>H: Klakson</span>
            <span aria-hidden="true">·</span>
            <span>M: Peta</span>
          </div>
        )}
      </div>
    </div>
  );
};
