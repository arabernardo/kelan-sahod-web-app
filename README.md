# Kelan Sahod (web app)

"When is payday?" countdown in Tagalog/English. Pure web app: **Vue 3 + TypeScript + Vant + Vite + Pinia**. No Tauri, no Rust.

Live: https://arabernardo.github.io/kelan-sahod-web-app/

## Run

```
npm install
npm run dev        # dev server
npm test           # vitest
npm run build      # vue-tsc + vite build -> dist/
```

## Structure

- `src/logic/`: all date and payday logic, pure TypeScript. `today` is always a parameter. Vue does no date math.
  - `civil.ts` dates as `YYYY-MM-DD` strings, `holidays.ts`, `season.ts`, `payday.ts`, `info.ts` (`computePaydayInfo`), `prefs.ts`, `clock.ts`
- `src/stores/`: Pinia (`settings`, `payday`, `theme`)
- `src/services/`: localStorage and the holiday download
- `src/components/`: Vant screens (Setup, Home, Settings), Snow, Confetti
- `src/copy.ts`: every user-facing string, in both languages
- `src/data/holidays.json`: proclaimed holidays (the ones that cannot be computed)

## Rules

- A payday on a weekend or holiday moves **earlier** to the nearest previous working day, never later.
- The next payday is found by adjusting every candidate first, then taking the earliest date on or after today.
- Today is the date in Asia/Manila.

## Tests

`src/logic/parity.test.ts` checks the TypeScript against a fixture produced by the original Rust code
(`src/logic/fixtures/rust-golden.json`). The TS port was also compared with Rust on 21,900 dates (2025-2029, four schedules).

Pretend it is another day: add `?today=2026-12-15` to the address.

## Holiday list

Edit `src/data/holidays.json` every year and bump `updated`. The page downloads the file from GitHub (`HOLIDAYS_URL` in `src/services/holidaySync.ts`)
and uses it when its `updated` is the same or newer than the built-in one. Push to `main` and the list reaches users without a redeploy.

## Deploy

Settings > Pages > Source: GitHub Actions. Every push to `main` runs the tests, builds and publishes.
