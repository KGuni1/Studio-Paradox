import type {
  BiomeId,
  BiomeTheme,
  CraterSkinId,
  CraterSkinSpec,
  PropCategory,
  PropSpawn,
  PropSpec,
  StageConfig,
  StageQuota,
} from './types';

export const BIOME_THEMES: Record<BiomeId, BiomeTheme> = {
  harbor: {
    id: 'harbor',
    name: 'Mediterranean Harbor',
    tagline: 'Sunlit limestone plazas & turquoise coves',
    badgeHex: '#0EA5E9',
    skyTopHex: '#2F79BE',
    skyMidHex: '#7DBCE3',
    skyHorizonHex: '#DDECF5',
    fogHex: '#D5E7F2',
    sunColorHex: '#FFF4DC',
    sunIntensity: 2.35,
    hemiSkyHex: '#A7D8F5',
    hemiGroundHex: '#B69E81',
    hemiIntensity: 1.05,
    waterHex: '#1888A8',
    waterFoamHex: '#DDF6FA',
    groundBaseHex: '#DDD2BE',
    groundTileHex: '#EFE8D8',
    parkGrassHex: '#5F9A4E',
    seawallHex: '#B5A892',
    roadTintHex: '#5E6873',
  },
  alpine: {
    id: 'alpine',
    name: 'Alpine Village',
    tagline: 'Snow-dusted stone chalets & glacial fjords',
    badgeHex: '#38BDF8',
    skyTopHex: '#2C5C94',
    skyMidHex: '#84B4DC',
    skyHorizonHex: '#E5EEF5',
    fogHex: '#DCE8F2',
    sunColorHex: '#F4F8FF',
    sunIntensity: 2.25,
    hemiSkyHex: '#CBE3FA',
    hemiGroundHex: '#8E9EAD',
    hemiIntensity: 1.12,
    waterHex: '#1B688C',
    waterFoamHex: '#EBF7FF',
    groundBaseHex: '#CBD4DC',
    groundTileHex: '#DFE6EC',
    parkGrassHex: '#4E8058',
    seawallHex: '#8C97A3',
    roadTintHex: '#535D68',
  },
  desert: {
    id: 'desert',
    name: 'Golden Oasis',
    tagline: 'Warm sandstone bazaars & swaying palms',
    badgeHex: '#F59E0B',
    skyTopHex: '#2C6CA6',
    skyMidHex: '#92B8CF',
    skyHorizonHex: '#F7D7B2',
    fogHex: '#EED2B2',
    sunColorHex: '#FFE7BF',
    sunIntensity: 2.5,
    hemiSkyHex: '#F9DCBA',
    hemiGroundHex: '#B98C5E',
    hemiIntensity: 1.02,
    waterHex: '#157A8C',
    waterFoamHex: '#E6F5F0',
    groundBaseHex: '#D6B88C',
    groundTileHex: '#E8CEA5',
    parkGrassHex: '#6E9448',
    seawallHex: '#B59268',
    roadTintHex: '#6A625B',
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura Twilight',
    tagline: 'Blossom avenues & warm lantern dusk',
    badgeHex: '#F472B6',
    skyTopHex: '#28366B',
    skyMidHex: '#7A5B94',
    skyHorizonHex: '#F2B2A2',
    fogHex: '#C99AA4',
    sunColorHex: '#FFD1B3',
    sunIntensity: 2.05,
    hemiSkyHex: '#D7A5BF',
    hemiGroundHex: '#594E66',
    hemiIntensity: 0.96,
    waterHex: '#1F4970',
    waterFoamHex: '#F7D9D4',
    groundBaseHex: '#BFB7BE',
    groundTileHex: '#D5CDD2',
    parkGrassHex: '#4E7D5E',
    seawallHex: '#847B86',
    roadTintHex: '#494E5C',
    isTwilight: true,
  },
};

export const BIOME_ORDER: BiomeId[] = ['harbor', 'alpine', 'desert', 'sakura'];

export const CRATER_SKINS: Record<CraterSkinId, CraterSkinSpec> = {
  solar: {
    id: 'solar',
    name: 'Solar Gold',
    cost: 0,
    rimHex: '#F59E0B',
    emissiveHex: '#92400E',
    chevronPrimary: '#F59E0B',
    chevronHighlight: '#FEF3C7',
    auraHex: '#FBBF24',
    description: 'Warm solar accretion corona',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cyber Cobalt',
    cost: 180,
    rimHex: '#38BDF8',
    emissiveHex: '#075985',
    chevronPrimary: '#0EA5E9',
    chevronHighlight: '#E0F2FE',
    auraHex: '#38BDF8',
    description: 'High-voltage azure lensing ring',
  },
  magma: {
    id: 'magma',
    name: 'Magma Core',
    cost: 320,
    rimHex: '#F97316',
    emissiveHex: '#9A3412',
    chevronPrimary: '#EF4444',
    chevronHighlight: '#FED7AA',
    auraHex: '#FB923C',
    description: 'Molten volcanic caldera spiral',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Royal',
    cost: 480,
    rimHex: '#10B981',
    emissiveHex: '#065F46',
    chevronPrimary: '#10B981',
    chevronHighlight: '#D1FAE5',
    auraHex: '#34D399',
    description: 'Radiant jade gravitational rim',
  },
  nebula: {
    id: 'nebula',
    name: 'Nebula Void',
    cost: 720,
    rimHex: '#A855F7',
    emissiveHex: '#581C87',
    chevronPrimary: '#9333EA',
    chevronHighlight: '#F3E8FF',
    auraHex: '#C084FC',
    description: 'Deep cosmic violet singularity',
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura Plasma',
    cost: 980,
    rimHex: '#F472B6',
    emissiveHex: '#9D174D',
    chevronPrimary: '#EC4899',
    chevronHighlight: '#FCE7F3',
    auraHex: '#F9A8D4',
    description: 'Blossom-pink twilight event horizon',
  },
};

export const CRATER_SKIN_LIST: CraterSkinSpec[] = [
  CRATER_SKINS.solar,
  CRATER_SKINS.cobalt,
  CRATER_SKINS.magma,
  CRATER_SKINS.emerald,
  CRATER_SKINS.nebula,
  CRATER_SKINS.sakura,
];

export const PROP_SPECS: Record<PropCategory, PropSpec> = {
  crate: {
    category: 'crate',
    label: 'Crates',
    minRadius: 1.05,
    visualHeight: 1.1,
    solidRadius: 0.55,
    mass: 1.1,
    score: 25,
    coins: 2,
    accentHex: '#D97706',
  },
  cone: {
    category: 'cone',
    label: 'Cones',
    minRadius: 0.95,
    visualHeight: 0.95,
    solidRadius: 0.42,
    mass: 0.85,
    score: 20,
    coins: 2,
    accentHex: '#F97316',
  },
  lamp: {
    category: 'lamp',
    label: 'Lamps',
    minRadius: 1.35,
    visualHeight: 3.1,
    solidRadius: 0.42,
    mass: 1.8,
    score: 40,
    coins: 3,
    accentHex: '#FBBF24',
  },
  umbrella: {
    category: 'umbrella',
    label: 'Umbrellas',
    minRadius: 1.65,
    visualHeight: 2.35,
    solidRadius: 1.0,
    mass: 2.6,
    score: 65,
    coins: 5,
    accentHex: '#F43F5E',
  },
  scooter: {
    category: 'scooter',
    label: 'Scooters',
    minRadius: 1.7,
    visualHeight: 1.35,
    solidRadius: 0.85,
    mass: 2.8,
    score: 75,
    coins: 6,
    accentHex: '#06B6D4',
  },
  tree: {
    category: 'tree',
    label: 'Trees',
    minRadius: 2.05,
    visualHeight: 4.5,
    solidRadius: 1.15,
    mass: 4.5,
    score: 110,
    coins: 9,
    accentHex: '#10B981',
  },
  car: {
    category: 'car',
    label: 'Sedans',
    minRadius: 2.45,
    visualHeight: 1.55,
    solidRadius: 1.45,
    mass: 7.5,
    score: 175,
    coins: 14,
    accentHex: '#3B82F6',
  },
  kiosk: {
    category: 'kiosk',
    label: 'Stalls',
    minRadius: 2.6,
    visualHeight: 3.05,
    solidRadius: 1.55,
    mass: 8.5,
    score: 210,
    coins: 17,
    accentHex: '#EC4899',
  },
  van: {
    category: 'van',
    label: 'Vans',
    minRadius: 2.95,
    visualHeight: 2.35,
    solidRadius: 1.75,
    mass: 11.0,
    score: 260,
    coins: 22,
    accentHex: '#F59E0B',
  },
  house: {
    category: 'house',
    label: 'Villas',
    minRadius: 3.75,
    visualHeight: 5.8,
    solidRadius: 2.35,
    mass: 20.0,
    score: 480,
    coins: 38,
    accentHex: '#EF4444',
  },
  landmark: {
    category: 'landmark',
    label: 'Spires',
    minRadius: 4.75,
    visualHeight: 12.2,
    solidRadius: 2.85,
    mass: 36.0,
    score: 950,
    coins: 75,
    accentHex: '#FACC15',
  },
};

function q(category: PropCategory, target: number): StageQuota {
  const spec = PROP_SPECS[category];
  return {
    category,
    label: spec.label,
    target,
    accentHex: spec.accentHex,
  };
}

export const STAGES: StageConfig[] = [
  // ── BIOME 1: MEDITERRANEAN HARBOR (Stages 1–5) ─────────────────────────────
  {
    id: 0,
    biome: 'harbor',
    name: 'Harbor Market',
    subtitle: 'Sunlit Marina Promenade',
    baseTimeSec: 65,
    arenaRadius: 36,
    completionBonusCoins: 120,
    hasRival: false,
    rivalStartRadius: 1.5,
    bombCount: 2,
    quotas: [q('crate', 14), q('umbrella', 8), q('car', 5)],
  },
  {
    id: 1,
    biome: 'harbor',
    name: 'Marina Boardwalk',
    subtitle: 'Breezy Pier & Cafe Row',
    baseTimeSec: 68,
    arenaRadius: 37,
    completionBonusCoins: 150,
    hasRival: false,
    rivalStartRadius: 1.55,
    bombCount: 3,
    quotas: [q('cone', 16), q('scooter', 8), q('car', 7)],
  },
  {
    id: 2,
    biome: 'harbor',
    name: 'Terracotta Quay',
    subtitle: 'First Rival Vortex Duel',
    baseTimeSec: 72,
    arenaRadius: 39,
    completionBonusCoins: 190,
    hasRival: true,
    rivalStartRadius: 1.55,
    bombCount: 4,
    quotas: [q('crate', 16), q('kiosk', 6), q('van', 5)],
  },
  {
    id: 3,
    biome: 'harbor',
    name: 'Riviera Gardens',
    subtitle: 'Coastal Villas & Cypress Lanes',
    baseTimeSec: 76,
    arenaRadius: 40,
    completionBonusCoins: 230,
    hasRival: true,
    rivalStartRadius: 1.65,
    bombCount: 4,
    quotas: [q('tree', 10), q('car', 8), q('house', 4)],
  },
  {
    id: 4,
    biome: 'harbor',
    name: 'Bell Tower Crown',
    subtitle: 'Harbor Citadel Finale',
    baseTimeSec: 82,
    arenaRadius: 42,
    completionBonusCoins: 290,
    hasRival: true,
    rivalStartRadius: 1.75,
    bombCount: 5,
    quotas: [q('van', 6), q('house', 5), q('landmark', 2)],
  },

  // ── BIOME 2: ALPINE VILLAGE (Stages 6–10) ──────────────────────────────────
  {
    id: 5,
    biome: 'alpine',
    name: 'Pinewood Square',
    subtitle: 'Crisp Snow-Dusted Cobbles',
    baseTimeSec: 72,
    arenaRadius: 39,
    completionBonusCoins: 240,
    hasRival: false,
    rivalStartRadius: 1.6,
    bombCount: 4,
    quotas: [q('crate', 16), q('tree', 10), q('car', 6)],
  },
  {
    id: 6,
    biome: 'alpine',
    name: 'Glacier Avenue',
    subtitle: 'Frosted Streetlamps & Traffic',
    baseTimeSec: 75,
    arenaRadius: 40,
    completionBonusCoins: 270,
    hasRival: true,
    rivalStartRadius: 1.7,
    bombCount: 4,
    quotas: [q('lamp', 12), q('scooter', 9), q('van', 6)],
  },
  {
    id: 7,
    biome: 'alpine',
    name: 'Timber Market',
    subtitle: 'Mountain Chalet Bazaar',
    baseTimeSec: 78,
    arenaRadius: 41,
    completionBonusCoins: 310,
    hasRival: true,
    rivalStartRadius: 1.75,
    bombCount: 5,
    quotas: [q('tree', 12), q('kiosk', 7), q('house', 5)],
  },
  {
    id: 8,
    biome: 'alpine',
    name: 'Snowcrest Crossing',
    subtitle: 'Busy Fjord Crossroads',
    baseTimeSec: 82,
    arenaRadius: 42,
    completionBonusCoins: 350,
    hasRival: true,
    rivalStartRadius: 1.85,
    bombCount: 5,
    quotas: [q('car', 9), q('van', 7), q('house', 6)],
  },
  {
    id: 9,
    biome: 'alpine',
    name: 'Summit Citadel',
    subtitle: 'Alpine Peak Spire Siege',
    baseTimeSec: 86,
    arenaRadius: 44,
    completionBonusCoins: 420,
    hasRival: true,
    rivalStartRadius: 1.9,
    bombCount: 6,
    quotas: [q('kiosk', 7), q('house', 7), q('landmark', 2)],
  },

  // ── BIOME 3: GOLDEN OASIS (Stages 11–15) ───────────────────────────────────
  {
    id: 10,
    biome: 'desert',
    name: 'Dune Bazaar',
    subtitle: 'Warm Sandstone Canopy Plaza',
    baseTimeSec: 74,
    arenaRadius: 40,
    completionBonusCoins: 320,
    hasRival: false,
    rivalStartRadius: 1.7,
    bombCount: 4,
    quotas: [q('crate', 18), q('umbrella', 10), q('kiosk', 6)],
  },
  {
    id: 11,
    biome: 'desert',
    name: 'Palm Courtyard',
    subtitle: 'Date Palms & Spice Couriers',
    baseTimeSec: 78,
    arenaRadius: 41,
    completionBonusCoins: 360,
    hasRival: true,
    rivalStartRadius: 1.8,
    bombCount: 5,
    quotas: [q('tree', 12), q('scooter', 9), q('car', 8)],
  },
  {
    id: 12,
    biome: 'desert',
    name: 'Sandstone Crossing',
    subtitle: 'Sunbaked Caravan District',
    baseTimeSec: 82,
    arenaRadius: 42,
    completionBonusCoins: 400,
    hasRival: true,
    rivalStartRadius: 1.85,
    bombCount: 5,
    quotas: [q('umbrella', 10), q('van', 7), q('house', 5)],
  },
  {
    id: 13,
    biome: 'desert',
    name: 'Mirage Boulevard',
    subtitle: 'Golden Hour Grand Estate',
    baseTimeSec: 86,
    arenaRadius: 44,
    completionBonusCoins: 450,
    hasRival: true,
    rivalStartRadius: 1.95,
    bombCount: 6,
    quotas: [q('tree', 14), q('car', 10), q('house', 7)],
  },
  {
    id: 14,
    biome: 'desert',
    name: 'Sun Temple Spire',
    subtitle: 'Desert Obelisk Showdown',
    baseTimeSec: 90,
    arenaRadius: 45,
    completionBonusCoins: 520,
    hasRival: true,
    rivalStartRadius: 2.0,
    bombCount: 6,
    quotas: [q('van', 8), q('house', 7), q('landmark', 3)],
  },

  // ── BIOME 4: SAKURA TWILIGHT (Stages 16–20) ────────────────────────────────
  {
    id: 15,
    biome: 'sakura',
    name: 'Blossom Walk',
    subtitle: 'Glowing Lanterns & Cherry Petals',
    baseTimeSec: 78,
    arenaRadius: 42,
    completionBonusCoins: 420,
    hasRival: true,
    rivalStartRadius: 1.85,
    bombCount: 5,
    quotas: [q('lamp', 14), q('tree', 12), q('car', 8)],
  },
  {
    id: 16,
    biome: 'sakura',
    name: 'Lantern Market',
    subtitle: 'Evening Festival Stalls',
    baseTimeSec: 82,
    arenaRadius: 43,
    completionBonusCoins: 470,
    hasRival: true,
    rivalStartRadius: 1.95,
    bombCount: 5,
    quotas: [q('kiosk', 8), q('scooter', 10), q('van', 7)],
  },
  {
    id: 17,
    biome: 'sakura',
    name: 'Crimson Bridge',
    subtitle: 'Twilight Harbor Rush Hour',
    baseTimeSec: 86,
    arenaRadius: 44,
    completionBonusCoins: 520,
    hasRival: true,
    rivalStartRadius: 2.0,
    bombCount: 6,
    quotas: [q('tree', 14), q('van', 8), q('house', 6)],
  },
  {
    id: 18,
    biome: 'sakura',
    name: 'Moonlit Ward',
    subtitle: 'Twin Pagoda Skyline',
    baseTimeSec: 90,
    arenaRadius: 45,
    completionBonusCoins: 580,
    hasRival: true,
    rivalStartRadius: 2.05,
    bombCount: 6,
    quotas: [q('car', 11), q('house', 8), q('landmark', 2)],
  },
  {
    id: 19,
    biome: 'sakura',
    name: 'Imperial Crown',
    subtitle: 'Grand Master Finale',
    baseTimeSec: 95,
    arenaRadius: 46,
    completionBonusCoins: 750,
    hasRival: true,
    rivalStartRadius: 2.15,
    bombCount: 7,
    quotas: [q('van', 8), q('house', 9), q('landmark', 3)],
  },

  // ── STAGE 21: ENDLESS FRENZY (Wave Blitz) ──────────────────────────────────
  {
    id: 20,
    biome: 'harbor',
    name: 'Endless Frenzy',
    subtitle: '90s Regenerating Wave Blitz',
    baseTimeSec: 90,
    arenaRadius: 45,
    completionBonusCoins: 240,
    hasRival: true,
    rivalStartRadius: 1.8,
    bombCount: 5,
    isEndless: true,
    quotas: [q('car', 10), q('house', 8), q('landmark', 3)],
  },
];

export const CAMPAIGN_STAGE_COUNT = 20;
export const ENDLESS_STAGE_INDEX = 20;
export const ENDLESS_UNLOCK_AFTER_STAGE = 2; // Unlocks after clearing Stage 3 (index 2)

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates a deterministic, densely composed miniature city layout for any of the 21 stages.
 * Guarantees an open plaza around spawn (0, 0), generous quota prop surpluses (>= target + 2),
 * and tall landmark silhouettes visible in the opening vista.
 */
export function generateStageLayout(stageIndex: number): {
  props: PropSpawn[];
  bombs: Array<{ id: number; x: number; z: number }>;
} {
  const safeIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
  const stage = STAGES[safeIndex];
  const rng = createSeededRng(42071 + safeIndex * 9973);
  const props: PropSpawn[] = [];
  const bombs: Array<{ id: number; x: number; z: number }> = [];
  let nextId = 1;

  const occupied: Array<{ x: number; z: number; r: number }> = [{ x: 0, z: 0, r: 3.4 }];
  const placedByCat: Record<PropCategory, number> = {
    crate: 0,
    cone: 0,
    umbrella: 0,
    lamp: 0,
    scooter: 0,
    tree: 0,
    car: 0,
    van: 0,
    kiosk: 0,
    house: 0,
    landmark: 0,
  };

  const canPlace = (x: number, z: number, minGap: number): boolean => {
    const distFromCenter = Math.hypot(x, z);
    if (distFromCenter > stage.arenaRadius - 2.4) return false;
    for (let i = 0; i < occupied.length; i++) {
      const o = occupied[i];
      if (Math.hypot(x - o.x, z - o.z) < o.r + minGap) return false;
    }
    return true;
  };

  const addProp = (
    category: PropCategory,
    x: number,
    z: number,
    footprint: number,
    opts?: Partial<PropSpawn>
  ): boolean => {
    if (!canPlace(x, z, footprint)) return false;
    occupied.push({ x, z, r: footprint });
    placedByCat[category] += 1;
    props.push({
      id: nextId++,
      category,
      x,
      z,
      rotationY: opts?.rotationY ?? rng() * Math.PI * 2,
      scale: opts?.scale ?? 0.92 + rng() * 0.16,
      variant: opts?.variant ?? Math.floor(rng() * 4),
      ...opts,
    });
    return true;
  };

  const quotaMap = new Map<PropCategory, number>();
  for (const item of stage.quotas) {
    quotaMap.set(item.category, item.target);
  }
  const requiredMin = (cat: PropCategory, fallback: number, surplus = 3): number => {
    const t = quotaMap.get(cat) ?? 0;
    return Math.max(fallback, t > 0 ? t + surplus : fallback);
  };

  // 1. Place tall signature landmarks framed in the opening vista (-Z) and flanks
  const landmarkTarget = requiredMin('landmark', 2, 2);
  const landmarkRadius = stage.arenaRadius * 0.54;
  const landmarkSlots: Array<[number, number, number]> = [
    [0, -landmarkRadius, 0],
    [landmarkRadius * 0.74, -landmarkRadius * 0.5, Math.PI * 0.25],
    [-landmarkRadius * 0.74, -landmarkRadius * 0.48, -Math.PI * 0.25],
    [0, landmarkRadius * 0.82, Math.PI],
    [landmarkRadius * 0.76, landmarkRadius * 0.54, Math.PI * 0.75],
    [-landmarkRadius * 0.76, landmarkRadius * 0.54, -Math.PI * 0.75],
  ];
  for (let i = 0; i < Math.min(landmarkSlots.length, landmarkTarget); i++) {
    const [lx, lz, rot] = landmarkSlots[i];
    addProp('landmark', lx, lz, 3.85, {
      rotationY: rot,
      scale: i === 0 ? 1.02 : 0.96,
      variant: i % 4,
    });
  }

  // 2. Immediate starter cluster rings around the spawn plaza (radius 5.0m - 12.2m)
  const starterCategories: PropCategory[] = ['cone', 'crate', 'crate', 'cone', 'crate', 'lamp'];
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + rng() * 0.18;
    const dist = 5.0 + (i % 3) * 2.15 + rng() * 0.75;
    const cat = starterCategories[i % starterCategories.length];
    addProp(cat, Math.cos(angle) * dist, Math.sin(angle) * dist, 1.1);
  }

  // 3. Patrolling vehicles driving along the cross avenues (X = ±13, Z = ±13)
  const avenueCoords = [-13, 13];
  for (let a = 0; a < avenueCoords.length; a++) {
    const lane = avenueCoords[a];
    const span = stage.arenaRadius * 0.62;
    addProp(a === 0 ? 'car' : 'van', -span * 0.4, lane, 2.05, {
      rotationY: Math.PI / 2,
      isPatrol: true,
      patrolAxis: 'x',
      patrolMin: -span,
      patrolMax: span,
      patrolSpeed: 4.0 + a * 0.7,
      patrolDir: 1,
    });
    addProp(a === 0 ? 'van' : 'car', lane, span * 0.35, 2.05, {
      rotationY: Math.PI,
      isPatrol: true,
      patrolAxis: 'z',
      patrolMin: -span,
      patrolMax: span,
      patrolSpeed: 4.2 + a * 0.6,
      patrolDir: -1,
    });
  }

  // 4. Structured city block clusters with guaranteed quota surpluses
  const desiredCounts: Array<{
    cat: PropCategory;
    totalNeeded: number;
    minR: number;
    maxR: number;
    gap: number;
  }> = [
    {
      cat: 'house',
      totalNeeded: requiredMin('house', 9, 4),
      minR: 16.5,
      maxR: stage.arenaRadius - 3.8,
      gap: 3.1,
    },
    {
      cat: 'kiosk',
      totalNeeded: requiredMin('kiosk', 8, 4),
      minR: 9.5,
      maxR: stage.arenaRadius - 5.2,
      gap: 2.25,
    },
    {
      cat: 'van',
      totalNeeded: requiredMin('van', 7, 4),
      minR: 11.5,
      maxR: stage.arenaRadius - 4.8,
      gap: 2.15,
    },
    {
      cat: 'car',
      totalNeeded: requiredMin('car', 11, 4),
      minR: 10.0,
      maxR: stage.arenaRadius - 4.5,
      gap: 2.0,
    },
    {
      cat: 'tree',
      totalNeeded: requiredMin('tree', 15, 5),
      minR: 9.8,
      maxR: stage.arenaRadius - 3.4,
      gap: 1.8,
    },
    {
      cat: 'umbrella',
      totalNeeded: requiredMin('umbrella', 12, 4),
      minR: 7.8,
      maxR: stage.arenaRadius - 4.8,
      gap: 1.65,
    },
    {
      cat: 'scooter',
      totalNeeded: requiredMin('scooter', 11, 4),
      minR: 7.2,
      maxR: stage.arenaRadius - 5.5,
      gap: 1.45,
    },
    {
      cat: 'lamp',
      totalNeeded: requiredMin('lamp', 16, 4),
      minR: 6.8,
      maxR: stage.arenaRadius - 3.8,
      gap: 1.3,
    },
    {
      cat: 'crate',
      totalNeeded: requiredMin('crate', 26, 5),
      minR: 5.8,
      maxR: stage.arenaRadius - 3.8,
      gap: 1.12,
    },
    {
      cat: 'cone',
      totalNeeded: requiredMin('cone', 22, 5),
      minR: 5.8,
      maxR: stage.arenaRadius - 3.8,
      gap: 1.05,
    },
  ];

  for (const group of desiredCounts) {
    let attempts = 0;
    const maxAttempts = group.totalNeeded * 32;
    while (placedByCat[group.cat] < group.totalNeeded && attempts < maxAttempts) {
      attempts++;
      const angle = rng() * Math.PI * 2;
      const t = Math.sqrt(rng());
      const dist = group.minR + t * (group.maxR - group.minR);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      // Keep main road corridors mostly clear for larger static props
      if (attempts < maxAttempts * 0.72) {
        if (Math.abs(Math.abs(x) - 13) < 2.1 || Math.abs(Math.abs(z) - 13) < 2.1) {
          if (group.cat !== 'lamp' && group.cat !== 'cone' && group.cat !== 'car' && group.cat !== 'van') {
            continue;
          }
        }
      }
      const gap = attempts > maxAttempts * 0.75 ? group.gap * 0.85 : group.gap;
      addProp(group.cat, x, z, gap);
    }
  }

  // 5. Place hazard fuse-bombs well outside the safe spawn zone (dist >= 15m)
  let bombAttempts = 0;
  while (bombs.length < stage.bombCount && bombAttempts < 140) {
    bombAttempts++;
    const angle = (bombs.length / Math.max(1, stage.bombCount)) * Math.PI * 2 + rng() * 0.7;
    const dist = 16 + rng() * Math.max(6, stage.arenaRadius - 21);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (canPlace(x, z, 2.3)) {
      occupied.push({ x, z, r: 2.3 });
      bombs.push({ id: bombs.length + 1, x, z });
    }
  }

  return { props, bombs };
}
