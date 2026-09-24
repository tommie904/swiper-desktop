# Swiper

A free, open-source desktop app for downloading video and audio from the web, built on [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org).

yt-dlp is great but lives in a terminal. Swiper puts it behind a simple UI: paste a link, pick video or audio, and get a file in the format you want. Everything runs locally on your machine, with no accounts and no telemetry.

## Features

### Downloading
- Paste one URL or many; multiple URLs download as a batch, with a prompt when duplicates are found
- Video or audio, with preferred resolution, codec, container and audio channel
- Live progress with the yt-dlp command output log
- Subtitles, embedded chapters and metadata, and SponsorBlock segment removal
- Rate limiting and extra yt-dlp arguments (flags that run commands, read config files or load cookies are rejected)
- Custom download directory, and a notification when a download finishes

### Processing
- Optional re-encoding through ffmpeg, with an "Auto" mode that skips re-encoding when it isn't needed
- Creator mode: near-lossless output meant for re-editing rather than viewing
- Falls back to the original file if conversion fails
- Post-processing can be turned off entirely for faster downloads

### History and privacy
- Local download history, filterable by batch, with show in folder, copy URL and delete (entry only, or entry and file)
- Private mode: no download or input history is kept
- Stats: total downloaded, what's on disk, average size and the last 7 days
- File name formats: Normal, Nerdy, Pretty and Shortened

## Requirements

- Windows, macOS or Linux
- Node.js 20+ and npm (to build from source)

yt-dlp binaries for all three platforms are committed under `swiper-backend/lib/yt-dlp/`, and ffmpeg/ffprobe come from `ffmpeg-static`/`ffprobe-static`, so there's nothing else to download.

## Project structure

```
swiper-desktop/
├─ swiper-frontend/   Next.js UI, statically exported for Electron to serve
├─ swiper-backend/    Express API, Electron main process, yt-dlp/ffmpeg pipeline
└─ .github/workflows/ CI: builds installers for all 3 platforms
```

The two folders are independent npm projects with no root `package.json`, so install and run commands are per-folder.

## Building

```bash
git clone https://github.com/tommie904/swiper-desktop.git
cd swiper-desktop/swiper-frontend
npm install
cd ../swiper-backend
npm install
```

`npm install` in `swiper-backend` also rebuilds `better-sqlite3` against Electron's Node ABI (via `@electron/rebuild`) so the native SQLite binding loads inside Electron.

No `.env` file is needed. The only environment variable read is `PORT` (default `2900`); everything else is set from the app's Settings page and stored locally. The API only listens on `127.0.0.1`.

### Running

Electron loads the frontend's static export, not the Next.js dev server, so build it first:

```bash
cd swiper-frontend
npm run build        # outputs swiper-frontend/out
cd ../swiper-backend
npm run electron     # starts the Express server and opens the window
```

There's no hot reload here. After frontend changes, re-run `npm run build` and restart `npm run electron`.

For quick layout and styling work, `npm run dev` in `swiper-frontend` starts the Next dev server at http://localhost:3000. API calls won't resolve there since there's no proxy to the backend.

### Installers

From `swiper-backend`, after `npm install` in both folders:

```bash
npm run dist:win     # NSIS installer, portable .exe and .zip
npm run dist:mac     # .dmg and .zip
npm run dist:linux   # .AppImage
npm run dist         # whatever platform you're on
```

Each builds the frontend first, then runs `electron-builder`. Output goes to `swiper-backend/dist/`.

macOS builds are not signed or notarized, so Gatekeeper will warn on first launch. Right-click the app and choose Open to get past it.

## Releasing

Pushing a `v*` tag runs `.github/workflows/build.yml`, which builds on Windows, macOS and Linux and attaches the installers to a draft GitHub Release. Bump `version` in both `package.json` files before tagging; the UI reads its version from the frontend one.

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` in `swiper-frontend` before opening a PR, and use the issue templates for bug reports and feature requests.

## Legal

Swiper is a tool. You're responsible for what you download with it and for following the terms of the sites you use it on and the copyright laws where you live.

## Third-party software

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense)
- [FFmpeg](https://ffmpeg.org) via [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) (GPL builds)
- [Electron](https://www.electronjs.org), [Next.js](https://nextjs.org), [HeroUI](https://heroui.com)

## License

Copyright (C) 2026 uzo

GPL-3.0-or-later, see [LICENSE](LICENSE).
