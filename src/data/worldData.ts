import {
  Building,
  DistrictId,
  NPCEntity,
  StreetLamp,
  TileType,
  TrafficLight,
  TreeProp,
  WorldPickup,
  WorldVehicle,
} from '../types/game';
import { HOUSE_CATALOG, VEHICLE_CATALOG } from './catalogData';

export const TILE_SIZE = 32;
export const WORLD_COLS = 220;
export const WORLD_ROWS = 160;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE; // 7040
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE; // 5120

export interface WorldData {
  tiles: TileType[]; // flat array WORLD_ROWS * WORLD_COLS
  buildings: Building[];
  trees: TreeProp[];
  lamps: StreetLamp[];
  trafficLights: TrafficLight[];
  initialVehicles: WorldVehicle[];
  initialNPCs: NPCEntity[];
  pickups: WorldPickup[];
  roadNodes: { x: number; y: number }[];
  sidewalkNodes: { x: number; y: number; district: DistrictId }[];
}

export function getDistrictAt(x: number, y: number): DistrictId {
  const col = x / TILE_SIZE;
  const row = y / TILE_SIZE;
  if (row < 80) {
    return col < 110 ? 'BANDAR_LAMPUNG' : 'METRO';
  }
  return col < 110 ? 'PEDESAAN_LAMPUNG' : 'PESISIR_LAMPUNG';
}

export function getTile(tiles: TileType[], col: number, row: number): TileType {
  if (col < 0 || row < 0 || col >= WORLD_COLS || row >= WORLD_ROWS) {
    return 'DEEP_WATER';
  }
  return tiles[row * WORLD_COLS + col];
}

export function isWaterTile(tile: TileType): boolean {
  return tile === 'WATER' || tile === 'DEEP_WATER';
}

export function isDrivableRoadTile(tile: TileType): boolean {
  return (
    tile === 'ASPHALT' ||
    tile === 'CROSSWALK' ||
    tile === 'DIRT_ROAD' ||
    tile === 'BRIDGE' ||
    tile === 'PLAZA' ||
    tile === 'PARKING_BAY'
  );
}

function setTileRect(
  tiles: TileType[],
  c1: number,
  r1: number,
  c2: number,
  r2: number,
  type: TileType
) {
  const minC = Math.max(0, Math.floor(c1));
  const maxC = Math.min(WORLD_COLS - 1, Math.floor(c2));
  const minR = Math.max(0, Math.floor(r1));
  const maxR = Math.min(WORLD_ROWS - 1, Math.floor(r2));
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      tiles[r * WORLD_COLS + c] = type;
    }
  }
}

function buildRoadH(
  tiles: TileType[],
  c1: number,
  c2: number,
  centerRow: number,
  surface: 'ASPHALT' | 'DIRT_ROAD' = 'ASPHALT'
) {
  if (surface === 'ASPHALT') {
    setTileRect(tiles, c1, centerRow - 2, c2, centerRow + 2, 'SIDEWALK');
    setTileRect(tiles, c1, centerRow - 1, c2, centerRow + 1, 'ASPHALT');
  } else {
    setTileRect(tiles, c1, centerRow - 1, c2, centerRow + 1, 'DIRT_ROAD');
  }
}

function buildRoadV(
  tiles: TileType[],
  r1: number,
  r2: number,
  centerCol: number,
  surface: 'ASPHALT' | 'DIRT_ROAD' = 'ASPHALT'
) {
  if (surface === 'ASPHALT') {
    setTileRect(tiles, centerCol - 2, r1, centerCol + 2, r2, 'SIDEWALK');
    setTileRect(tiles, centerCol - 1, r1, centerCol + 1, r2, 'ASPHALT');
  } else {
    setTileRect(tiles, centerCol - 1, r1, centerCol + 1, r2, 'DIRT_ROAD');
  }
}

export function generateLampungWorld(): WorldData {
  const tiles: TileType[] = new Array(WORLD_COLS * WORLD_ROWS).fill('GRASS');

  // 1. Natural Geography: Coastline & Ocean in Pesisir Lampung (Bottom-Right & South edge)
  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      // Southern / Eastern coastline curve in Pesisir
      if (r >= 134 && c >= 106) {
        const wave = Math.sin(c * 0.12) * 2.5 + Math.cos(c * 0.05) * 2;
        const shoreRow = 136 + wave - Math.max(0, (c - 175) * 0.35);
        if (r > shoreRow + 4) {
          tiles[r * WORLD_COLS + c] = 'DEEP_WATER';
        } else if (r > shoreRow) {
          tiles[r * WORLD_COLS + c] = 'WATER';
        } else if (r > shoreRow - 4) {
          tiles[r * WORLD_COLS + c] = 'SAND';
        }
      }
      // Eastern edge coastline in Pesisir (col > 196, row >= 85)
      if (c >= 194 && r >= 84) {
        const wave = Math.sin(r * 0.14) * 2.2;
        const shoreCol = 198 + wave;
        if (c > shoreCol + 5) {
          tiles[r * WORLD_COLS + c] = 'DEEP_WATER';
        } else if (c > shoreCol) {
          tiles[r * WORLD_COLS + c] = 'WATER';
        } else if (c > shoreCol - 4 && tiles[r * WORLD_COLS + c] === 'GRASS') {
          tiles[r * WORLD_COLS + c] = 'SAND';
        }
      }
    }
  }

  // Green Hills in North-East Pesisir & West Pedesaan
  setTileRect(tiles, 182, 82, 195, 96, 'HILL');
  setTileRect(tiles, 185, 97, 193, 108, 'HILL');
  setTileRect(tiles, 3, 86, 12, 104, 'HILL');

  // Rice Paddies & Coffee/Pepper Plantations in Pedesaan Lampung
  setTileRect(tiles, 18, 114, 38, 134, 'RICE_FIELD');
  setTileRect(tiles, 50, 112, 74, 134, 'RICE_FIELD');
  setTileRect(tiles, 86, 114, 102, 136, 'PLANTATION');
  setTileRect(tiles, 16, 86, 38, 99, 'PLANTATION');
  setTileRect(tiles, 52, 86, 76, 99, 'PLANTATION');

  // River Sungai Way flowing across Pedesaan Lampung (around row 105..108)
  for (let c = 0; c <= 114; c++) {
    const bend = Math.round(Math.sin(c * 0.08) * 1.5);
    const riverR = 107 + bend;
    setTileRect(tiles, c, riverR - 1, c, riverR + 2, 'WATER');
  }

  // Harbor Basin & Docks in Pesisir Lampung
  setTileRect(tiles, 152, 131, 174, 144, 'WATER');
  setTileRect(tiles, 150, 129, 176, 132, 'DOCK'); // Main quay
  setTileRect(tiles, 156, 132, 159, 140, 'DOCK'); // Pier 1
  setTileRect(tiles, 164, 132, 167, 141, 'DOCK'); // Pier 2 (Mission checkpoint!)
  setTileRect(tiles, 171, 132, 174, 139, 'DOCK'); // Pier 3

  // 2. Urban Sidewalk Blocks & Plazas
  // Bandar Lampung urban concrete ground
  setTileRect(tiles, 14, 10, 98, 66, 'SIDEWALK');
  // Restore park grass patches inside Bandar Lampung
  setTileRect(tiles, 20, 42, 36, 52, 'GRASS');
  setTileRect(tiles, 64, 14, 76, 20, 'GRASS');

  // Metro urban blocks & Taman Merdeka Park
  setTileRect(tiles, 124, 12, 196, 66, 'SIDEWALK');
  setTileRect(tiles, 148, 32, 168, 48, 'GRASS'); // Taman Merdeka Metro
  setTileRect(tiles, 153, 35, 163, 45, 'PLAZA'); // Central park plaza

  // 3. Road Network (Seamless across all 4 regions!)
  // Horizontal Arterial Avenues
  buildRoadH(tiles, 12, 200, 24, 'ASPHALT'); // Bandar Lampung - Metro Grand Ave
  buildRoadH(tiles, 12, 200, 56, 'ASPHALT'); // South Urban Ave
  buildRoadH(tiles, 14, 104, 39, 'ASPHALT'); // Bandar Mid Street
  buildRoadH(tiles, 124, 196, 39, 'ASPHALT'); // Metro Mid Street
  buildRoadH(tiles, 12, 194, 78, 'ASPHALT'); // Cross-Province Border Highway
  buildRoadH(tiles, 14, 106, 104, 'DIRT_ROAD'); // Rural Northern Road
  buildRoadH(tiles, 110, 190, 104, 'ASPHALT'); // Pesisir Port Avenue
  buildRoadH(tiles, 14, 106, 127, 'DIRT_ROAD'); // Rural Southern Road
  buildRoadH(tiles, 110, 194, 127, 'ASPHALT'); // Coastal Scenic Road

  // Vertical Highways
  buildRoadV(tiles, 10, 78, 17, 'ASPHALT'); // Bandar West
  buildRoadV(tiles, 78, 132, 17, 'DIRT_ROAD'); // Pedesaan West dirt road
  buildRoadV(tiles, 10, 134, 44, 'ASPHALT'); // Main Spine: Bandar -> Pedesaan
  buildRoadV(tiles, 10, 78, 64, 'ASPHALT'); // Bandar Central-East
  buildRoadV(tiles, 10, 134, 82, 'ASPHALT'); // East Spine: Bandar East -> Pedesaan East
  buildRoadV(tiles, 10, 131, 136, 'ASPHALT'); // Metro Pasar -> Pesisir West
  buildRoadV(tiles, 10, 129, 176, 'ASPHALT'); // Metro Terminal -> Pesisir East Coast
  buildRoadV(tiles, 12, 78, 158, 'ASPHALT'); // Metro Central Ave

  // Bridges over Sungai Way (around row 105..110)
  setTileRect(tiles, 16, 105, 18, 110, 'BRIDGE');
  setTileRect(tiles, 43, 104, 45, 111, 'BRIDGE'); // Jembatan Sungai Way Main
  setTileRect(tiles, 81, 104, 83, 111, 'BRIDGE');

  // Tugu Siger Roundabout Plaza in Bandar Lampung (col 40..48, row 20..28)
  setTileRect(tiles, 40, 20, 48, 28, 'ASPHALT');
  setTileRect(tiles, 42, 22, 46, 26, 'PLAZA');

  // Crosswalks at major intersections
  const intersections: { c: number; r: number }[] = [
    { c: 44, r: 56 },
    { c: 82, r: 24 },
    { c: 82, r: 56 },
    { c: 136, r: 24 },
    { c: 136, r: 56 },
    { c: 176, r: 24 },
    { c: 176, r: 56 },
    { c: 44, r: 39 },
    { c: 158, r: 24 },
  ];
  for (const inter of intersections) {
    setTileRect(tiles, inter.c - 1, inter.r - 2, inter.c + 1, inter.r - 2, 'CROSSWALK');
    setTileRect(tiles, inter.c - 1, inter.r + 2, inter.c + 1, inter.r + 2, 'CROSSWALK');
    setTileRect(tiles, inter.c - 2, inter.r - 1, inter.c - 2, inter.r + 1, 'CROSSWALK');
    setTileRect(tiles, inter.c + 2, inter.r - 1, inter.c + 2, inter.r + 1, 'CROSSWALK');
  }

  // Parking lot bays (Mall Boemi, Pasar Metro, Pelabuhan)
  setTileRect(tiles, 68, 38, 80, 40, 'PARKING_BAY');
  setTileRect(tiles, 138, 38, 150, 40, 'PARKING_BAY');
  setTileRect(tiles, 168, 100, 178, 102, 'PARKING_BAY');

  // 4. Buildings (with exact doors, colors, and interactive roles)
  const buildings: Building[] = [
    // --- BANDAR LAMPUNG ---
    {
      id: 'b_tugu_siger',
      name: 'Menara Siger Kota',
      district: 'BANDAR_LAMPUNG',
      kind: 'MONUMENT',
      x: 43 * TILE_SIZE,
      y: 23 * TILE_SIZE,
      w: 3 * TILE_SIZE,
      h: 3 * TILE_SIZE,
      roofColor: '#f59e0b',
      wallColor: '#fef3c7',
      accentColor: '#dc2626',
      floors: 3,
      doorX: 44.5 * TILE_SIZE,
      doorY: 26.2 * TILE_SIZE,
      interaction: 'MISSION_BOARD',
      hasNeonSign: true,
    },
    {
      id: 'b_warung_bakso_sony',
      name: 'Warung Bakso Sony Asli Lampung',
      district: 'BANDAR_LAMPUNG',
      kind: 'WARUNG',
      x: 33 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#dc2626',
      wallColor: '#fef08a',
      accentColor: '#f59e0b',
      floors: 1,
      doorX: 37 * TILE_SIZE,
      doorY: 34.4 * TILE_SIZE,
      interaction: 'ENTER_INTERIOR',
      interiorType: 'WARUNG_BAKSO',
      hasNeonSign: true,
    },
    {
      id: 'b_shelter_ojol',
      name: 'Pangkalan Ojol & Kantor Ekspedisi',
      district: 'BANDAR_LAMPUNG',
      kind: 'JOB_CENTER',
      x: 33 * TILE_SIZE,
      y: 43 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#15803d',
      wallColor: '#dcfce7',
      accentColor: '#22c55e',
      floors: 1,
      doorX: 37 * TILE_SIZE,
      doorY: 49.4 * TILE_SIZE,
      interaction: 'JOB_CENTER',
      hasNeonSign: true,
    },
    {
      id: 'b_dealer_bandar',
      name: 'Dealer Otomotif Siger Motor',
      district: 'BANDAR_LAMPUNG',
      kind: 'DEALER',
      x: 50 * TILE_SIZE,
      y: 14 * TILE_SIZE,
      w: 11 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#1e293b',
      wallColor: '#e2e8f0',
      accentColor: '#38bdf8',
      floors: 2,
      doorX: 55.5 * TILE_SIZE,
      doorY: 21.5 * TILE_SIZE,
      interaction: 'DEALER',
      interiorType: 'SHOWROOM',
      hasNeonSign: true,
    },
    {
      id: 'b_bengkel_bandar',
      name: 'Bengkel & Modifikasi Krakatau',
      district: 'BANDAR_LAMPUNG',
      kind: 'WORKSHOP',
      x: 68 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 10 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#9a3412',
      wallColor: '#cbd5e1',
      accentColor: '#f97316',
      floors: 1,
      doorX: 73 * TILE_SIZE,
      doorY: 35.4 * TILE_SIZE,
      interaction: 'WORKSHOP',
      interiorType: 'BENGKEL',
      hasNeonSign: true,
    },
    {
      id: 'b_restoran_tapis',
      name: 'Restoran Tapis Lampung',
      district: 'BANDAR_LAMPUNG',
      kind: 'RESTAURANT',
      x: 23 * TILE_SIZE,
      y: 16 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#991b1b',
      wallColor: '#f5f5f4',
      accentColor: '#f59e0b',
      floors: 2,
      doorX: 27 * TILE_SIZE,
      doorY: 22.4 * TILE_SIZE,
      interaction: 'WARUNG',
      hasNeonSign: true,
    },
    {
      id: 'b_spbu_bandar',
      name: 'SPBU Pertamina Rajabasa',
      district: 'BANDAR_LAMPUNG',
      kind: 'SPBU',
      x: 32 * TILE_SIZE,
      y: 15 * TILE_SIZE,
      w: 7 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#dc2626',
      wallColor: '#f8fafc',
      accentColor: '#2563eb',
      floors: 1,
      doorX: 35.5 * TILE_SIZE,
      doorY: 21.5 * TILE_SIZE,
      interaction: 'SPBU',
      hasNeonSign: true,
    },
    {
      id: 'b_dealer_bandar',
      name: 'Showroom Otomotif Siger',
      district: 'BANDAR_LAMPUNG',
      kind: 'DEALER',
      x: 50 * TILE_SIZE,
      y: 14 * TILE_SIZE,
      w: 11 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#1e293b',
      wallColor: '#e2e8f0',
      accentColor: '#38bdf8',
      floors: 2,
      doorX: 55.5 * TILE_SIZE,
      doorY: 21.5 * TILE_SIZE,
      interaction: 'DEALER',
      hasNeonSign: true,
    },
    {
      id: 'b_bengkel_bandar',
      name: 'Bengkel & Modifikasi Krakatau',
      district: 'BANDAR_LAMPUNG',
      kind: 'WORKSHOP',
      x: 68 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 10 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#9a3412',
      wallColor: '#cbd5e1',
      accentColor: '#f97316',
      floors: 1,
      doorX: 73 * TILE_SIZE,
      doorY: 35.4 * TILE_SIZE,
      interaction: 'WORKSHOP',
      hasNeonSign: true,
    },
    {
      id: 'b_mall_boemi',
      name: 'Mall Boemi Kedaton',
      district: 'BANDAR_LAMPUNG',
      kind: 'MALL',
      x: 68 * TILE_SIZE,
      y: 41 * TILE_SIZE,
      w: 12 * TILE_SIZE,
      h: 11 * TILE_SIZE,
      roofColor: '#0f172a',
      wallColor: '#334155',
      accentColor: '#38bdf8',
      floors: 5,
      doorX: 74 * TILE_SIZE,
      doorY: 52.4 * TILE_SIZE,
      interaction: 'CLOTHING_SHOP',
      hasNeonSign: true,
    },
    {
      id: 'b_polresta',
      name: 'Polresta Bandar Lampung',
      district: 'BANDAR_LAMPUNG',
      kind: 'POLICE_STATION',
      x: 49 * TILE_SIZE,
      y: 43 * TILE_SIZE,
      w: 11 * TILE_SIZE,
      h: 8 * TILE_SIZE,
      roofColor: '#1e3a8a',
      wallColor: '#e2e8f0',
      accentColor: '#3b82f6',
      floors: 3,
      doorX: 54.5 * TILE_SIZE,
      doorY: 51.4 * TILE_SIZE,
      interaction: 'POLICE_BRIBE',
      hasNeonSign: true,
    },
    {
      id: 'b_skyscraper_1',
      name: 'Menara Bisnis Saburai',
      district: 'BANDAR_LAMPUNG',
      kind: 'SKYSCRAPER',
      x: 50 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 11 * TILE_SIZE,
      h: 9 * TILE_SIZE,
      roofColor: '#1e293b',
      wallColor: '#475569',
      accentColor: '#facc15',
      floors: 7,
      doorX: 55.5 * TILE_SIZE,
      doorY: 37.3 * TILE_SIZE,
      interaction: 'MISSION_BOARD',
      hasNeonSign: true,
    },
    {
      id: 'b_pertokoan_sudirman',
      name: 'Pertokoan Sudirman',
      district: 'BANDAR_LAMPUNG',
      kind: 'SHOP',
      x: 50 * TILE_SIZE,
      y: 60 * TILE_SIZE,
      w: 12 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#0f766e',
      wallColor: '#f1f5f9',
      accentColor: '#14b8a6',
      floors: 2,
      doorX: 56 * TILE_SIZE,
      doorY: 59.6 * TILE_SIZE,
      interaction: 'WARUNG',
      hasNeonSign: true,
    },
    {
      id: 'b_clothing_bandar',
      name: 'Distro Siger Apparel',
      district: 'BANDAR_LAMPUNG',
      kind: 'CLOTHING_SHOP',
      x: 22 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#6d28d9',
      wallColor: '#f8fafc',
      accentColor: '#a78bfa',
      floors: 2,
      doorX: 26 * TILE_SIZE,
      doorY: 34.4 * TILE_SIZE,
      interaction: 'CLOTHING_SHOP',
      hasNeonSign: true,
    },
    {
      id: 'b_rumah_bandar_1',
      name: 'Permukiman Enggal A',
      district: 'BANDAR_LAMPUNG',
      kind: 'HOUSE',
      x: 20 * TILE_SIZE,
      y: 60 * TILE_SIZE,
      w: 6 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor: '#b45309',
      wallColor: '#fef3c7',
      accentColor: '#d97706',
      floors: 1,
      doorX: 23 * TILE_SIZE,
      doorY: 59.6 * TILE_SIZE,
      interaction: 'NONE',
    },
    {
      id: 'b_rumah_bandar_2',
      name: 'Permukiman Enggal B',
      district: 'BANDAR_LAMPUNG',
      kind: 'HOUSE',
      x: 28 * TILE_SIZE,
      y: 60 * TILE_SIZE,
      w: 6 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor: '#9f1239',
      wallColor: '#f1f5f9',
      accentColor: '#fb7185',
      floors: 1,
      doorX: 31 * TILE_SIZE,
      doorY: 59.6 * TILE_SIZE,
      interaction: 'NONE',
    },

    // --- KOTA METRO ---
    {
      id: 'b_pasar_metro',
      name: 'Pasar Tradisional Kopindo Metro',
      district: 'METRO',
      kind: 'MARKET',
      x: 125 * TILE_SIZE,
      y: 14 * TILE_SIZE,
      w: 14 * TILE_SIZE,
      h: 8 * TILE_SIZE,
      roofColor: '#047857',
      wallColor: '#fef9c3',
      accentColor: '#f59e0b',
      floors: 2,
      doorX: 132 * TILE_SIZE,
      doorY: 22.4 * TILE_SIZE,
      interaction: 'WARUNG',
      hasNeonSign: true,
    },
    {
      id: 'b_ruko_metro',
      name: 'Komplek Ruko Metro Pusat',
      district: 'METRO',
      kind: 'RUKO',
      x: 151 * TILE_SIZE,
      y: 16 * TILE_SIZE,
      w: 12 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#1d4ed8',
      wallColor: '#f8fafc',
      accentColor: '#60a5fa',
      floors: 3,
      doorX: 157 * TILE_SIZE,
      doorY: 22.4 * TILE_SIZE,
      interaction: 'CLOTHING_SHOP',
    },
    {
      id: 'b_minimarket_metro',
      name: 'Minimarket 24 Jam Metro',
      district: 'METRO',
      kind: 'MINIMARKET',
      x: 165 * TILE_SIZE,
      y: 16 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#0284c7',
      wallColor: '#f8fafc',
      accentColor: '#ef4444',
      floors: 1,
      doorX: 169 * TILE_SIZE,
      doorY: 22.4 * TILE_SIZE,
      interaction: 'ENTER_INTERIOR',
      interiorType: 'MINIMARKET',
      hasNeonSign: true,
    },
    {
      id: 'b_sekolah_metro',
      name: 'SMAN 1 Kota Metro',
      district: 'METRO',
      kind: 'SCHOOL',
      x: 164 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 10 * TILE_SIZE,
      h: 8 * TILE_SIZE,
      roofColor: '#b91c1c',
      wallColor: '#f1f5f9',
      accentColor: '#38bdf8',
      floors: 2,
      doorX: 169 * TILE_SIZE,
      doorY: 36.4 * TILE_SIZE,
      interaction: 'NONE',
    },
    {
      id: 'b_warung_metro',
      name: 'Warung Seruit Bu Ani',
      district: 'METRO',
      kind: 'WARUNG',
      x: 125 * TILE_SIZE,
      y: 28 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#c2410c',
      wallColor: '#ffedd5',
      accentColor: '#f97316',
      floors: 1,
      doorX: 129 * TILE_SIZE,
      doorY: 34.4 * TILE_SIZE,
      interaction: 'WARUNG',
    },
    {
      id: 'b_terminal_metro',
      name: 'Terminal Bus Kota Metro',
      district: 'METRO',
      kind: 'TERMINAL',
      x: 166 * TILE_SIZE,
      y: 44 * TILE_SIZE,
      w: 12 * TILE_SIZE,
      h: 9 * TILE_SIZE,
      roofColor: '#0f766e',
      wallColor: '#cbd5e1',
      accentColor: '#2dd4bf',
      floors: 2,
      doorX: 172 * TILE_SIZE,
      doorY: 53.4 * TILE_SIZE,
      interaction: 'MISSION_BOARD',
      hasNeonSign: true,
    },
    {
      id: 'b_bengkel_metro',
      name: 'Bengkel Metro Motor',
      district: 'METRO',
      kind: 'WORKSHOP',
      x: 141 * TILE_SIZE,
      y: 59 * TILE_SIZE,
      w: 9 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#7c2d12',
      wallColor: '#e2e8f0',
      accentColor: '#fb923c',
      floors: 1,
      doorX: 145.5 * TILE_SIZE,
      doorY: 58.6 * TILE_SIZE,
      interaction: 'WORKSHOP',
    },
    {
      id: 'b_spbu_metro',
      name: 'SPBU Metro Timur',
      district: 'METRO',
      kind: 'SPBU',
      x: 181 * TILE_SIZE,
      y: 16 * TILE_SIZE,
      w: 7 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#dc2626',
      wallColor: '#f8fafc',
      accentColor: '#ef4444',
      floors: 1,
      doorX: 184.5 * TILE_SIZE,
      doorY: 22.4 * TILE_SIZE,
      interaction: 'SPBU',
    },

    // --- PEDESAAN LAMPUNG ---
    {
      id: 'b_warung_kopi_desa',
      name: 'Kedai Kopi Robusta Way',
      district: 'PEDESAAN_LAMPUNG',
      kind: 'WARUNG',
      x: 49 * TILE_SIZE,
      y: 95 * TILE_SIZE,
      w: 7 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor: '#78350f',
      wallColor: '#fde68a',
      accentColor: '#b45309',
      floors: 1,
      doorX: 52.5 * TILE_SIZE,
      doorY: 100.4 * TILE_SIZE,
      interaction: 'WARUNG',
    },
    {
      id: 'b_lumbung_desa',
      name: 'Lumbung & Koperasi Tani',
      district: 'PEDESAAN_LAMPUNG',
      kind: 'FARM_HOUSE',
      x: 75 * TILE_SIZE,
      y: 117 * TILE_SIZE,
      w: 9 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#65a30d',
      wallColor: '#fef3c7',
      accentColor: '#84cc16',
      floors: 1,
      doorX: 79.5 * TILE_SIZE,
      doorY: 124.4 * TILE_SIZE,
      interaction: 'MISSION_BOARD',
    },
    {
      id: 'b_rumah_desa_1',
      name: 'Rumah Warga Pedesaan',
      district: 'PEDESAAN_LAMPUNG',
      kind: 'FARM_HOUSE',
      x: 24 * TILE_SIZE,
      y: 94 * TILE_SIZE,
      w: 6 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor: '#92400e',
      wallColor: '#fde68a',
      accentColor: '#d97706',
      floors: 1,
      doorX: 27 * TILE_SIZE,
      doorY: 99.4 * TILE_SIZE,
      interaction: 'NONE',
    },

    // --- PESISIR LAMPUNG ---
    {
      id: 'b_gudang_pelabuhan',
      name: 'Gudang Pelabuhan Panjang',
      district: 'PESISIR_LAMPUNG',
      kind: 'PORT_WAREHOUSE',
      x: 165 * TILE_SIZE,
      y: 95 * TILE_SIZE,
      w: 11 * TILE_SIZE,
      h: 7 * TILE_SIZE,
      roofColor: '#1e3a8a',
      wallColor: '#cbd5e1',
      accentColor: '#38bdf8',
      floors: 2,
      doorX: 170.5 * TILE_SIZE,
      doorY: 102.4 * TILE_SIZE,
      interaction: 'MISSION_BOARD',
      hasNeonSign: true,
    },
    {
      id: 'b_dealer_pesisir',
      name: 'Dealer Bahari Motors',
      district: 'PESISIR_LAMPUNG',
      kind: 'DEALER',
      x: 141 * TILE_SIZE,
      y: 95 * TILE_SIZE,
      w: 9 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#0e7490',
      wallColor: '#f1f5f9',
      accentColor: '#22d3ee',
      floors: 2,
      doorX: 145.5 * TILE_SIZE,
      doorY: 101.4 * TILE_SIZE,
      interaction: 'DEALER',
      hasNeonSign: true,
    },
    {
      id: 'b_kampung_nelayan',
      name: 'Kampung Nelayan Teluk',
      district: 'PESISIR_LAMPUNG',
      kind: 'FISHER_HOUSE',
      x: 141 * TILE_SIZE,
      y: 116 * TILE_SIZE,
      w: 8 * TILE_SIZE,
      h: 6 * TILE_SIZE,
      roofColor: '#0369a1',
      wallColor: '#fef9c3',
      accentColor: '#38bdf8',
      floors: 1,
      doorX: 145 * TILE_SIZE,
      doorY: 122.4 * TILE_SIZE,
      interaction: 'WARUNG',
    },
    {
      id: 'b_gazebo_pantai',
      name: 'Pondok Wisata Pantai Mutun',
      district: 'PESISIR_LAMPUNG',
      kind: 'GAZEBO',
      x: 185 * TILE_SIZE,
      y: 121 * TILE_SIZE,
      w: 7 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor: '#d97706',
      wallColor: '#fef3c7',
      accentColor: '#06b6d4',
      floors: 1,
      doorX: 188.5 * TILE_SIZE,
      doorY: 126.4 * TILE_SIZE,
      interaction: 'WARUNG',
    },
  ];

  // Add Purchasable Houses from HOUSE_CATALOG as real buildings
  for (const h of HOUSE_CATALOG) {
    const bx = Math.round(h.x / TILE_SIZE - 3) * TILE_SIZE;
    const by = Math.round(h.y / TILE_SIZE - 5) * TILE_SIZE;
    buildings.push({
      id: `b_${h.id}`,
      name: h.name,
      district: h.district,
      kind: 'HOUSE',
      x: bx,
      y: by,
      w: 6 * TILE_SIZE,
      h: 5 * TILE_SIZE,
      roofColor:
        h.district === 'PESISIR_LAMPUNG'
          ? '#0284c7'
          : h.district === 'PEDESAAN_LAMPUNG'
          ? '#78350f'
          : '#0f766e',
      wallColor: '#fafaf9',
      accentColor: '#f59e0b',
      floors: h.district === 'PESISIR_LAMPUNG' ? 2 : 1,
      doorX: h.x,
      doorY: by + 5.4 * TILE_SIZE,
      interaction: 'HOUSE_BUY',
      houseId: h.id,
      hasNeonSign: false,
    });
  }

  // 5. Trees & Tropical Foliage
  const trees: TreeProp[] = [];
  let treeSeed = 1337;
  const rand = () => {
    treeSeed = (treeSeed * 16807) % 2147483647;
    return (treeSeed - 1) / 2147483646;
  };

  for (let i = 0; i < 480; i++) {
    const c = Math.floor(rand() * (WORLD_COLS - 4)) + 2;
    const r = Math.floor(rand() * (WORLD_ROWS - 4)) + 2;
    const tile = getTile(tiles, c, r);
    if (tile !== 'GRASS' && tile !== 'SAND' && tile !== 'PLANTATION' && tile !== 'HILL') {
      continue;
    }
    const tx = c * TILE_SIZE + 16;
    const ty = r * TILE_SIZE + 16;
    // Keep clear of buildings
    const overlapsBuilding = buildings.some(
      (b) => tx > b.x - 42 && tx < b.x + b.w + 42 && ty > b.y - 42 && ty < b.y + b.h + 48
    );
    if (overlapsBuilding) continue;

    const district = getDistrictAt(tx, ty);
    let kind: TreeProp['kind'] = 'BANYAN';
    if (tile === 'SAND' || district === 'PESISIR_LAMPUNG') {
      kind = rand() > 0.25 ? 'PALM' : 'BANANA';
    } else if (tile === 'PLANTATION') {
      kind = rand() > 0.4 ? 'COFFEE' : 'BANANA';
    } else if (tile === 'HILL') {
      kind = 'PINE';
    } else if (district === 'BANDAR_LAMPUNG' || district === 'METRO') {
      kind = rand() > 0.45 ? 'PALM' : 'BANYAN';
    }

    trees.push({
      id: `tree_${i}`,
      x: tx,
      y: ty,
      kind,
      scale: 0.85 + rand() * 0.45,
      phase: rand() * Math.PI * 2,
    });
  }

  // 6. Street Lamps along Asphalt Roads
  const lamps: StreetLamp[] = [];
  for (let c = 14; c < 196; c += 8) {
    for (const r of [22, 54, 76]) {
      const t = getTile(tiles, c, r);
      if (t === 'SIDEWALK') {
        lamps.push({
          x: c * TILE_SIZE + 16,
          y: r * TILE_SIZE + 12,
          district: getDistrictAt(c * TILE_SIZE, r * TILE_SIZE),
        });
      }
    }
  }
  for (let r = 14; r < 130; r += 9) {
    for (const c of [42, 80, 134, 174]) {
      const t = getTile(tiles, c, r);
      if (t === 'SIDEWALK') {
        lamps.push({
          x: c * TILE_SIZE + 12,
          y: r * TILE_SIZE + 16,
          district: getDistrictAt(c * TILE_SIZE, r * TILE_SIZE),
        });
      }
    }
  }

  // 7. Traffic Lights at Major Urban Intersections
  const trafficLights: TrafficLight[] = intersections.map((inter, idx) => ({
    id: `tl_${idx}`,
    x: inter.c * TILE_SIZE + 16,
    y: inter.r * TILE_SIZE + 16,
    axis: idx % 2 === 0 ? 'NS' : 'EW',
    state: idx % 2 === 0 ? 'GREEN' : 'RED',
    timer: (idx * 2.5) % 8,
  }));

  // 8. Road & Sidewalk Spawn Nodes
  const roadNodes: { x: number; y: number }[] = [];
  const sidewalkNodes: { x: number; y: number; district: DistrictId }[] = [];
  for (let r = 12; r < WORLD_ROWS - 12; r += 6) {
    for (let c = 12; c < WORLD_COLS - 12; c += 6) {
      const tile = getTile(tiles, c, r);
      const wx = c * TILE_SIZE + 16;
      const wy = r * TILE_SIZE + 16;
      if (tile === 'ASPHALT' || tile === 'DIRT_ROAD') {
        roadNodes.push({ x: wx, y: wy });
      } else if (tile === 'SIDEWALK' || tile === 'PLAZA') {
        const insideBuilding = buildings.some(
          (b) => wx >= b.x - 8 && wx <= b.x + b.w + 8 && wy >= b.y - 8 && wy <= b.y + b.h + 8
        );
        if (!insideBuilding) {
          sidewalkNodes.push({ x: wx, y: wy, district: getDistrictAt(wx, wy) });
        }
      }
    }
  }

  // 9. Initial Vehicles (Starter vehicles + Parked city vehicles + Traffic + Police)
  const makeVehicle = (
    uid: string,
    specId: string,
    x: number,
    y: number,
    angle: number,
    opts: Partial<WorldVehicle> = {}
  ): WorldVehicle => {
    const spec = VEHICLE_CATALOG.find((v) => v.id === specId) || VEHICLE_CATALOG[0];
    return {
      uid,
      specId: spec.id,
      vehicleClass: spec.vehicleClass,
      name: spec.name,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      width: spec.width,
      height: spec.height,
      color: opts.color || spec.defaultColor,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      fuel: opts.fuel ?? 100,
      maxFuel: spec.maxFuel || 100,
      suspensionOffset: 0,
      radioStation: 'OFF',
      isPlayerOwned: false,
      isTraffic: false,
      isPolice: spec.vehicleClass === 'POLISI',
      isLocked: false,
      sirenOn: false,
      lightsOn: false,
      braking: false,
      upgrades: {
        engineLevel: 0,
        handlingLevel: 0,
        brakesLevel: 0,
        suspensionLevel: 0,
        armorLevel: 0,
        turbo: false,
        nitro: false,
        underglowColor: null,
      },
      aiDirX: Math.cos(angle),
      aiDirY: Math.sin(angle),
      aiSpeedLimit: spec.maxSpeed * 0.45,
      aiPersonality: 'CALM',
      aiWaitTimer: 0,
      smokeTimer: 0,
      ...opts,
    };
  };

  const initialVehicles: WorldVehicle[] = [
    // Player starter motorbike & family car near Tugu Siger Bandar Lampung
    makeVehicle('starter_motor', 'motor_bebek', 1290, 820, 0, {
      isPlayerOwned: true,
      color: '#dc2626',
    }),
    makeVehicle('parked_sedan_1', 'sedan_kota', 1530, 680, Math.PI / 2, {
      color: '#334155',
    }),
    makeVehicle('parked_mpv_1', 'mpv_keluarga', 2380, 1270, 0, {
      color: '#cbd5e1',
    }),
    makeVehicle('parked_pikap_rural', 'pikap_bak', 1420, 3260, 0, {
      color: '#2563eb',
    }),
    makeVehicle('parked_kurir_metro', 'van_kurir', 4380, 790, 0, {
      color: '#f97316',
    }),
    makeVehicle('parked_sport_pesisir', 'sport_krakatau', 5580, 4050, Math.PI, {
      color: '#e11d48',
    }),
    makeVehicle('parked_truk_port', 'truk_kargo', 5340, 3300, Math.PI / 2, {
      color: '#eab308',
    }),
    makeVehicle('parked_police_hq', 'patroli_polisi', 1800, 1690, 0, {
      isPolice: true,
    }),
  ];

  // Add living AI traffic vehicles on main roads
  const trafficSpecs = [
    'mpv_keluarga',
    'sedan_kota',
    'motor_bebek',
    'pikap_bak',
    'van_kurir',
    'truk_kargo',
    'motor_sport',
  ];
  const trafficColors = ['#cbd5e1', '#dc2626', '#2563eb', '#eab308', '#16a34a', '#475569', '#f97316'];
  const trafficPlacements: { x: number; y: number; angle: number; police?: boolean }[] = [
    { x: 960, y: 768, angle: 0 },
    { x: 2048, y: 768, angle: Math.PI },
    { x: 3200, y: 768, angle: 0 },
    { x: 4608, y: 768, angle: Math.PI },
    { x: 5440, y: 768, angle: 0 },
    { x: 1408, y: 1280, angle: Math.PI / 2 },
    { x: 1408, y: 2100, angle: -Math.PI / 2 },
    { x: 2624, y: 1120, angle: Math.PI / 2 },
    { x: 2624, y: 2300, angle: -Math.PI / 2 },
    { x: 1600, y: 1792, angle: 0 },
    { x: 2800, y: 1792, angle: Math.PI },
    { x: 4800, y: 1792, angle: 0 },
    { x: 4352, y: 1400, angle: Math.PI / 2 },
    { x: 5632, y: 1300, angle: -Math.PI / 2 },
    { x: 5632, y: 3100, angle: Math.PI / 2 },
    { x: 4352, y: 3100, angle: -Math.PI / 2 },
    { x: 2100, y: 2496, angle: 0 },
    { x: 3800, y: 2496, angle: Math.PI },
    { x: 4900, y: 2496, angle: 0 },
    { x: 2200, y: 1792, angle: 0, police: true },
    { x: 4700, y: 768, angle: Math.PI, police: true },
    { x: 5632, y: 2800, angle: Math.PI / 2, police: true },
  ];

  trafficPlacements.forEach((tp, idx) => {
    const specId = tp.police
      ? 'patroli_polisi'
      : trafficSpecs[idx % trafficSpecs.length];
    const personalities: ('CALM' | 'FAST' | 'HEAVY')[] = ['CALM', 'FAST', 'HEAVY'];
    initialVehicles.push(
      makeVehicle(`traffic_${idx}`, specId, tp.x, tp.y, tp.angle, {
        isTraffic: true,
        isPolice: !!tp.police,
        color: tp.police ? '#f8fafc' : trafficColors[idx % trafficColors.length],
        aiDirX: Math.cos(tp.angle),
        aiDirY: Math.sin(tp.angle),
        aiPersonality: personalities[idx % personalities.length],
      })
    );
  });

  // 10. Living NPCs across the 4 districts
  const initialNPCs: NPCEntity[] = [];
  const npcNames = [
    'Budi',
    'Sari',
    'Andi',
    'Dewi',
    'Rizky',
    'Fitri',
    'Hendra',
    'Maya',
    'Agus',
    'Wulan',
    'Bagas',
    'Lestari',
  ];
  const shirtPalette = ['#38bdf8', '#f59e0b', '#10b981', '#ec4899', '#e2e8f0', '#fb7185', '#a78bfa'];

  for (let i = 0; i < 65; i++) {
    const node = sidewalkNodes[(i * 7) % Math.max(1, sidewalkNodes.length)] || {
      x: 1350,
      y: 860,
      district: 'BANDAR_LAMPUNG' as DistrictId,
    };
    const isPolice = i % 13 === 0;
    const role: NPCEntity['role'] = isPolice
      ? 'POLICE'
      : node.district === 'PEDESAAN_LAMPUNG'
      ? 'FARMER'
      : node.district === 'PESISIR_LAMPUNG'
      ? 'FISHER'
      : i % 4 === 0
      ? 'VENDOR'
      : 'CITIZEN';

    initialNPCs.push({
      id: `npc_${i}`,
      name: isPolice ? `Petugas ${npcNames[i % npcNames.length]}` : npcNames[i % npcNames.length],
      x: node.x + ((i % 3) - 1) * 14,
      y: node.y + (((i + 1) % 3) - 1) * 14,
      vx: 0,
      vy: 0,
      angle: (i * 0.9) % (Math.PI * 2),
      walkPhase: i * 0.5,
      shirtColor: isPolice ? '#1e3a8a' : shirtPalette[i % shirtPalette.length],
      pantsColor: isPolice ? '#0f172a' : '#1e293b',
      hairColor: i % 5 === 0 ? '#78350f' : '#09090b',
      role,
      district: node.district,
      state: 'WALK',
      targetX: node.x,
      targetY: node.y,
      stateTimer: 2 + (i % 5),
      speechText: null,
      speechTimer: 0,
      hp: 100,
    });
  }

  // 11. World Pickups (Cash bundles, Coffee, Medkits)
  const pickups: WorldPickup[] = [
    { id: 'pk_1', x: 1480, y: 760, kind: 'CASH', amount: 45000, label: 'Rp 45.000', collected: false, respawnTimer: 0 },
    { id: 'pk_2', x: 2420, y: 1680, kind: 'COFFEE', amount: 1, label: 'Kopi Lampung', collected: false, respawnTimer: 0 },
    { id: 'pk_3', x: 4320, y: 780, kind: 'CASH', amount: 60000, label: 'Rp 60.000', collected: false, respawnTimer: 0 },
    { id: 'pk_4', x: 5056, y: 1248, kind: 'MEDKIT', amount: 1, label: 'Kotak P3K', collected: false, respawnTimer: 0 },
    { id: 'pk_5', x: 1408, y: 3420, kind: 'COFFEE', amount: 1, label: 'Kopi Robusta', collected: false, respawnTimer: 0 },
    { id: 'pk_6', x: 2560, y: 3980, kind: 'CASH', amount: 75000, label: 'Rp 75.000', collected: false, respawnTimer: 0 },
    { id: 'pk_7', x: 5280, y: 4224, kind: 'CASH', amount: 95000, label: 'Rp 95.000', collected: false, respawnTimer: 0 },
    { id: 'pk_8', x: 6060, y: 4080, kind: 'MEDKIT', amount: 1, label: 'Kotak P3K', collected: false, respawnTimer: 0 },
  ];

  return {
    tiles,
    buildings,
    trees,
    lamps,
    trafficLights,
    initialVehicles,
    initialNPCs,
    pickups,
    roadNodes,
    sidewalkNodes,
  };
}
