# Kelan Sahod (web app)

"When is payday?" countdown in Tagalog/English. Pure web app: **Vue 3 + TypeScript + Vant + Vite + Pinia**. No Tauri, no Rust.

## Live websites

- [GitHub Pages](https://arabernardo.github.io/kelan-sahod-web-app/)
- [Vercel](https://kelan-sahod-web-app.vercel.app/)

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The build checks TypeScript and generates `dist/`. No backend, database or secret environment variables are required.

## Structure

- `src/logic/`: pure TypeScript date and payday logic (`civil.ts`, `holidays.ts`, `season.ts`, `payday.ts`, `info.ts`, `prefs.ts`, `clock.ts`). Today is passed as a parameter.
- `src/stores/`: Pinia settings, payday and theme stores.
- `src/services/`: local storage and holiday downloads.
- `src/components/`: Vant Setup, Home and Settings screens, Snow and Confetti.
- `src/copy.ts`: Filipino and English text.
- `src/data/holidays.json`: proclaimed holidays.

## Rules

- A payday on a weekend or holiday moves earlier to the nearest previous working day, never later.
- Adjust every candidate first, then select the earliest date on or after today.
- Today is the date in Asia/Manila.

## Tests

`src/logic/parity.test.ts` checks TypeScript against the original Rust fixture (`src/logic/fixtures/rust-golden.json`). The TypeScript port was also compared with Rust on 21,900 dates (2025–2029, four schedules).

### Development date simulation

When running the local development server with `npm run dev`, add `?today=2026-12-15` to the address to simulate another day.

Example:
http://localhost:5173/?today=2026-12-15

Date simulation is disabled in production builds, including Vercel, GitHub Pages and Android.

Production builds always use the device's current time converted to Asia/Manila.

## Holiday list

Edit `src/data/holidays.json` annually and bump `updated`. The app downloads the file from GitHub (`HOLIDAYS_URL` in `src/services/holidaySync.ts`) and uses it when its `updated` is the same or newer than the built-in list. Push to `main` through a pull request; the list reaches users without requiring a website redeploy. Cached or bundled data is used offline.

## Deployment

### Vercel

Connect this repository using Vercel's Git integration.

| Setting | Value |
|---|---|
| Framework | Vite |
| Root directory | Repository root |
| Node.js | 22.x |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Production branch | `main` |
| Environment variables | None required |

Keep `base: './'` in `vite.config.ts` for GitHub Pages and future Android compatibility. Vercel handles its own deployments; do not add another Vercel deployment command to GitHub Actions.

### GitHub Pages

Settings > Pages > Source: GitHub Actions. The existing `.github/workflows/pages.yml` tests, builds and publishes on pushes to `main` or manual runs. Both hosting services build independently by design.

## Continuous integration and branch protection

Planned workflow: `.github/workflows/ci.yml` runs `npm ci`, `npm test` and `npm run build` on pull requests to `main`, pushes to `main`, and manual runs. It does not deploy.

After the workflow has run successfully, configure branch protection for `main`: require pull requests and the CI `check` status, require up-to-date branches, disallow bypassing and force pushes. For solo development, do not require another person's approval. Availability depends on repository visibility and GitHub plan.

Develop on a feature branch, open a pull request, wait for checks, then merge. Vercel and GitHub Pages deploy independently after merging. Never commit private keys or signing passwords.

## Android

Kelan Sahod uses Capacitor to package the same `dist/` files into a native Android application. No server-side rendering or backend migration is required.

### Application configuration

| Configuration | Value |
|---|---|
| Application name | Kelan Sahod |
| Application ID | `com.arabernardo.kelansahod` |
| Release candidate version | 1.0.0 |
| Android versionCode | 2 |
| Minimum Android SDK | 24 |
| Compile Android SDK | 36 |
| Target Android SDK | 36 |

### Android development

Use Node.js 22, Android Studio and Android SDK API 36.

From the repository root:

```sh
npm ci
npm run android:sync
npm run android:open
```

### Build debug APK on Windows

```sh
npm run android:apk
```

Generated APK:

`android/app/build/outputs/apk/debug/app-debug.apk`

Install on a connected Android emulator:

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

If multiple devices are connected, select the intended emulator using `adb -s <device-id> install -r ...`.

### Release status

Version 1.0.0 (versionCode 2) is a release candidate. Signed AAB generation, signature verification, matching certificate fingerprints and backup have been reported successful. Release runtime acceptance is deferred; this is not a public release.

### Build signed AAB on Windows

Keep the private keystore and `android/keystore.properties` locally, with secure encrypted backups. The properties file requires `storeFile`, `storePassword`, `keyAlias` and `keyPassword`. The keystore path is relative to the Android project root. Never commit signing files or passwords.

```sh
npm run android:aab
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`.

For future signed APK testing, run `npm run android:sync` from the repository root, then run `gradlew.bat :app:verifyReleaseSigning :app:assembleRelease` from `android/` (use `.\gradlew.bat` in PowerShell). The expected APK is `android/app/build/outputs/apk/release/app-release.apk`. Use a separate emulator to preserve debug application data.

Before public distribution, complete release runtime testing, bundle-generated APK testing, deferred acceptance and physical-device checks. Google Play registration and publishing remain deferred. VersionCode 2 assumes no conflicting prior uploads.

See [Vercel and Android roadmap](docs/VERCEL_ANDROID_ROADMAP.md) for progress, implementation steps and acceptance criteria.

### Branding images

The Android launcher icons are generated from `public/icon.png` (must be 512 × 512) in two steps:

```sh
npm run branding:generate
npm run android:assets
```

1. `branding:generate` runs `scripts/generate-branding.mjs` (uses `sharp`) and writes 1024 × 1024 source images to `assets/`:
   - `icon-only.png`: the full icon with transparent corners filled with the brand green (`#0d5735`), used for legacy launcher icons.
   - `icon-foreground.png`: the gold coin cut from the original icon on a transparent background, sized to stay inside the adaptive icon safe area.
   - `icon-background.png`: brand green with the decorative arc lines.
2. `android:assets` runs `capacitor-assets generate --android`, which turns `assets/` into the `mipmap-*` launcher icons under `android/app/src/main/res/`.

Rerun both commands after changing `public/icon.png`, and commit `assets/` together with the regenerated Android resources. If the icon layout changes, update the coin crop values (`left`, `top`, `coinSize`) in the script.
