# Kelan Sahod — Vercel and Android roadmap

## Scope and decisions

One Vue 3 / TypeScript / Vite / Vant / Pinia codebase. Keep GitHub Pages and Vercel initially. Use Vercel Git integration, GitHub Actions for checks and Pages, and Capacitor with bundled local files for Android. Preserve payday logic and `base: './'`. Part A branch: `feat/vercel-android-readiness`; current Android branch: `feat/android-readiness`. Android ID: `com.arabernardo.kelansahod`. No backend or secrets required. Target recurring infrastructure cost: PHP 0, subject to free-plan eligibility and limits.

## Part A — Vercel

Status: COMPLETED (7/7 milestones, based on user acceptance). CI and Vercel preview statuses have also been independently inspected. Dashboard settings and branch protection are not independently verified.

- [x] A1 — Create development branch (no file changes).
- [x] A2 — Verify tests and build (`package.json`, `package-lock.json`, `vite.config.ts`).
- [x] A3 — Record confirmation of GitHub connection in Vercel (dashboard only).
- [x] A4 — Record production URL and settings in `README.md` (deployment appears complete from acceptance results).
- [x] A5 — Vercel acceptance testing (all 12 checks marked passed).
- [x] A6 — Create `.github/workflows/ci.yml`, run CI on a pull request and protect `main` in GitHub settings. Preserve `.github/workflows/pages.yml`.
- [x] A7 — Commit `README.md` and this roadmap; merge after required checks pass.

### Vercel configuration

Framework Vite; root repository root; Node.js 22.x; install `npm ci`; build `npm run build`; output `dist`; production branch `main`; no environment variables required.

### A5 acceptance results (user-marked)

- [x] Vercel website opens.
- [x] Payday setup works.
- [x] Custom payday validation works.
- [x] Countdown is correct.
- [x] Weekend and holiday adjustments work.
- [x] Language switching works.
- [x] Light and dark modes work.
- [x] Preferences survive refresh.
- [x] Holiday download works.
- [x] Google Forms feedback opens.
- [x] Mobile layout works.
- [x] GitHub Pages still works.

### A6 branch protection acceptance

- [ ] CI workflow runs on pull requests to `main` and pushes to `main`.
- [ ] CI runs install, tests and build; it never deploys.
- [ ] `main` requires a pull request and successful `check` status.
- [ ] Up-to-date branches required; bypass and force pushes disabled where supported.
- [ ] No mandatory reviewer approval for solo development.
- [ ] Existing GitHub Pages deployment still succeeds.
- [ ] Vercel deploys automatically without a second Vercel deployment workflow.

## Part B — Android

Progress as of 2026-12-17: 11/11 development milestones closed (100% of planned implementation; deferred acceptance remains). B11 release artifact prepared, runtime acceptance deferred. Not approved for public distribution. Work on `feat/android-readiness`; keep PR #4 open and do not merge into `main`. Emulator-only development acceptance; physical testing deferred.

| Step | Work | Files |
|---|---|---|
| B1 | Test small screens, landscape, keyboard and both languages | No changes initially |
| B2 | Fix verified safe-area, overflow and touch issues | `src/style.css`, `index.html`, `src/components/*Screen.vue` |
| B3 | Install compatible matching Capacitor packages | `package.json`, `package-lock.json` |
| B4 | Initialize Capacitor with `webDir: 'dist'`; generate Android project | `capacitor.config.ts`, `android/` |
| B5 | Build, sync and run in Android Studio | Generated `android/` files |
| B6 | Handle Android back button and feedback browser | `src/App.vue`, `src/components/SettingsScreen.vue`, package files |
| B7 | Use Capacitor Preferences on Android; preserve web storage | `src/services/storage.ts`, `src/services/holidaySync.ts`, `src/stores/settings.ts`, `src/stores/payday.ts`, `src/main.ts`, `src/App.vue`, package files |
| B8 | Refresh on resume, add network timeout, verify offline fallback | `src/App.vue`, `src/stores/payday.ts`, `src/services/holidaySync.ts`, `src/logic/clock.ts` if restricting test-date override |
| B9 | Configure icon, splash, version and system bars | `assets/`, `android/app/src/main/res/`, `AndroidManifest.xml`, `android/app/build.gradle` |
| B10 | Generate and test debug APK; add useful npm scripts | `package.json`, `android/` |
| B11 | Prepare signed AAB; keep signing secrets outside Git | `.gitignore`, `android/app/build.gradle`, local signing configuration |

### B1 — Mobile acceptance results

Status: COMPLETED

- [x] Setup screen: 6/6 passed.
- [x] Home screen: 6/6 passed.
- [x] Settings screen: 6/6 passed.
- [x] General mobile experience: 8/8 passed.
- [x] All six viewport sizes tested.

Total: 26/26 acceptance checks passed.

No mobile responsiveness defects were reported.

### B2 — Mobile UI improvements

Status: CLOSED — NO CHANGES REQUIRED

- [x] Countdown text sizing verified.
- [x] Payday Today text sizing verified.
- [x] Touch targets verified.
- [x] Landscape responsiveness verified.
- [x] Animation overflow verified.

Decision:
Preserve the existing UI and CSS implementation.
No application code changes are required.

Deferred to B5:
- Native Android safe-area handling.
- Status bar and navigation bar overlap.
- Native WebView rendering.
- Animation performance on physical Android devices.
- Native keyboard behavior.

### B3 — Install Capacitor dependencies

Status: COMPLETED — 26/26 acceptance checks passed. Core, Android and CLI major version 8 verified; web regression passed.

### B4 — Initialize Android project

Status: COMPLETED — 26/26 acceptance checks passed. App ID `com.arabernardo.kelansahod`, webDir `dist`, generated Android project and bundled assets verified.

### B5 — First native Android application

Status: COMPLETED FOR EMULATOR DEVELOPMENT; deferred B5 emulator checks closed in B10. Physical testing remains deferred.

- Native build, emulator installation, navigation, keyboard and layout accepted.
- B5.8 safe-area improvements: 20/20 passed; all four insets handled in CSS.
- Final B5 acceptance: 40/46 passed, 0 failed, 6 deferred; Git verification 11/11.
- Android scripts `android:sync` and `android:open` added.
- Known startup safe-area injection error: recovery verified; retain as a documented limitation.

Closed in B10.7.1–B10.7.2: offline cold startup and offline payday countdown with and without downloaded cache.

Closed in B10.1 and B10.5: SDK API 36 installation verification, simulated camera cutout clearance, visual seasonal animation performance, touch and scrolling performance on emulator.

Physical Android device testing remains deferred until a device is available; not counted as passed.

### B6 — Android navigation and feedback browser

Status: COMPLETED.

- [x] B6.1 — Install App and Browser plugins (major version 8).
- [x] B6.2 — Android Back handling.
- [x] B6.3 — Settings to Home.
- [x] B6.4 — Cancel unsaved payday edits.
- [x] B6.5 — Native feedback browser.
- [x] B6.6 — Preserve web feedback behavior.
- [x] B6.7 — Final acceptance and Git verification.

B6.2–B6.4: 9/9 passed. B6.5–B6.6: 19/19 passed (all individual checks passed; duplicate label caused an 18/19 display count). B6.7: 25/25 passed, no issues reported. Implementation commit `0466106dda8530905b924bc4f9f78a2d07e51063` independently reviewed; CI and Vercel deployment successful. Blocked web pop-up detection remains a known limitation.

### B7 — Native persistent storage

Status: COMPLETED FOR DEVELOPMENT WITH DEFERRED ACCEPTANCE.

- [x] B7.1 — Install Capacitor Preferences 8.x (26/26 reported).
- [x] B7.2 — Implement shared storage adapter.
- [x] B7.3 — Migrate existing Android localStorage data.
- [x] B7.4 — Initialize storage before mounting Vue.
- [x] B7.5 — Serialize native writes and handle persistence failures (27/27 manual checks).
- [x] B7.6 — Automated storage and migration tests (45 new tests, 9 test files, 27/27 acceptance checks reported).
- [x] B7.7 — Android persistence and web regression acceptance: completed in B10.6 (28/28 reported).
- [x] B7.8 — Remote Git verification and roadmap update.

B7.2–B7.4: 37/37 reported passed, including native XML inspection, legacy migration and native precedence. Latest implementation/test commit `9d5cd8bea88238ea1b876ffa7122d0e77ef4db5d`: CI run 49468905549 and Vercel deployment independently verified successful. Local test execution is user-reported.

Implemented synchronous reads using initialized Android in-memory cache, asynchronous ordered native writes, legacy migration and startup initialization. Web retains localStorage. Normal Android Back exit waits for queued writes. Native persistence failures are logged.

B10.6 closed B7.7 acceptance, including recent-app dismissal, force-stop after writes settle, emulator reboot, native XML inspection and web regression. B10.9 implemented bounded caller waiting, migration failure tracking, controlled retry and bilingual failure warnings; see B10 for residual limitations. Force-stop during pending writes cannot guarantee durability. Physical device testing remains deferred until a device is available.

### B8 — Background refresh and offline support

Status: COMPLETED FOR DEVELOPMENT WITH DEFERRED ACCEPTANCE.

- [x] B8.1 — Review existing refresh logic.
- [x] B8.2 — Native Android resume handling.
- [x] B8.3 — Automatic countdown refresh and duplicate request prevention.
- [x] B8.4 — Holiday network download timeout (10 seconds).
- [x] B8.5 — Offline fallback, cache validation, older-list protection and best-effort reconnect handling.
- [x] B8.6 — Development-only date simulation.
- [x] B8.7 — Consolidated essential acceptance (extended checks deferred).
- [x] B8.8 — Remote Git verification and documentation.

User-reported acceptance: B8.1–B8.3 10/10; B8.4–B8.5 10/10; B8.6 8/8; total 28/28. Added 19 automated cases (7 holiday sync and 12 clock); all 10 test files reported passing. Remote source inspected; implementation commit `a13c57cc2f04af968858767a94ed79d57824da07`, CI run 49473042479 and Vercel deployment verified successful.

B10.7.1–B10.7.2 closed offline cold startup with and without cache. B10.7.3–B10.7.4 manual midnight rollover, overlapping request verification and adverse-network recovery remain explicitly deferred by user. Reconnect is best-effort; network timeout does not cancel native storage writes; B10.9 bounds caller waiting separately. A reconnect with a fresh cache or an active request may not trigger a new download. Offline holiday data may be outdated; web cold startup offline is not guaranteed. Device clock remains the time source. See B10.9 for remaining storage limitations.

### B9 — Android branding

Status: COMPLETED FOR DEVELOPMENT WITH DEFERRED ACCEPTANCE.

- [x] B9.1 — Branding asset review.
- [x] B9.2 — Generate source icons using original branding (Option A).
- [x] B9.3 — Generate adaptive launcher icons.
- [x] B9.4 — Native splash screen; B9.4.1 version-specific green splash fix.
- [x] B9.5 — Verify app name and package ID.
- [x] B9.6 — Align Android versionName with web (0.2.0), versionCode 1.
- [x] B9.7 — System bar appearance; no additional changes required.
- [x] B9.8 — Final acceptance and remote Git verification.

User-reported results: B9.2–B9.3 12/12, B9.4.1 7/7, B9.7 12/12, final acceptance 17/17 (48/48 reported checks, including repeated regression checks). Original green/gold branding retained; green splash background and absence of white flash verified on emulator. Implementation commit `679d311529144ed60ca08f2ef001145b9c46936c`, CI #27 run 49992121315 and Vercel status independently verified successful. Android versionName 0.2.0 and versionCode 1 verified in remote source.

Extended light/dark and landscape cold startup checks (B10.8) explicitly deferred by user; basic green splash and launcher icon verified. Target web and Android version 1.0.0 and Android versionCode 2 in B11, conditional on release acceptance and no conflicting prior uploads.

### B10 — Debug APK and consolidated acceptance

Status: COMPLETED FOR DEVELOPMENT WITH DEFERRED ACCEPTANCE (2026-12-17).

- [x] B10.1 — Review Android build configuration and local SDK.
- [x] B10.2 — Add reusable Windows APK build command.
- [x] B10.3 — Generate debug APK.
- [x] B10.4 — Install and verify APK on emulator without clearing preferences.
- [x] B10.5 — Deferred B5 layout and performance checks (emulator).
- [x] B10.6 — Deferred B7 persistence checks.
- [ ] B10.7 — Partial: offline cold startup with/without cache passed (10/10); midnight/timezone and extended network resilience (11 checks) explicitly deferred.
- [ ] B10.8 — Extended splash checks (12 checks) explicitly deferred.
- [x] B10.9 — Native storage reliability improvements and regression tests.
- [x] B10.10 — Final APK acceptance, remote Git verification and documentation.

User-reported B10 results: B10.1–B10.4 22/22; B10.5 12/12; B10.6 28/28; B10.7.1–B10.7.2 10/10; B10.9 27/27. Total 99 passed, 0 unresolved failures, 23 deferred (122 reported checklist items including repeated regression checks). The initially failing flush timeout test was corrected and subsequently passed. All 48 storage tests (14 new), all 10 test files, typecheck, production build, APK generation and in-place emulator installation reported passing. No local commands independently executed.

Implementation commit `81a5fd4b3110d9595e3d68fe3185bbda0bcca8d4` independently reviewed; CI #30 run 50004908247 and Vercel preview status verified successful. Windows `npm run android:apk` builds/syncs and runs assembleDebug; output `android/app/build/outputs/apk/debug/app-debug.apk`. Version 0.2.0, versionCode 1, app ID unchanged.

B10.9: concurrent native reads, 3-second caller timeouts for reads/writes/flush, ordered native write queue, migration failure tracking, latest-value manual retry, bilingual storage warning and exit confirmation. A timeout does not cancel native operations; a permanently unresolved write still blocks subsequent native writes, and restarting may be necessary. Failed reads may use stale legacy data for the session; no automatic migration after failed read. Force-stop/crash during pending writes may lose changes. Failure-state warning/retry/confirmation UI implemented but actual failure-path WebView interaction not independently verified; healthy exit and absence of warning in normal operation reported passed. Retain as pre-publication follow-up.

Deferred checks: B10.7.3 (4: midnight/resume, timezone and clock restoration), B10.7.4 (7: adverse network, timeout, overlapping requests and recovery), B10.8 (12: extended splash). Physical device testing remains deferred and is not counted as passed. Debug APK is for testing, not a production release.

### B11 — Signed release AAB

Status: CLOSED FOR DEVELOPMENT WITH DEFERRED RELEASE ACCEPTANCE (2026-12-17).

- [x] B11.1 — Release readiness review.
- [x] B11.2 — Align web and Android version 1.0.0, versionCode 2.
- [x] B11.3 — Generate local signing keystore and secure backup.
- [x] B11.4 — Configure local signing credentials.
- [x] B11.5 — Configure Gradle release signing and validation.
- [x] B11.6 — Add Windows release bundle command.
- [x] B11.7 — Generate signed AAB (8/8 reported).
- [x] B11.8 — Verify signature, certificate, archive contents, checksum and backup (11/11 reported).
- [ ] B11.9 — Release APK generation, signature and emulator runtime acceptance (31 checks deferred at user request).
- [x] B11.10 — Final source verification and documentation.

Signing readiness 12/12 and B11.7–B11.8 consolidated acceptance 27/27 reported, including 8 remaining signing/Git checks. Implementation commit `bd1f78efe62c9938d758f0d3e09a01aae9a84c65`: CI #34 run 50018360390 and Vercel preview independently verified successful. Signing files and actual local artifacts were not independently inspected. Web and Android version 1.0.0, versionCode 2 and application ID unchanged verified in source.

Windows: `npm run android:aab` builds/syncs and signs the bundle at `android/app/build/outputs/bundle/release/app-release.aab`. Local ignored files: `android/keystore.properties` and `android/kelan-sahod-release.jks`. Keep encrypted backups and never commit credentials or artifacts. User reports matching certificate fingerprints, successful jarsigner verification and bundle backup.

Before public distribution: complete B11.9 (signed APK smoke test on a separate emulator, production safeguards), validate the AAB and test bundle-generated APKs, complete the 23 B10 deferred checks, storage failure-path UI verification and physical-device testing. Review known reliability limitations and current Google Play requirements. No Play Console registration or publishing performed; versionCode 2 assumes no conflicting prior uploads. Keep main untouched until separately authorized.

### Android acceptance checklist

- [x] Installs and launches offline (emulator, with and without cache).
- [x] Initial setup and numeric keyboard work; invalid values rejected.
- [x] Payday calculations match web, including weekend and holiday adjustments.
- [x] No clipping or horizontal scrolling; system bars do not cover content.
- [x] Portrait and landscape work.
- [x] Android back button and feedback link work.
- [x] Language, theme and schedule survive force-close and reopening after writes settle (emulator).
- [ ] Countdown refreshes after midnight and on resume.
- [x] Holiday download and offline fallback work (normal sync and offline startup; extended adverse-network checks deferred).
- [x] Seasonal animations appear smooth in visual emulator checks; physical performance unverified.
- [x] Icon and basic splash screen display correctly; extended splash matrix deferred.
- [x] Existing web tests and builds pass.
- [ ] Debug APK tested on a physical device.
- [x] Signed release bundle prepared without committing secrets (user-reported artifact verification; remote signing configuration inspected).
- [ ] Signed release runtime acceptance and bundle-generated APK testing.

## Deployment ownership

GitHub Actions CI checks code; Pages workflow deploys GitHub Pages; Vercel Git integration deploys Vercel previews and production; Android Studio builds Android manually. Do not add a second automatic Vercel deployment mechanism. If Pages is retired later, remove its deployment workflow but retain CI.

## Review limitations

Acceptance results are user-reported unless explicitly described as independently inspected. Remote source, selected commits, CI and Vercel statuses have been independently inspected; local builds and emulator tests have not been independently executed. Physical device testing remains deferred. Google Play publishing is a later phase. Update this document as each step is verified.

### Post-development fixes — 2026-12-23

- Add proclaimed Christmas Eve and All Souls' Day for 2026 and 2027 (Proclamations 1006 and 1427); bump holiday data revision. Keep year-specific holidays in JSON, not permanent recurring rules. Regression tests cover the December list and payday adjustment.
- Explicit CSS and document color scheme follow selected appearance; Android WebView automatic darkening disabled where supported. Preserve seasonal palettes and system appearance option.
- Phone verification and native rebuild remain required; existing signed AAB predates these fixes and must be regenerated before distribution. Main merge remains a separate decision.
