# Contributing

Thanks for helping out! Bug reports, fixes and features are all welcome. For anything big, open an issue first so we can agree on the approach.

## Setup

You need Node.js 22.12+ (`.nvmrc`) and npm.

```bash
git clone https://github.com/tommie904/swiper-desktop.git
cd swiper-desktop/swiper-frontend && npm install
cd ../swiper-backend && npm install
```

`npm install` in `swiper-backend` also:

- downloads the pinned yt-dlp for your platform into `lib/yt-dlp/`, verified against its SHA256 (`scripts/fetch-yt-dlp.js`)
- rebuilds `better-sqlite3` for Electron (`electron-builder install-app-deps`)

## Running

Electron serves the frontend's static export, so build it first:

```bash
cd swiper-frontend && npm run build
cd ../swiper-backend && npm run electron
```

There's no hot reload. After frontend changes, rebuild and restart. `npm run dev` in `swiper-frontend` is fine for pure layout work, but API calls won't resolve there.

`npm start` in `swiper-backend` runs the API without Electron (plain Node), which is handy for poking at endpoints with curl.

## Project layout

```
swiper-frontend/   Next.js UI (static export)
swiper-backend/
  electron-main.js main process: window, menus, permissions, IPC
  app.js           local Express API (127.0.0.1 only)
  api/v1/          routes
  utils/yt-dlp.js  download + ffmpeg pipeline
  scripts/         fetch-yt-dlp, afterPack (binary checks), smoke test
```

## Before opening a PR

- `npm run lint` in `swiper-frontend`
- Try a real download that exercises your change
- For packaging changes, run `npx electron-builder --dir` then `npm run smoke` in `swiper-backend`

PRs go to `dev`. CI lints, then builds and smoke-tests the app on Windows, macOS (arm64 and x64) and Linux.

## Updating yt-dlp

```bash
cd swiper-backend
node scripts/fetch-yt-dlp.js --pin 2026.10.21   # writes release.json with the new checksums
```

Commit `release.json`. The binaries themselves aren't tracked.

## Releasing

1. Bump `version` in both `package.json` files. CI fails the release if they don't match the tag.
2. Merge to `main`, then tag: `git tag v0.2.0 && git push origin v0.2.0`.
3. `release.yml` builds every platform, uploads the installers and `SHA256SUMS.txt` to a draft release, and you publish it from the Releases page.

## Code of conduct

Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).
