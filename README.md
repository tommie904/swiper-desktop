# Swiper

[![CI](https://github.com/tommie904/swiper-desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/tommie904/swiper-desktop/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/tommie904/swiper-desktop)](https://github.com/tommie904/swiper-desktop/releases/latest)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)](LICENSE)

A free, open-source desktop app for downloading video and audio from the web, built on [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [FFmpeg](https://ffmpeg.org).

![Swiper](docs/screenshot.png)

## Download

Get the latest build from [Releases](https://github.com/tommie904/swiper-desktop/releases/latest):

| OS | File |
|---|---|
| Windows | `swiper-<version>-setup-win-x64.exe` (installer), `-portable-` (no install), or the `.zip` |
| macOS, Apple Silicon | `swiper-<version>-mac-arm64.dmg` |
| macOS, Intel | `swiper-<version>-mac-x64.dmg` |
| Linux | the `.deb` (Debian/Ubuntu) or the `.AppImage` |

Each release has a `SHA256SUMS.txt` for checking your download. Everything Swiper needs (yt-dlp, ffmpeg, ffprobe) is bundled.

## Features

### Downloading
- Paste one URL or many. Multiple URLs download as a batch, and you're asked about duplicates
- Video or audio, with preferred resolution, codec, container and audio channel
- Live progress and the yt-dlp command output log
- Subtitles (saved next to the video), embedded chapters and metadata, SponsorBlock segment removal
- Rate limiting and extra yt-dlp arguments (flags that run commands, load code or config, or write outside the download folder are rejected)
- Custom download folder, and a notification when a download finishes
- Built-in yt-dlp updater (Settings → Advanced): sites change often, and an update usually fixes a broken one

### Processing
- Optional re-encoding through FFmpeg, with an "Auto" mode that skips re-encoding when it isn't needed
- Creator mode: near-lossless output meant for re-editing rather than viewing
- Falls back to the original file if conversion fails
- Post-processing can be turned off entirely for faster downloads

### History and privacy
- Local download history, filterable by batch, with show in folder, copy URL, and delete (entry only, or entry and file)
- Files are kept until you delete them. Optional auto-delete after N days
- Private mode: no download or input history is kept
- Stats: total downloaded, what's on disk, average size and the last 7 days
- File name formats, previewed in Settings: Normal, Nerdy, Pretty and Shortened

## Troubleshooting

**macOS says the app "is damaged" or "can't be opened".** Builds are ad-hoc signed but not notarized (that needs a paid Apple account). Right-click the app and choose **Open**. If macOS still refuses, run `xattr -cr /Applications/Swiper.app`.

**Windows SmartScreen warns about an unknown publisher.** The build isn't code-signed. Click **More info → Run anyway**.

**The Linux AppImage won't start.** Ubuntu 24.04+ restricts the sandbox AppImages rely on, so use the `.deb` instead: it installs an AppArmor profile. AppImages also need `libfuse2` (`sudo apt install libfuse2t64`).

**A site stopped working.** Update yt-dlp in Settings → Advanced. If it still fails, check [yt-dlp's issues](https://github.com/yt-dlp/yt-dlp/issues).

**Port 2900 is in use.** Swiper runs a small local server on `127.0.0.1:2900`. Close whatever else is using that port, or start Swiper with `PORT` set to another one.

**Logs.** These are worth attaching to bug reports:
- Windows: `%APPDATA%\swiper-backend\logs\main.log`
- macOS: `~/Library/Logs/swiper-backend/main.log`
- Linux: `~/.config/swiper-backend/logs/main.log`

## Building from source

You need Node.js 22.12+ and npm.

```bash
git clone https://github.com/tommie904/swiper-desktop.git
cd swiper-desktop/swiper-frontend && npm install && npm run build
cd ../swiper-backend && npm install && npm run electron
```

`npm install` in `swiper-backend` downloads the pinned, checksum-verified yt-dlp and rebuilds `better-sqlite3` for Electron. No `.env` is needed. The only environment variable read is `PORT` (default `2900`).

Installers (output in `swiper-backend/dist/`):

```bash
npm run dist:win     # NSIS installer, portable .exe and .zip
npm run dist:mac     # .dmg and .zip for this Mac's architecture
npm run dist:linux   # .AppImage and .deb
```

Each architecture has to be built on a machine of that architecture, since ffmpeg/ffprobe come from npm packages that install the host's build. The build fails if a bundled binary is the wrong architecture.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the dev loop, project layout and release process.

## Project structure

```
swiper-desktop/
├─ swiper-frontend/   Next.js UI, statically exported for Electron to serve
├─ swiper-backend/    Express API, Electron main process, yt-dlp/ffmpeg pipeline
└─ .github/workflows/ CI (lint, package + smoke test on 4 platforms), releases, CodeQL
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). To report a security issue, please follow [SECURITY.md](SECURITY.md) rather than opening a public issue.

## Legal

Swiper is a tool. You're responsible for what you download with it, for following the terms of the sites you use it on, and for following the copyright laws where you live.

## Third-party software

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense)
- [FFmpeg](https://ffmpeg.org), via [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) and [@ffprobe-installer/ffprobe](https://github.com/SavageCore/node-ffprobe-installer) (GPL builds)
- [Electron](https://www.electronjs.org), [Next.js](https://nextjs.org), [HeroUI](https://heroui.com)

## License

Copyright (C) 2026 uzo

GPL-3.0-or-later, see [LICENSE](LICENSE).
