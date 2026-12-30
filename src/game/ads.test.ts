import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTriggerMidgameAd,
  detectAdProvider,
  MIDGAME_COOLDOWN_MS,
  PortalAdBridge,
  sanitizeAdMobUnitId,
  type PortalHostWindow,
} from './ads.ts';

test('detectAdProvider selects the active host SDK or defaults to preview', () => {
  assert.equal(detectAdProvider({}), 'preview');
  assert.equal(
    detectAdProvider({ CrazyGames: { SDK: { ad: { requestAd: () => {} } } } }),
    'crazygames'
  );
  assert.equal(
    detectAdProvider({ PokiSDK: { rewardedBreak: async () => true } }),
    'poki'
  );
  assert.equal(
    detectAdProvider({ adBreak: () => {} }),
    'h5ads'
  );
  assert.equal(
    detectAdProvider({
      Capacitor: { Plugins: { AdMob: { showRewardVideoAd: async () => ({ amount: 1 }) } } },
    }),
    'admob'
  );
});

test('PortalAdBridge returns preview fallback when standalone', async () => {
  const bridge = new PortalAdBridge({});
  const result = await bridge.showRewardedAd('double_coins');
  assert.equal(result.provider, 'preview');
  assert.equal(result.usedPreview, true);
  assert.equal(result.rewarded, false);
});

test('PortalAdBridge runs CrazyGames rewarded flow with lifecycle audio hooks', async () => {
  const events: string[] = [];
  const host: PortalHostWindow = {
    CrazyGames: {
      SDK: {
        game: {
          gameplayStart: () => events.push('cg:start'),
          gameplayStop: () => events.push('cg:stop'),
          happytime: () => events.push('cg:happy'),
        },
        ad: {
          requestAd: (_type, cbs) => {
            cbs?.adStarted?.();
            cbs?.adFinished?.();
          },
        },
      },
    },
  };

  const bridge = new PortalAdBridge(host);
  bridge.setLifecycleHooks({
    onAdStarted: () => events.push('mute'),
    onAdEnded: () => events.push('unmute'),
  });

  bridge.gameplayStart();
  const res = await bridge.showRewardedAd('second_chance');
  bridge.happytime();

  assert.equal(res.provider, 'crazygames');
  assert.equal(res.rewarded, true);
  assert.equal(res.usedPreview, false);
  assert.deepEqual(events, ['cg:start', 'cg:stop', 'mute', 'unmute', 'cg:happy']);
});

test('PortalAdBridge runs Poki and Google H5 Ads rewarded breaks cleanly', async () => {
  const pokiBridge = new PortalAdBridge({
    PokiSDK: {
      rewardedBreak: async (fn) => {
        fn?.();
        return true;
      },
    },
  });
  const pokiRes = await pokiBridge.showRewardedAd('booster_refill');
  assert.equal(pokiRes.provider, 'poki');
  assert.equal(pokiRes.rewarded, true);
  assert.equal(pokiRes.usedPreview, false);

  const h5Bridge = new PortalAdBridge({
    adBreak: (cfg) => {
      cfg.beforeAd?.();
      cfg.beforeReward?.(() => {
        cfg.adViewed?.();
      });
      cfg.afterAd?.();
      cfg.adBreakDone?.({ breakStatus: 'viewed' });
    },
  });
  const h5Res = await h5Bridge.showRewardedAd('workshop_chest');
  assert.equal(h5Res.provider, 'h5ads');
  assert.equal(h5Res.rewarded, true);
  assert.equal(h5Res.usedPreview, false);
});

test('midgame interstitial respects 2-minute player cooldown', async () => {
  assert.equal(canTriggerMidgameAd(0, 10_000), true);
  assert.equal(canTriggerMidgameAd(10_000, 10_000 + MIDGAME_COOLDOWN_MS - 1), false);
  assert.equal(canTriggerMidgameAd(10_000, 10_000 + MIDGAME_COOLDOWN_MS), true);

  let shown = 0;
  const bridge = new PortalAdBridge({
    PokiSDK: {
      rewardedBreak: async () => true,
      commercialBreak: async () => {
        shown += 1;
      },
    },
  });
  assert.equal(await bridge.showMidgameAd(100_000), true);
  assert.equal(await bridge.showMidgameAd(150_000), false);
  assert.equal(await bridge.showMidgameAd(250_000), true);
  assert.equal(shown, 2);
});

test('sanitizeAdMobUnitId accepts valid AdMob ad unit IDs and rejects App IDs or malformed values', () => {
  assert.equal(
    sanitizeAdMobUnitId('  ca-app-pub-4999882483206406/7128123456  '),
    'ca-app-pub-4999882483206406/7128123456'
  );
  // App ID uses '~' instead of '/' and must be rejected so AdMob safely falls back
  assert.equal(sanitizeAdMobUnitId('ca-app-pub-4999882483206406~2451234567'), '');
  assert.equal(sanitizeAdMobUnitId('javascript:alert(1)'), '');
  assert.equal(sanitizeAdMobUnitId(''), '');
});

test('PortalAdBridge recovers cleanly and unmutes audio when an external ad SDK throws', async () => {
  let unmuted = false;
  const bridge = new PortalAdBridge({
    CrazyGames: {
      SDK: {
        ad: {
          requestAd: () => {
            throw new Error('Blocked by extension');
          },
        },
      },
    },
  });
  bridge.setLifecycleHooks({
    onAdEnded: () => {
      unmuted = true;
    },
  });

  const res = await bridge.showRewardedAd('double_coins');
  assert.equal(res.rewarded, false);
  assert.equal(unmuted, true);
});
