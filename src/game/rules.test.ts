import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyQuotaSwallow,
  areAllQuotasComplete,
  buyOrEquipSkin,
  canClaimDailyReward,
  canRivalSwallowCategory,
  canSwallowProp,
  claimDailyReward,
  claimQuestReward,
  computeRivalSteering,
  computeStarRating,
  computeSuctionPull,
  computeSwallowReward,
  createDefaultProfile,
  createInitialQuotas,
  getCraterLevelInfo,
  getEffectiveStats,
  getQuestProgress,
  getTotalCampaignStars,
  getUpgradeCost,
  isStageUnlocked,
  loadProfile,
  PROFILE_STORAGE_KEY,
  purchaseUpgrade,
  QUEST_LIST,
  radiusFromMass,
  stepBombHazard,
} from './rules.ts';
import {
  CAMPAIGN_STAGE_COUNT,
  CRATER_SKIN_LIST,
  ENDLESS_STAGE_INDEX,
  generateStageLayout,
  STAGES,
} from './stages.ts';

test('crater growth curve increases monotonically with mass and levels up smoothly', () => {
  const r0 = radiusFromMass(1.55, 0);
  const r1 = radiusFromMass(1.55, 10);
  const r2 = radiusFromMass(1.55, 60);
  const r3 = radiusFromMass(1.55, 220);

  assert.ok(r0 < r1 && r1 < r2 && r2 < r3);
  assert.equal(getCraterLevelInfo(r0).level, 1);
  assert.ok(getCraterLevelInfo(r3).level >= 6);
});

test('swallow eligibility respects prop minimum radius thresholds', () => {
  assert.equal(canSwallowProp(1.55, 'crate'), true);
  assert.equal(canSwallowProp(1.55, 'car'), false);
  assert.equal(canSwallowProp(2.6, 'car'), true);
  assert.equal(canSwallowProp(3.1, 'landmark'), false);
  assert.equal(canSwallowProp(5.0, 'landmark'), true);
});

test('combo and fever multipliers scale score and coin rewards cleanly', () => {
  const base = computeSwallowReward('car', 1, false);
  const chain = computeSwallowReward('car', 6, false);
  const fever = computeSwallowReward('car', 8, true);

  assert.ok(chain.score > base.score);
  assert.ok(chain.coins >= base.coins);
  assert.ok(fever.score > chain.score);
  assert.ok(fever.coins > chain.coins);
});

test('rival quota protection prevents soft-locking a stage', () => {
  const quotas = createInitialQuotas(0);
  assert.equal(canRivalSwallowCategory('crate', quotas, 20), true);
  assert.equal(canRivalSwallowCategory('crate', quotas, 15), false);
  assert.equal(canRivalSwallowCategory('cone', quotas, 1), true);
});

test('all 6 crater skins can be purchased, equipped, and persisted cleanly', () => {
  assert.equal(CRATER_SKIN_LIST.length, 6);
  const profile = createDefaultProfile();
  assert.equal(buyOrEquipSkin(profile, 'nebula'), null);

  const rich = { ...profile, coins: 1200 };
  const bought = buyOrEquipSkin(rich, 'nebula');
  assert.ok(bought);
  assert.equal(bought.equippedSkin, 'nebula');
  assert.ok(bought.unlockedSkins.includes('nebula'));
  assert.equal(bought.coins, 1200 - 720);

  const reEquipped = buyOrEquipSkin(bought, 'solar');
  assert.ok(reEquipped);
  assert.equal(reEquipped.equippedSkin, 'solar');
  assert.equal(reEquipped.coins, bought.coins);
});

test('daily streak reward grants coins once per day and increments streak', () => {
  const profile = createDefaultProfile();
  assert.equal(canClaimDailyReward(profile, '2026-12-30'), true);
  const claimed = claimDailyReward(profile, '2026-12-30');
  assert.ok(claimed);
  assert.equal(claimed.coinsGranted, 100);
  assert.equal(claimed.profile.dailyStreak, 1);
  assert.equal(canClaimDailyReward(claimed.profile, '2026-12-30'), false);
  assert.equal(claimDailyReward(claimed.profile, '2026-12-30'), null);
});

test('milestone quests track progress and grant one-time coin rewards', () => {
  const profile = createDefaultProfile();
  const swallowQuest = QUEST_LIST.find((q) => q.id === 'swallow_50')!;
  assert.equal(getQuestProgress(profile, swallowQuest), 0);
  assert.equal(claimQuestReward(profile, 'swallow_50'), null);

  const progressed = {
    ...profile,
    stats: { ...profile.stats, totalSwallowed: 62 },
  };
  const claimed = claimQuestReward(progressed, 'swallow_50');
  assert.ok(claimed);
  assert.equal(claimed.coins, profile.coins + swallowQuest.rewardCoins);
  assert.ok(claimed.claimedQuests.includes('swallow_50'));
  assert.equal(claimQuestReward(claimed, 'swallow_50'), null);
});

test('stage unlocking supports 20 sequential campaign stages plus early Endless unlock', () => {
  assert.equal(CAMPAIGN_STAGE_COUNT, 20);
  assert.equal(STAGES.length, 21);

  const fresh = createDefaultProfile();
  assert.equal(isStageUnlocked(fresh, 0), true);
  assert.equal(isStageUnlocked(fresh, 1), false);
  assert.equal(isStageUnlocked(fresh, ENDLESS_STAGE_INDEX), false);

  const mid = {
    ...fresh,
    highestUnlockedStage: 3,
    stageStars: { 0: 3, 1: 2, 2: 3 },
  };
  assert.equal(isStageUnlocked(mid, 3), true);
  assert.equal(isStageUnlocked(mid, ENDLESS_STAGE_INDEX), true);
  assert.equal(getTotalCampaignStars(mid), 8);
});

test('stage quota tracking and star ratings work end-to-end', () => {
  let quotas = createInitialQuotas(0);
  assert.equal(areAllQuotasComplete(quotas), false);

  for (let i = 0; i < 14; i++) quotas = applyQuotaSwallow(quotas, 'crate');
  for (let i = 0; i < 8; i++) quotas = applyQuotaSwallow(quotas, 'umbrella');
  for (let i = 0; i < 5; i++) quotas = applyQuotaSwallow(quotas, 'car');

  assert.equal(areAllQuotasComplete(quotas), true);
  assert.equal(computeStarRating(30, 65), 3);
  assert.equal(computeStarRating(14, 65), 2);
  assert.equal(computeStarRating(5, 65), 1);
});

test('meta-upgrades deduct coins and boost effective stats', () => {
  const profile = createDefaultProfile();
  const baseStats = getEffectiveStats(profile.upgrades);
  const cost = getUpgradeCost('size', 0);
  const updated = purchaseUpgrade(profile, 'size');

  assert.ok(updated !== null);
  assert.equal(updated.coins, profile.coins - cost);
  assert.equal(updated.upgrades.size, 1);

  const nextStats = getEffectiveStats(updated.upgrades);
  assert.ok(nextStats.startRadius > baseStats.startRadius);
});

test('suction magnet extends pull radius and pulls toward crater center', () => {
  const normal = computeSuctionPull(6, 0, 0, 0, 2.0, false);
  const magnet = computeSuctionPull(6, 0, 0, 0, 2.0, true);

  assert.equal(normal.pulling, false);
  assert.equal(magnet.pulling, true);
  assert.ok(magnet.vx < 0);
});

test('rival crater flees larger player and forages nearby prop when safe', () => {
  const fleeing = computeRivalSteering({
    rivalX: 5,
    rivalZ: 0,
    rivalRadius: 1.6,
    playerX: 0,
    playerZ: 0,
    playerRadius: 2.4,
    arenaRadius: 40,
    nearestTarget: { x: 2, z: 0 },
  });
  assert.equal(fleeing.mode, 'flee');
  assert.ok(fleeing.dirX > 0.5);

  const foraging = computeRivalSteering({
    rivalX: 0,
    rivalZ: 0,
    rivalRadius: 1.8,
    playerX: 25,
    playerZ: 25,
    playerRadius: 1.6,
    arenaRadius: 40,
    nearestTarget: { x: 0, z: -10 },
  });
  assert.equal(foraging.mode, 'forage');
  assert.ok(foraging.dirZ < -0.5);
});

test('bomb hazard telegraphs before detonating and enters cooldown', () => {
  const bomb = {
    id: 1,
    x: 0,
    z: 0,
    radius: 1.3,
    armed: true,
    telegraphTimer: 0,
    cooldownTimer: 0,
  };

  const step1 = stepBombHazard(bomb, 1.5, 0, 1.6, 0.1);
  assert.equal(step1.detonated, false);
  assert.ok(bomb.telegraphTimer > 0);

  const step2 = stepBombHazard(bomb, 1.5, 0, 1.6, 0.6);
  assert.equal(step2.detonated, true);
  assert.ok(step2.knockX > 0);
  assert.equal(bomb.armed, false);
  assert.ok(bomb.cooldownTimer > 0);
});

test('all 21 stage layouts spawn sufficient quota props with safety surplus and clear spawn', () => {
  for (let i = 0; i < STAGES.length; i++) {
    const layout = generateStageLayout(i);
    assert.ok(layout.props.length >= 110, `stage ${i + 1} should feel richly populated`);

    for (const p of layout.props) {
      assert.ok(Math.hypot(p.x, p.z) >= 3.4, `stage ${i + 1} prop overlapped spawn`);
    }

    for (const q of STAGES[i].quotas) {
      const count = layout.props.filter((p) => p.category === q.category).length;
      assert.ok(
        count >= q.target + 1,
        `stage ${i + 1} (${STAGES[i].name}) needs surplus ${q.category} (has ${count}, target ${q.target})`
      );
    }
  }
});

test('loadProfile sanitizes crafted or corrupted localStorage payloads safely', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    },
  };

  try {
    // Crafted JSON with __proto__ injection, out-of-range stars, invalid skins, invalid date, NaN-like strings
    store.set(
      PROFILE_STORAGE_KEY,
      '{"coins":999999999,"highestUnlockedStage":99,"stageStars":{"__proto__":{"polluted":true},"0":9,"1":-2,"2":"bad","99":3,"3":2},"unlockedSkins":["solar","__proto__","toString","nebula","nebula"],"equippedSkin":"__proto__","lastDailyClaimDate":"<script>alert(1)</script>","dailyStreak":999,"boosters":{"magnet":-5,"freeze":9999,"grow":"oops"}}'
    );

    const profile = loadProfile();
    assert.equal(profile.coins, 10_000_000);
    assert.equal(profile.highestUnlockedStage, CAMPAIGN_STAGE_COUNT - 1);
    assert.deepEqual(profile.stageStars, { 0: 3, 3: 2 });
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.deepEqual(profile.unlockedSkins, ['solar', 'nebula']);
    assert.equal(profile.equippedSkin, 'solar');
    assert.equal(profile.lastDailyClaimDate, null);
    assert.equal(profile.dailyStreak, 7);
    assert.equal(profile.boosters.magnet, 0);
    assert.equal(profile.boosters.freeze, 999);
    assert.equal(profile.boosters.grow, 2);

    // Array root payload safely falls back to defaults
    store.set(PROFILE_STORAGE_KEY, '[1, 2, 3]');
    const fallback = loadProfile();
    assert.equal(fallback.coins, createDefaultProfile().coins);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
});
