export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'victory' | 'timeout' | null;

export type BiomeId = 'harbor' | 'alpine' | 'desert' | 'sakura';

export type PropCategory =
  | 'crate'
  | 'cone'
  | 'umbrella'
  | 'lamp'
  | 'scooter'
  | 'tree'
  | 'car'
  | 'van'
  | 'kiosk'
  | 'house'
  | 'landmark';

export type BoosterId = 'magnet' | 'freeze' | 'grow';

export type CraterSkinId =
  | 'solar'
  | 'cobalt'
  | 'magma'
  | 'emerald'
  | 'nebula'
  | 'sakura';

export type QuestId =
  | 'swallow_50'
  | 'swallow_250'
  | 'combo_8'
  | 'clear_3'
  | 'clear_10'
  | 'rival_1';

export interface BiomeTheme {
  id: BiomeId;
  name: string;
  tagline: string;
  badgeHex: string;
  skyTopHex: string;
  skyMidHex: string;
  skyHorizonHex: string;
  fogHex: string;
  sunColorHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  waterHex: string;
  waterFoamHex: string;
  groundBaseHex: string;
  groundTileHex: string;
  parkGrassHex: string;
  seawallHex: string;
  roadTintHex: string;
  isTwilight?: boolean;
}

export interface CraterSkinSpec {
  id: CraterSkinId;
  name: string;
  cost: number;
  rimHex: string;
  emissiveHex: string;
  chevronPrimary: string;
  chevronHighlight: string;
  auraHex: string;
  description: string;
}

export interface QuestDefinition {
  id: QuestId;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  metric: 'totalSwallowed' | 'bestCombo' | 'stagesCleared' | 'rivalsSwallowed';
}

export interface PropSpec {
  category: PropCategory;
  label: string;
  /** Minimum crater radius required to swallow this prop */
  minRadius: number;
  /** Visual height for smooth full-depth sinking into the vortex */
  visualHeight: number;
  /** Solid horizontal collision radius when crater is still too small */
  solidRadius: number;
  /** Mass granted when swallowed */
  mass: number;
  /** Base score value */
  score: number;
  /** Base gold coins granted */
  coins: number;
  /** Visual accent color hex */
  accentHex: string;
}

export interface StageQuota {
  category: PropCategory;
  label: string;
  target: number;
  accentHex: string;
}

export interface StageConfig {
  id: number;
  biome: BiomeId;
  name: string;
  subtitle: string;
  baseTimeSec: number;
  arenaRadius: number;
  completionBonusCoins: number;
  hasRival: boolean;
  rivalStartRadius: number;
  bombCount: number;
  isEndless?: boolean;
  quotas: StageQuota[];
}

export interface PropSpawn {
  id: number;
  category: PropCategory;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
  variant: number;
  isPatrol?: boolean;
  patrolAxis?: 'x' | 'z';
  patrolMin?: number;
  patrolMax?: number;
  patrolSpeed?: number;
  patrolDir?: number;
}

export interface BombHazardState {
  id: number;
  x: number;
  z: number;
  radius: number;
  armed: boolean;
  telegraphTimer: number;
  cooldownTimer: number;
}

export interface UpgradeLevels {
  size: number;
  speed: number;
  time: number;
}

export interface BoosterStock {
  magnet: number;
  freeze: number;
  grow: number;
}

export interface PlayerStats {
  totalSwallowed: number;
  rivalsSwallowed: number;
  bestCombo: number;
  runsPlayed: number;
}

export interface PlayerProfile {
  coins: number;
  bestScore: number;
  highestUnlockedStage: number;
  stageStars: Record<number, number>;
  upgrades: UpgradeLevels;
  boosters: BoosterStock;
  unlockedSkins: CraterSkinId[];
  equippedSkin: CraterSkinId;
  stats: PlayerStats;
  claimedQuests: QuestId[];
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  muted: boolean;
}

export interface EffectivePlayerStats {
  startRadius: number;
  moveSpeed: number;
  bonusTimeSec: number;
}

export interface QuotaProgress {
  category: PropCategory;
  label: string;
  current: number;
  target: number;
  accentHex: string;
}

export interface ActiveBoosterTimers {
  magnet: number;
  freeze: number;
  grow: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  stageIndex: number;
  stageName: string;
  biome: BiomeId;
  isEndless: boolean;
  score: number;
  runCoins: number;
  totalCoins: number;
  timeLeft: number;
  maxTime: number;
  craterLevel: number;
  levelProgress: number;
  craterRadius: number;
  combo: number;
  maxCombo: number;
  feverTimer: number;
  swallowedCount: number;
  quotas: QuotaProgress[];
  boosters: BoosterStock;
  activeBoosters: ActiveBoosterTimers;
  stunTimer: number;
  rivalAlive: boolean;
  rivalRadius: number;
  calloutText: string;
  calloutId: number;
}

export interface OverlayTelemetry {
  thumbActive: boolean;
  thumbOriginX: number;
  thumbOriginY: number;
  thumbCurrentX: number;
  thumbCurrentY: number;
  targetVisible: boolean;
  targetX: number;
  targetY: number;
  targetAngleRad: number;
  targetLabel: string;
}

export interface RunSummary {
  outcome: Exclude<GameOutcome, null>;
  stageIndex: number;
  stageName: string;
  biome: BiomeId;
  isEndless: boolean;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  runCoins: number;
  bonusCoins: number;
  stars: number;
  timeRemaining: number;
  clearTimeSec: number;
  swallowedCount: number;
  maxCombo: number;
  quotas: QuotaProgress[];
  doubledClaimed: boolean;
  revivedOnce: boolean;
}
