import React, { useEffect, useRef } from 'react';
import { X, MapPin } from 'lucide-react';
import { PlayerState, WorldVehicle } from '../types/game';
import { MISSION_CATALOG } from '../data/catalogData';
import { TILE_SIZE, WORLD_COLS, WORLD_ROWS, WorldData } from '../data/worldData';

interface WorldMapModalProps {
  world: WorldData;
  player: PlayerState;
  vehicles: WorldVehicle[];
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  world,
  player,
  vehicles,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeMission = player.activeMission
    ? MISSION_CATALOG.find((m) => m.id === player.activeMission!.missionId)
    : null;
  const activeCp =
    activeMission && player.activeMission
      ? activeMission.checkpoints[player.activeMission.stepIndex]
      : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = WORLD_COLS * 3; // 660
    const h = WORLD_ROWS * 3; // 480
    canvas.width = w;
    canvas.height = h;

    for (let r = 0; r < WORLD_ROWS; r++) {
      for (let c = 0; c < WORLD_COLS; c++) {
        const t = world.tiles[r * WORLD_COLS + c];
        if (t === 'ASPHALT' || t === 'CROSSWALK' || t === 'BRIDGE') ctx.fillStyle = '#334155';
        else if (t === 'DIRT_ROAD') ctx.fillStyle = '#92400e';
        else if (t === 'WATER') ctx.fillStyle = '#0284c7';
        else if (t === 'DEEP_WATER') ctx.fillStyle = '#0c4a6e';
        else if (t === 'SAND') ctx.fillStyle = '#eab308';
        else if (t === 'RICE_FIELD') ctx.fillStyle = '#4d7c0f';
        else if (t === 'PLANTATION') ctx.fillStyle = '#3f6212';
        else if (t === 'HILL') ctx.fillStyle = '#14532d';
        else if (t === 'DOCK') ctx.fillStyle = '#78350f';
        else if (t === 'SIDEWALK' || t === 'PLAZA') ctx.fillStyle = '#475569';
        else ctx.fillStyle = '#1e4d2b';
        ctx.fillRect(c * 3, r * 3, 3, 3);
      }
    }

    // District divider lines
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(110 * 3, 0);
    ctx.lineTo(110 * 3, h);
    ctx.moveTo(0, 80 * 3);
    ctx.lineTo(w, 80 * 3);
    ctx.stroke();
    ctx.setLineDash([]);

    // Buildings color coded by role
    for (const b of world.buildings) {
      if (b.interaction === 'DEALER') ctx.fillStyle = '#38bdf8';
      else if (b.interaction === 'WORKSHOP') ctx.fillStyle = '#f97316';
      else if (b.interaction === 'CLOTHING_SHOP') ctx.fillStyle = '#a855f7';
      else if (b.interaction === 'WARUNG' || b.interaction === 'SPBU') ctx.fillStyle = '#10b981';
      else if (b.interaction === 'HOUSE_BUY') ctx.fillStyle = '#facc15';
      else if (b.interaction === 'POLICE_BRIBE') ctx.fillStyle = '#3b82f6';
      else ctx.fillStyle = '#94a3b8';

      ctx.fillRect(
        (b.x / TILE_SIZE) * 3,
        (b.y / TILE_SIZE) * 3,
        Math.max(3, (b.w / TILE_SIZE) * 3),
        Math.max(3, (b.h / TILE_SIZE) * 3)
      );
    }

    // Owned / Starter vehicles
    for (const v of vehicles) {
      if (!v.isPlayerOwned) continue;
      const vx = (v.x / TILE_SIZE) * 3;
      const vy = (v.y / TILE_SIZE) * 3;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(vx - 3, vy - 3, 6, 6);
    }

    // Mission Checkpoint
    if (activeCp) {
      const mx = (activeCp.x / TILE_SIZE) * 3;
      const my = (activeCp.y / TILE_SIZE) * 3;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Player Marker
    const px = (player.x / TILE_SIZE) * 3;
    const py = (player.y / TILE_SIZE) * 3;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Region Labels
    ctx.font = 'bold 13px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText('BANDAR LAMPUNG', 16, 24);
    ctx.fillText('KOTA METRO', 348, 24);
    ctx.fillText('PEDESAAN LAMPUNG', 16, 264);
    ctx.fillText('PESISIR LAMPUNG', 348, 264);
  }, [world, player, vehicles, activeCp]);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Peta Utama Provinsi Lampung
            </h2>
            <p className="text-xs text-slate-400">
              4 kawasan terhubung langsung tanpa loading screen
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-lg overflow-hidden border border-slate-700 bg-slate-950 flex justify-center">
          <canvas ref={canvasRef} className="w-full max-w-[660px] h-auto block pixelated" />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500 border border-white inline-block" />
            Posisi Kamu
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 border border-white inline-block" />
            Target Misi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-sky-400 inline-block" />
            Dealer / Kendaraan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-orange-500 inline-block" />
            Bengkel
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-purple-500 inline-block" />
            Toko Pakaian
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-emerald-500 inline-block" />
            Warung & SPBU
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-yellow-400 inline-block" />
            Properti Rumah
          </span>
        </div>

        {activeCp && activeMission && (
          <div className="flex items-center gap-2 text-xs bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-amber-300">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>
              Misi Aktif: <strong>{activeMission.title}</strong> — {activeCp.label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
