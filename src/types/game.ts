export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'EXIT_SCREEN';

export type DistrictId =
  | 'BANDAR_LAMPUNG'
  | 'METRO'
  | 'PEDESAAN_LAMPUNG'
  | 'PESISIR_LAMPUNG';

export type TimePhase = 'PAGI' | 'SIANG' | 'SORE' | 'MALAM';
export type WeatherType = 'CERAH' | 'MENDUNG' | 'HUJAN';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

export type RadioStation =
  | 'OFF'
  | 'DANGDUT_KOPLO'
  | 'RETRO_WAVE'
  | 'POP_MELAYU'
  | 'BERITA_KOTA';

export type VehicleClass =
  | 'MOTOR'
  | 'KELUARGA'
  | 'SEDAN'
  | 'SPORT'
  | 'PIKAP'
  | 'TRUK'
  | 'KURIR'
  | 'POLISI';

export type TileType =
  | 'GRASS'
  | 'SAND'
  | 'WATER'
  | 'DEEP_WATER'
  | 'ASPHALT'
  | 'SIDEWALK'
  | 'DIRT_ROAD'
  | 'CROSSWALK'
  | 'BRIDGE'
  | 'PLAZA'
  | 'RICE_FIELD'
  | 'PLANTATION'
  | 'DOCK'
  | 'HILL'
  | 'PARKING_BAY';

export type BuildingKind =
  | 'SKYSCRAPER'
  | 'MALL'
  | 'SHOP'
  | 'RESTAURANT'
  | 'SPBU'
  | 'HOUSE'
  | 'MARKET'
  | 'RUKO'
  | 'WARUNG'
  | 'MINIMARKET'
  | 'CAFE'
  | 'HOSPITAL'
  | 'JOB_CENTER'
  | 'SCHOOL'
  | 'TERMINAL'
  | 'FARM_HOUSE'
  | 'FISHER_HOUSE'
  | 'PORT_WAREHOUSE'
  | 'POLICE_STATION'
  | 'DEALER'
  | 'WORKSHOP'
  | 'CLOTHING_SHOP'
  | 'MONUMENT'
  | 'GAZEBO';

export type InteractionType =
  | 'NONE'
  | 'DEALER'
  | 'WORKSHOP'
  | 'CLOTHING_SHOP'
  | 'WARUNG'
  | 'SPBU'
  | 'HOUSE_BUY'
  | 'HOUSE_HOME'
  | 'MISSION_BOARD'
  | 'JOB_CENTER'
  | 'POLICE_BRIBE'
  | 'PICKUP_ITEM'
  | 'NPC_TALK'
  | 'ENTER_INTERIOR';

export type InteriorRoomType =
  | 'NONE'
  | 'WARUNG_BAKSO'
  | 'MINIMARKET'
  | 'BENGKEL'
  | 'SHOWROOM'
  | 'RUMAH_AMAN';

export interface InteriorState {
  type: InteriorRoomType;
  buildingId: string;
  name: string;
  exitX: number;
  exitY: number;
}

export interface Building {
  id: string;
  name: string;
  district: DistrictId;
  kind: BuildingKind;
  x: number;
  y: number;
  w: number;
  h: number;
  roofColor: string;
  wallColor: string;
  accentColor: string;
  floors: number;
  doorX: number;
  doorY: number;
  interaction: InteractionType;
  houseId?: string;
  hasNeonSign?: boolean;
  interiorType?: InteriorRoomType;
}

export interface TreeProp {
  id: string;
  x: number;
  y: number;
  kind: 'PALM' | 'BANYAN' | 'PINE' | 'BANANA' | 'COFFEE';
  scale: number;
  phase: number;
}

export interface StreetLamp {
  x: number;
  y: number;
  district: DistrictId;
}

export interface TrafficLight {
  id: string;
  x: number;
  y: number;
  axis: 'NS' | 'EW';
  state: 'GREEN' | 'YELLOW' | 'RED';
  timer: number;
}

export interface VehicleSpec {
  id: string;
  name: string;
  vehicleClass: VehicleClass;
  price: number;
  maxSpeed: number;
  accel: number;
  brake: number;
  handling: number;
  maxHp: number;
  maxFuel: number;
  fuelEconomy: number; // km per liter
  width: number;
  height: number;
  defaultColor: string;
  description: string;
}

export interface VehicleUpgrades {
  engineLevel: number; // 0..3
  handlingLevel: number; // 0..3
  brakesLevel: number; // 0..3
  suspensionLevel: number; // 0..3
  armorLevel: number; // 0..3
  turbo: boolean;
  nitro: boolean;
  underglowColor: string | null;
}

export interface OwnedVehicle {
  uid: string;
  specId: string;
  color: string;
  hp: number;
  fuel: number;
  maxFuel: number;
  upgrades: VehicleUpgrades;
}

export interface WorldVehicle {
  uid: string;
  specId: string;
  vehicleClass: VehicleClass;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  width: number;
  height: number;
  color: string;
  hp: number;
  maxHp: number;
  fuel: number;
  maxFuel: number;
  suspensionOffset: number; // pitch/bounce: -1..1
  radioStation: RadioStation;
  isPlayerOwned: boolean;
  isTraffic: boolean;
  isPolice: boolean;
  isLocked: boolean;
  sirenOn: boolean;
  lightsOn: boolean;
  braking: boolean;
  upgrades: VehicleUpgrades;
  // AI fields
  aiDirX: number;
  aiDirY: number;
  aiSpeedLimit: number;
  aiPersonality: 'CALM' | 'FAST' | 'HEAVY';
  aiWaitTimer: number;
  smokeTimer: number;
}

export type OutfitId =
  | 'CASUAL_LAMPUNG'
  | 'OJOL_JACKET'
  | 'BATIK_TAPIS'
  | 'BEACH_SHIRT'
  | 'RACER_LEATHER'
  | 'BUSINESS_SUIT'
  | 'OFFICER_UNIFORM';

export interface OutfitSpec {
  id: OutfitId;
  name: string;
  price: number;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
  hatColor: string | null;
  description: string;
}

export interface InventoryItemSpec {
  id: string;
  name: string;
  price: number;
  healHp: number;
  restoreStamina: number;
  fuelRestore?: number; // refuel can
  description: string;
  category: 'FOOD' | 'DRINK' | 'MEDKIT' | 'CARGO' | 'FUEL';
}

export interface InventoryStack {
  itemId: string;
  qty: number;
}

export interface HouseSpec {
  id: string;
  name: string;
  district: DistrictId;
  price: number;
  x: number;
  y: number;
  description: string;
}

export type MissionCategory =
  | 'CERITA'
  | 'PENGANTARAN'
  | 'SOPIR'
  | 'BALAPAN'
  | 'EKSPLORASI'
  | 'PEKERJAAN';

export interface MissionCheckpoint {
  label: string;
  x: number;
  y: number;
  radius: number;
  action: 'REACH' | 'PICKUP' | 'DELIVER' | 'WAIT_PASSENGER';
}

export interface MissionDef {
  id: string;
  title: string;
  category: MissionCategory;
  district: DistrictId;
  rewardMoney: number;
  rewardRep: number;
  description: string;
  requiresVehicleClass?: VehicleClass[];
  timeLimitSec?: number;
  checkpoints: MissionCheckpoint[];
}

export interface ActiveMissionState {
  missionId: string;
  stepIndex: number;
  timerRemaining: number | null;
  startedAt: number;
}

export type PlayerJobType =
  | 'NONE'
  | 'OJOL'
  | 'TAKSI'
  | 'KURIR_PAKET'
  | 'SOPIR_TRUK';

export interface ActiveJobState {
  type: PlayerJobType;
  title: string;
  clientName: string;
  pickupLabel: string;
  pickupX: number;
  pickupY: number;
  dropLabel: string;
  dropX: number;
  dropY: number;
  stage: 'PICKUP' | 'DELIVER';
  payout: number;
  timerRemaining?: number | null;
  shiftEarnings: number;
  completedJobsCount: number;
}

export interface NPCEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  walkPhase: number;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  role: 'CITIZEN' | 'VENDOR' | 'FARMER' | 'FISHER' | 'POLICE' | 'PASSENGER';
  district: DistrictId;
  state:
    | 'WALK'
    | 'IDLE'
    | 'FLEE'
    | 'CHASE'
    | 'SHOPPING'
    | 'CROSSING'
    | 'SITTING'
    | 'SCARED';
  targetX: number;
  targetY: number;
  stateTimer: number;
  speechText: string | null;
  speechTimer: number;
  hp: number;
  reactionIcon?: 'EXCLAMATION' | 'TALK' | 'SCARED' | null;
  reactionTimer?: number;
}

export interface WorldPickup {
  id: string;
  x: number;
  y: number;
  kind: 'CASH' | 'MEDKIT' | 'COFFEE' | 'PACKAGE' | 'FUEL_CAN';
  amount: number;
  label: string;
  collected: boolean;
  respawnTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'SMOKE' | 'SPARK' | 'SPLASH' | 'DUST' | 'EXHAUST' | 'NITRO';
}

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

export type RandomEventType =
  | 'ACCIDENT'
  | 'NPC_DISTRESS'
  | 'VEHICLE_BREAKDOWN'
  | 'TAXI_PASSENGER'
  | 'CRIME_SCENE'
  | 'POLICE_CHASE';

export interface RandomEventInstance {
  id: string;
  type: RandomEventType;
  title: string;
  description: string;
  x: number;
  y: number;
  district: DistrictId;
  rewardMoney: number;
  rewardRep: number;
  active: boolean;
}

export interface StoryDialogPrompt {
  id: string;
  speaker: string;
  title: string;
  text: string;
  options: {
    label: string;
    effectText: string;
    moneyDelta?: number;
    repDelta?: number;
    nextStoryState?: string;
  }[];
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  walkPhase: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  money: number;
  reputation: number;
  wantedLevel: number; // 0..5
  wantedHeat: number; // 0..100
  wantedCooldown: number;
  inVehicleUid: string | null;
  equippedOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: OwnedVehicle[];
  ownedHouses: string[];
  inventory: InventoryStack[];
  completedMissions: string[];
  discoveredLandmarks: string[];
  activeMission: ActiveMissionState | null;
  activeJob: ActiveJobState | null;
  currentInterior: InteriorState | null;
  gpsWaypoint: { x: number; y: number; label: string } | null;
  storyState: string;
  activeRandomEvent: RandomEventInstance | null;
}

export interface GameSettings {
  quality: GraphicsQuality;
  masterVolume: number; // 0..1
  sfxEnabled: boolean;
  touchControlsMode: 'AUTO' | 'ALWAYS_ON' | 'OFF';
  timeSpeed: number; // 1 = normal
  radioVolume: number; // 0..1
}

export interface SavedGameData {
  version: number;
  savedAt: string;
  player: PlayerState;
  timeOfDay: number; // 0..24 hours
  weather: WeatherType;
  settings: GameSettings;
}

export interface ContextPrompt {
  label: string;
  sublabel?: string;
  actionType:
    | 'ENTER_VEHICLE'
    | 'INTERACT_BUILDING'
    | 'PICKUP'
    | 'TALK_NPC'
    | 'ENTER_INTERIOR'
    | 'JOB_ACTION';
  targetId: string;
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  gas: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
}
