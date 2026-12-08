export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'EXIT_SCREEN';

export type DistrictId =
  | 'BANDAR_LAMPUNG'
  | 'METRO'
  | 'PEDESAAN_LAMPUNG'
  | 'PESISIR_LAMPUNG';

export type TimePhase = 'PAGI' | 'SIANG' | 'SORE' | 'MALAM';
export type WeatherType = 'CERAH' | 'MENDUNG' | 'HUJAN';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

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
  | 'HILL';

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
  | 'POLICE_BRIBE'
  | 'PICKUP_ITEM'
  | 'NPC_TALK';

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
  width: number;
  height: number;
  defaultColor: string;
  description: string;
}

export interface VehicleUpgrades {
  engineLevel: number; // 0..3
  handlingLevel: number; // 0..3
  armorLevel: number; // 0..3
  turbo: boolean;
  underglowColor: string | null;
}

export interface OwnedVehicle {
  uid: string;
  specId: string;
  color: string;
  hp: number;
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
  description: string;
  category: 'FOOD' | 'DRINK' | 'MEDKIT' | 'CARGO';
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
  role: 'CITIZEN' | 'VENDOR' | 'FARMER' | 'FISHER' | 'POLICE';
  district: DistrictId;
  state: 'WALK' | 'IDLE' | 'FLEE' | 'CHASE' | 'SHOPPING';
  targetX: number;
  targetY: number;
  stateTimer: number;
  speechText: string | null;
  speechTimer: number;
  hp: number;
}

export interface WorldPickup {
  id: string;
  x: number;
  y: number;
  kind: 'CASH' | 'MEDKIT' | 'COFFEE' | 'PACKAGE';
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
  kind: 'SMOKE' | 'SPARK' | 'SPLASH' | 'DUST' | 'EXHAUST';
}

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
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
  wantedCooldown: number; // seconds to lose wanted when out of sight
  inVehicleUid: string | null;
  equippedOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: OwnedVehicle[];
  ownedHouses: string[];
  inventory: InventoryStack[];
  completedMissions: string[];
  discoveredLandmarks: string[];
  activeMission: ActiveMissionState | null;
}

export interface GameSettings {
  quality: GraphicsQuality;
  masterVolume: number; // 0..1
  sfxEnabled: boolean;
  touchControlsMode: 'AUTO' | 'ALWAYS_ON' | 'OFF';
  timeSpeed: number; // 1 = normal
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
  actionType: 'ENTER_VEHICLE' | 'INTERACT_BUILDING' | 'PICKUP' | 'TALK_NPC';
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
