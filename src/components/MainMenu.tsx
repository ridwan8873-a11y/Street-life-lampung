import React from 'react';
import { Play, RotateCcw, Settings, LogOut, MapPin, Maximize2, Minimize2 } from 'lucide-react';
import { SavedGameData } from '../types/game';
import { DISTRICT_INFO } from '../data/catalogData';
import { getDistrictAt } from '../data/worldData';

interface MainMenuProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  savedGame: SavedGameData | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  canvasRef,
  savedGame,
  isFullscreen,
  onToggleFullscreen,
  onStartNew,
  onContinue,
  onOpenSettings,
  onExit,
}) => {
  const savedDistrict = savedGame
    ? DISTRICT_INFO[getDistrictAt(savedGame.player.x, savedGame.player.y)].name
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Live animated HD Pixel Art Bandar Lampung background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pixelated block"
      />

      {/* Contrast Scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/25 pointer-events-none" />

      {/* Top-Right Fullscreen Button */}
      <div className="absolute top-3 right-3 sm:top-5 sm:right-6 z-20">
        <button
          onClick={onToggleFullscreen}
          className="flex items-center gap-2 px-3 py-2 bg-slate-900/85 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap shadow-lg"
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Aktifkan Layar Penuh'}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Normal</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-amber-400" />
              <span>Layar Penuh</span>
            </>
          )}
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 h-full safe-area-hud sm:p-10 md:p-14 flex flex-col justify-between max-w-2xl overflow-y-auto">
        {/* Studio Header */}
        <div className="flex items-center gap-3 text-[11px] sm:text-sm font-medium tracking-wider text-amber-400 shrink-0">
          <span>RA FKA STUDIOS</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-slate-300">Open World 2D HD Pixel Art</span>
        </div>

        {/* Hero Title & Menu Buttons */}
        <div className="my-auto py-2 sm:py-4">
          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-none [text-wrap:balance]">
            STREET LIFE:
            <span className="block text-amber-400 mt-0.5 sm:mt-1">LAMPUNG</span>
          </h1>
          <p className="mt-1.5 sm:mt-3 text-xs sm:text-base text-slate-300 max-w-md">
            Jelajahi Kotamu. Tentukan Ceritamu.
          </p>

          {/* Menu Actions (responsive grid on short landscape phones) */}
          <div className="mt-4 sm:mt-8 grid grid-cols-1 sm:grid-cols-1 gap-2 sm:gap-3 max-w-xs sm:max-w-sm">
            {savedGame && (
              <button
                onClick={onContinue}
                className="group flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold rounded-lg transition-all cursor-pointer shadow-lg shadow-amber-500/20 text-sm"
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                  <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950" />
                  <span>LANJUTKAN</span>
                </span>
                <span className="text-xs font-mono-num text-slate-900/80 truncate ml-2">
                  Rp {savedGame.player.money.toLocaleString('id-ID')}
                </span>
              </button>
            )}

            <button
              onClick={onStartNew}
              className={`flex items-center gap-2.5 px-4 py-2.5 sm:px-5 sm:py-3.5 font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 text-sm ${
                savedGame
                  ? 'bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
              }`}
            >
              {savedGame ? (
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950" />
              )}
              <span>MULAI PERMAINAN</span>
            </button>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-3">
              <button
                onClick={onOpenSettings}
                className="flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2.5 sm:px-5 sm:py-3.5 bg-slate-900/85 hover:bg-slate-800 text-slate-100 font-semibold rounded-lg border border-slate-700/80 transition-all cursor-pointer whitespace-nowrap shrink-0 text-xs sm:text-sm"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                <span>PENGATURAN</span>
              </button>

              <button
                onClick={onExit}
                className="flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2.5 sm:px-5 sm:py-3.5 bg-slate-900/65 hover:bg-red-950/70 text-slate-300 hover:text-red-200 font-semibold rounded-lg border border-slate-800 hover:border-red-800/60 transition-all cursor-pointer whitespace-nowrap shrink-0 text-xs sm:text-sm"
              >
                <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>KELUAR</span>
              </button>
            </div>
          </div>

          {savedGame && savedDistrict && (
            <div className="mt-2.5 sm:mt-4 flex items-center gap-2 text-[11px] sm:text-xs text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Lokasi terakhir: {savedDistrict}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Misi selesai: {savedGame.player.completedMissions.length}
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] sm:text-xs text-slate-400 shrink-0">
          <span>Bandar Lampung</span>
          <span aria-hidden="true">·</span>
          <span>Metro</span>
          <span aria-hidden="true">·</span>
          <span>Pedesaan</span>
          <span aria-hidden="true">·</span>
          <span>Pesisir</span>
        </div>
      </div>
    </div>
  );
};
