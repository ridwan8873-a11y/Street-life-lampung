import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Settings,
  LogOut,
  MapPin,
  Car,
  Award,
  Wallet,
  ShieldCheck,
  Building2,
  Trees,
  Waves,
  Store,
} from 'lucide-react';
import { SavedGameData } from '../types/game';
import { DISTRICT_INFO, OUTFIT_CATALOG, VEHICLE_CATALOG } from '../data/catalogData';
import { getDistrictAt } from '../data/worldData';

interface MainMenuProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  savedGame: SavedGameData | null;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

const REGION_CARDS = [
  {
    id: 'BANDAR_LAMPUNG',
    name: 'Bandar Lampung',
    category: 'Pusat Metropolitan',
    desc: 'Gedung bertingkat, Menara Siger, Mall Boemi & jalan raya ramai.',
    accent: '#f59e0b',
    icon: Building2,
  },
  {
    id: 'METRO',
    name: 'Kota Metro',
    category: 'Pusat Niaga & Komunitas',
    desc: 'Pasar tradisional Kopindo, ruko, sekolah, dan Taman Merdeka.',
    accent: '#10b981',
    icon: Store,
  },
  {
    id: 'PEDESAAN_LAMPUNG',
    name: 'Pedesaan Lampung',
    category: 'Agraris & Alam',
    desc: 'Hamparan sawah, kebun kopi robusta, jembatan kayu & Sungai Way.',
    accent: '#84cc16',
    icon: Trees,
  },
  {
    id: 'PESISIR_LAMPUNG',
    name: 'Pesisir Lampung',
    category: 'Maritim & Wisata',
    desc: 'Dermaga Pelabuhan Panjang, kampung nelayan & pantai eksotis.',
    accent: '#06b6d4',
    icon: Waves,
  },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  canvasRef,
  savedGame,
  onStartNew,
  onContinue,
  onOpenSettings,
  onExit,
}) => {
  const [selectedRegionIndex, setSelectedRegionIndex] = useState(0);

  const savedDistrict = savedGame
    ? DISTRICT_INFO[getDistrictAt(savedGame.player.x, savedGame.player.y)].name
    : null;

  const starterVehicleSpec = savedGame?.player.ownedVehicles[0]
    ? VEHICLE_CATALOG.find((v) => v.id === savedGame.player.ownedVehicles[0].specId)?.name
    : 'Supra Lampung 125';

  const equippedOutfitName = savedGame
    ? OUTFIT_CATALOG.find((o) => o.id === savedGame.player.equippedOutfit)?.name
    : 'Kaos Santai Siger';

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 font-sans">
      {/* Live animated HD Pixel Art Lampung background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pixelated block"
      />

      {/* Cinematic Vignette & Ambient Light Overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/40 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-transparent pointer-events-none" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 blur-3xl pointer-events-none" />

      {/* Main Lobby Container */}
      <div className="relative z-10 w-full h-full safe-area-hud flex flex-col justify-between overflow-y-auto">
        {/* Top Header: Studio Brand & System Tags */}
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-2.5 sm:pb-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="font-display font-bold tracking-widest text-amber-400 text-xs sm:text-sm">
              RA FKA STUDIOS
            </span>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-slate-400 text-[11px] sm:text-xs font-medium hidden sm:inline">
              Open World 2D Game
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-slate-400 font-mono-num">
            <span>Provinsi Lampung</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400">v1.0.0</span>
          </div>
        </header>

        {/* Center Section: Dual Column for Brand Actions (Left) and World/Profile Showcase (Right) */}
        <main className="my-auto py-3 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center">
          {/* Left Column: Title, Slogan, and Primary Actions */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="space-y-1 sm:space-y-2">
              <span className="text-xs sm:text-sm font-semibold tracking-wider text-amber-400 uppercase">
                Petualangan Kehidupan Kota
              </span>
              <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-none [text-wrap:balance]">
                STREET LIFE:
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500 mt-1">
                  LAMPUNG
                </span>
              </h1>
              <p className="text-xs sm:text-base text-slate-300 font-medium pt-1 max-w-lg leading-relaxed">
                "Jelajahi Kotamu. Tentukan Ceritamu."
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 sm:mt-7 flex flex-col gap-2.5 max-w-sm sm:max-w-md">
              {savedGame && (
                <button
                  onClick={onContinue}
                  className="group relative flex items-center justify-between px-5 py-3 sm:py-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 active:scale-[0.99] text-slate-950 font-bold rounded-xl transition-all cursor-pointer shadow-xl shadow-amber-500/25 border border-amber-300/40"
                >
                  <span className="flex items-center gap-3 whitespace-nowrap shrink-0 text-sm sm:text-base">
                    <Play className="w-5 h-5 fill-slate-950" />
                    <span>LANJUTKAN PERMAINAN</span>
                  </span>
                  <span className="text-xs font-mono-num font-bold text-slate-900 bg-amber-300/80 px-2 py-0.5 rounded-md truncate ml-2">
                    Rp {savedGame.player.money.toLocaleString('id-ID')}
                  </span>
                </button>
              )}

              <button
                onClick={onStartNew}
                className={`flex items-center gap-3 px-5 py-3 sm:py-3.5 font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 text-sm sm:text-base ${
                  savedGame
                    ? 'bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700/80 shadow-md'
                    : 'bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-xl shadow-amber-500/25 border border-amber-300/40'
                }`}
              >
                {savedGame ? (
                  <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
                ) : (
                  <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950" />
                )}
                <span>{savedGame ? 'MULAI DARI AWAL' : 'MULAI PERMAINAN'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 pt-0.5">
                <button
                  onClick={onOpenSettings}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-semibold rounded-xl border border-slate-700/80 hover:border-slate-600 transition-all cursor-pointer whitespace-nowrap text-xs sm:text-sm"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>PENGATURAN</span>
                </button>

                <button
                  onClick={onExit}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 bg-slate-900/60 hover:bg-red-950/70 text-slate-300 hover:text-red-200 font-semibold rounded-xl border border-slate-800 hover:border-red-800/60 transition-all cursor-pointer whitespace-nowrap text-xs sm:text-sm"
                >
                  <LogOut className="w-4 h-4 text-slate-400 group-hover:text-red-400" />
                  <span>KELUAR</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Player Dossier (If save exists) OR 4-Region World Showcase (New players) */}
          <div className="lg:col-span-5 hidden md:flex flex-col justify-center">
            {savedGame ? (
              <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="font-display font-bold text-white text-sm">
                      STATUS PROGRES TERSIMPAN
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    Otomatis
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Saldo Kas</span>
                    </div>
                    <div className="font-mono-num font-bold text-emerald-400 text-sm truncate">
                      Rp {savedGame.player.money.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      <span>Lokasi Terakhir</span>
                    </div>
                    <div className="font-bold text-white text-sm truncate">
                      {savedDistrict || 'Bandar Lampung'}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Car className="w-3.5 h-3.5 text-sky-400" />
                      <span>Kendaraan Utama</span>
                    </div>
                    <div className="font-bold text-white text-sm truncate">
                      {starterVehicleSpec}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Award className="w-3.5 h-3.5 text-yellow-400" />
                      <span>Misi Selesai</span>
                    </div>
                    <div className="font-mono-num font-bold text-amber-400 text-sm">
                      {savedGame.player.completedMissions.length} Misi
                    </div>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
                  <span>Pakaian: <strong className="text-slate-200">{equippedOutfitName}</strong></span>
                  <span className="font-mono-num text-slate-500">
                    Rep: {savedGame.player.reputation}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-white text-sm">
                    4 KAWASAN UTAMA LAMPUNG
                  </span>
                  <span className="text-[11px] text-amber-400">
                    Terhubung Langsung
                  </span>
                </div>

                <div className="space-y-2">
                  {REGION_CARDS.map((rc, idx) => {
                    const Icon = rc.icon;
                    const isSelected = selectedRegionIndex === idx;
                    return (
                      <button
                        key={rc.id}
                        onClick={() => setSelectedRegionIndex(idx)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          isSelected
                            ? 'bg-slate-800/95 border-amber-500/70 shadow-md'
                            : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-900'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            backgroundColor: `${rc.accent}20`,
                            color: rc.accent,
                            border: `1px solid ${rc.accent}50`,
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-white text-xs truncate">
                              {rc.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium truncate">
                              {rc.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">
                            {rc.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer: Authentic Region Links & Studio Copyright */}
        <footer className="border-t border-white/10 pt-2.5 sm:pt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span>Bandar Lampung</span>
            <span aria-hidden="true">·</span>
            <span>Kota Metro</span>
            <span aria-hidden="true">·</span>
            <span>Pedesaan</span>
            <span aria-hidden="true">·</span>
            <span>Pesisir</span>
          </div>
          <div>
            <span>Karya RA FKA STUDIOS © 2026</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
