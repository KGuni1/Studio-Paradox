import {
  getTotalCampaignStars,
  getUnclaimedReadyQuestCount,
  isStageUnlocked,
} from '../game/rules';
import {
  BIOME_THEMES,
  CAMPAIGN_STAGE_COUNT,
  STAGES,
} from '../game/stages';
import type { PlayerProfile } from '../game/types';
import { CoinIcon, CraterDropLogo, SoundIcon, StarIcon } from './GameIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  profile: PlayerProfile;
  selectedStage: number;
  dailyAvailable: boolean;
  dailyRewardAmount: number;
  onSelectStage: (stageIdx: number) => void;
  onOpenStages: () => void;
  onStart: () => void;
  onOpenUpgrades: () => void;
  onClaimDaily: () => void;
  onToggleMute: () => void;
  onInstallGuideToggle?: (open: boolean) => void;
}

export function TitleOverlay({
  profile,
  selectedStage,
  dailyAvailable,
  dailyRewardAmount,
  onSelectStage,
  onOpenStages,
  onStart,
  onOpenUpgrades,
  onClaimDaily,
  onToggleMute,
  onInstallGuideToggle,
}: TitleOverlayProps) {
  const stage = STAGES[selectedStage];
  const theme = BIOME_THEMES[stage.biome];
  const totalStars = getTotalCampaignStars(profile);
  const readyQuests = getUnclaimedReadyQuestCount(profile);
  const stageStars = profile.stageStars[selectedStage] ?? 0;

  // Build ordered list of unlocked stage indices for crisp < / > cycling
  const unlockedIndices = STAGES.map((_, idx) => idx).filter((idx) =>
    isStageUnlocked(profile, idx)
  );
  const curPos = unlockedIndices.indexOf(selectedStage);
  const canStepPrev = curPos > 0;
  const canStepNext = curPos >= 0 && curPos < unlockedIndices.length - 1;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between gap-2 p-3 sm:p-5 lg:px-10 lg:py-5 overflow-hidden">
      {/* Subtle directional readability scrims on left & bottom margins so center/right city stays sunlit */}
      <div
        aria-hidden="true"
        className="fixed inset-y-0 left-0 w-full sm:w-[46%] max-w-xl bg-gradient-to-r from-[#091424]/82 via-[#091424]/48 to-transparent pointer-events-none -z-10"
      />
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#091424]/78 to-transparent pointer-events-none -z-10"
      />

      {/* Top Bar: Quiet Gold Balance + Daily Bonus + Install & Mute */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#101D30]/95 border border-[#F59E0B]/45 shadow-[0_6px_18px_rgba(8,15,28,0.48)]">
            <CoinIcon className="w-5 h-5" />
            <span
              data-testid="title-coins"
              className="font-display font-bold text-base sm:text-lg tabular-nums text-[#FEF3C7]"
            >
              {Math.round(profile.coins)}
            </span>
            {profile.bestScore > 0 && (
              <>
                <span className="text-slate-500 mx-0.5" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  Best {Math.round(profile.bestScore)}
                </span>
              </>
            )}
          </div>

          {dailyAvailable && (
            <button
              type="button"
              data-testid="daily-claim"
              onClick={onClaimDaily}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F766E] hover:bg-[#14B8A6] active:scale-95 border border-[#5EEAD4]/55 text-[#FFFDF7] font-display font-bold text-xs sm:text-sm shadow-[0_6px_18px_rgba(8,15,28,0.45)] transition-transform cursor-pointer whitespace-nowrap"
            >
              <CoinIcon className="w-4 h-4" />
              <span>
                Day {Math.min(7, profile.dailyStreak + 1)} · +{dailyRewardAmount}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton onModalToggle={onInstallGuideToggle} />
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={profile.muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto w-10 h-10 shrink-0 rounded-xl bg-[#101D30]/95 border border-white/15 flex items-center justify-center hover:bg-[#1B2D47] active:scale-95 transition-transform shadow-[0_6px_18px_rgba(8,15,28,0.45)] cursor-pointer"
          >
            <SoundIcon muted={profile.muted} className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Asymmetric Left-Third Hero Title & Compact Stage Selector Card */}
      <div className="my-auto max-w-md pointer-events-auto">
        <CraterDropLogo className="w-52 sm:w-64 lg:w-72 h-auto -ml-1.5 drop-shadow-[0_10px_22px_rgba(9,16,28,0.55)]" />

        {/* Scalable 21-Stage Biome Selector Card */}
        <div
          className="mt-2.5 mb-3 sm:mt-4 sm:mb-4 rounded-2xl bg-[#101D30]/92 border border-white/18 p-3 shadow-[0_12px_28px_rgba(8,15,28,0.52)]"
          role="region"
          aria-label="Selected Stage"
        >
          {/* Card Header: Biome label + World Map Button */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: stage.isEndless ? '#5EEAD4' : theme.badgeHex }}
                aria-hidden="true"
              />
              <span className="font-display font-bold text-[11px] sm:text-xs uppercase tracking-wide text-slate-200 truncate">
                {stage.isEndless ? 'Endless Mode' : theme.name}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenStages}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A2D4A] hover:bg-[#233C63] border border-white/15 text-xs font-display font-bold text-[#FEF3C7] transition-colors cursor-pointer shrink-0"
            >
              <StarIcon filled className="w-3.5 h-3.5" />
              <span className="tabular-nums">{totalStars}/{CAMPAIGN_STAGE_COUNT * 3}</span>
              <span className="text-slate-400">·</span>
              <span>Stages</span>
            </button>
          </div>

          {/* Active Stage Switcher Row */}
          <div className="flex items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              disabled={!canStepPrev}
              onClick={() => canStepPrev && onSelectStage(unlockedIndices[curPos - 1])}
              aria-label="Previous unlocked stage"
              className={`w-9 h-9 rounded-xl border flex items-center justify-center font-display font-extrabold text-base shrink-0 ${
                canStepPrev
                  ? 'bg-[#172840] hover:bg-[#213757] border-white/15 text-[#FFFDF7] cursor-pointer'
                  : 'bg-[#0C1626] border-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              ‹
            </button>

            <div className="min-w-0 flex-1 text-center">
              <div className="font-display font-extrabold text-base sm:text-lg text-[#FFFDF7] truncate">
                {stage.isEndless
                  ? stage.name
                  : `Stage ${stage.id + 1}: ${stage.name}`}
              </div>
              <div className="flex items-center justify-center gap-1.5 mt-0.5">
                {stage.isEndless ? (
                  <span className="text-xs font-semibold text-[#5EEAD4]">
                    90s Wave Blitz
                  </span>
                ) : (
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <StarIcon key={s} filled={s <= stageStars} className="w-3.5 h-3.5" />
                    ))}
                  </div>
                )}
                {stage.hasRival && (
                  <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#4C1D30] text-[#FDA4AF]">
                    Rival
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={!canStepNext}
              onClick={() => canStepNext && onSelectStage(unlockedIndices[curPos + 1])}
              aria-label="Next unlocked stage"
              className={`w-9 h-9 rounded-xl border flex items-center justify-center font-display font-extrabold text-base shrink-0 ${
                canStepNext
                  ? 'bg-[#172840] hover:bg-[#213757] border-white/15 text-[#FFFDF7] cursor-pointer'
                  : 'bg-[#0C1626] border-white/8 text-slate-500 cursor-not-allowed'
              }`}
            >
              ›
            </button>
          </div>

          <p className="mt-2 text-xs font-semibold text-slate-200 text-center truncate">
            {stage.quotas.map((q) => `${q.target} ${q.label}`).join(' · ')}
          </p>
        </div>

        {/* Primary Play CTA + Secondary Workshop Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-8 py-3 sm:py-3.5 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] active:translate-y-0.5 text-[#0B1524] font-display font-extrabold text-lg sm:text-xl tracking-wide shadow-[0_5px_0_#B45309,0_12px_28px_rgba(8,15,28,0.5)] transition-transform cursor-pointer whitespace-nowrap"
          >
            PLAY
          </button>

          <button
            type="button"
            onClick={onOpenUpgrades}
            className="relative px-5 py-3 sm:py-3.5 rounded-2xl bg-[#101D30]/95 hover:bg-[#192C48] active:translate-y-0.5 text-[#FFFDF7] border border-white/25 font-display font-bold text-sm sm:text-base shadow-[0_4px_0_#070D17,0_10px_22px_rgba(8,15,28,0.45)] transition-transform cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
          >
            <span>Workshop</span>
            {readyQuests > 0 && (
              <span
                aria-label={`${readyQuests} quests ready to claim`}
                className="px-1.5 py-0.5 rounded-md bg-[#F59E0B] text-[#0B1524] font-display font-extrabold text-xs leading-none tabular-nums"
              >
                {readyQuests}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Safe Margin: Flat Single-Line Control Hint */}
      <div className="shrink-0 text-xs sm:text-sm font-semibold text-[#FFFDF7] hud-text-shadow tracking-wide">
        Drag or WASD to Steer · 1–3 Boosters · P Pause
      </div>
    </div>
  );
}
