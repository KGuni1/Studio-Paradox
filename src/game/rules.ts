import {
  CAMPAIGN_STAGE_COUNT,
  CRATER_SKINS,
  ENDLESS_STAGE_INDEX,
  ENDLESS_UNLOCK_AFTER_STAGE,
  PROP_SPECS,
  STAGES,
} from './stages';
import type {
  BombHazardState,
  BoosterId,
  CraterSkinId,
  EffectivePlayerStats,
  PlayerProfile,
  PropCategory,
  QuestDefinition,
  QuestId,
  QuotaProgress,
  UpgradeLevels,
} from './types';

export const PROFILE_STORAGE_KEY = 'crater_drop_profile_v1';

export const MAX_UPGRADE_LEVEL = 10;
export const COMBO_WINDOW_SEC = 2.6;
export const FEVER_COMBO_THRESHOLD = 8;
export const FEVER_DURATION_SEC = 5.5;
export const MAGNET_DURATION_SEC = 6.5;
export const FREEZE_DURATION_SEC = 7.0;
export const GROW_DURATION_SEC = 6.0;
export const GROW_MULTIPLIER = 1.35;
export const BOMB_TELEGRAPH_SEC = 0.55;
export const BOMB_COOLDOWN_SEC = 4.5;
export const BOMB_STUN_SEC = 1.1;

export const QUEST_LIST: QuestDefinition[] = [
  {
    id: 'swallow_50',
    title: 'Street Sweeper',
    description: 'Swallow 50 city objects across any runs',
    target: 50,
    rewardCoins: 140,
    metric: 'totalSwallowed',
  },
  {
    id: 'combo_8',
    title: 'Vortex Fever',
    description: 'Trigger an 8× swallow combo streak',
    target: 8,
    rewardCoins: 180,
    metric: 'bestCombo',
  },
  {
    id: 'clear_3',
    title: 'Harbor Hero',
    description: 'Clear 3 campaign stages',
    target: 3,
    rewardCoins: 260,
    metric: 'stagesCleared',
  },
  {
    id: 'rival_1',
    title: 'Apex Singularity',
    description: 'Swallow an AI Rival Vortex',
    target: 1,
    rewardCoins: 340,
    metric: 'rivalsSwallowed',
  },
  {
    id: 'swallow_250',
    title: 'City Devourer',
    description: 'Swallow 250 city objects total',
    target: 250,
    rewardCoins: 420,
    metric: 'totalSwallowed',
  },
  {
    id: 'clear_10',
    title: 'World Crusher',
    description: 'Clear 10 campaign stages across biomes',
    target: 10,
    rewardCoins: 650,
    metric: 'stagesCleared',
  },
];

export function createDefaultProfile(): PlayerProfile {
  return {
    coins: 90,
    bestScore: 0,
    highestUnlockedStage: 0,
    stageStars: {},
    upgrades: {
      size: 0,
      speed: 0,
      time: 0,
    },
    boosters: {
      magnet: 2,
      freeze: 2,
      grow: 2,
    },
    unlockedSkins: ['solar'],
    equippedSkin: 'solar',
    stats: {
      totalSwallowed: 0,
      rivalsSwallowed: 0,
      bestCombo: 0,
      runsPlayed: 0,
    },
    claimedQuests: [],
    lastDailyClaimDate: null,
    dailyStreak: 0,
    muted: false,
  };
}

export function isStageUnlocked(profile: PlayerProfile, stageIndex: number): boolean {
  if (stageIndex === ENDLESS_STAGE_INDEX) {
    return profile.highestUnlockedStage > ENDLESS_UNLOCK_AFTER_STAGE;
  }
  return stageIndex >= 0 && stageIndex <= Math.min(CAMPAIGN_STAGE_COUNT - 1, profile.highestUnlockedStage);
}

export function getClearedCampaignCount(profile: PlayerProfile): number {
  let cleared = 0;
  for (let i = 0; i < CAMPAIGN_STAGE_COUNT; i++) {
    if ((profile.stageStars[i] ?? 0) > 0) cleared++;
  }
  return cleared;
}

export function getTotalCampaignStars(profile: PlayerProfile): number {
  let total = 0;
  for (let i = 0; i < CAMPAIGN_STAGE_COUNT; i++) {
    total += Math.min(3, Math.max(0, profile.stageStars[i] ?? 0));
  }
  return total;
}

export function getQuestProgress(profile: PlayerProfile, quest: QuestDefinition): number {
  if (quest.metric === 'stagesCleared') {
    return getClearedCampaignCount(profile);
  }
  return profile.stats[quest.metric] ?? 0;
}

export function getUnclaimedReadyQuestCount(profile: PlayerProfile): number {
  let ready = 0;
  for (const quest of QUEST_LIST) {
    if (profile.claimedQuests.includes(quest.id)) continue;
    if (getQuestProgress(profile, quest) >= quest.target) ready++;
  }
  return ready;
}

export function claimQuestReward(profile: PlayerProfile, questId: QuestId): PlayerProfile | null {
  const quest = QUEST_LIST.find((q) => q.id === questId);
  if (!quest) return null;
  if (profile.claimedQuests.includes(questId)) return null;
  if (getQuestProgress(profile, quest) < quest.target) return null;
  return {
    ...profile,
    coins: profile.coins + quest.rewardCoins,
    claimedQuests: [...profile.claimedQuests, questId],
  };
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyReward(profile: PlayerProfile, todayKey = getTodayDateKey()): boolean {
  return profile.lastDailyClaimDate !== todayKey;
}

export function getDailyRewardAmount(currentStreak: number): number {
  const day = Math.min(7, currentStreak + 1);
  return 100 + (day - 1) * 35;
}

export function claimDailyReward(
  profile: PlayerProfile,
  todayKey = getTodayDateKey()
): { profile: PlayerProfile; coinsGranted: number } | null {
  if (!canClaimDailyReward(profile, todayKey)) return null;
  const coinsGranted = getDailyRewardAmount(profile.dailyStreak);
  const nextStreak = Math.min(7, profile.dailyStreak + 1);
  return {
    coinsGranted,
    profile: {
      ...profile,
      coins: profile.coins + coinsGranted,
      dailyStreak: nextStreak,
      lastDailyClaimDate: todayKey,
    },
  };
}

export function buyOrEquipSkin(profile: PlayerProfile, skinId: CraterSkinId): PlayerProfile | null {
  const spec = CRATER_SKINS[skinId];
  if (!spec) return null;
  if (profile.unlockedSkins.includes(skinId)) {
    return { ...profile, equippedSkin: skinId };
  }
  if (profile.coins < spec.cost) return null;
  return {
    ...profile,
    coins: profile.coins - spec.cost,
    unlockedSkins: [...profile.unlockedSkins, skinId],
    equippedSkin: skinId,
  };
}

export function getUpgradeCost(kind: keyof UpgradeLevels, currentLevel: number): number {
  const base = kind === 'size' ? 75 : kind === 'speed' ? 65 : 60;
  return Math.round(base * Math.pow(1.42, currentLevel));
}

export function getEffectiveStats(upgrades: UpgradeLevels): EffectivePlayerStats {
  return {
    startRadius: 1.55 + upgrades.size * 0.2,
    moveSpeed: 10.6 + upgrades.speed * 0.95,
    bonusTimeSec: upgrades.time * 5,
  };
}

export function purchaseUpgrade(
  profile: PlayerProfile,
  kind: keyof UpgradeLevels
): PlayerProfile | null {
  const current = profile.upgrades[kind];
  if (current >= MAX_UPGRADE_LEVEL) return null;
  const cost = getUpgradeCost(kind, current);
  if (profile.coins < cost) return null;
  return {
    ...profile,
    coins: profile.coins - cost,
    upgrades: {
      ...profile.upgrades,
      [kind]: current + 1,
    },
  };
}

/**
 * Smooth square-root area growth so early swallows feel punchy and late-stage
 * spire growth requires eating larger vehicles and buildings.
 */
export function radiusFromMass(startRadius: number, gainedMass: number): number {
  const clampedMass = Math.max(0, gainedMass);
  return startRadius + Math.sqrt(clampedMass) * 0.34;
}

/**
 * Discrete crater tier (1..9) + [0..1] progress toward next tier.
 */
export function getCraterLevelInfo(radius: number): {
  level: number;
  progress: number;
} {
  const thresholds = [1.4, 2.0, 2.6, 3.2, 3.85, 4.5, 5.2, 6.0, 7.0];
  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (radius >= thresholds[i]) {
      level = i + 1;
    }
  }
  const lower = thresholds[Math.min(level - 1, thresholds.length - 1)];
  const upper = thresholds[Math.min(level, thresholds.length - 1)];
  if (level >= thresholds.length) {
    return { level: thresholds.length, progress: 1 };
  }
  const span = Math.max(0.01, upper - lower);
  const progress = Math.max(0, Math.min(1, (radius - lower) / span));
  return { level, progress };
}

export function canSwallowProp(craterRadius: number, propCategory: PropCategory): boolean {
  const spec = PROP_SPECS[propCategory];
  return craterRadius >= spec.minRadius;
}

/**
 * Prevents the AI rival crater from making a stage unwinnable by protecting
 * quota props whenever remaining idle props of that category are at or below
 * the player's remaining quota deficit + safety margin.
 */
export function canRivalSwallowCategory(
  category: PropCategory,
  quotas: QuotaProgress[],
  remainingIdleOfCategory: number
): boolean {
  const q = quotas.find((item) => item.category === category);
  if (!q) return true;
  const needed = Math.max(0, q.target - q.current);
  if (needed === 0) return true;
  return remainingIdleOfCategory > needed + 1;
}

export function computeSwallowReward(
  category: PropCategory,
  nextCombo: number,
  feverActive = false
): { score: number; coins: number; mass: number } {
  const spec = PROP_SPECS[category];
  const comboMult = 1 + Math.min(nextCombo - 1, 12) * 0.15;
  const feverMult = feverActive ? 1.5 : 1.0;
  return {
    score: Math.round(spec.score * comboMult * feverMult),
    coins: Math.max(
      1,
      Math.round(spec.coins * (1 + Math.min(nextCombo - 1, 8) * 0.08) * (feverActive ? 1.25 : 1))
    ),
    mass: spec.mass,
  };
}

export function createInitialQuotas(stageIndex: number): QuotaProgress[] {
  const stage = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIndex))];
  return stage.quotas.map((q) => ({
    category: q.category,
    label: q.label,
    current: 0,
    target: q.target,
    accentHex: q.accentHex,
  }));
}

export function applyQuotaSwallow(
  quotas: QuotaProgress[],
  category: PropCategory
): QuotaProgress[] {
  let changed = false;
  const next = quotas.map((q) => {
    if (q.category === category && q.current < q.target) {
      changed = true;
      return { ...q, current: q.current + 1 };
    }
    return q;
  });
  return changed ? next : quotas;
}

export function areAllQuotasComplete(quotas: QuotaProgress[]): boolean {
  return quotas.length > 0 && quotas.every((q) => q.current >= q.target);
}

export function computeStarRating(timeRemaining: number, totalTime: number): number {
  if (totalTime <= 0) return 1;
  const ratio = timeRemaining / totalTime;
  if (ratio >= 0.35) return 3;
  if (ratio >= 0.16) return 2;
  return 1;
}

/**
 * Radial pull acceleration toward crater center when a swallowable prop enters suction range.
 */
export function computeSuctionPull(
  propX: number,
  propZ: number,
  craterX: number,
  craterZ: number,
  craterRadius: number,
  magnetActive: boolean,
  feverActive = false
): { pulling: boolean; vx: number; vz: number; dist: number } {
  const dx = craterX - propX;
  const dz = craterZ - propZ;
  const dist = Math.hypot(dx, dz);
  const feverRangeBonus = feverActive ? 1.25 : 1.0;
  const pullRadius =
    (magnetActive ? craterRadius * 3.4 + 4.5 : craterRadius * 1.48) * feverRangeBonus;
  if (dist > pullRadius || dist < 0.0001) {
    return { pulling: false, vx: 0, vz: 0, dist };
  }
  const strength = (magnetActive ? 18.0 : 10.8) * (feverActive ? 1.2 : 1.0);
  const falloff = 1 - dist / pullRadius;
  const speed = strength * (0.45 + 0.55 * falloff);
  return {
    pulling: true,
    vx: (dx / dist) * speed,
    vz: (dz / dist) * speed,
    dist,
  };
}

/**
 * Distinct AI policy for the Rival Mini-Crater:
 * - Flees away from the player when the player is larger (kiter/evader policy).
 * - Opportunistically chases the nearest swallowable prop otherwise (forager policy).
 * - Respects arena perimeter radius cleanly.
 */
export function computeRivalSteering(params: {
  rivalX: number;
  rivalZ: number;
  rivalRadius: number;
  playerX: number;
  playerZ: number;
  playerRadius: number;
  arenaRadius: number;
  nearestTarget: { x: number; z: number } | null;
}): { dirX: number; dirZ: number; mode: 'flee' | 'forage' | 'wander' } {
  const {
    rivalX,
    rivalZ,
    rivalRadius,
    playerX,
    playerZ,
    playerRadius,
    arenaRadius,
    nearestTarget,
  } = params;

  const toPlayerX = playerX - rivalX;
  const toPlayerZ = playerZ - rivalZ;
  const playerDist = Math.hypot(toPlayerX, toPlayerZ);

  let dirX = 0;
  let dirZ = 0;
  let mode: 'flee' | 'forage' | 'wander' = 'wander';

  if (playerRadius > rivalRadius * 1.08 && playerDist < 14) {
    const inv = playerDist > 0.001 ? 1 / playerDist : 1;
    dirX = -toPlayerX * inv;
    dirZ = -toPlayerZ * inv;
    mode = 'flee';
  } else if (nearestTarget) {
    const tx = nearestTarget.x - rivalX;
    const tz = nearestTarget.z - rivalZ;
    const td = Math.hypot(tx, tz);
    if (td > 0.001) {
      dirX = tx / td;
      dirZ = tz / td;
      mode = 'forage';
    }
  } else {
    const radialDist = Math.hypot(rivalX, rivalZ) || 1;
    dirX = -rivalZ / radialDist;
    dirZ = rivalX / radialDist;
  }

  const distFromOrigin = Math.hypot(rivalX, rivalZ);
  const safeLimit = arenaRadius - rivalRadius - 3.0;
  if (distFromOrigin > safeLimit && distFromOrigin > 0.001) {
    dirX -= (rivalX / distFromOrigin) * 1.4;
    dirZ -= (rivalZ / distFromOrigin) * 1.4;
  }

  const len = Math.hypot(dirX, dirZ);
  if (len > 0.001) {
    dirX /= len;
    dirZ /= len;
  }
  return { dirX, dirZ, mode };
}

/**
 * Telegraphed Bomb Hazard state machine:
 * Enters 0.55s warning telegraph when player overlaps proximity radius,
 * detonates with knockback + stun if player stays inside, then cools down.
 */
export function stepBombHazard(
  bomb: BombHazardState,
  playerX: number,
  playerZ: number,
  playerRadius: number,
  dt: number
): { detonated: boolean; knockX: number; knockZ: number } {
  if (!bomb.armed) {
    bomb.cooldownTimer = Math.max(0, bomb.cooldownTimer - dt);
    if (bomb.cooldownTimer <= 0) {
      bomb.armed = true;
      bomb.telegraphTimer = 0;
    }
    return { detonated: false, knockX: 0, knockZ: 0 };
  }

  const dx = playerX - bomb.x;
  const dz = playerZ - bomb.z;
  const dist = Math.hypot(dx, dz);
  const triggerDist = playerRadius + bomb.radius * 0.85;

  if (bomb.telegraphTimer > 0) {
    bomb.telegraphTimer -= dt;
    if (bomb.telegraphTimer <= 0) {
      bomb.armed = false;
      bomb.cooldownTimer = BOMB_COOLDOWN_SEC;
      if (dist <= triggerDist + 2.2) {
        const inv = dist > 0.001 ? 1 / dist : 1;
        return {
          detonated: true,
          knockX: dx * inv * 16,
          knockZ: dz * inv * 16,
        };
      }
    }
    return { detonated: false, knockX: 0, knockZ: 0 };
  }

  if (dist <= triggerDist) {
    bomb.telegraphTimer = BOMB_TELEGRAPH_SEC;
  }
  return { detonated: false, knockX: 0, knockZ: 0 };
}

export function getBoosterDuration(id: BoosterId): number {
  if (id === 'magnet') return MAGNET_DURATION_SEC;
  if (id === 'freeze') return FREEZE_DURATION_SEC;
  return GROW_DURATION_SEC;
}

export function loadProfile(): PlayerProfile {
  const defaults = createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsedRaw: unknown = JSON.parse(raw);
    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return defaults;
    }
    const parsed = parsedRaw as Partial<PlayerProfile>;
    const validSkins = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter(
          (s): s is CraterSkinId => typeof s === 'string' && Object.prototype.hasOwnProperty.call(CRATER_SKINS, s)
        )
      : defaults.unlockedSkins;
    const unlockedSkins: CraterSkinId[] = validSkins.includes('solar')
      ? Array.from(new Set(validSkins))
      : ['solar', ...Array.from(new Set(validSkins))];
    const equippedSkin: CraterSkinId =
      typeof parsed.equippedSkin === 'string' && unlockedSkins.includes(parsed.equippedSkin)
        ? parsed.equippedSkin
        : 'solar';

    const validQuestIds = new Set<string>(QUEST_LIST.map((q) => q.id));
    const claimedQuests: QuestId[] = Array.isArray(parsed.claimedQuests)
      ? Array.from(
          new Set(
            parsed.claimedQuests.filter(
              (id): id is QuestId => typeof id === 'string' && validQuestIds.has(id)
            )
          )
        )
      : [];

    // Rebuild stageStars strictly for valid campaign stage indices (blocks prototype keys & malformed values)
    const stageStars: Record<number, number> = {};
    if (parsed.stageStars && typeof parsed.stageStars === 'object' && !Array.isArray(parsed.stageStars)) {
      const rawStars = parsed.stageStars as Record<string, unknown>;
      for (let i = 0; i < CAMPAIGN_STAGE_COUNT; i++) {
        const key = String(i);
        if (Object.prototype.hasOwnProperty.call(rawStars, key)) {
          const val = rawStars[key];
          if (typeof val === 'number' && Number.isFinite(val)) {
            const clamped = Math.max(0, Math.min(3, Math.floor(val)));
            if (clamped > 0) stageStars[i] = clamped;
          }
        }
      }
    }

    const rawDate = parsed.lastDailyClaimDate;
    const lastDailyClaimDate =
      typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.min(10_000_000, Math.round(parsed.coins)))
          : defaults.coins,
      bestScore:
        typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore)
          ? Math.max(0, Math.min(100_000_000, Math.round(parsed.bestScore)))
          : defaults.bestScore,
      highestUnlockedStage:
        typeof parsed.highestUnlockedStage === 'number' && Number.isFinite(parsed.highestUnlockedStage)
          ? Math.max(0, Math.min(CAMPAIGN_STAGE_COUNT - 1, Math.floor(parsed.highestUnlockedStage)))
          : 0,
      stageStars,
      upgrades: {
        size: clampUpgrade(parsed.upgrades?.size),
        speed: clampUpgrade(parsed.upgrades?.speed),
        time: clampUpgrade(parsed.upgrades?.time),
      },
      boosters: {
        magnet:
          typeof parsed.boosters?.magnet === 'number' && Number.isFinite(parsed.boosters.magnet)
            ? Math.max(0, Math.min(999, Math.floor(parsed.boosters.magnet)))
            : defaults.boosters.magnet,
        freeze:
          typeof parsed.boosters?.freeze === 'number' && Number.isFinite(parsed.boosters.freeze)
            ? Math.max(0, Math.min(999, Math.floor(parsed.boosters.freeze)))
            : defaults.boosters.freeze,
        grow:
          typeof parsed.boosters?.grow === 'number' && Number.isFinite(parsed.boosters.grow)
            ? Math.max(0, Math.min(999, Math.floor(parsed.boosters.grow)))
            : defaults.boosters.grow,
      },
      unlockedSkins,
      equippedSkin,
      stats: {
        totalSwallowed: nonNegInt(parsed.stats?.totalSwallowed),
        rivalsSwallowed: nonNegInt(parsed.stats?.rivalsSwallowed),
        bestCombo: nonNegInt(parsed.stats?.bestCombo),
        runsPlayed: nonNegInt(parsed.stats?.runsPlayed),
      },
      claimedQuests,
      lastDailyClaimDate,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' && Number.isFinite(parsed.dailyStreak)
          ? Math.max(0, Math.min(7, Math.floor(parsed.dailyStreak)))
          : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return defaults;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function clampUpgrade(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(val)));
}

function nonNegInt(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.floor(val));
}
