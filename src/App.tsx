import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GameOverModal,
  PauseModal,
  RewardedAdPreview,
  StagesModal,
  UpgradesModal,
  type RewardedAdRequest,
} from './components/Modals';
import { PlayingHud } from './components/PlayingHud';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleOverlay } from './components/TitleOverlay';
import { portalAdBridge, type RewardPlacement } from './game/ads';
import { CraterGameEngine } from './game/engine';
import {
  buyOrEquipSkin,
  canClaimDailyReward,
  claimDailyReward,
  claimQuestReward,
  createInitialQuotas,
  getDailyRewardAmount,
  isStageUnlocked,
  loadProfile,
  purchaseUpgrade,
  saveProfile,
} from './game/rules';
import { CAMPAIGN_STAGE_COUNT, STAGES } from './game/stages';
import type {
  BoosterId,
  CraterSkinId,
  HudSnapshot,
  OverlayTelemetry,
  PlayerProfile,
  QuestId,
  RunSummary,
  UpgradeLevels,
} from './game/types';

function createInitialHud(profile: PlayerProfile): HudSnapshot {
  const stage = STAGES[0];
  return {
    phase: 'title',
    outcome: null,
    stageIndex: 0,
    stageName: stage.name,
    biome: stage.biome,
    isEndless: Boolean(stage.isEndless),
    score: 0,
    runCoins: 0,
    totalCoins: profile.coins,
    timeLeft: stage.baseTimeSec,
    maxTime: stage.baseTimeSec,
    craterLevel: 1,
    levelProgress: 0,
    craterRadius: 1.55,
    combo: 0,
    maxCombo: 0,
    feverTimer: 0,
    swallowedCount: 0,
    quotas: createInitialQuotas(0),
    boosters: { ...profile.boosters },
    activeBoosters: { magnet: 0, freeze: 0, grow: 0 },
    stunTimer: 0,
    rivalAlive: false,
    rivalRadius: 1.5,
    calloutText: '',
    calloutId: 0,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CraterGameEngine | null>(null);

  // Direct DOM refs for 60Hz floating thumbstick & off-screen quota compass (zero React re-renders)
  const thumbBaseRef = useRef<HTMLDivElement | null>(null);
  const thumbKnobRef = useRef<HTMLDivElement | null>(null);
  const targetArrowRef = useRef<HTMLDivElement | null>(null);
  const targetPointerRef = useRef<HTMLSpanElement | null>(null);
  const targetLabelRef = useRef<HTMLSpanElement | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [selectedStage, setSelectedStage] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(profile));
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [upgradesOpen, setUpgradesOpen] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [rewardedRequest, setRewardedRequest] = useState<RewardedAdRequest | null>(null);

  const commitProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveProfile(next);
      engineRef.current?.syncProfile(next);
      return next;
    });
  }, []);

  const applyOverlayTelemetry = useCallback((t: OverlayTelemetry) => {
    const thumbBase = thumbBaseRef.current;
    const thumbKnob = thumbKnobRef.current;
    if (thumbBase && thumbKnob) {
      if (t.thumbActive) {
        thumbBase.style.display = 'flex';
        thumbBase.style.transform = `translate3d(${Math.round(t.thumbOriginX - 48)}px, ${Math.round(t.thumbOriginY - 48)}px, 0)`;
        const dx = t.thumbCurrentX - t.thumbOriginX;
        const dy = t.thumbCurrentY - t.thumbOriginY;
        const dist = Math.hypot(dx, dy);
        const maxOffset = 34;
        const clampedX = dist > maxOffset ? (dx / dist) * maxOffset : dx;
        const clampedY = dist > maxOffset ? (dy / dist) * maxOffset : dy;
        thumbKnob.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
      } else {
        thumbBase.style.display = 'none';
      }
    }

    const arrow = targetArrowRef.current;
    const pointer = targetPointerRef.current;
    const label = targetLabelRef.current;
    if (arrow && pointer && label) {
      if (t.targetVisible) {
        arrow.style.display = 'inline-flex';
        arrow.style.transform = `translate3d(${Math.round(t.targetX)}px, ${Math.round(t.targetY)}px, 0) translate(-50%, -50%)`;
        pointer.style.transform = `rotate(${t.targetAngleRad.toFixed(3)}rad)`;
        if (label.textContent !== t.targetLabel) {
          label.textContent = t.targetLabel;
        }
      } else {
        arrow.style.display = 'none';
      }
    }
  }, []);

  // Mount Three.js WebGL engine strictly once
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const engine = new CraterGameEngine(mountEl, profileRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOverlayTelemetry: applyOverlayTelemetry,
      onRunEnd: (summary) => {
        setRunSummary(summary);
      },
      onProfileDelta: (delta) => {
        commitProfile((prev) => {
          const nextBoosters = { ...prev.boosters };
          if (delta.boosterUsed) {
            nextBoosters[delta.boosterUsed] = Math.max(0, nextBoosters[delta.boosterUsed] - 1);
          }
          const nextStars = { ...prev.stageStars };
          let highestUnlocked = prev.highestUnlockedStage;
          if (delta.stageCleared) {
            const { stageIndex, stars } = delta.stageCleared;
            nextStars[stageIndex] = Math.max(nextStars[stageIndex] ?? 0, stars);
            if (stageIndex < CAMPAIGN_STAGE_COUNT) {
              highestUnlocked = Math.min(
                CAMPAIGN_STAGE_COUNT - 1,
                Math.max(highestUnlocked, stageIndex + 1)
              );
            }
          }
          const nextStats = delta.statsDelta
            ? {
                totalSwallowed:
                  prev.stats.totalSwallowed + (delta.statsDelta.swallowedDelta ?? 0),
                rivalsSwallowed:
                  prev.stats.rivalsSwallowed + (delta.statsDelta.rivalsDelta ?? 0),
                bestCombo: Math.max(
                  prev.stats.bestCombo,
                  delta.statsDelta.bestCombo ?? 0
                ),
                runsPlayed: prev.stats.runsPlayed + (delta.statsDelta.runsDelta ?? 0),
              }
            : prev.stats;
          return {
            ...prev,
            coins: Math.max(0, prev.coins + (delta.coinsDelta ?? 0)),
            bestScore:
              delta.bestScore !== undefined
                ? Math.max(prev.bestScore, delta.bestScore)
                : prev.bestScore,
            highestUnlockedStage: highestUnlocked,
            stageStars: nextStars,
            boosters: nextBoosters,
            stats: nextStats,
          };
        });
      },
    });

    engineRef.current = engine;

    // Initialize portal/native ad SDK if hosted on CrazyGames, Poki, Google H5 Ads, or Capacitor
    portalAdBridge.setLifecycleHooks({
      onAdStarted: () => {
        engineRef.current?.setAdAudioMuted(true);
      },
      onAdEnded: () => {
        engineRef.current?.setAdAudioMuted(false);
      },
    });
    void portalAdBridge.init().then(() => {
      portalAdBridge.loadingFinished();
    });

    // Support ?autostart=1 to jump directly into active gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startRun(0, true);
    }

    return () => {
      portalAdBridge.gameplayStop();
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitProfile, applyOverlayTelemetry]);

  // Sync portal gameplayStart / gameplayStop & victory happytime signals
  useEffect(() => {
    if (hud.phase === 'playing') {
      portalAdBridge.gameplayStart();
    } else {
      portalAdBridge.gameplayStop();
    }
  }, [hud.phase]);

  useEffect(() => {
    if (runSummary && (runSummary.outcome === 'victory' || runSummary.isNewBest)) {
      portalAdBridge.happytime();
    }
  }, [runSummary]);

  // Prevent canvas drags & game hotkeys from bleeding through open modals
  useEffect(() => {
    engineRef.current?.setModalBlocking(
      upgradesOpen || stagesOpen || installGuideOpen || Boolean(rewardedRequest)
    );
  }, [upgradesOpen, stagesOpen, installGuideOpen, rewardedRequest]);

  const handleToggleMute = useCallback(() => {
    commitProfile((prev) => ({ ...prev, muted: !prev.muted }));
  }, [commitProfile]);

  // Global [M] mute shortcut (ignored while typing or inside modal dialogs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleMute]);

  const handleSelectStage = (idx: number) => {
    if (!isStageUnlocked(profile, idx)) return;
    setSelectedStage(idx);
    engineRef.current?.setStagePreview(idx);
  };

  const handleStart = () => {
    setRunSummary(null);
    setUpgradesOpen(false);
    setStagesOpen(false);
    engineRef.current?.startRun(selectedStage);
  };

  const handleRestart = () => {
    setRunSummary(null);
    setUpgradesOpen(false);
    setStagesOpen(false);
    engineRef.current?.startRun(hud.stageIndex);
  };

  const handleNextStage = () => {
    const nextIdx = Math.min(CAMPAIGN_STAGE_COUNT - 1, hud.stageIndex + 1);
    setSelectedStage(nextIdx);
    setRunSummary(null);
    setUpgradesOpen(false);
    setStagesOpen(false);
    void portalAdBridge.showMidgameAd().finally(() => {
      engineRef.current?.startRun(nextIdx);
    });
  };

  const handleGoTitle = () => {
    setRunSummary(null);
    setUpgradesOpen(false);
    setStagesOpen(false);
    engineRef.current?.goToTitle();
  };

  const handleBuyUpgrade = (kind: keyof UpgradeLevels) => {
    commitProfile((prev) => purchaseUpgrade(prev, kind) ?? prev);
  };

  const handleBuyOrEquipSkin = (skinId: CraterSkinId) => {
    commitProfile((prev) => buyOrEquipSkin(prev, skinId) ?? prev);
  };

  const handleClaimQuest = (questId: QuestId) => {
    commitProfile((prev) => claimQuestReward(prev, questId) ?? prev);
  };

  const handleClaimDaily = () => {
    commitProfile((prev) => {
      const res = claimDailyReward(prev);
      return res ? res.profile : prev;
    });
  };

  const handleActivateBooster = (id: BoosterId) => {
    engineRef.current?.activateBooster(id);
  };

  const triggerRewardedPlacement = (
    placement: RewardPlacement,
    request: RewardedAdRequest,
    onDismissed?: () => void
  ) => {
    void portalAdBridge.showRewardedAd(placement).then((res) => {
      if (res.usedPreview) {
        setRewardedRequest(request);
      } else if (res.rewarded) {
        request.onComplete();
      } else {
        onDismissed?.();
      }
    });
  };

  const handleRefillBooster = (id: BoosterId) => {
    engineRef.current?.setPaused(true);
    const labelMap: Record<BoosterId, string> = {
      magnet: 'Magnet Booster Refill',
      freeze: 'Time Freeze Refill',
      grow: 'Mega Vortex Refill',
    };
    triggerRewardedPlacement(
      'booster_refill',
      {
        label: labelMap[id],
        rewardText: 'Receive +2 booster charges immediately.',
        boosterId: id,
        onComplete: () => {
          commitProfile((prev) => ({
            ...prev,
            boosters: {
              ...prev.boosters,
              [id]: prev.boosters[id] + 2,
            },
          }));
          setRewardedRequest(null);
          engineRef.current?.setPaused(false);
        },
      },
      () => engineRef.current?.setPaused(false)
    );
  };

  const handleClaimDoubleCoins = () => {
    if (!runSummary || runSummary.doubledClaimed) return;
    const extra = runSummary.runCoins + runSummary.bonusCoins;
    triggerRewardedPlacement('double_coins', {
      label: 'Double Run Payout',
      rewardText: `Earn an extra +${extra} Gold Coins for Crater Workshop.`,
      onComplete: () => {
        commitProfile((prev) => ({ ...prev, coins: prev.coins + extra }));
        setRunSummary((prev) => (prev ? { ...prev, doubledClaimed: true } : prev));
        setRewardedRequest(null);
      },
    });
  };

  const handleClaimSecondChance = () => {
    if (!runSummary || runSummary.revivedOnce) return;
    triggerRewardedPlacement('second_chance', {
      label: 'Second Chance Extension',
      rewardText: 'Add +18 seconds to finish your remaining city targets.',
      onComplete: () => {
        setRewardedRequest(null);
        setRunSummary(null);
        engineRef.current?.continueWithSecondChance();
      },
    });
  };

  const handleRewardedWorkshopCoins = () => {
    triggerRewardedPlacement('workshop_chest', {
      label: 'Bonus Coin Chest',
      rewardText: 'Collect +100 Gold Coins to upgrade your vortex.',
      onComplete: () => {
        commitProfile((prev) => ({ ...prev, coins: prev.coins + 100 }));
        setRewardedRequest(null);
      },
    });
  };

  const dailyAvailable = canClaimDailyReward(profile);
  const dailyRewardAmount = getDailyRewardAmount(profile.dailyStreak);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1D4E78]">
      {/* Isolated WebGL Canvas Mount (never re-rendered on React HUD state updates) */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleOverlay
          profile={profile}
          selectedStage={selectedStage}
          dailyAvailable={dailyAvailable}
          dailyRewardAmount={dailyRewardAmount}
          onSelectStage={handleSelectStage}
          onOpenStages={() => setStagesOpen(true)}
          onStart={handleStart}
          onOpenUpgrades={() => setUpgradesOpen(true)}
          onClaimDaily={handleClaimDaily}
          onToggleMute={handleToggleMute}
          onInstallGuideToggle={setInstallGuideOpen}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud.phase === 'playing' && (
        <PlayingHud
          hud={hud}
          muted={profile.muted}
          thumbBaseRef={thumbBaseRef}
          thumbKnobRef={thumbKnobRef}
          targetArrowRef={targetArrowRef}
          targetPointerRef={targetPointerRef}
          targetLabelRef={targetLabelRef}
          onActivateBooster={handleActivateBooster}
          onRefillBooster={handleRefillBooster}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.setPaused(true)}
          onRestart={handleRestart}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && !rewardedRequest && (
        <PauseModal
          stageName={hud.stageName}
          score={hud.score}
          swallowedCount={hud.swallowedCount}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={handleRestart}
          onTitle={handleGoTitle}
        />
      )}

      {/* Victory / Game Over Modal */}
      {hud.phase === 'gameover' && runSummary && !upgradesOpen && (
        <GameOverModal
          summary={runSummary}
          onPlayAgain={handleRestart}
          onNextStage={handleNextStage}
          onOpenUpgrades={() => setUpgradesOpen(true)}
          onClaimDoubleCoins={handleClaimDoubleCoins}
          onClaimSecondChance={handleClaimSecondChance}
          onTitle={handleGoTitle}
        />
      )}

      {/* World Stage Map Modal (20 Campaign Stages across 4 Biomes + Endless) */}
      {stagesOpen && (
        <StagesModal
          profile={profile}
          selectedStage={selectedStage}
          onSelectStage={handleSelectStage}
          onClose={() => setStagesOpen(false)}
        />
      )}

      {/* Meta-Upgrade, Skins & Milestone Quests Workshop Modal */}
      {upgradesOpen && (
        <UpgradesModal
          profile={profile}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onClaimQuest={handleClaimQuest}
          onRewardedCoins={handleRewardedWorkshopCoins}
          onClose={() => setUpgradesOpen(false)}
        />
      )}

      {/* Opt-In Rewarded Ad Placement Preview */}
      {rewardedRequest && (
        <RewardedAdPreview
          request={rewardedRequest}
          onCancel={() => {
            setRewardedRequest(null);
            if (hud.phase === 'paused') {
              engineRef.current?.setPaused(false);
            }
          }}
        />
      )}
      {/* Non-intrusive offline connectivity badge (hidden when online) */}
      <OfflineIndicator />
    </main>
  );
}
