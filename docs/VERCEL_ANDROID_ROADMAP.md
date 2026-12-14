# Kelan Sahod — Vercel and Android roadmap

## Scope and decisions

One Vue 3 / TypeScript / Vite / Vant / Pinia codebase. Keep GitHub Pages and Vercel initially. Use Vercel Git integration, GitHub Actions for checks and Pages, and Capacitor with bundled local files for Android. Preserve payday logic and `base: './'`. Proposed development branch: `feat/vercel-android-readiness`. Proposed Android ID: `com.arabernardo.kelansahod`. No backend or secrets required. Target recurring infrastructure cost: PHP 0, subject to free-plan eligibility and limits.

## Part A — Vercel

Status is based on the user's checked acceptance checklist, not independent execution. The production URL and deployment settings have not been independently verified.

- [x] A1 — Create development branch (no file changes).
- [x] A2 — Verify tests and build (`package.json`, `package-lock.json`, `vite.config.ts`).
- [ ] A3 — Record confirmation of GitHub connection in Vercel (dashboard only).
- [ ] A4 — Record production URL and settings in `README.md` (deployment appears complete from acceptance results).
- [x] A5 — Vercel acceptance testing (all 12 checks marked passed).
- [ ] A6 — Create `.github/workflows/ci.yml`, run CI on a pull request and protect `main` in GitHub settings. Preserve `.github/workflows/pages.yml`.
- [ ] A7 — Commit `README.md` and this roadmap; merge after required checks pass.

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

Start only after Part A is complete. Use a separate feature branch from updated `main` if the Part A branch has been merged.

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

Next milestone: B3 — Install Capacitor dependencies.

### Android acceptance checklist

- [ ] Installs and launches offline.
- [ ] Initial setup and numeric keyboard work; invalid values rejected.
- [ ] Payday calculations match web, including weekend and holiday adjustments.
- [ ] No clipping or horizontal scrolling; system bars do not cover content.
- [ ] Portrait and landscape work.
- [ ] Android back button and feedback link work.
- [ ] Language, theme and schedule survive force-close and reopening.
- [ ] Countdown refreshes after midnight and on resume.
- [ ] Holiday download and offline fallback work.
- [ ] Seasonal animations perform smoothly.
- [ ] Icon and splash screen display correctly.
- [ ] Existing web tests and builds pass.
- [ ] Debug APK tested on a physical device.
- [ ] Signed release bundle prepared without committing secrets.

## Deployment ownership

GitHub Actions CI checks code; Pages workflow deploys GitHub Pages; Vercel Git integration deploys Vercel previews and production; Android Studio builds Android manually. Do not add a second automatic Vercel deployment mechanism. If Pages is retired later, remove its deployment workflow but retain CI.

## Review limitations

Initial review inspected repository source only. No independent build, physical Android test or deployment verification was performed. Update this document as each step is verified. Google Play publishing is a later phase.
