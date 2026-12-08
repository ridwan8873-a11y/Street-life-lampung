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
  Image as ImageIcon,
  Download,
  X,
  ChevronRight,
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

export const GAME_APP_ICON = '/src/assets/images/game_app_icon_1796727273238.jpg';
export const GAME_HERO_COVER = '/src/assets/images/game_hero_cover_1796727276112.jpg';

const REGION_CARDS = [
  {
    id: 'BANDAR_LAMPUNG',
    name: 'Bandar Lampung',
    category: 'Pusat Metropolitan',
    desc: 'Gedung bertingkat, Menara Siger, Mall Boemi & jalan raya ramai.',
    accent: '#f59e0b',
    icon: Building2,
    image: '/src/assets/images/region_bandar_lampung_1796727276093.jpg',
  },
  {
    id: 'METRO',
    name: 'Kota Metro',
    category: 'Pusat Niaga & Komunitas',
    desc: 'Pasar tradisional Kopindo, ruko, sekolah, dan Taman Merdeka.',
    accent: '#10b981',
    icon: Store,
    image: '/src/assets/images/region_kota_metro_1796727276617.jpg',
  },
  {
    id: 'PEDESAAN_LAMPUNG',
    name: 'Pedesaan Lampung',
    category: 'Agraris & Alam',
    desc: 'Hamparan sawah, kebun kopi robusta, jembatan kayu & Sungai Way.',
    accent: '#84cc16',
    icon: Trees,
    image: '/src/assets/images/region_kota_metro_1796727276617.jpg',
  },
  {
    id: 'PESISIR_LAMPUNG',
    name: 'Pesisir Lampung',
    category: 'Maritim & Wisata',
    desc: 'Dermaga Pelabuhan Panjang, kampung nelayan & pantai eksotis.',
    accent: '#06b6d4',
    icon: Waves,
    image: '/src/assets/images/region_pesisir_lampung_1796727277523.jpg',
  },
];

const OFFICIAL_GALLERY = [
  {
    id: 'hero_poster',
    title: 'Poster & Cover Resmi Game',
    subtitle: 'Street Life: Lampung — Open World Street Racing & Life Simulation',
    tag: 'Cover Game (16:9)',
    image: GAME_HERO_COVER,
    desc: 'Karya seni resmi Street Life: Lampung dengan latar Menara Siger di pegunungan, mobil sport modifikasi, moge superbike, serta suasana jalanan perkotaan Lampung saat senja keemasan.',
  },
  {
    id: 'app_icon',
    title: 'Ikon Aplikasi APK Android',
    subtitle: 'Logo & Lambang Mahkota Siger Emas Berpadu Grill Mobil Sport',
    tag: 'Ikon APK (1:1)',
    image: GAME_APP_ICON,
    desc: 'Ikon resmi yang terpasang di layar utama HP Android saat game di-install sebagai APK. Menampilkan mahkota adat Siger Lampung berlapis emas dan aksen lampu neon amber.',
  },
  {
    id: 'bandar_lampung',
    title: 'Kawasan Bandar Lampung',
    subtitle: 'Pusat metropolitan, gedung bertingkat, Mall Boemi & bundaran',
    tag: 'Lingkungan Kota',
    image: '/src/assets/images/region_bandar_lampung_1796727276093.jpg',
    desc: 'Pemandangan lanskap pusat kota Bandar Lampung dengan persimpangan jalan ramai, pertokoan modern, tugu bundaran, dan hiruk-pikuk lalu lintas kendaraan.',
  },
  {
    id: 'kota_metro',
    title: 'Kawasan Kota Metro',
    subtitle: 'Pasar tradisional, ruko niaga, Taman Merdeka & nuansa ramah',
    tag: 'Pusat Niaga',
    image: '/src/assets/images/region_kota_metro_1796727276617.jpg',
    desc: 'Suasana pasar rakyat dan ruko warna-warni khas Kota Metro dengan pepohonan rindang di alun-alun taman kota serta interaksi warga yang hangat.',
  },
  {
    id: 'pesisir_lampung',
    title: 'Kawasan Pesisir Lampung',
    subtitle: 'Dermaga Pelabuhan Panjang, kapal nelayan & pantai tropis',
    tag: 'Pesisir Maritim',
    image: '/src/assets/images/region_pesisir_lampung_1796727277523.jpg',
    desc: 'Pemandangan laut lepas pesisir Lampung, aktivitas dermaga kargo Pelabuhan Panjang, perahu kayu tradisional nelayan, serta jalan tebing pantai yang eksotis.',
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
  const [showGallery, setShowGallery] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);

  const savedDistrict = savedGame
    ? DISTRICT_INFO[getDistrictAt(savedGame.player.x, savedGame.player.y)].name
    : null;

  const starterVehicleSpec = savedGame?.player.ownedVehicles[0]
    ? VEHICLE_CATALOG.find((v) => v.id === savedGame.player.ownedVehicles[0].specId)?.name
    : 'Supra Lampung 125';

  const equippedOutfitName = savedGame
    ? OUTFIT_CATALOG.find((o) => o.id === savedGame.player.equippedOutfit)?.name
    : 'Kaos Santai Siger';

  const currentGalleryItem = OFFICIAL_GALLERY[activeGalleryIndex];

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
            <img
              src={GAME_APP_ICON}
              alt="Icon Street Life Lampung"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-amber-400/40 shadow-md object-cover shrink-0"
            />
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
            <span className="text-emerald-400 font-bold">APK Ready</span>
          </div>
        </header>

        {/* Center Section: Dual Column for Brand Actions (Left) and World/Profile Showcase (Right) */}
        <main className="my-auto py-3 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center">
          {/* Left Column: Title, Slogan, and Primary Actions */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <img
                src={GAME_APP_ICON}
                alt="Street Life Lampung APK Badge"
                className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl border-2 border-amber-400/60 shadow-2xl shadow-amber-500/25 object-cover shrink-0"
              />
              <div className="space-y-1 sm:space-y-1.5">
                <span className="text-xs sm:text-sm font-semibold tracking-wider text-amber-400 uppercase">
                  Petualangan Kehidupan Kota
                </span>
                <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-none [text-wrap:balance]">
                  STREET LIFE:
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500 mt-1">
                    LAMPUNG
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 font-medium pt-0.5 max-w-lg leading-relaxed">
                  "Jelajahi Kotamu. Tentukan Ceritamu."
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 sm:mt-6 flex flex-col gap-2.5 max-w-sm sm:max-w-md">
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

              <button
                onClick={() => setShowGallery(true)}
                className="flex items-center justify-between px-4 py-2.5 sm:py-3 bg-slate-900/80 hover:bg-slate-800 text-amber-300 hover:text-amber-200 font-semibold rounded-xl border border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer whitespace-nowrap text-xs sm:text-sm"
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  <span>GAMBAR & POSTER RESMI GAME</span>
                </span>
                <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono-num">
                  <span>5 HD Art</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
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
              <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl">
                {/* Header Banner with Game Cover */}
                <div className="relative h-24 w-full overflow-hidden border-b border-slate-800">
                  <img
                    src={GAME_HERO_COVER}
                    alt="Cover Street Life Lampung"
                    className="w-full h-full object-cover object-center brightness-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
                  <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="font-display font-bold text-white text-sm drop-shadow">
                        STATUS PROGRES TERSIMPAN
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-amber-300 font-bold bg-slate-950/80 px-2 py-0.5 rounded border border-amber-500/30">
                      Otomatis
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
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
                    <span className="font-mono-num text-slate-400">
                      Reputasi: <strong className="text-amber-400">{savedGame.player.reputation}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-white text-sm">
                    4 KAWASAN UTAMA LAMPUNG
                  </span>
                  <span className="text-[11px] text-amber-400">
                    Terhubung Langsung
                  </span>
                </div>

                {/* Selected Region Showcase Image */}
                <div className="relative w-full h-32 rounded-xl overflow-hidden border border-slate-700/80 group shadow-lg">
                  <img
                    src={REGION_CARDS[selectedRegionIndex].image}
                    alt={REGION_CARDS[selectedRegionIndex].name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white text-xs block leading-tight">
                        {REGION_CARDS[selectedRegionIndex].name}
                      </span>
                      <span className="text-[10px] text-slate-300">
                        {REGION_CARDS[selectedRegionIndex].category}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-amber-400 bg-slate-950/70 px-2 py-0.5 rounded border border-amber-400/30">
                      Eksplorasi Bebas
                    </span>
                  </div>
                </div>

                {/* Region Selector Pills */}
                <div className="grid grid-cols-2 gap-1.5">
                  {REGION_CARDS.map((rc, idx) => {
                    const Icon = rc.icon;
                    const isSelected = selectedRegionIndex === idx;
                    return (
                      <button
                        key={rc.id}
                        onClick={() => setSelectedRegionIndex(idx)}
                        className={`text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-slate-800/95 border-amber-500/70 shadow-md ring-1 ring-amber-400/30'
                            : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-900'
                        }`}
                      >
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${rc.accent}20`,
                            color: rc.accent,
                            border: `1px solid ${rc.accent}50`,
                          }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-white text-[11px] block truncate">
                            {rc.name}
                          </span>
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

      {/* Official Game Art & Poster Gallery Modal */}
      {showGallery && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-display font-bold text-white text-sm sm:text-base">
                    GALERI GAMBAR RESMI — STREET LIFE: LAMPUNG
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Koleksi gambar & aset visual resmi untuk game dan paket APK Android
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGallery(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {/* Featured Large Image Display */}
              <div className="relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-inner group">
                <img
                  src={currentGalleryItem.image}
                  alt={currentGalleryItem.title}
                  className="w-full max-h-[46vh] object-contain mx-auto transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-sm border border-amber-500/40 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-md">
                  {currentGalleryItem.tag}
                </div>
                <a
                  href={currentGalleryItem.image}
                  download={`street-life-lampung-${currentGalleryItem.id}.jpg`}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Gambar HD</span>
                </a>
              </div>

              {/* Image Description */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="font-display font-bold text-white text-base text-amber-400">
                    {currentGalleryItem.title}
                  </h4>
                  <span className="text-xs text-slate-400 font-mono-num">
                    {activeGalleryIndex + 1} dari {OFFICIAL_GALLERY.length}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentGalleryItem.desc}
                </p>
              </div>

              {/* Gallery Thumbnails List */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                {OFFICIAL_GALLERY.map((item, idx) => {
                  const isCur = activeGalleryIndex === idx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveGalleryIndex(idx)}
                      className={`relative rounded-xl overflow-hidden border text-left p-1 transition-all cursor-pointer ${
                        isCur
                          ? 'border-amber-400 ring-2 ring-amber-400/40 bg-slate-800 shadow-md'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full h-16 rounded-lg overflow-hidden bg-slate-900 mb-1.5">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-white block truncate px-0.5">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-amber-300/80 block truncate px-0.5">
                        {item.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 bg-slate-950/70">
              <span className="text-[11px] text-slate-400">
                Aset resmi ini digunakan sebagai ikon dan splash screen APK Android
              </span>
              <button
                onClick={() => setShowGallery(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
