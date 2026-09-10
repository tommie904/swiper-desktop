# Swiper

A simple & straightforward media downloader app for desktop, built w/ yt-dlp & ffmpeg.

## Features

- Download video or audio from a URL, with resolution, codec, and container selection
- Optional re-encoding via ffmpeg: video/audio codec, container, mute video, subtitles, chapters, SponsorBlock segment removal
- Local download history
- Private mode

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

## Other projects

yt-dlp: https://github.com/yt-dlp/yt-dlp
ffmpeg: https://ffmpeg.org

## License

GPL-3.0, see [LICENSE](LICENSE).
