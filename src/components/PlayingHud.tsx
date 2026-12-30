import type { RefObject } from 'react';
import type { BoosterId, HudSnapshot } from '../game/types';
import {
  CoinIcon,
  FreezeIcon,
  GrowIcon,
  MagnetIcon,
  PauseIcon,
  PropIcon,
  RestartIcon,
  SoundIcon,
} from './GameIcons';

interface PlayingHudProps {
  hud: HudSnapshot;
  muted: boolean;
  thumbBaseRef: RefObject<HTMLDivElement | null>;
  thumbKnobRef: RefObject<HTMLDivElement | null>;
  targetArrowRef: RefObject<HTMLDivElement | null>;
  targetPointerRef: RefObject<HTMLSpanElement | null>;
  targetLabelRef: RefObject<HTMLSpanElement | null>;
  onActivateBooster: (id: BoosterId) => void;
  onRefillBooster: (id: BoosterId) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

export function PlayingHud({
  hud,
  muted,
  thumbBaseRef,
  thumbKnobRef,
  targetArrowRef,
  targetPointerRef,
  targetLabelRef,
  onActivateBooster,
  onRefillBooster,
  onToggleMute,
  onPause,
  onRestart,
}: PlayingHudProps) {
  const timeInt = Math.ceil(hud.timeLeft);
  const mins = Math.floor(timeInt / 60);
  const secs = timeInt % 60;
  const formattedTime = `${mins}:${secs.toString().padStart(2, '0')}`;
  const isUrgent = timeInt <= 10 && hud.activeBoosters.freeze <= 0;
  const isFrozen = hud.activeBoosters.freeze > 0;
  const isFever = hud.feverTimer > 0.05;

  const boosterDefs: Array<{
    id: BoosterId;
    keyNum: string;
    name: string;
    effect: string;
  }> = [
    { id: 'magnet', keyNum: '1', name: 'Magnet', effect: 'Pull Props' },
    { id: 'freeze', keyNum: '2', name: 'Freeze', effect: 'Hold Clock' },
    { id: 'grow', keyNum: '3', name: 'Mega', effect: '+35% Size' },
  ];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Direct-DOM Floating Virtual Thumbstick (updated at 60Hz without React re-renders) */}
      <div
        ref={thumbBaseRef}
        aria-hidden="true"
        style={{ display: 'none' }}
        className="fixed top-0 left-0 w-24 h-24 rounded-full border-2 border-white/40 bg-[#08101D]/28 pointer-events-none flex items-center justify-center z-10"
      >
        <div
          ref={thumbKnobRef}
          className="w-10 h-10 rounded-full bg-[#FBBF24]/90 border-2 border-[#FFFDF7] shadow-[0_2px_10px_rgba(4,9,18,0.5)]"
        />
      </div>

      {/* Direct-DOM Off-Screen Quota Target Compass Pointer */}
      <div
        ref={targetArrowRef}
        aria-hidden="true"
        style={{ display: 'none' }}
        className="fixed top-0 left-0 z-10 pointer-events-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#101D30]/92 border border-[#FBBF24]/70 shadow-[0_6px_16px_rgba(4,9,18,0.55)]"
      >
        <span
          ref={targetPointerRef}
          className="inline-flex items-center justify-center w-4 h-4 text-[#FBBF24]"
        >
          <svg viewBox="0 0 16 16" className="w-4 h-4 fill-current">
            <path d="M2 3.5L14 8L2 12.5L4.8 8L2 3.5Z" />
          </svg>
        </span>
        <span
          ref={targetLabelRef}
          className="font-display font-bold text-xs text-[#FFFDF7] whitespace-nowrap"
        />
      </div>

      {/* Top Perimeter Row: 3 compact corner/center clusters leaving center viewport unobstructed */}
      <div className="flex items-start justify-between gap-2 relative z-20">
        {/* Top-Left: Stage Target Quotas & Crater Tier Progress */}
        <div className="flex flex-col gap-2 max-w-[44vw] sm:max-w-xs">
          <div
            className="flex flex-wrap items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-xl bg-[#101D30]/90 border border-white/15 shadow-[0_6px_16px_rgba(8,15,28,0.42)]"
            aria-label="Stage Targets"
          >
            {hud.quotas.map((q) => {
              const done = q.current >= q.target;
              return (
                <div
                  key={q.category}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${
                    done ? 'bg-[#14532D]/90 text-[#BBF7D0]' : 'bg-[#1B2B44]/90 text-[#FFFDF7]'
                  }`}
                >
                  <PropIcon category={q.category} className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span className="font-display font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap">
                    {done ? '✓' : `${q.current}/${q.target}`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Crater Growth Tier Meter */}
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#101D30]/88 border border-white/12 shadow-[0_4px_12px_rgba(8,15,28,0.35)] w-fit">
            <span className="font-display font-extrabold text-xs sm:text-sm text-[#FBBF24] whitespace-nowrap tabular-nums">
              TIER {hud.craterLevel}
            </span>
            <div className="w-20 sm:w-28 h-2.5 rounded-full bg-[#08101C] overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#F59E0B] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, hud.levelProgress))})` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: Hero Countdown Timer, Score/Combo & Vortex Fever Indicator */}
        <div className="flex flex-col items-center">
          <div
            data-testid="hud-timer"
            className={`font-display font-extrabold text-3xl sm:text-4xl leading-none tabular-nums hud-numeral-stroke ${
              isFrozen
                ? 'text-[#7DD3FC]'
                : isUrgent
                  ? 'text-[#FB7185]'
                  : 'text-[#FFFDF7]'
            }`}
          >
            {formattedTime}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FFFDF7] hud-text-shadow tabular-nums">
            <span data-testid="hud-score">{Math.round(hud.score)} pts</span>
            {hud.combo >= 2 && (
              <span className="text-[#FDE047] font-display font-extrabold">
                {hud.combo}×
              </span>
            )}
          </div>
          {isFever && (
            <div
              data-testid="hud-fever"
              className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#EA580C] border border-[#FEF08A]/70 text-[#FFFDF7] font-display font-extrabold text-[11px] sm:text-xs tracking-wide tabular-nums shadow-[0_4px_12px_rgba(234,88,12,0.5)]"
            >
              FEVER {hud.feverTimer.toFixed(1)}s · 1.5×
            </div>
          )}
        </div>

        {/* Top-Right: Square Utility Icon Buttons + Run Coins (responsive on phone & desktop) */}
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2">
          <div className="order-2 sm:order-1 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-2 rounded-xl bg-[#101D30]/90 border border-[#F59E0B]/35 shadow-[0_6px_16px_rgba(8,15,28,0.4)]">
            <CoinIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span
              data-testid="hud-coins"
              className="font-display font-bold text-xs sm:text-sm tabular-nums text-[#FEF3C7]"
            >
              +{Math.round(hud.runCoins)}
            </span>
          </div>

          <div className="order-1 sm:order-2 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="pointer-events-auto w-10 h-10 rounded-xl bg-[#101D30]/90 hover:bg-[#1B2E4B] border border-white/15 flex items-center justify-center shadow-[0_4px_12px_rgba(8,15,28,0.4)] cursor-pointer"
            >
              <SoundIcon muted={muted} className="w-5 h-5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart stage"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="pointer-events-auto w-10 h-10 rounded-xl bg-[#101D30]/90 hover:bg-[#1B2E4B] border border-white/15 flex items-center justify-center shadow-[0_4px_12px_rgba(8,15,28,0.4)] cursor-pointer"
            >
              <RestartIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="pointer-events-auto w-10 h-10 rounded-xl bg-[#101D30]/90 hover:bg-[#1B2E4B] border border-white/15 flex items-center justify-center shadow-[0_4px_12px_rgba(8,15,28,0.4)] cursor-pointer"
            >
              <PauseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Upper-Center Brief Event Callout (never blocks player crater at center) */}
      {hud.calloutText && (
        <div
          key={hud.calloutId}
          className="self-center -mt-auto mb-auto pt-4 pointer-events-none relative z-20"
        >
          <div className="font-display font-extrabold text-lg sm:text-2xl text-[#FEF08A] hud-numeral-stroke tracking-wide">
            {hud.calloutText}
          </div>
        </div>
      )}

      {/* Bottom-Center Compact Booster Dock (live stock, [Key] binding, active timer, and rewarded refill when empty) */}
      <div className="self-center max-w-[calc(100vw-16px)] pointer-events-auto relative z-20 flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-2xl bg-[#101D30]/92 border border-white/15 shadow-[0_8px_24px_rgba(8,15,28,0.5)]">
        {boosterDefs.map((b) => {
          const stock = hud.boosters[b.id];
          const activeSec = hud.activeBoosters[b.id];
          const isActive = activeSec > 0.05;
          return (
            <button
              key={b.id}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                if (stock > 0) {
                  onActivateBooster(b.id);
                } else {
                  onRefillBooster(b.id);
                }
              }}
              aria-label={
                stock > 0
                  ? `Activate ${b.name} booster (${stock} left)`
                  : `Refill ${b.name} booster`
              }
              className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-xl border transition-transform active:scale-95 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#1D3557] border-[#FBBF24] text-[#FFFDF7]'
                  : stock > 0
                    ? 'bg-[#17263D] hover:bg-[#1F3352] border-white/12 text-[#FFFDF7]'
                    : 'bg-[#111B2B] hover:bg-[#1A2840] border-[#F59E0B]/40 text-slate-300'
              }`}
            >
              <span className="shrink-0">
                {b.id === 'magnet' && <MagnetIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
                {b.id === 'freeze' && <FreezeIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
                {b.id === 'grow' && <GrowIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
              </span>
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-bold text-xs sm:text-sm">
                    {b.name}
                  </span>
                  <span className="hidden sm:inline text-[11px] font-semibold text-slate-400">
                    [{b.keyNum}]
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 tabular-nums">
                  {isActive ? (
                    `${activeSec.toFixed(1)}s`
                  ) : stock > 0 ? (
                    <>
                      <span className="hidden sm:inline">{b.effect} · </span>×{stock}
                    </>
                  ) : (
                    '+2 Free'
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
