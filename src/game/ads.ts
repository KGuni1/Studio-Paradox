/**
 * Unified Zero-Dependency Monetization & Portal Lifecycle Bridge for Crater Drop.
 *
 * Automatically integrates at runtime with whichever free or native distribution channel
 * hosts the game:
 *  - CrazyGames SDK v3 (window.CrazyGames.SDK)
 *  - Poki SDK (window.PokiSDK)
 *  - Google H5 Games Ads / AdSense for Games (window.adBreak)
 *  - Capacitor AdMob native plugin (window.Capacitor.Plugins.AdMob)
 *
 * When running standalone (e.g., direct web / PWA without a portal SDK injected),
 * cleanly signals `usedPreview: true` so the in-app Rewarded Placement Preview runs.
 */

export type AdProvider = 'crazygames' | 'poki' | 'h5ads' | 'admob' | 'preview';

export type RewardPlacement =
  | 'double_coins'
  | 'second_chance'
  | 'booster_refill'
  | 'workshop_chest';

export interface RewardAdResult {
  provider: AdProvider;
  rewarded: boolean;
  usedPreview: boolean;
}

export interface AdLifecycleHooks {
  onAdStarted?: () => void;
  onAdEnded?: () => void;
}

interface CrazyGamesSDK {
  init?: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
  ad?: {
    requestAd?: (
      type: 'midgame' | 'rewarded',
      callbacks?: {
        adStarted?: () => void;
        adFinished?: () => void;
        adError?: (error: unknown) => void;
      }
    ) => void;
  };
}

interface PokiSDK {
  init?: () => Promise<void>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  commercialBreak?: (fn?: () => void) => Promise<void>;
  rewardedBreak?: (fn?: () => void) => Promise<boolean>;
}

interface H5AdBreakConfig {
  type: 'start' | 'pause' | 'next' | 'browse' | 'reward';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: { breakStatus?: string }) => void;
}

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  prepareRewardVideoAd?: (options: { adId: string; isTesting?: boolean }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number }>;
}

export interface PortalHostWindow {
  CrazyGames?: { SDK?: CrazyGamesSDK };
  PokiSDK?: PokiSDK;
  adBreak?: (config: H5AdBreakConfig) => void;
  Capacitor?: { Plugins?: { AdMob?: CapacitorAdMobPlugin } };
}

export const MIDGAME_COOLDOWN_MS = 120_000;
const REWARD_AD_TIMEOUT_MS = 20_000;
const MIDGAME_AD_TIMEOUT_MS = 10_000;

/**
 * Validates that a configured AdMob Rewarded Ad Unit ID matches Google's
 * strict `ca-app-pub-<publisher>/<slot>` format (rejecting App IDs with `~`
 * or malformed strings so AdMob safely falls back to Google's test ad unit).
 */
export function sanitizeAdMobUnitId(raw: string | undefined): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return /^ca-app-pub-\d{10,20}\/\d{6,20}$/.test(trimmed) ? trimmed : '';
}

export function detectAdProvider(host: PortalHostWindow): AdProvider {
  if (host.CrazyGames?.SDK && (typeof host.CrazyGames.SDK.init === 'function' || typeof host.CrazyGames.SDK.ad?.requestAd === 'function')) {
    return 'crazygames';
  }
  if (host.PokiSDK && (typeof host.PokiSDK.init === 'function' || typeof host.PokiSDK.rewardedBreak === 'function')) {
    return 'poki';
  }
  if (typeof host.adBreak === 'function') return 'h5ads';
  if (host.Capacitor?.Plugins?.AdMob?.showRewardVideoAd) return 'admob';
  return 'preview';
}

export function canTriggerMidgameAd(lastShownAtMs: number, nowMs: number): boolean {
  if (lastShownAtMs <= 0) return true;
  return nowMs - lastShownAtMs >= MIDGAME_COOLDOWN_MS;
}

export class PortalAdBridge {
  private host: PortalHostWindow;
  private initialized = false;
  private gameplayActive = false;
  private lastMidgameAt = 0;
  private hooks: AdLifecycleHooks = {};
  private admobRewardUnitId: string;

  constructor(host?: PortalHostWindow, admobRewardUnitId = '') {
    this.host = host ?? (typeof window !== 'undefined' ? (window as unknown as PortalHostWindow) : {});
    this.admobRewardUnitId = sanitizeAdMobUnitId(admobRewardUnitId);
  }

  public setLifecycleHooks(hooks: AdLifecycleHooks): void {
    this.hooks = hooks;
  }

  public getProvider(): AdProvider {
    return detectAdProvider(this.host);
  }

  public async init(): Promise<AdProvider> {
    const provider = this.getProvider();
    if (this.initialized) return provider;
    this.initialized = true;

    try {
      if (provider === 'crazygames') {
        await this.host.CrazyGames?.SDK?.init?.();
      } else if (provider === 'poki') {
        await this.host.PokiSDK?.init?.();
      } else if (provider === 'admob') {
        await this.host.Capacitor?.Plugins?.AdMob?.initialize?.({
          initializeForTesting: !this.admobRewardUnitId,
        });
      }
    } catch {
      // Never block gameplay boot if portal SDK initialization fails
    }

    return provider;
  }

  public loadingFinished(): void {
    try {
      this.host.CrazyGames?.SDK?.game?.loadingStop?.();
      this.host.PokiSDK?.gameLoadingFinished?.();
    } catch {
      // Ignore portal telemetry errors
    }
  }

  public gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      this.host.CrazyGames?.SDK?.game?.gameplayStart?.();
      this.host.PokiSDK?.gameplayStart?.();
    } catch {
      // Ignore portal telemetry errors
    }
  }

  public gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      this.host.CrazyGames?.SDK?.game?.gameplayStop?.();
      this.host.PokiSDK?.gameplayStop?.();
    } catch {
      // Ignore portal telemetry errors
    }
  }

  public happytime(): void {
    try {
      this.host.CrazyGames?.SDK?.game?.happytime?.();
    } catch {
      // Ignore portal telemetry errors
    }
  }

  /**
   * Attempts to show a native/portal rewarded video ad.
   * Returns `usedPreview: true` when no external ad SDK is active so the app
   * can cleanly render its built-in Rewarded Placement Preview.
   */
  public async showRewardedAd(placement: RewardPlacement): Promise<RewardAdResult> {
    const provider = this.getProvider();

    if (provider === 'preview') {
      return { provider: 'preview', rewarded: false, usedPreview: true };
    }

    this.gameplayStop();

    if (provider === 'crazygames') {
      const sdk = this.host.CrazyGames?.SDK;
      if (!sdk?.ad?.requestAd) {
        return { provider: 'preview', rewarded: false, usedPreview: true };
      }
      return new Promise<RewardAdResult>((resolve) => {
        let settled = false;
        const finish = (rewarded: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.hooks.onAdEnded?.();
          resolve({ provider: 'crazygames', rewarded, usedPreview: false });
        };
        const timer = setTimeout(() => finish(false), REWARD_AD_TIMEOUT_MS);

        try {
          sdk.ad?.requestAd?.('rewarded', {
            adStarted: () => this.hooks.onAdStarted?.(),
            adFinished: () => finish(true),
            adError: () => finish(false),
          });
        } catch {
          finish(false);
        }
      });
    }

    if (provider === 'poki') {
      try {
        const rewarded = Boolean(
          await this.host.PokiSDK?.rewardedBreak?.(() => {
            this.hooks.onAdStarted?.();
          })
        );
        this.hooks.onAdEnded?.();
        return { provider: 'poki', rewarded, usedPreview: false };
      } catch {
        this.hooks.onAdEnded?.();
        return { provider: 'poki', rewarded: false, usedPreview: false };
      }
    }

    if (provider === 'h5ads' && typeof this.host.adBreak === 'function') {
      return new Promise<RewardAdResult>((resolve) => {
        let settled = false;
        let rewarded = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.hooks.onAdEnded?.();
          resolve({ provider: 'h5ads', rewarded, usedPreview: false });
        };
        const timer = setTimeout(() => done(), REWARD_AD_TIMEOUT_MS);

        try {
          this.host.adBreak?.({
            type: 'reward',
            name: placement,
            beforeAd: () => this.hooks.onAdStarted?.(),
            afterAd: () => this.hooks.onAdEnded?.(),
            beforeReward: (showAdFn) => showAdFn(),
            adViewed: () => {
              rewarded = true;
            },
            adDismissed: () => {
              rewarded = false;
            },
            adBreakDone: () => done(),
          });
        } catch {
          done();
        }
      });
    }

    if (provider === 'admob') {
      const admob = this.host.Capacitor?.Plugins?.AdMob;
      try {
        this.hooks.onAdStarted?.();
        // Uses Google's official Android test rewarded unit if VITE_ADMOB_REWARDED_ID is not set
        const adId = this.admobRewardUnitId || 'ca-app-pub-3940256099942544/5224354917';
        await admob?.prepareRewardVideoAd?.({ adId, isTesting: !this.admobRewardUnitId });
        const reward = await admob?.showRewardVideoAd?.();
        this.hooks.onAdEnded?.();
        return {
          provider: 'admob',
          rewarded: Boolean(reward),
          usedPreview: false,
        };
      } catch {
        this.hooks.onAdEnded?.();
        return { provider: 'admob', rewarded: false, usedPreview: false };
      }
    }

    return { provider: 'preview', rewarded: false, usedPreview: true };
  }

  /**
   * Optional non-intrusive commercial break between stages (only runs on portals
   * with a live SDK and respects a 2-minute player-friendly cooldown).
   */
  public async showMidgameAd(nowMs = Date.now()): Promise<boolean> {
    const provider = this.getProvider();
    if (provider === 'preview' || !canTriggerMidgameAd(this.lastMidgameAt, nowMs)) {
      return false;
    }

    this.lastMidgameAt = nowMs;
    this.gameplayStop();

    if (provider === 'crazygames') {
      return new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.hooks.onAdEnded?.();
          resolve(ok);
        };
        const timer = setTimeout(() => finish(false), MIDGAME_AD_TIMEOUT_MS);

        try {
          this.host.CrazyGames?.SDK?.ad?.requestAd?.('midgame', {
            adStarted: () => this.hooks.onAdStarted?.(),
            adFinished: () => finish(true),
            adError: () => finish(false),
          });
        } catch {
          finish(false);
        }
      });
    }

    if (provider === 'poki') {
      try {
        await this.host.PokiSDK?.commercialBreak?.(() => {
          this.hooks.onAdStarted?.();
        });
        this.hooks.onAdEnded?.();
        return true;
      } catch {
        this.hooks.onAdEnded?.();
        return false;
      }
    }

    if (provider === 'h5ads' && typeof this.host.adBreak === 'function') {
      return new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.hooks.onAdEnded?.();
          resolve(ok);
        };
        const timer = setTimeout(() => finish(false), MIDGAME_AD_TIMEOUT_MS);

        try {
          this.host.adBreak?.({
            type: 'next',
            name: 'stage_transition',
            beforeAd: () => this.hooks.onAdStarted?.(),
            afterAd: () => this.hooks.onAdEnded?.(),
            adBreakDone: () => finish(true),
          });
        } catch {
          finish(false);
        }
      });
    }

    return false;
  }
}

const configuredAdMobRewardId =
  typeof import.meta !== 'undefined' &&
  typeof (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ADMOB_REWARDED_ID === 'string'
    ? (import.meta as unknown as { env: Record<string, string> }).env.VITE_ADMOB_REWARDED_ID
    : '';

export const portalAdBridge = new PortalAdBridge(undefined, configuredAdMobRewardId);
