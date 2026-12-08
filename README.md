<img src="docs/icon.png" alt="Swiper" width="84" align="left" />

# Swiper

[![CI](https://github.com/tommie904/swiper-desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/tommie904/swiper-desktop/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/tommie904/swiper-desktop)](https://github.com/tommie904/swiper-desktop/releases/latest)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)](LICENSE)

A free, open-source desktop app for downloading video and audio from the web, built on [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [FFmpeg](https://ffmpeg.org).

<br clear="left" />

![Swiper](docs/screenshot.png)

![Batch downloading in Swiper](docs/screenshot-batch.png)

## Download

Get the latest build from [Releases](https://github.com/tommie904/swiper-desktop/releases/latest):

| OS | File |
|---|---|
| Windows | `swiper-<version>-setup-win-x64.exe` (installer), `-portable-` (no install), or the `.zip` |
| macOS, Apple Silicon | `swiper-<version>-mac-arm64.dmg` |
| macOS, Intel | `swiper-<version>-mac-x64.dmg` |
| Linux | the `.deb` (Debian/Ubuntu) or the `.AppImage` |

Windows builds need Windows 10 or later.

## Features

### Downloading
- Single and batch downloads
- Video or audio, with resolution, codec, container and audio channel options
- Live progress and yt-dlp output
- Subtitles, chapters, metadata and SponsorBlock
- Rate limiting and custom yt-dlp arguments
- Custom download folder
- Completion notifications
- Built-in yt-dlp updater

### Processing
- Optional FFmpeg re-encoding
- Falls back to the original file if conversion fails

### History and privacy
- Local download history
- Optional auto-delete
- Private mode
- Stats
- File name formats

## Privacy

Swiper has no accounts, analytics or telemetry. Everything stays on your computer:
- Settings and history are stored in the app's local storage.
- Job status and stats are stored in a local SQLite database.
- Downloads go to your Downloads folder, or the folder you pick.

Swiper only goes online to download what you ask for, to load a site's own favicon, and to check GitHub when you update yt-dlp.

**Private mode** doesn't record the URL, title or file name. It skips history and stats, and the file's location is forgotten the next time Swiper starts. The file itself stays where it was saved.

## Troubleshooting

**macOS says the app "is damaged" or "can't be opened".** Builds are ad-hoc signed but not notarized (that needs a paid Apple account). Try to open the app once, then go to **System Settings → Privacy & Security** and click **Open Anyway**. If macOS still refuses, run `xattr -cr /Applications/Swiper.app`.

**Windows SmartScreen warns about an unknown publisher.** The build isn't code-signed. Click **More info → Run anyway**.

**Antivirus flags yt-dlp.exe.** This is a common false positive with yt-dlp's Windows build, which is packaged with PyInstaller. You can check your download against the release's `SHA256SUMS.txt`.

**The Linux AppImage won't start.** Ubuntu 24.04+ restricts the sandbox AppImages rely on, so use the `.deb` instead: it installs an AppArmor profile. AppImages also need `libfuse2` (`sudo apt install libfuse2t64`).

**A site stopped working.** Update yt-dlp in Settings → Advanced. If it still fails, check [yt-dlp's issues](https://github.com/yt-dlp/yt-dlp/issues).

**Port 2900 is in use.** Swiper runs a small local server on `127.0.0.1:2900`. Close whatever else is using that port, or start Swiper with `PORT` set to another one.

**Logs.** These are worth attaching to bug reports:
- Windows: `%APPDATA%\Swiper\logs\main.log`
- macOS: `~/Library/Logs/Swiper/main.log`
- Linux: `~/.config/Swiper/logs/main.log`

Swiper keeps URLs and command lines out of its error logs, but check them before posting publicly.

## Building from source

You need Node.js 22.12+ and npm.

```bash
git clone https://github.com/tommie904/swiper-desktop.git
cd swiper-desktop/swiper-frontend && npm install && npm run build
cd ../swiper-backend && npm install && npm run electron
```

`npm install` in `swiper-backend` downloads the pinned, checksum-verified yt-dlp and rebuilds `better-sqlite3` for Electron. No `.env` is needed. The only environment variable read is `PORT` (default `2900`).

Run the unit tests with `npm test` in either folder. The backend tests run under Electron's Node, since `better-sqlite3` is built for it.

Installers (output in `swiper-backend/dist/`):

```bash
npm run dist:win     # NSIS installer, portable .exe and .zip
npm run dist:mac     # .dmg and .zip for this Mac's architecture
npm run dist:linux   # .AppImage and .deb
```

Each architecture has to be built on a machine of that architecture, since ffmpeg/ffprobe come from npm packages that install the host's build. The build fails if a bundled binary is the wrong architecture.

## Project structure

```
swiper-desktop/
├─ swiper-frontend/   Next.js UI, statically exported for Electron to serve
├─ swiper-backend/    Express API, Electron main process, yt-dlp/ffmpeg pipeline
└─ .github/workflows/ CI (lint, tests, package + smoke test on 4 platforms), releases, CodeQL
```

## Legal

Swiper is a tool. You're responsible for what you download with it, for following the terms of the sites you use it on, and for following the copyright laws where you live. Swiper doesn't bypass DRM, and isn't meant for downloading content you don't have the right to.

## Contributing

Swiper is maintained by one person in their spare time, so replies to issues and pull requests may be slow. Bug reports with logs are the most useful thing right now.

## Third-party software

Swiper bundles [yt-dlp](https://github.com/yt-dlp/yt-dlp), [FFmpeg](https://ffmpeg.org) and ffprobe. It's built with [Electron](https://www.electronjs.org), [Next.js](https://nextjs.org) and [HeroUI](https://heroui.com). Licenses and source links are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), which also ships inside the app.

## License

Copyright (C) 2026 uzo

GPL-3.0-or-later, see [LICENSE](LICENSE).
