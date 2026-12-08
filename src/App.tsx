import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ContextPrompt,
  DistrictId,
  GameScreen,
  GameSettings,
  OwnedVehicle,
  OutfitId,
  PlayerState,
  SavedGameData,
  TouchInputState,
  WeatherType,
  WorldVehicle,
} from './types/game';
import {
  DISTRICT_INFO,
  HOUSE_CATALOG,
  ITEM_CATALOG,
  MISSION_CATALOG,
  OUTFIT_CATALOG,
  VEHICLE_CATALOG,
} from './data/catalogData';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  generateLampungWorld,
  getDistrictAt,
} from './data/worldData';
import { PixelWorldRenderer } from './engine/pixelRenderer';
import { GameSimulation, KeyInputState } from './engine/gameSimulation';
import { soundEngine } from './audio/soundEngine';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { WorldMapModal } from './components/WorldMapModal';
import { ActiveModalType, ShopModals } from './components/ShopModals';
import {
  enterFullscreenAndLandscape,
  exitFullscreen,
  isFullscreenActive,
} from './utils/screenMode';
import { Smartphone, Maximize2 } from 'lucide-react';

const SAVE_KEY = 'street_life_lampung_save_v1';

const DEFAULT_SETTINGS: GameSettings = {
  quality: 'HIGH',
  masterVolume: 0.6,
  sfxEnabled: true,
  touchControlsMode: 'AUTO',
  timeSpeed: 1,
};

function createInitialPlayer(): PlayerState {
  return {
    x: 1320,
    y: 865,
    vx: 0,
    vy: 0,
    angle: 0,
    walkPhase: 0,
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    money: 500000,
    reputation: 0,
    wantedLevel: 0,
    wantedHeat: 0,
    wantedCooldown: 0,
    inVehicleUid: null,
    equippedOutfit: 'CASUAL_LAMPUNG',
    ownedOutfits: ['CASUAL_LAMPUNG'],
    ownedVehicles: [
      {
        uid: 'starter_motor',
        specId: 'motor_bebek',
        color: '#dc2626',
        hp: 90,
        upgrades: {
          engineLevel: 0,
          handlingLevel: 0,
          armorLevel: 0,
          turbo: false,
          underglowColor: null,
        },
      },
    ],
    ownedHouses: [],
    inventory: [
      { itemId: 'nasi_uduk', qty: 2 },
      { itemId: 'kopi_lampung', qty: 1 },
    ],
    completedMissions: [],
    discoveredLandmarks: ['BANDAR_LAMPUNG'],
    activeMission: null,
  };
}

function loadSavedGame(): SavedGameData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameData;
    if (!parsed || !parsed.player) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const world = useMemo(() => generateLampungWorld(), []);
  const renderer = useMemo(() => new PixelWorldRenderer(), []);
  const simRef = useRef<GameSimulation>(new GameSimulation(world));

  const menuCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [savedGame, setSavedGame] = useState<SavedGameData | null>(() => loadSavedGame());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSavedGame();
    return loaded?.settings || DEFAULT_SETTINGS;
  });

  const playerRef = useRef<PlayerState>(createInitialPlayer());
  const timeStateRef = useRef<{ timeOfDay: number; weather: WeatherType; timeSpeed: number }>({
    timeOfDay: 8.5,
    weather: 'CERAH',
    timeSpeed: 1,
  });

  const keysRef = useRef<KeyInputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    brake: false,
  });

  const touchRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    sprint: false,
    gas: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
  });

  // React UI mirrors synced from simulation loop
  const [hudPlayer, setHudPlayer] = useState<PlayerState>(() => createInitialPlayer());
  const [hudTime, setHudTime] = useState(8.5);
  const [hudWeather, setHudWeather] = useState<WeatherType>('CERAH');
  const [hudDistrict, setHudDistrict] = useState<DistrictId>('BANDAR_LAMPUNG');
  const [activeVehicleSnap, setActiveVehicleSnap] = useState<WorldVehicle | null>(null);
  const [contextPrompt, setContextPrompt] = useState<ContextPrompt | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [contextHouseId, setContextHouseId] = useState<string | undefined>(undefined);
  const [showWorldMap, setShowWorldMap] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'success' | 'warn' | 'danger';
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [districtBanner, setDistrictBanner] = useState<{
    name: string;
    subtitle: string;
  } | null>(null);

  const [missionBanner, setMissionBanner] = useState<{
    title: string;
    money: number;
    rep: number;
  } | null>(null);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissPortraitBanner, setDismissPortraitBanner] = useState(false);

  useEffect(() => {
    const updateViewportFlags = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 768);
      setIsTouchDevice(hasTouch);
      setIsPortraitMobile(hasTouch && window.innerHeight > window.innerWidth);
      setIsFullscreen(isFullscreenActive());
    };

    updateViewportFlags();
    window.addEventListener('resize', updateViewportFlags);
    window.addEventListener('orientationchange', updateViewportFlags);
    document.addEventListener('fullscreenchange', updateViewportFlags);
    document.addEventListener('webkitfullscreenchange', updateViewportFlags);
    return () => {
      window.removeEventListener('resize', updateViewportFlags);
      window.removeEventListener('orientationchange', updateViewportFlags);
      document.removeEventListener('fullscreenchange', updateViewportFlags);
      document.removeEventListener('webkitfullscreenchange', updateViewportFlags);
    };
  }, []);

  const showTouchControls =
    settings.touchControlsMode === 'ALWAYS_ON' ||
    (settings.touchControlsMode === 'AUTO' && isTouchDevice);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'warn' | 'danger' = 'info') => {
      setToast({ message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    },
    []
  );

  // Apply Audio config
  useEffect(() => {
    soundEngine.setConfig(settings.sfxEnabled, settings.masterVolume);
    timeStateRef.current.timeSpeed = settings.timeSpeed;
  }, [settings]);

  const persistGame = useCallback(
    (silent = false) => {
      const payload: SavedGameData = {
        version: 1,
        savedAt: new Date().toISOString(),
        player: JSON.parse(JSON.stringify(playerRef.current)),
        timeOfDay: timeStateRef.current.timeOfDay,
        weather: timeStateRef.current.weather,
        settings,
      };
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
        setSavedGame(payload);
        if (!silent) {
          soundEngine.playPickup();
          showToast('Progres permainan tersimpan!', 'success');
        }
      } catch {
        if (!silent) showToast('Gagal menyimpan progres ke perangkat.', 'danger');
      }
    },
    [settings, showToast]
  );

  const syncHudSnapshot = useCallback(() => {
    const p = playerRef.current;
    setHudPlayer({
      ...p,
      ownedOutfits: [...p.ownedOutfits],
      ownedVehicles: [...p.ownedVehicles],
      ownedHouses: [...p.ownedHouses],
      inventory: p.inventory.map((i) => ({ ...i })),
      completedMissions: [...p.completedMissions],
      activeMission: p.activeMission ? { ...p.activeMission } : null,
    });
    setHudTime(timeStateRef.current.timeOfDay);
    setHudWeather(timeStateRef.current.weather);
    setHudDistrict(getDistrictAt(p.x, p.y));
    const veh = p.inVehicleUid
      ? simRef.current.vehicles.find((v) => v.uid === p.inVehicleUid) || null
      : null;
    setActiveVehicleSnap(veh ? { ...veh } : null);
    setContextPrompt(simRef.current.getNearestContextPrompt(p));
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (isFullscreenActive()) {
      await exitFullscreen();
      setIsFullscreen(false);
    } else {
      const res = await enterFullscreenAndLandscape();
      setIsFullscreen(isFullscreenActive() || res.fullscreen);
      if (!res.fullscreen) {
        showToast('Browser membatasi Layar Penuh otomatis. Gunakan tombol penuh browser atau putar HP miring.', 'info');
      }
    }
  }, [showToast]);

  const handleLockLandscape = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const res = await enterFullscreenAndLandscape();
    setIsFullscreen(isFullscreenActive() || res.fullscreen);
    setDismissPortraitBanner(true);
    if (!res.landscape) {
      showToast('Putar perangkatmu secara horizontal (miring) untuk tampilan penuh.', 'info');
    } else {
      showToast('Mode Layar Penuh & HP Miring aktif!', 'success');
    }
  }, [showToast]);

  const handleStartNew = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (isTouchDevice) {
      void enterFullscreenAndLandscape();
    }
    simRef.current = new GameSimulation(world);
    const freshPlayer = createInitialPlayer();
    playerRef.current = freshPlayer;
    timeStateRef.current = { timeOfDay: 8.5, weather: 'CERAH', timeSpeed: settings.timeSpeed };
    setActiveModal(null);
    setShowWorldMap(false);
    setScreen('PLAYING');
    syncHudSnapshot();
    showToast('Selamat datang di STREET LIFE: LAMPUNG!', 'info');
  };

  const handleContinue = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (isTouchDevice) {
      void enterFullscreenAndLandscape();
    }
    const loaded = loadSavedGame();
    if (!loaded) {
      handleStartNew();
      return;
    }
    simRef.current = new GameSimulation(world);
    playerRef.current = {
      ...createInitialPlayer(),
      ...loaded.player,
      inVehicleUid: null, // always spawn safely on foot near last position
    };
    timeStateRef.current = {
      timeOfDay: loaded.timeOfDay ?? 8.5,
      weather: loaded.weather ?? 'CERAH',
      timeSpeed: loaded.settings?.timeSpeed ?? 1,
    };
    setActiveModal(null);
    setShowWorldMap(false);
    setScreen('PLAYING');
    syncHudSnapshot();
    showToast('Permainan dilanjutkan!', 'success');
  };

  // Exit / Enter vehicle or interact with nearby building/NPC
  const handleInteract = useCallback(() => {
    soundEngine.unlock();
    const p = playerRef.current;
    const sim = simRef.current;

    if (p.inVehicleUid) {
      const v = sim.vehicles.find((veh) => veh.uid === p.inVehicleUid);
      if (v) {
        const spot = sim.findSafeExitSpot(v);
        p.x = spot.x;
        p.y = spot.y;
        v.braking = false;
      }
      p.inVehicleUid = null;
      soundEngine.playClick();
      syncHudSnapshot();
      return;
    }

    const prompt = sim.getNearestContextPrompt(p);
    if (!prompt) return;

    if (prompt.actionType === 'ENTER_VEHICLE') {
      const v = sim.vehicles.find((veh) => veh.uid === prompt.targetId);
      if (!v) return;
      p.inVehicleUid = v.uid;
      p.x = v.x;
      p.y = v.y;
      soundEngine.playClick();
      if (v.isPolice && !v.isPlayerOwned) {
        sim.addWantedHeat(p, 45, {
          onToast: showToast,
          onMissionComplete: () => {},
          onMissionFailed: () => {},
          onDistrictChanged: () => {},
          onPlayerWasted: () => {},
        });
      }
      syncHudSnapshot();
    } else if (prompt.actionType === 'INTERACT_BUILDING') {
      const b = world.buildings.find((bld) => bld.id === prompt.targetId);
      if (!b) return;
      soundEngine.playClick();
      setContextHouseId(b.houseId);
      if (b.interaction !== 'NONE' && b.interaction !== 'PICKUP_ITEM' && b.interaction !== 'NPC_TALK') {
        setActiveModal(b.interaction === 'HOUSE_HOME' ? 'HOUSE_BUY' : b.interaction);
      }
    } else if (prompt.actionType === 'TALK_NPC') {
      sim.greetNPC(prompt.targetId);
    }
  }, [world.buildings, showToast, syncHudSnapshot]);

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING') return;
      const code = e.code;

      if (code === 'Escape') {
        if (showWorldMap) {
          setShowWorldMap(false);
        } else if (activeModal) {
          setActiveModal(null);
        } else {
          setActiveModal('SETTINGS');
        }
        return;
      }

      if (activeModal || showWorldMap) return;

      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.up = true;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.down = true;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.sprint = true;
      if (code === 'Space') {
        keysRef.current.brake = true;
        e.preventDefault();
      }
      if (code === 'KeyE' || code === 'KeyF') handleInteract();
      if (code === 'KeyH') simRef.current.honkFromPlayer(playerRef.current);
      if (code === 'KeyM') setShowWorldMap((v) => !v);
      if (code === 'KeyJ') setActiveModal('MISSION_BOARD');
      if (code === 'KeyI') setActiveModal('INVENTORY');
      if (code === 'KeyG') setActiveModal('GARAGE');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.sprint = false;
      if (code === 'Space') keysRef.current.brake = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen, activeModal, showWorldMap, handleInteract]);

  // Main Menu Live Animated Backdrop Loop
  useEffect(() => {
    if (screen !== 'TITLE_MENU') return;
    let rafId = 0;
    let last = performance.now();
    const dummyPlayer = createInitialPlayer();
    const menuTimeState = { timeOfDay: 18.6, weather: 'HUJAN' as WeatherType, timeSpeed: 0.3 };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const canvas = menuCanvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Step traffic & NPCs for living backdrop
          simRef.current.step(
            dt,
            dummyPlayer,
            { up: false, down: false, left: false, right: false, sprint: false, brake: false },
            { moveX: 0, moveY: 0, sprint: false, gas: false, brake: false, steerLeft: false, steerRight: false },
            menuTimeState,
            {
              onToast: () => {},
              onMissionComplete: () => {},
              onMissionFailed: () => {},
              onDistrictChanged: () => {},
              onPlayerWasted: () => {},
            }
          );

          const panX = 1408 + Math.sin(simRef.current.timeSec * 0.14) * 320;
          const panY = 768 + Math.cos(simRef.current.timeSec * 0.11) * 140;
          ctx.save();
          ctx.scale(dpr, dpr);
          renderer.renderWorld(
            ctx,
            w,
            h,
            Math.max(0, Math.min(WORLD_WIDTH - w, panX - w / 2)),
            Math.max(0, Math.min(WORLD_HEIGHT - h, panY - h / 2)),
            simRef.current.timeSec,
            menuTimeState.timeOfDay,
            'HUJAN',
            settings.quality,
            world.tiles,
            world.buildings,
            world.trees,
            world.lamps,
            simRef.current.trafficLights,
            simRef.current.vehicles,
            simRef.current.npcs,
            dummyPlayer,
            simRef.current.pickups,
            simRef.current.particles,
            simRef.current.skidMarks,
            null
          );
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [screen, renderer, world, settings.quality]);

  // Active Gameplay 60 FPS Loop
  useEffect(() => {
    if (screen !== 'PLAYING') {
      soundEngine.updateContinuous({
        driving: false,
        speedRatio: 0,
        isMotor: false,
        isTruck: false,
        sirenActive: false,
        raining: false,
        timeSec: 0,
      });
      return;
    }

    let rafId = 0;
    let last = performance.now();
    let hudSyncAccum = 0;
    let autoSaveAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const paused = !!activeModal || showWorldMap;

      if (!paused) {
        simRef.current.step(
          dt,
          playerRef.current,
          keysRef.current,
          touchRef.current,
          timeStateRef.current,
          {
            onToast: showToast,
            onMissionComplete: (title, money, rep) => {
              setMissionBanner({ title, money, rep });
              window.setTimeout(() => setMissionBanner(null), 4000);
              persistGame(true);
            },
            onMissionFailed: (title) => {
              showToast(`Misi "${title}" gagal! Coba lagi dari Papan Misi.`, 'danger');
            },
            onDistrictChanged: (d) => {
              const info = DISTRICT_INFO[d];
              setDistrictBanner({ name: info.name, subtitle: info.subtitle });
              window.setTimeout(() => setDistrictBanner(null), 3400);
            },
            onPlayerWasted: () => {
              const p = playerRef.current;
              p.hp = p.maxHp;
              p.stamina = p.maxStamina;
              p.inVehicleUid = null;
              p.wantedLevel = 0;
              p.wantedHeat = 0;
              p.x = 1744;
              p.y = 1690;
              const fee = Math.min(p.money, 50000);
              p.money -= fee;
              showToast(
                `Kamu dirawat darurat di Bandar Lampung (Biaya Rp ${fee.toLocaleString('id-ID')}).`,
                'warn'
              );
            },
          }
        );

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          syncHudSnapshot();
        }

        autoSaveAccum += dt;
        if (autoSaveAccum >= 20) {
          autoSaveAccum = 0;
          persistGame(true);
        }
      }

      const canvas = gameCanvasRef.current;
      if (canvas) {
        const dpr = settings.quality === 'LOW' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const p = playerRef.current;
          const camX = Math.max(0, Math.min(WORLD_WIDTH - w, p.x - w / 2));
          const camY = Math.max(0, Math.min(WORLD_HEIGHT - h, p.y - h / 2));

          const activeMissionDef = p.activeMission
            ? MISSION_CATALOG.find((m) => m.id === p.activeMission!.missionId)
            : null;
          const activeCp =
            activeMissionDef && p.activeMission
              ? activeMissionDef.checkpoints[p.activeMission.stepIndex]
              : null;

          ctx.save();
          ctx.scale(dpr, dpr);
          renderer.renderWorld(
            ctx,
            w,
            h,
            camX,
            camY,
            simRef.current.timeSec,
            timeStateRef.current.timeOfDay,
            timeStateRef.current.weather,
            settings.quality,
            world.tiles,
            world.buildings,
            world.trees,
            world.lamps,
            simRef.current.trafficLights,
            simRef.current.vehicles,
            simRef.current.npcs,
            p,
            simRef.current.pickups,
            simRef.current.particles,
            simRef.current.skidMarks,
            activeCp ? { x: activeCp.x, y: activeCp.y, label: activeCp.label } : null
          );
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    screen,
    activeModal,
    showWorldMap,
    settings.quality,
    renderer,
    world,
    showToast,
    syncHudSnapshot,
    persistGame,
  ]);

  // Economy & Transaction Handlers
  const handleBuyVehicle = (specId: string) => {
    const spec = VEHICLE_CATALOG.find((v) => v.id === specId);
    const p = playerRef.current;
    if (!spec || p.money < spec.price) return;
    p.money -= spec.price;
    const owned: OwnedVehicle = {
      uid: `owned_${Date.now()}`,
      specId: spec.id,
      color: spec.defaultColor,
      hp: spec.maxHp,
      upgrades: {
        engineLevel: 0,
        handlingLevel: 0,
        armorLevel: 0,
        turbo: false,
        underglowColor: null,
      },
    };
    p.ownedVehicles.push(owned);
    simRef.current.spawnPlayerVehicle(spec.id, owned.color, owned.upgrades, p);
    soundEngine.playCash();
    showToast(`${spec.name} dibeli dan diparkir di dekatmu!`, 'success');
    syncHudSnapshot();
    persistGame(true);
  };

  const handleSpawnOwnedVehicle = (owned: OwnedVehicle) => {
    const p = playerRef.current;
    simRef.current.spawnPlayerVehicle(owned.specId, owned.color, owned.upgrades, p);
    soundEngine.playPickup();
    showToast('Kendaraan dikeluarkan dari Garasi ke dekatmu!', 'info');
    syncHudSnapshot();
  };

  const handleRepairVehicle = (v: WorldVehicle, cost: number) => {
    const p = playerRef.current;
    if (p.money < cost) return;
    p.money -= cost;
    v.hp = v.maxHp;
    soundEngine.playCash();
    showToast(`${v.name} berhasil diperbaiki sepenuhnya!`, 'success');
    syncHudSnapshot();
  };

  const handlePaintVehicle = (v: WorldVehicle, color: string, cost: number) => {
    const p = playerRef.current;
    if (p.money < cost) return;
    p.money -= cost;
    v.color = color;
    const owned = p.ownedVehicles.find((o) => o.specId === v.specId);
    if (owned) owned.color = color;
    soundEngine.playCash();
    showToast('Warna kendaraan berhasil diubah!', 'success');
    syncHudSnapshot();
  };

  const handleUpgradeVehicle = (
    v: WorldVehicle,
    upgradeType: 'ENGINE' | 'HANDLING' | 'ARMOR' | 'TURBO' | 'UNDERGLOW',
    cost: number,
    extraColor?: string
  ) => {
    const p = playerRef.current;
    if (p.money < cost) return;
    p.money -= cost;
    if (upgradeType === 'ENGINE' && v.upgrades.engineLevel < 3) v.upgrades.engineLevel += 1;
    if (upgradeType === 'HANDLING' && v.upgrades.handlingLevel < 3) v.upgrades.handlingLevel += 1;
    if (upgradeType === 'ARMOR' && v.upgrades.armorLevel < 3) {
      v.upgrades.armorLevel += 1;
      const spec = VEHICLE_CATALOG.find((s) => s.id === v.specId);
      if (spec) {
        v.maxHp = Math.round(spec.maxHp * (1 + v.upgrades.armorLevel * 0.25));
        v.hp = v.maxHp;
      }
    }
    if (upgradeType === 'TURBO') v.upgrades.turbo = true;
    if (upgradeType === 'UNDERGLOW' && extraColor) v.upgrades.underglowColor = extraColor;

    const owned = p.ownedVehicles.find((o) => o.specId === v.specId);
    if (owned) owned.upgrades = { ...v.upgrades };

    soundEngine.playCash();
    showToast('Modifikasi kendaraan terpasang!', 'success');
    syncHudSnapshot();
  };

  const handleBuyOrEquipOutfit = (outfitId: OutfitId) => {
    const spec = OUTFIT_CATALOG.find((o) => o.id === outfitId);
    const p = playerRef.current;
    if (!spec) return;
    if (!p.ownedOutfits.includes(outfitId)) {
      if (p.money < spec.price) return;
      p.money -= spec.price;
      p.ownedOutfits.push(outfitId);
      soundEngine.playCash();
      showToast(`Membeli & memakai ${spec.name}!`, 'success');
    } else {
      soundEngine.playClick();
      showToast(`Mengganti pakaian: ${spec.name}`, 'info');
    }
    p.equippedOutfit = outfitId;
    syncHudSnapshot();
    persistGame(true);
  };

  const handleBuyItem = (itemId: string) => {
    const spec = ITEM_CATALOG.find((i) => i.id === itemId);
    const p = playerRef.current;
    if (!spec || p.money < spec.price) return;
    p.money -= spec.price;
    simRef.current.addItemToInventory(p, itemId, 1);
    soundEngine.playCash();
    showToast(`Membeli ${spec.name}`, 'success');
    syncHudSnapshot();
  };

  const handleUseItem = (itemId: string) => {
    const spec = ITEM_CATALOG.find((i) => i.id === itemId);
    const p = playerRef.current;
    const stack = p.inventory.find((i) => i.itemId === itemId);
    if (!spec || !stack || stack.qty <= 0) return;

    p.hp = Math.min(p.maxHp, p.hp + spec.healHp);
    p.stamina = Math.min(p.maxStamina, p.stamina + spec.restoreStamina);
    stack.qty -= 1;
    if (stack.qty <= 0) {
      p.inventory = p.inventory.filter((i) => i.itemId !== itemId);
    }
    soundEngine.playPickup();
    showToast(`Menggunakan ${spec.name} (+${spec.healHp} HP)`, 'success');
    syncHudSnapshot();
  };

  const handleBuyOrRestHouse = (houseId: string) => {
    const house = HOUSE_CATALOG.find((h) => h.id === houseId);
    const p = playerRef.current;
    if (!house) return;
    if (p.ownedHouses.includes(houseId)) {
      p.hp = p.maxHp;
      p.stamina = p.maxStamina;
      timeStateRef.current.timeOfDay = (timeStateRef.current.timeOfDay + 6) % 24;
      persistGame(true);
      soundEngine.playPickup();
      showToast(`Beristirahat di ${house.name}. Energi penuh & progres tersimpan!`, 'success');
      syncHudSnapshot();
    } else {
      if (p.money < house.price) return;
      p.money -= house.price;
      p.ownedHouses.push(houseId);
      soundEngine.playCash();
      showToast(`Selamat! Kamu membeli properti ${house.name}!`, 'success');
      syncHudSnapshot();
      persistGame(true);
    }
  };

  const handleStartMission = (missionId: string) => {
    const m = MISSION_CATALOG.find((x) => x.id === missionId);
    if (!m) return;
    playerRef.current.activeMission = {
      missionId: m.id,
      stepIndex: 0,
      timerRemaining: m.timeLimitSec ?? null,
      startedAt: Date.now(),
    };
    soundEngine.playPickup();
    showToast(`Misi Dimulai: ${m.title} — ${m.checkpoints[0].label}`, 'info');
    syncHudSnapshot();
  };

  const handleAbandonMission = () => {
    playerRef.current.activeMission = null;
    soundEngine.playClick();
    showToast('Misi dibatalkan.', 'warn');
    syncHudSnapshot();
  };

  const handleClearWanted = (cost: number) => {
    const p = playerRef.current;
    if (p.money < cost) return;
    p.money -= cost;
    p.wantedLevel = 0;
    p.wantedHeat = 0;
    p.wantedCooldown = 0;
    soundEngine.playCash();
    showToast('Denda dilunasi. Status buronan bersih!', 'success');
    syncHudSnapshot();
  };

  const handleRefuelSPBU = () => {
    const p = playerRef.current;
    if (p.money < 20000) return;
    p.money -= 20000;
    p.stamina = p.maxStamina;
    p.hp = Math.min(p.maxHp, p.hp + 20);
    const nearVeh =
      activeVehicleSnap ||
      simRef.current.vehicles.find((v) => Math.hypot(v.x - p.x, v.y - p.y) < 180);
    if (nearVeh) {
      const realVeh = simRef.current.vehicles.find((v) => v.uid === nearVeh.uid);
      if (realVeh) realVeh.hp = realVeh.maxHp;
    }
    soundEngine.playCash();
    showToast('Servis SPBU selesai! Kendaraan & stamina prima.', 'success');
    syncHudSnapshot();
  };

  const nearestOwnedVehicle = useMemo(() => {
    const p = hudPlayer;
    let best: WorldVehicle | null = null;
    let bestD = 180;
    for (const v of simRef.current.vehicles) {
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }, [hudPlayer]);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      {screen === 'TITLE_MENU' && (
        <>
          <MainMenu
            canvasRef={menuCanvasRef}
            savedGame={savedGame}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onStartNew={handleStartNew}
            onContinue={handleContinue}
            onOpenSettings={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              setActiveModal('SETTINGS');
            }}
            onExit={() => {
              soundEngine.playClick();
              setScreen('EXIT_SCREEN');
            }}
          />
          {activeModal === 'SETTINGS' && (
            <ShopModals
              modal="SETTINGS"
              player={hudPlayer}
              activeVehicle={null}
              nearestOwnedVehicle={null}
              settings={settings}
              onClose={() => setActiveModal(null)}
              onBuyVehicle={() => {}}
              onSpawnOwnedVehicle={() => {}}
              onRepairVehicle={() => {}}
              onPaintVehicle={() => {}}
              onUpgradeVehicle={() => {}}
              onBuyOrEquipOutfit={() => {}}
              onBuyItem={() => {}}
              onUseItem={() => {}}
              onBuyOrRestHouse={() => {}}
              onStartMission={() => {}}
              onAbandonMission={() => {}}
              onClearWanted={() => {}}
              onRefuelSPBU={() => {}}
              onUpdateSettings={setSettings}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              onLockLandscape={handleLockLandscape}
              onSaveGame={() => persistGame(false)}
              onExitToMenu={() => setActiveModal(null)}
            />
          )}
        </>
      )}

      {screen === 'EXIT_SCREEN' && (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950">
          <div className="text-xs font-semibold tracking-wider text-amber-400">RA FKA STUDIOS</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
            Terima kasih telah bermain STREET LIFE: LAMPUNG
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-md">
            Progres tersimpan di perangkatmu dan dapat dilanjutkan kapan saja.
          </p>
          <button
            onClick={() => {
              soundEngine.playClick();
              setScreen('TITLE_MENU');
            }}
            className="mt-6 px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Kembali ke Menu Utama
          </button>
        </div>
      )}

      {screen === 'PLAYING' && (
        <>
          <canvas
            ref={gameCanvasRef}
            className="absolute inset-0 w-full h-full block pixelated"
          />

          <GameHUD
            player={hudPlayer}
            activeVehicle={activeVehicleSnap}
            district={hudDistrict}
            timeOfDay={hudTime}
            weather={hudWeather}
            world={world}
            vehicles={simRef.current.vehicles}
            contextPrompt={contextPrompt}
            showTouchControls={showTouchControls}
            isFullscreen={isFullscreen}
            touchRef={touchRef}
            toast={toast}
            onOpenMap={() => {
              soundEngine.playClick();
              setShowWorldMap(true);
            }}
            onOpenMissions={() => {
              soundEngine.playClick();
              setActiveModal('MISSION_BOARD');
            }}
            onOpenInventory={() => {
              soundEngine.playClick();
              setActiveModal('INVENTORY');
            }}
            onOpenGarage={() => {
              soundEngine.playClick();
              setActiveModal('GARAGE');
            }}
            onPause={() => {
              soundEngine.playClick();
              setActiveModal('SETTINGS');
            }}
            onToggleFullscreen={handleToggleFullscreen}
            onInteract={handleInteract}
            onExitVehicle={handleInteract}
            onHonk={() => simRef.current.honkFromPlayer(playerRef.current)}
          />

          {/* District Entrance Banner */}
          {districtBanner && (
            <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-30 text-center bg-slate-950/85 border border-amber-500/60 px-6 py-2.5 rounded-lg shadow-2xl backdrop-blur-sm">
              <div className="font-display text-lg font-bold text-amber-400">
                {districtBanner.name}
              </div>
              <div className="text-xs text-slate-300">{districtBanner.subtitle}</div>
            </div>
          )}

          {/* Mission Completion Banner */}
          {missionBanner && (
            <div className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-30 text-center bg-emerald-950/95 border border-emerald-400 px-6 py-3 rounded-lg shadow-2xl">
              <div className="text-xs font-bold text-emerald-300">MISI SELESAI</div>
              <div className="font-display text-lg font-bold text-white mt-0.5">
                {missionBanner.title}
              </div>
              <div className="font-mono-num text-sm font-bold text-amber-300 mt-1">
                +Rp {missionBanner.money.toLocaleString('id-ID')} · +{missionBanner.rep} Reputasi
              </div>
            </div>
          )}

          {showWorldMap && (
            <WorldMapModal
              world={world}
              player={hudPlayer}
              vehicles={simRef.current.vehicles}
              onClose={() => setShowWorldMap(false)}
            />
          )}

          <ShopModals
            modal={activeModal}
            contextHouseId={contextHouseId}
            player={hudPlayer}
            activeVehicle={activeVehicleSnap}
            nearestOwnedVehicle={nearestOwnedVehicle}
            settings={settings}
            onClose={() => setActiveModal(null)}
            onBuyVehicle={handleBuyVehicle}
            onSpawnOwnedVehicle={handleSpawnOwnedVehicle}
            onRepairVehicle={handleRepairVehicle}
            onPaintVehicle={handlePaintVehicle}
            onUpgradeVehicle={handleUpgradeVehicle}
            onBuyOrEquipOutfit={handleBuyOrEquipOutfit}
            onBuyItem={handleBuyItem}
            onUseItem={handleUseItem}
            onBuyOrRestHouse={handleBuyOrRestHouse}
            onStartMission={handleStartMission}
            onAbandonMission={handleAbandonMission}
            onClearWanted={handleClearWanted}
            onRefuelSPBU={handleRefuelSPBU}
            onUpdateSettings={setSettings}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onLockLandscape={handleLockLandscape}
            onSaveGame={() => persistGame(false)}
            onExitToMenu={() => {
              persistGame(true);
              setActiveModal(null);
              setScreen('TITLE_MENU');
            }}
          />
        </>
      )}

      {/* Portrait Mobile Landscape Suggestion Banner */}
      {isPortraitMobile && !dismissPortraitBanner && screen !== 'EXIT_SCREEN' && (
        <div className="fixed inset-x-3 bottom-3 z-50 bg-slate-950/95 border border-amber-500/70 rounded-xl p-4 shadow-2xl backdrop-blur-md flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Smartphone className="w-5 h-5 rotate-90" />
            </div>
            <div>
              <div className="font-display font-bold text-white text-sm">
                Putar HP ke Mode Miring (Landscape)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Mainkan STREET LIFE: LAMPUNG dalam layar penuh mendatar agar joystick, pedal gas/rem, dan peta kota jauh lebih lega.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setDismissPortraitBanner(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Lanjut Saja
            </button>
            <button
              onClick={handleLockLandscape}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Layar Penuh & Miringkan</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
