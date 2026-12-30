import { useEffect, useState } from 'react';
import {
  getEffectiveStats,
  getQuestProgress,
  getTotalCampaignStars,
  getUnclaimedReadyQuestCount,
  getUpgradeCost,
  isStageUnlocked,
  MAX_UPGRADE_LEVEL,
  QUEST_LIST,
} from '../game/rules';
import {
  BIOME_ORDER,
  BIOME_THEMES,
  CAMPAIGN_STAGE_COUNT,
  CRATER_SKIN_LIST,
  ENDLESS_STAGE_INDEX,
  STAGES,
} from '../game/stages';
import type {
  BiomeId,
  BoosterId,
  CraterSkinId,
  PlayerProfile,
  QuestId,
  RunSummary,
  UpgradeLevels,
} from '../game/types';
import { CoinIcon, PropIcon, StarIcon } from './GameIcons';

interface PauseModalProps {
  stageName: string;
  score: number;
  swallowedCount: number;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({
  stageName,
  score,
  swallowedCount,
  onResume,
  onRestart,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 bg-[#08101D]/72 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#101D30] border border-white/15 p-6 shadow-[0_18px_48px_rgba(4,9,18,0.75)]">
        <h2 className="font-display font-extrabold text-3xl text-[#FFFDF7] text-center">
          Paused
        </h2>
        <p className="text-center text-sm text-slate-300 mt-1">{stageName}</p>

        <div className="grid grid-cols-2 gap-3 my-5">
          <div className="rounded-xl bg-[#17263D] p-3 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Score
            </div>
            <div className="font-display font-extrabold text-2xl tabular-nums text-[#FFFDF7] mt-0.5">
              {Math.round(score)}
            </div>
          </div>
          <div className="rounded-xl bg-[#17263D] p-3 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Swallowed
            </div>
            <div className="font-display font-extrabold text-2xl tabular-nums text-[#FBBF24] mt-0.5">
              {Math.round(swallowedCount)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] font-display font-extrabold text-lg shadow-[0_4px_0_#B45309] cursor-pointer"
          >
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="py-3 rounded-xl bg-[#1B2D47] hover:bg-[#243B5C] text-[#FFFDF7] font-display font-bold text-sm border border-white/10 cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-3 rounded-xl bg-[#152338] hover:bg-[#1E324F] text-slate-200 font-display font-bold text-sm border border-white/10 cursor-pointer"
            >
              Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onNextStage: () => void;
  onOpenUpgrades: () => void;
  onClaimDoubleCoins: () => void;
  onClaimSecondChance: () => void;
  onTitle: () => void;
}

export function GameOverModal({
  summary,
  onPlayAgain,
  onNextStage,
  onOpenUpgrades,
  onClaimDoubleCoins,
  onClaimSecondChance,
  onTitle,
}: GameOverModalProps) {
  const isVictory = summary.outcome === 'victory';
  const isEndless = summary.isEndless;
  const hasNextStage = !isEndless && summary.stageIndex < CAMPAIGN_STAGE_COUNT - 1;
  const biomeTheme = BIOME_THEMES[summary.biome];
  const totalBaseCoins = summary.runCoins + summary.bonusCoins;
  const headline = isEndless
    ? 'Frenzy Complete!'
    : isVictory
      ? 'Stage Clear!'
      : 'Time Up!';

  return (
    <div
      className="fixed inset-0 z-30 bg-[#08101D]/76 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={headline}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#101D30] border border-white/15 p-6 shadow-[0_20px_54px_rgba(4,9,18,0.8)]">
        <div className="text-center">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#FFFDF7]">
            {headline}
          </h2>
          <p className="text-sm font-medium text-slate-300 mt-1 flex items-center justify-center gap-2">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: biomeTheme.badgeHex }}
              aria-hidden="true"
            />
            <span>
              {isEndless ? summary.stageName : `Stage ${summary.stageIndex + 1} · ${summary.stageName}`}
            </span>
          </p>

          {isVictory && !isEndless && (
            <div
              className="flex items-center justify-center gap-2 mt-3"
              aria-label={`${summary.stars} out of 3 stars`}
            >
              {[1, 2, 3].map((s) => (
                <StarIcon key={s} filled={s <= summary.stars} className="w-8 h-8" />
              ))}
            </div>
          )}
        </div>

        {/* 3 Tabular Mastery / Progress Tiles */}
        <div className="grid grid-cols-3 gap-2.5 my-5">
          <div className="rounded-xl bg-[#17263D] p-3 text-center">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Score
            </div>
            <div className="font-display font-extrabold text-xl tabular-nums text-[#FFFDF7] mt-0.5">
              {Math.round(summary.score)}
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {summary.isNewBest ? 'New Best!' : `Best ${Math.round(summary.bestScore)}`}
            </div>
          </div>

          <div className="rounded-xl bg-[#17263D] p-3 text-center">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              {isVictory && !isEndless ? 'Clear Time' : 'Swallowed'}
            </div>
            <div className="font-display font-extrabold text-xl tabular-nums text-[#38BDF8] mt-0.5">
              {isVictory && !isEndless ? `${summary.clearTimeSec}s` : summary.swallowedCount}
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              Max {summary.maxCombo}×
            </div>
          </div>

          <div className="rounded-xl bg-[#17263D] p-3 text-center">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Coins
            </div>
            <div className="font-display font-extrabold text-xl tabular-nums text-[#FBBF24] mt-0.5 flex items-center justify-center gap-1">
              <CoinIcon className="w-4 h-4" />
              +{summary.doubledClaimed ? totalBaseCoins * 2 : totalBaseCoins}
            </div>
            <div className="text-[11px] text-slate-400">
              {summary.doubledClaimed ? '2× Claimed' : 'Earned'}
            </div>
          </div>
        </div>

        {/* Target Quota Summary */}
        <div className="flex items-center justify-center gap-2 mb-5">
          {summary.quotas.map((q) => {
            const done = q.current >= q.target;
            return (
              <div
                key={q.category}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums ${
                  done ? 'bg-[#14532D] text-[#BBF7D0]' : 'bg-[#1A2942] text-slate-200'
                }`}
              >
                <PropIcon category={q.category} className="w-4 h-4" />
                <span>
                  {q.current}/{q.target}
                </span>
              </div>
            );
          })}
        </div>

        {/* Opt-In Rewarded Ad Hook (Hybrid-Casual Monetization Loop) */}
        {(isVictory || isEndless) && !summary.doubledClaimed && totalBaseCoins > 0 && (
          <button
            type="button"
            onClick={onClaimDoubleCoins}
            className="w-full mb-3 py-3 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-[#FFFDF7] font-display font-bold text-sm flex items-center justify-center gap-2 border border-[#5EEAD4]/40 cursor-pointer"
          >
            <CoinIcon className="w-4 h-4" />
            <span>Watch Rewarded Boost · Claim 2× Coins (+{totalBaseCoins})</span>
          </button>
        )}

        {!isVictory && !isEndless && !summary.revivedOnce && (
          <button
            type="button"
            onClick={onClaimSecondChance}
            className="w-full mb-3 py-3 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-[#FFFDF7] font-display font-bold text-sm border border-[#5EEAD4]/40 cursor-pointer"
          >
            Watch Rewarded Boost · +18s Second Chance
          </button>
        )}

        {/* Primary Action CTAs */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={isVictory && !isEndless && hasNextStage ? onNextStage : onPlayAgain}
            className="w-full py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] font-display font-extrabold text-lg shadow-[0_4px_0_#B45309] cursor-pointer"
          >
            {isEndless
              ? 'Play Frenzy Again'
              : isVictory && hasNextStage
                ? 'Next City Stage'
                : isVictory
                  ? 'Play Again'
                  : 'Try Again'}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="py-3 rounded-xl bg-[#1B2D47] hover:bg-[#243B5C] text-[#FFFDF7] font-display font-bold text-sm border border-white/10 cursor-pointer"
            >
              Workshop
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-3 rounded-xl bg-[#152338] hover:bg-[#1E324F] text-slate-200 font-display font-bold text-sm border border-white/10 cursor-pointer"
            >
              Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface UpgradesModalProps {
  profile: PlayerProfile;
  onBuyUpgrade: (kind: keyof UpgradeLevels) => void;
  onBuyOrEquipSkin: (skinId: CraterSkinId) => void;
  onClaimQuest: (questId: QuestId) => void;
  onRewardedCoins: () => void;
  onClose: () => void;
}

export function UpgradesModal({
  profile,
  onBuyUpgrade,
  onBuyOrEquipSkin,
  onClaimQuest,
  onRewardedCoins,
  onClose,
}: UpgradesModalProps) {
  const [activeTab, setActiveTab] = useState<'upgrades' | 'skins' | 'quests'>('upgrades');
  const stats = getEffectiveStats(profile.upgrades);
  const readyQuests = getUnclaimedReadyQuestCount(profile);

  const items: Array<{
    kind: keyof UpgradeLevels;
    title: string;
    statLabel: string;
    desc: string;
  }> = [
    {
      kind: 'size',
      title: 'Starting Crater',
      statLabel: `${stats.startRadius.toFixed(2)}m radius`,
      desc: 'Swallow larger street props right away',
    },
    {
      kind: 'speed',
      title: 'Vortex Speed',
      statLabel: `${stats.moveSpeed.toFixed(1)} m/s`,
      desc: 'Sweep avenues and dodge bombs faster',
    },
    {
      kind: 'time',
      title: 'Stage Timer',
      statLabel: `+${stats.bonusTimeSec}s bonus`,
      desc: 'Extra clock seconds on every city run',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#08101D]/76 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crater Workshop"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#101D30] border border-white/15 p-5 sm:p-6 shadow-[0_20px_54px_rgba(4,9,18,0.82)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-extrabold text-2xl text-[#FFFDF7]">
            Crater Workshop
          </h2>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17263D] border border-[#F59E0B]/40">
            <CoinIcon className="w-4 h-4" />
            <span className="font-display font-bold text-base tabular-nums text-[#FEF3C7]">
              {Math.round(profile.coins)}
            </span>
          </div>
        </div>

        {/* Segmented Tab Switch: Upgrades | Skins | Quests */}
        <div
          className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B1524] border border-white/10 mb-4"
          role="tablist"
          aria-label="Workshop sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upgrades'}
            onClick={() => setActiveTab('upgrades')}
            className={`py-2 rounded-lg font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer ${
              activeTab === 'upgrades'
                ? 'bg-[#1F3556] text-[#FFFDF7] shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Upgrades
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'skins'}
            onClick={() => setActiveTab('skins')}
            className={`py-2 rounded-lg font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer ${
              activeTab === 'skins'
                ? 'bg-[#1F3556] text-[#FFFDF7] shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Skins ({profile.unlockedSkins.length}/{CRATER_SKIN_LIST.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quests'}
            onClick={() => setActiveTab('quests')}
            className={`relative py-2 rounded-lg font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              activeTab === 'quests'
                ? 'bg-[#1F3556] text-[#FFFDF7] shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Quests</span>
            {readyQuests > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#F59E0B] text-[#0B1524] font-display font-extrabold text-[10px] leading-none tabular-nums">
                {readyQuests}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'upgrades' ? (
          <div className="flex flex-col gap-3">
            {items.map((item) => {
              const level = profile.upgrades[item.kind];
              const isMax = level >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(item.kind, level);
              const canAfford = !isMax && profile.coins >= cost;

              return (
                <div
                  key={item.kind}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#17263D] border border-white/10"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-[#FFFDF7]">
                        {item.title}
                      </span>
                      <span className="text-xs font-semibold text-[#FBBF24] tabular-nums">
                        Lv {level}/{MAX_UPGRADE_LEVEL}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {item.statLabel} · {item.desc}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(item.kind)}
                    className={`px-3.5 py-2.5 rounded-xl font-display font-bold text-sm tabular-nums whitespace-nowrap flex items-center gap-1.5 ${
                      isMax
                        ? 'bg-[#14532D] text-[#BBF7D0] cursor-default'
                        : canAfford
                          ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] cursor-pointer'
                          : 'bg-[#0E1828] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      'MAX'
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span>{cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ) : activeTab === 'skins' ? (
          <div className="flex flex-col gap-2.5">
            {CRATER_SKIN_LIST.map((skin) => {
              const unlocked = profile.unlockedSkins.includes(skin.id);
              const equipped = profile.equippedSkin === skin.id;
              const canAfford = unlocked || profile.coins >= skin.cost;

              return (
                <div
                  key={skin.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    equipped
                      ? 'bg-[#1A2F4D] border-[#F59E0B]/70'
                      : 'bg-[#17263D] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Live Visual Ring Swatch */}
                    <div
                      className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center border-[3px]"
                      style={{
                        borderColor: skin.rimHex,
                        backgroundColor: '#050811',
                        boxShadow: `inset 0 0 8px ${skin.auraHex}`,
                      }}
                      aria-hidden="true"
                    >
                      <div
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: skin.chevronHighlight }}
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="font-display font-bold text-base text-[#FFFDF7] truncate">
                        {skin.name}
                      </div>
                      <div className="text-xs text-slate-300 truncate">
                        {skin.description}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={equipped || !canAfford}
                    onClick={() => onBuyOrEquipSkin(skin.id)}
                    className={`px-3.5 py-2 rounded-xl font-display font-bold text-sm tabular-nums whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                      equipped
                        ? 'bg-[#14532D] text-[#BBF7D0] cursor-default'
                        : unlocked
                          ? 'bg-[#2563EB] hover:bg-[#3B82F6] text-[#FFFDF7] cursor-pointer'
                          : canAfford
                            ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] cursor-pointer'
                            : 'bg-[#0E1828] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      'Equipped'
                    ) : unlocked ? (
                      'Equip'
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span>{skin.cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {QUEST_LIST.map((quest) => {
              const progress = getQuestProgress(profile, quest);
              const clamped = Math.min(quest.target, progress);
              const pct = Math.max(0, Math.min(1, clamped / quest.target));
              const claimed = profile.claimedQuests.includes(quest.id);
              const ready = !claimed && progress >= quest.target;

              return (
                <div
                  key={quest.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    ready
                      ? 'bg-[#1A2F4D] border-[#F59E0B]/70'
                      : 'bg-[#17263D] border-white/10'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm sm:text-base text-[#FFFDF7] truncate">
                        {quest.title}
                      </span>
                      <span className="text-xs font-semibold text-slate-300 tabular-nums shrink-0">
                        {clamped}/{quest.target}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5 truncate">
                      {quest.description}
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-[#0A1322] overflow-hidden border border-white/10">
                      <div
                        className={`h-full transition-transform duration-200 origin-left ${
                          claimed ? 'bg-[#22C55E]' : ready ? 'bg-[#F59E0B]' : 'bg-[#38BDF8]'
                        }`}
                        style={{ transform: `scaleX(${Math.max(0.03, pct)})` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimQuest(quest.id)}
                    className={`px-3 py-2 rounded-xl font-display font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap flex items-center gap-1 shrink-0 ${
                      claimed
                        ? 'bg-[#14532D] text-[#BBF7D0] cursor-default'
                        : ready
                          ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] cursor-pointer'
                          : 'bg-[#0E1828] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? (
                      'Claimed'
                    ) : (
                      <>
                        <CoinIcon className="w-3.5 h-3.5" />
                        <span>+{quest.rewardCoins}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Opt-in Rewarded Coin Chest */}
        <button
          type="button"
          onClick={onRewardedCoins}
          className="w-full mt-4 py-3 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] text-[#FFFDF7] font-display font-bold text-sm flex items-center justify-center gap-2 border border-[#5EEAD4]/40 cursor-pointer"
        >
          <CoinIcon className="w-4 h-4" />
          <span>Watch Rewarded Boost · Free +100 Coins</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-3 py-3 rounded-xl bg-[#1B2D47] hover:bg-[#243B5C] text-[#FFFDF7] font-display font-bold text-sm border border-white/10 cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface StagesModalProps {
  profile: PlayerProfile;
  selectedStage: number;
  onSelectStage: (stageIdx: number) => void;
  onClose: () => void;
}

type StageMapTab = BiomeId | 'endless';

const BIOME_TAB_LABELS: Record<StageMapTab, string> = {
  harbor: 'Harbor',
  alpine: 'Alpine',
  desert: 'Oasis',
  sakura: 'Sakura',
  endless: 'Endless',
};

export function StagesModal({
  profile,
  selectedStage,
  onSelectStage,
  onClose,
}: StagesModalProps) {
  const initialTab: StageMapTab =
    selectedStage === ENDLESS_STAGE_INDEX ? 'endless' : STAGES[selectedStage].biome;
  const [activeTab, setActiveTab] = useState<StageMapTab>(initialTab);

  const totalStars = getTotalCampaignStars(profile);
  const maxStars = CAMPAIGN_STAGE_COUNT * 3;
  const tabs: StageMapTab[] = [...BIOME_ORDER, 'endless'];

  const visibleStages =
    activeTab === 'endless'
      ? [STAGES[ENDLESS_STAGE_INDEX]]
      : STAGES.filter((s) => !s.isEndless && s.biome === activeTab);

  const activeBiomeTheme =
    activeTab === 'endless' ? BIOME_THEMES.sakura : BIOME_THEMES[activeTab];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#08101D]/78 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="World Stage Map"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#101D30] border border-white/15 p-5 sm:p-6 shadow-[0_22px_58px_rgba(4,9,18,0.85)] max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-[#FFFDF7]">
              World Map
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              20 Campaign Stages across 4 Biomes + Endless Blitz
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17263D] border border-[#F59E0B]/40 shrink-0">
            <StarIcon filled className="w-4 h-4" />
            <span className="font-display font-bold text-sm tabular-nums text-[#FEF3C7]">
              {totalStars}/{maxStars}
            </span>
          </div>
        </div>

        {/* 5 Biome / Endless Tabs */}
        <div
          className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#0B1524] border border-white/10 mb-3"
          role="tablist"
          aria-label="World Biomes"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab;
            const dotHex = tab === 'endless' ? '#5EEAD4' : BIOME_THEMES[tab].badgeHex;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={`py-2 px-1 rounded-lg font-display font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  isActive
                    ? 'bg-[#1F3556] text-[#FFFDF7] shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotHex }}
                  aria-hidden="true"
                />
                <span className="truncate">{BIOME_TAB_LABELS[tab]}</span>
              </button>
            );
          })}
        </div>

        {/* Biome Header Strip */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#15243A] border border-white/10 mb-3">
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-[#FFFDF7] truncate">
              {activeTab === 'endless' ? 'Endless Frenzy' : activeBiomeTheme.name}
            </div>
            <div className="text-xs text-slate-300 truncate">
              {activeTab === 'endless'
                ? 'Unlocks after Stage 3 · Respawning wave blitz'
                : activeBiomeTheme.tagline}
            </div>
          </div>
          <span
            className="w-2.5 h-8 rounded-full shrink-0"
            style={{
              backgroundColor: activeTab === 'endless' ? '#5EEAD4' : activeBiomeTheme.badgeHex,
            }}
            aria-hidden="true"
          />
        </div>

        {/* Stage List */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-0.5">
          {visibleStages.map((st) => {
            const unlocked = isStageUnlocked(profile, st.id);
            const isSelected = selectedStage === st.id;
            const stars = profile.stageStars[st.id] ?? 0;

            return (
              <button
                key={st.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  onSelectStage(st.id);
                  onClose();
                }}
                className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#1A3152] border-[#F59E0B] text-[#FFFDF7]'
                    : unlocked
                      ? 'bg-[#17263D] hover:bg-[#1E324F] border-white/12 text-[#FFFDF7] cursor-pointer'
                      : 'bg-[#0D1727] border-white/8 text-slate-400 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-extrabold text-xs px-2 py-0.5 rounded-md bg-[#0B1524] text-[#FBBF24] tabular-nums shrink-0">
                      {st.isEndless ? '∞' : `Stage ${st.id + 1}`}
                    </span>
                    <span className="font-display font-bold text-sm sm:text-base truncate">
                      {st.name}
                    </span>
                    {st.hasRival && (
                      <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#4C1D30] text-[#FDA4AF] shrink-0">
                        Rival
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    {st.quotas.map((q) => (
                      <span
                        key={q.category}
                        className="inline-flex items-center gap-1 tabular-nums"
                      >
                        <PropIcon category={q.category} className="w-3.5 h-3.5" />
                        <span>
                          {q.target} {q.label}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1">
                  {unlocked ? (
                    st.isEndless ? (
                      <span className="text-xs font-display font-bold text-[#5EEAD4]">
                        90s Blitz
                      </span>
                    ) : (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={s <= stars} className="w-4 h-4" />
                        ))}
                      </div>
                    )
                  ) : (
                    <span className="text-xs font-semibold text-slate-400">
                      Locked
                    </span>
                  )}
                  {isSelected && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FBBF24]">
                      Selected
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-4 py-3 rounded-xl bg-[#1B2D47] hover:bg-[#243B5C] text-[#FFFDF7] font-display font-bold text-sm border border-white/10 cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export interface RewardedAdRequest {
  label: string;
  rewardText: string;
  boosterId?: BoosterId;
  onComplete: () => void;
}

export function RewardedAdPreview({
  request,
  onCancel,
}: {
  request: RewardedAdRequest;
  onCancel: () => void;
}) {
  const [remaining, setRemaining] = useState(2);

  useEffect(() => {
    setRemaining(2);
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 900);
    return () => window.clearInterval(interval);
  }, [request]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050A14]/88 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rewarded Ad Preview"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#101D30] border border-[#5EEAD4]/40 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
          Rewarded Placement Preview
        </div>
        <h3 className="font-display font-extrabold text-2xl text-[#FFFDF7] mt-2">
          {request.label}
        </h3>
        <p className="text-sm text-slate-300 mt-1.5">{request.rewardText}</p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={remaining > 0}
            onClick={request.onComplete}
            className={`w-full py-3.5 rounded-xl font-display font-extrabold text-base ${
              remaining > 0
                ? 'bg-[#17263D] text-slate-400 cursor-wait'
                : 'bg-[#10B981] hover:bg-[#34D399] text-[#052E16] cursor-pointer'
            }`}
          >
            {remaining > 0 ? `Unlocking Reward (${remaining}s)...` : 'Claim Reward'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2.5 rounded-xl bg-transparent hover:bg-white/5 text-slate-400 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
