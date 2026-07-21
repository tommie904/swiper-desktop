# Swiper

A cross-platform desktop app that downloads media from a URL using `yt-dlp`, with optional re-encoding via `ffmpeg` before saving to disk. Runs entirely offline, no account or hosted service.

Built with a Next.js UI and an Express backend, packaged together inside Electron.

## Features

- Download video or audio from a URL, with resolution, codec, and container selection
- Optional re-encoding via ffmpeg: video/audio codec, container, mute video, subtitles, chapters, SponsorBlock segment removal
- A high-quality encode preset ("Creator mode") for footage intended for further editing
- Playlist downloads are bundled into a zip instead of re-encoding each file individually
- Local download history, with a private mode that skips history entirely
- Reveal-in-folder, native completion notifications, custom download directory picker
- Local stats: total downloaded, disk usage, activity by day/hour
- Localized UI via `next-intl` (English included)

## Tech stack

**Frontend** (`swiper-frontend/`): Next.js 16 (App Router, static export) + React 19, HeroUI, Tailwind CSS v4, SWR, Zustand, next-intl, Motion.

**Backend** (`swiper-backend/`): Express + Zod, better-sqlite3 for local job/status storage, a small in-process job queue, `yt-dlp` (bundled binary) for extraction, `fluent-ffmpeg` for transcoding, pino for logging.

**Desktop**: Electron hosts both the static frontend and the Express API in one process; electron-builder packages installers for Windows (NSIS + portable), macOS (DMG), and Linux (AppImage).

## Project structure

```
swiper-desktop/
├─ swiper-frontend/   Next.js UI, statically exported for Electron to serve
├─ swiper-backend/    Express API, Electron main process, yt-dlp/ffmpeg pipeline
└─ .github/workflows/ CI: builds installers for all 3 platforms on version tags
```

The two folders are independent npm projects, there's no root `package.json`. Install and run commands are per-folder.

## Prerequisites

- Node.js 20+ and npm
- Windows, macOS, or Linux (the required `yt-dlp` binary for all three is already committed under `swiper-backend/lib/yt-dlp/`, and ffmpeg/ffprobe are pulled in automatically via `ffmpeg-static`/`ffprobe-static`, no manual binary downloads needed)

## Setup

```bash
git clone https://github.com/tommie904/swiper-desktop.git
cd swiper-desktop

cd swiper-frontend
npm install

cd ../swiper-backend
npm install
```

`npm install` in `swiper-backend` also runs a `postinstall` step that rebuilds `better-sqlite3` against Electron's Node ABI (via `@electron/rebuild`). This is required for the native SQLite binding to load inside Electron, and happens automatically.

No `.env` file is required. The only environment variable read is `PORT` (defaults to `2900`); everything else is user-configurable from the app's Settings page and stored locally.

## Running (development)

Electron doesn't run against the Next.js dev server. It loads the frontend's **static export**, so that has to be built first:

```bash
cd swiper-frontend
npm run build       # outputs swiper-frontend/out

cd ../swiper-backend
npm run electron     # starts the Express server + opens the Electron window
```

There's no hot reload for the packaged flow. After frontend changes, re-run `npm run build` in `swiper-frontend`, then restart `npm run electron`.

For fast, backend-independent UI iteration you can instead run:

```bash
cd swiper-frontend
npm run dev          # Next dev server at http://localhost:3000
```

This gives instant refresh for layout/styling work, but API calls (`/api/v1/...`) won't resolve since there's no dev proxy to the backend. Use the Electron flow above to exercise anything that talks to the server (downloads, settings that hit the backend, native OS features like `electronAPI`).

## Building (distributable installers)

From `swiper-backend`, after `npm install` in both folders:

```bash
npm run dist:win     # NSIS installer + portable .exe (Windows)
npm run dist:mac     # .dmg (macOS)
npm run dist:linux   # .AppImage (Linux)
npm run dist         # build for whatever platform you're currently on
```

Each of these builds the frontend first, then runs `electron-builder`. Output lands in `swiper-backend/dist/`.

CI (`.github/workflows/build.yml`) runs the same three builds on GitHub Actions whenever a `v*` tag is pushed, and attaches the resulting installers to a draft GitHub Release.

## Legal

Swiper is a general-purpose media downloader. It doesn't target or circumvent protections on any specific platform. You're responsible for complying with the copyright law and terms of service of whatever site you download from. Only use it on content you have the right to download.

## Contributing

Issues and pull requests are welcome. See the templates under `.github/` for what to include. This is currently a solo-maintained project, so response times may vary.

## License

GPL-3.0, see [LICENSE](LICENSE).
