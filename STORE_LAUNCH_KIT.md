# Crater Drop — Store & Portal Launch Kit

Everything you need to submit **Crater Drop** to Web Game Portals (itch.io, CrazyGames, Poki) and Android App Stores (Amazon Appstore, Samsung Galaxy Store, Google Play).

---

## 1. Ready-to-Use Store Graphics (in this repo)
- **16:9 Cover Banner / Feature Graphic**: `src/assets/images/crater_drop_cover_1798650093155.jpg`
- **1:1 App Icon / Square Thumbnail**: `src/assets/images/crater_drop_icon_1798650094319.jpg`
- **PWA Icons**: `public/pwa-512x512.png`, `public/pwa-192x192.png`

---

## 2. Copy-Paste Store Listing Text

**Title**
> Crater Drop

**Short Description (80 chars max — Google Play / Portals)**
> Swallow sunlit miniature cities with a growing 3D black hole across 21 stages!

**Full Description**
> Steer a swirling 3D black hole across sunlit coastal towns, alpine villages, golden desert oases, and sakura twilight shrines!
>
> Start small by swallowing traffic cones, crates, and benches — then grow massive enough to devour scooters, sports cars, market stalls, yachts, and entire villas before the clock runs out.
>
> **Features:**
> - **21 Hand-Crafted Stages + Endless Frenzy** across 4 vibrant 3D worlds: Mediterranean Harbor, Alpine Village, Golden Oasis, and Sakura Twilight
> - **6 Unlockable Black Hole Skins** with glowing swirling accretion disks
> - **Tactile Upgrades & Boosters** — upgrade Radius, Speed, and Timer up to Level 10, or trigger Magnet Pull, Turbo Rush, and Freeze Clock
> - **6 Milestone Quests** and crisp 1-finger drag / mouse / WASD controls
> - **Play Offline Anywhere** — instant loading with zero account required

**Tags / Genres**
> Arcade, Action, 3D, Casual, Hole, Physics, Destruction, Singleplayer

**Controls**
> - **Mobile / Touch**: Drag anywhere on screen to steer your crater
> - **Desktop**: Move mouse, drag, or use WASD / Arrow Keys (`1` `2` `3` for Boosters, `Esc` to pause)

---

## 3. Build Your Portal ZIP & Android APK in the Cloud (Free via Codemagic)
Because `codemagic.yaml` is already included in this repo, you don't need Android Studio or local terminal commands:

1. Go to **codemagic.io** and sign in with your GitHub account.
2. Click **Add application** → select your **Crater Drop** repo.
3. *(Optional for live AdMob ads in Android)* In Codemagic → **Environment variables**, add a group (e.g. `admob`) with:
   - `ADMOB_APP_ID` = your 1st AdMob ID (`ca-app-pub-...~...`)
   - `VITE_ADMOB_REWARDED_ID` = your 2nd AdMob ID (`ca-app-pub-.../...`)
4. Click **Start new build** → choose workflow **`portal-and-android`**.
5. When it finishes (~3 minutes), download BOTH files directly from the Codemagic build page:
   - **`crater-drop-portal.zip`** → upload to itch.io, CrazyGames, Poki
   - **`crater-drop-android.apk`** → test on your Android phone & submit to Android stores

---

## 4. Upload Step-by-Step

### A. itch.io (Fastest — Live in 5 minutes)
1. Go to **itch.io/game/new**
2. Set **Kind of project** = `HTML`
3. Upload **`crater-drop-portal.zip`** and check **"This file will be played in the browser"**
4. Set **Viewport dimensions** = `1280 × 720`, check **Mobile friendly** and **Fullscreen button**
5. Upload the 16:9 cover image (`crater_drop_cover_...jpg`), paste the description above, and click **Save & view page → Public**.

### B. CrazyGames (Free Revenue Share)
1. Go to **developer.crazygames.com** → **Create new game**
2. Upload **`crater-drop-portal.zip`** (CrazyGames SDK v3 is auto-detected by `src/game/ads.ts`)
3. Upload the 16:9 cover banner + 1:1 icon, paste the description/controls, and submit for QA review.

### C. Poki (Free Revenue Share)
1. Go to **developers.poki.com** → submit your live published URL or **`crater-drop-portal.zip`** (Poki SDK is auto-detected by `src/game/ads.ts`).

### D. Android Stores (Amazon Appstore / Samsung Galaxy Store / Google Play)
1. Install **`crater-drop-android.apk`** on your phone first to verify gameplay and rewarded ads.
2. **Amazon Appstore** (`developer.amazon.com`) & **Samsung Galaxy Store** (`seller.samsungapps.com`) are **$0 to join**; **Google Play Console** (`play.google.com/console`) is a one-time $25 fee.
3. For Google Play production release, upload a signed `.aab` (you can add your Android keystore in Codemagic Code Signing to build a signed release bundle automatically).
4. **Data Safety / Privacy Note**: Crater Drop stores game progress locally on-device only and collects no personal user accounts; if AdMob is enabled, declare Advertising ID / AdMob SDK data collection in the store's Data Safety form.
