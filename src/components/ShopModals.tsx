import React, { useState } from 'react';
import {
  X,
  Car,
  Wrench,
  Shirt,
  Utensils,
  Home,
  Briefcase,
  Package,
  Shield,
  Save,
  Volume2,
  Sliders,
  Check,
  LogOut,
  Fuel,
  Maximize2,
  Smartphone,
} from 'lucide-react';
import {
  GameSettings,
  GraphicsQuality,
  OwnedVehicle,
  OutfitId,
  PlayerState,
  WorldVehicle,
} from '../types/game';
import {
  DISTRICT_INFO,
  HOUSE_CATALOG,
  ITEM_CATALOG,
  MISSION_CATALOG,
  OUTFIT_CATALOG,
  VEHICLE_CATALOG,
  VEHICLE_PAINT_COLORS,
} from '../data/catalogData';

export type ActiveModalType =
  | null
  | 'DEALER'
  | 'WORKSHOP'
  | 'CLOTHING_SHOP'
  | 'WARUNG'
  | 'SPBU'
  | 'HOUSE_BUY'
  | 'MISSION_BOARD'
  | 'INVENTORY'
  | 'GARAGE'
  | 'POLICE_BRIBE'
  | 'SETTINGS';

interface ShopModalsProps {
  modal: ActiveModalType;
  contextHouseId?: string;
  player: PlayerState;
  activeVehicle: WorldVehicle | null;
  nearestOwnedVehicle: WorldVehicle | null;
  settings: GameSettings;
  onClose: () => void;
  onBuyVehicle: (specId: string) => void;
  onSpawnOwnedVehicle: (owned: OwnedVehicle) => void;
  onRepairVehicle: (v: WorldVehicle, cost: number) => void;
  onPaintVehicle: (v: WorldVehicle, color: string, cost: number) => void;
  onUpgradeVehicle: (
    v: WorldVehicle,
    upgradeType: 'ENGINE' | 'HANDLING' | 'ARMOR' | 'TURBO' | 'UNDERGLOW',
    cost: number,
    extraColor?: string
  ) => void;
  onBuyOrEquipOutfit: (outfitId: OutfitId) => void;
  onBuyItem: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onBuyOrRestHouse: (houseId: string) => void;
  onStartMission: (missionId: string) => void;
  onAbandonMission: () => void;
  onClearWanted: (cost: number) => void;
  onRefuelSPBU: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onLockLandscape: () => void;
  onSaveGame: () => void;
  onExitToMenu: () => void;
}

export const ShopModals: React.FC<ShopModalsProps> = ({
  modal,
  contextHouseId,
  player,
  activeVehicle,
  nearestOwnedVehicle,
  settings,
  onClose,
  onBuyVehicle,
  onSpawnOwnedVehicle,
  onRepairVehicle,
  onPaintVehicle,
  onUpgradeVehicle,
  onBuyOrEquipOutfit,
  onBuyItem,
  onUseItem,
  onBuyOrRestHouse,
  onStartMission,
  onAbandonMission,
  onClearWanted,
  onRefuelSPBU,
  onUpdateSettings,
  isFullscreen,
  onToggleFullscreen,
  onLockLandscape,
  onSaveGame,
  onExitToMenu,
}) => {
  const [missionFilter, setMissionFilter] = useState<string>('ALL');

  if (!modal) return null;

  const targetVehicle = activeVehicle || nearestOwnedVehicle;

  const renderHeader = (title: string, subtitle: string, icon: React.ReactNode) => (
    <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white leading-tight">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400">
          Rp {player.money.toLocaleString('id-ID')}
        </span>
        <button
          onClick={onClose}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col p-4 sm:p-6 shadow-2xl overflow-hidden">
        {/* DEALER & SHOWROOM */}
        {modal === 'DEALER' && (
          <>
            {renderHeader(
              'Showroom & Dealer Kendaraan',
              'Beli kendaraan baru dan langsung bawa ke jalanan Lampung',
              <Car className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-1">
              {VEHICLE_CATALOG.filter((v) => v.vehicleClass !== 'POLISI').map((spec) => {
                const canAfford = player.money >= spec.price;
                return (
                  <div
                    key={spec.id}
                    className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-white text-sm">{spec.name}</h3>
                        <span className="text-[11px] text-amber-400 font-semibold">
                          {spec.vehicleClass}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{spec.description}</p>
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-300 font-mono-num">
                        <span>Kec: {Math.round(spec.maxSpeed * 0.32)} km/j</span>
                        <span aria-hidden="true">·</span>
                        <span>Ketahanan: {spec.maxHp}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                      <span className="font-mono-num font-bold text-emerald-400 text-sm">
                        Rp {spec.price.toLocaleString('id-ID')}
                      </span>
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyVehicle(spec.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Beli Unit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* GARAGE */}
        {modal === 'GARAGE' && (
          <>
            {renderHeader(
              'Garasi Pribadi',
              'Panggil kendaraan milikmu ke lokasi sekarang',
              <Car className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-1">
              {player.ownedVehicles.map((ov) => {
                const spec = VEHICLE_CATALOG.find((s) => s.id === ov.specId);
                if (!spec) return null;
                return (
                  <div
                    key={ov.uid}
                    className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white text-sm">{spec.name}</h3>
                        <span
                          className="w-4 h-4 rounded border border-white/40"
                          style={{ backgroundColor: ov.color }}
                        />
                      </div>
                      <div className="mt-1.5 text-xs text-slate-400 font-mono-num">
                        Mesin Lv.{ov.upgrades.engineLevel} · Kemudi Lv.{ov.upgrades.handlingLevel} · Bodi Lv.{ov.upgrades.armorLevel}
                        {ov.upgrades.turbo ? ' · Turbo' : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onSpawnOwnedVehicle(ov);
                        onClose();
                      }}
                      className="w-full py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
                    >
                      Keluarkan ke Jalan
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* WORKSHOP / BENGKEL */}
        {modal === 'WORKSHOP' && (
          <>
            {renderHeader(
              'Bengkel & Modifikasi',
              'Perbaiki kerusakan, cat ulang bodi, dan tingkatkan performa kendaraan',
              <Wrench className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto space-y-4 pr-1">
              {!targetVehicle ? (
                <div className="p-6 text-center text-sm text-slate-400 bg-slate-950/60 rounded-lg border border-slate-800">
                  Bawa kendaraanmu mendekati bengkel untuk melakukan perbaikan dan modifikasi.
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-white">{targetVehicle.name}</div>
                      <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                        Kondisi Bodi: {Math.ceil(targetVehicle.hp)}/{targetVehicle.maxHp}
                      </div>
                    </div>
                    <button
                      disabled={targetVehicle.hp >= targetVehicle.maxHp || player.money < 35000}
                      onClick={() => onRepairVehicle(targetVehicle, 35000)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        targetVehicle.hp < targetVehicle.maxHp && player.money >= 35000
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Perbaiki Penuh (Rp 35.000)
                    </button>
                  </div>

                  {/* Performance Upgrades */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white">Upgrade Mesin</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          Level {targetVehicle.upgrades.engineLevel} / 3
                        </div>
                      </div>
                      <button
                        disabled={targetVehicle.upgrades.engineLevel >= 3 || player.money < 90000}
                        onClick={() => onUpgradeVehicle(targetVehicle, 'ENGINE', 90000)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 cursor-pointer"
                      >
                        {targetVehicle.upgrades.engineLevel >= 3 ? 'Maks' : 'Rp 90.000'}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white">Suspensi & Kemudi</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          Level {targetVehicle.upgrades.handlingLevel} / 3
                        </div>
                      </div>
                      <button
                        disabled={targetVehicle.upgrades.handlingLevel >= 3 || player.money < 75000}
                        onClick={() => onUpgradeVehicle(targetVehicle, 'HANDLING', 75000)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 cursor-pointer"
                      >
                        {targetVehicle.upgrades.handlingLevel >= 3 ? 'Maks' : 'Rp 75.000'}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white">Baja Pelindung</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          Level {targetVehicle.upgrades.armorLevel} / 3
                        </div>
                      </div>
                      <button
                        disabled={targetVehicle.upgrades.armorLevel >= 3 || player.money < 85000}
                        onClick={() => onUpgradeVehicle(targetVehicle, 'ARMOR', 85000)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 cursor-pointer"
                      >
                        {targetVehicle.upgrades.armorLevel >= 3 ? 'Maks' : 'Rp 85.000'}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white">Kit Turbocharger</div>
                        <div className="text-xs text-slate-400">
                          {targetVehicle.upgrades.turbo ? 'Terpasang' : '+12% Kecepatan Puncak'}
                        </div>
                      </div>
                      <button
                        disabled={targetVehicle.upgrades.turbo || player.money < 160000}
                        onClick={() => onUpgradeVehicle(targetVehicle, 'TURBO', 160000)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 cursor-pointer"
                      >
                        {targetVehicle.upgrades.turbo ? 'Aktif' : 'Rp 160.000'}
                      </button>
                    </div>
                  </div>

                  {/* Paint & Underglow */}
                  <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-sm font-bold text-white mb-2">
                      Cat Ulang Bodi (Rp 25.000)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {VEHICLE_PAINT_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          onClick={() => onPaintVehicle(targetVehicle, c.hex, 25000)}
                          disabled={player.money < 25000}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-white/30"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                        </button>
                      ))}
                    </div>

                    <div className="text-sm font-bold text-white mt-4 mb-2">
                      Lampu Kolong Neon (Rp 50.000)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['#38bdf8', '#f59e0b', '#10b981', '#e11d48'].map((neon) => (
                        <button
                          key={neon}
                          onClick={() => onUpgradeVehicle(targetVehicle, 'UNDERGLOW', 50000, neon)}
                          disabled={player.money < 50000}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                        >
                          <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: neon }} />
                          <span>Pasang Neon</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* CLOTHING SHOP */}
        {modal === 'CLOTHING_SHOP' && (
          <>
            {renderHeader(
              'Toko Pakaian & Distro Lampung',
              'Beli dan ganti gaya pakaian karaktermu secara langsung',
              <Shirt className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-1">
              {OUTFIT_CATALOG.map((outfit) => {
                const owned = player.ownedOutfits.includes(outfit.id);
                const equipped = player.equippedOutfit === outfit.id;
                const canAfford = player.money >= outfit.price;
                return (
                  <div
                    key={outfit.id}
                    className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg border border-slate-700 flex flex-col overflow-hidden shrink-0">
                        <div className="flex-1" style={{ backgroundColor: outfit.shirtColor }} />
                        <div className="h-2" style={{ backgroundColor: outfit.accentColor }} />
                        <div className="h-3" style={{ backgroundColor: outfit.pantsColor }} />
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-sm">{outfit.name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{outfit.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="font-mono-num text-xs font-bold text-emerald-400">
                        {owned ? 'Dimiliki' : `Rp ${outfit.price.toLocaleString('id-ID')}`}
                      </span>
                      <button
                        disabled={!owned && !canAfford}
                        onClick={() => onBuyOrEquipOutfit(outfit.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                            : owned
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {equipped ? 'Dipakai' : owned ? 'Pakai' : 'Beli & Pakai'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* WARUNG / TOKO MAKANAN */}
        {modal === 'WARUNG' && (
          <>
            {renderHeader(
              'Warung & Kuliner Lampung',
              'Beli makanan, kopi robusta, dan kotak P3K untuk dibawa di tas',
              <Utensils className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-1">
              {ITEM_CATALOG.map((item) => {
                const canAfford = player.money >= item.price;
                const inBag = player.inventory.find((i) => i.itemId === item.id)?.qty || 0;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white text-sm">{item.name}</h3>
                        <span className="text-xs font-mono-num text-slate-400">Di tas: {inBag}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="font-mono-num font-bold text-emerald-400 text-sm">
                        Rp {item.price.toLocaleString('id-ID')}
                      </span>
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyItem(item.id)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 cursor-pointer"
                      >
                        Beli
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* SPBU */}
        {modal === 'SPBU' && (
          <>
            {renderHeader(
              'SPBU Pertamina Lampung',
              'Servis cepat kendaraan dan pulihkan stamina perjalanan',
              <Fuel className="w-5 h-5" />
            )}
            <div className="mt-4 p-5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col gap-4">
              <p className="text-sm text-slate-300">
                Isi penuh energi & lakukan pemeriksaan cepat pada kendaraan terdekatmu dengan tarif hemat Rp 20.000.
              </p>
              <button
                disabled={player.money < 20000}
                onClick={onRefuelSPBU}
                className="self-start px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Servis & Pulihkan Energi (Rp 20.000)
              </button>
            </div>
          </>
        )}

        {/* HOUSE BUY / SAFEHOUSE */}
        {modal === 'HOUSE_BUY' && (
          <>
            {renderHeader(
              'Properti & Rumah Lampung',
              'Beli rumah sebagai tempat istirahat, penyimpanan progres, dan ganti pakaian',
              <Home className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-1">
              {HOUSE_CATALOG.map((house) => {
                const owned = player.ownedHouses.includes(house.id);
                const isHere = contextHouseId === house.id;
                const canAfford = player.money >= house.price;
                return (
                  <div
                    key={house.id}
                    className={`p-3.5 rounded-lg bg-slate-950/70 border flex flex-col justify-between gap-3 ${
                      isHere ? 'border-amber-500' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-white text-sm">{house.name}</h3>
                        <span className="text-[11px] text-slate-400">
                          {DISTRICT_INFO[house.district].name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{house.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="font-mono-num text-xs font-bold text-emerald-400">
                        {owned ? 'Milikmu' : `Rp ${house.price.toLocaleString('id-ID')}`}
                      </span>
                      <button
                        disabled={!owned && !canAfford}
                        onClick={() => onBuyOrRestHouse(house.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          owned
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {owned ? 'Istirahat & Simpan' : 'Beli Rumah'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* MISSIONS */}
        {modal === 'MISSION_BOARD' && (
          <>
            {renderHeader(
              'Papan Misi & Pekerjaan',
              'Pilih misi cerita, sopir, kurir, balapan, atau eksplorasi untuk mencari uang',
              <Briefcase className="w-5 h-5" />
            )}

            {/* Filter Tabs */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {['ALL', 'CERITA', 'PENGANTARAN', 'SOPIR', 'BALAPAN', 'EKSPLORASI', 'PEKERJAAN'].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setMissionFilter(cat)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      missionFilter === cat
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat === 'ALL' ? 'Semua' : cat}
                  </button>
                )
              )}
            </div>

            <div className="mt-3 overflow-y-auto space-y-2.5 pr-1">
              {MISSION_CATALOG.filter(
                (m) => missionFilter === 'ALL' || m.category === missionFilter
              ).map((m) => {
                const isActive = player.activeMission?.missionId === m.id;
                const isDone = player.completedMissions.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-bold text-amber-400">{m.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{DISTRICT_INFO[m.district].name}</span>
                        {isDone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Selesai
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-bold text-white text-sm mt-0.5">{m.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{m.description}</p>
                      <div className="mt-1.5 text-xs font-mono-num text-emerald-400 font-semibold">
                        Hadiah: Rp {m.rewardMoney.toLocaleString('id-ID')} · +{m.rewardRep} Rep
                        {m.timeLimitSec ? ` · Batas ${m.timeLimitSec} detik` : ''}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isActive ? (
                        <button
                          onClick={onAbandonMission}
                          className="px-4 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white cursor-pointer whitespace-nowrap"
                        >
                          Batalkan Misi
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            onStartMission(m.id);
                            onClose();
                          }}
                          className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer whitespace-nowrap"
                        >
                          {isDone ? 'Ulangi Misi' : 'Mulai Misi'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* INVENTORY */}
        {modal === 'INVENTORY' && (
          <>
            {renderHeader(
              'Tas & Inventaris',
              'Gunakan makanan, kopi, atau P3K kapan saja saat menjelajah',
              <Package className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto space-y-2.5 pr-1">
              {player.inventory.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400 bg-slate-950/60 rounded-lg border border-slate-800">
                  Tas masih kosong. Kunjungi Warung atau Restoran untuk membeli perbekalan.
                </div>
              ) : (
                player.inventory.map((stack) => {
                  const item = ITEM_CATALOG.find((i) => i.id === stack.itemId);
                  if (!item) return null;
                  return (
                    <div
                      key={stack.itemId}
                      className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-white text-sm">
                          {item.name}{' '}
                          <span className="font-mono-num text-amber-400">x{stack.qty}</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{item.description}</div>
                      </div>
                      <button
                        onClick={() => onUseItem(stack.itemId)}
                        className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer whitespace-nowrap"
                      >
                        Gunakan
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* POLICE STATION */}
        {modal === 'POLICE_BRIBE' && (
          <>
            {renderHeader(
              'Polresta Bandar Lampung',
              'Bayar denda tilang untuk membersihkan status buronan',
              <Shield className="w-5 h-5" />
            )}
            <div className="mt-4 p-5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col gap-4">
              {player.wantedLevel === 0 ? (
                <p className="text-sm text-emerald-300">
                  Catatanmu bersih! Tidak ada surat perintah penangkapan aktif.
                </p>
              ) : (
                <>
                  <p className="text-sm text-slate-300">
                    Status Buronan Aktif: <strong className="text-amber-400">{player.wantedLevel} Bintang</strong>.
                    Kamu dapat melapor dan melunasi denda sebesar Rp {(player.wantedLevel * 45000).toLocaleString('id-ID')}.
                  </p>
                  <button
                    disabled={player.money < player.wantedLevel * 45000}
                    onClick={() => onClearWanted(player.wantedLevel * 45000)}
                    className="self-start px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    Bayar Denda (Rp {(player.wantedLevel * 45000).toLocaleString('id-ID')})
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {/* SETTINGS / PAUSE */}
        {modal === 'SETTINGS' && (
          <>
            {renderHeader(
              'Pengaturan & Jeda',
              'Sesuaikan kualitas grafis Android, audio, kontrol, dan simpan progres',
              <Sliders className="w-5 h-5" />
            )}
            <div className="mt-4 overflow-y-auto space-y-4 pr-1">
              {/* Graphics Quality */}
              <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Kualitas Grafis</div>
                  <div className="text-xs text-slate-400">
                    Mengatur bayangan bangunan, pantulan jalan basah, dan kepadatan hujan
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['LOW', 'MEDIUM', 'HIGH'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => onUpdateSettings({ ...settings, quality: q })}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                        settings.quality === q
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {q === 'LOW' ? 'Rendah' : q === 'MEDIUM' ? 'Sedang' : 'Tinggi'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Touch Controls */}
              <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Kontrol Layar Sentuh Android</div>
                  <div className="text-xs text-slate-400">
                    Tampilkan joystick & pedal gas/rem di layar
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'AUTO', label: 'Otomatis' },
                      { id: 'ALWAYS_ON', label: 'Selalu Aktif' },
                      { id: 'OFF', label: 'Matikan' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() =>
                        onUpdateSettings({ ...settings, touchControlsMode: opt.id })
                      }
                      className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                        settings.touchControlsMode === opt.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Screen Mode: Fullscreen & Landscape HP Miring */}
              <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">Layar Penuh & Mode HP Miring</div>
                  <div className="text-xs text-slate-400">
                    Buka tampilan layar penuh dan kunci orientasi mendatar (Landscape) di HP
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={onToggleFullscreen}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                      isFullscreen
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{isFullscreen ? 'Layar Penuh Aktif' : 'Aktifkan Layar Penuh'}</span>
                  </button>
                  <button
                    onClick={onLockLandscape}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5 rotate-90 text-amber-400" />
                    <span>Putar Miring</span>
                  </button>
                </div>
              </div>

              {/* Audio */}
              <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Volume2 className="w-4 h-4 text-amber-400" />
                    <span>Efek Suara Mesin & Lingkungan</span>
                  </div>
                  <button
                    onClick={() =>
                      onUpdateSettings({ ...settings, sfxEnabled: !settings.sfxEnabled })
                    }
                    className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                      settings.sfxEnabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {settings.sfxEnabled ? 'Aktif' : 'Bisu'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, masterVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Save & Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={onSaveGame}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Progres Sekarang</span>
                </button>
                <button
                  onClick={onExitToMenu}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-red-900/70 text-slate-200 font-semibold text-xs border border-slate-700 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Kembali ke Menu Utama</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
