# Swiper

A desktop media downloader built on [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org/), packaged as an Electron app with a Next.js UI. Paste a URL, pick a format, get a file — with batch downloads, re-encoding options, subtitles, and a local download history, all running on your own machine.

## Features

- **Broad site support** — downloads from anywhere [yt-dlp supports](https://github.com/yt-dlp/yt-dlp/blob/master/supported_sites.md) (YouTube, TikTok, Instagram, Reddit, SoundCloud, Twitter/X, and 1800+ other sites).
- **Batch downloads** — paste multiple URLs at once (one per line) and they download together, tagged with a shared batch color/name in your history.
- **Format control** — target a specific resolution, video/audio codec, and container, or choose `auto` to skip re-encoding entirely when the source already matches what you asked for.
- **Creator mode** — near-lossless encode settings for footage headed to an editor, instead of the smaller default encode meant for viewing.
- **Audio-only downloads**, subtitles, embedded chapters, SponsorBlock segment removal, and a rate limiter, all backed directly by yt-dlp.
- **Local download history** — every download is tracked locally with its source URL, title, and file location; clear individual entries or wipe it all (optionally deleting the files too).
- **Private mode** — a per-download toggle that skips history, doesn't remember the URL you typed, and stores the download's source/title as blank in the local database.
- **Custom download directory**, desktop notifications on completion, and extra raw yt-dlp flags for anything not exposed in the UI.
- **Stats page** — total downloaded, current disk usage, and a 7-day download chart, all computed from your local database.
- **English UI** for now, built on `next-intl` so more locales are a matter of dropping in a translation file (see [Contributing](#contributing)).

## How it works

Swiper is two npm workspaces glued together by Electron:

- **`swiper-frontend`** — a Next.js app, statically exported (`next build`) rather than server-rendered, since it ships inside the desktop app.
- **`swiper-backend`** — an Express server that serves that static export and exposes a small JSON API. It owns the actual download pipeline: yt-dlp fetches the source media, ffmpeg (invoked via `fluent-ffmpeg`) handles any re-encoding, and a local SQLite database (`better-sqlite3`) tracks download status/history and app-wide stats. `electron-main.js` just opens a window pointed at that server.

There's no external service dependency — no Redis, no cloud queue, no account system. Everything runs and stores data locally.

## Getting started

**Prerequisites:** Node.js 20+, and a working native build toolchain for `better-sqlite3` (Xcode Command Line Tools on macOS, `build-essential` + `python3` on Linux, VS Build Tools on Windows — usually only needed as a fallback, since prebuilt binaries cover most platforms).

```bash
# 1. Install dependencies for both workspaces
cd swiper-frontend && npm install
cd ../swiper-backend && npm install

# 2. Build the frontend — the backend serves this static export, it isn't proxied
cd ../swiper-frontend && npm run build

# 3. Launch the Electron app
cd ../swiper-backend && npm run electron
```

`swiper-backend`'s `postinstall` runs `electron-rebuild` to compile `better-sqlite3` against Electron's Node ABI. If you ever need to run the backend directly under plain Node instead (see below), run `npm run rebuild:node` first to rebuild it against your system Node ABI — the two are not interchangeable, and running one after the other without rebuilding will throw a `NODE_MODULE_VERSION` mismatch.

### Running without Electron

The backend can run as a plain Express server:

```bash
cd swiper-backend && npm start
```

Then open `http://localhost:2900` in a browser. This serves the same static export from step 2 above — running `swiper-frontend`'s own `npm run dev` (port 3000) will *not* work standalone, since the UI's API calls are relative paths (`/api/v1/...`) with no dev proxy configured, and yt-dlp/ffmpeg won't be resolved without going through the backend's binary path logic.

Outside Electron, data goes to `swiper-backend/data/` (gitignored) instead of the OS `userData` directory Electron would otherwise use — see [Where your data lives](#where-your-data-lives) below.

### Where your data lives

The SQLite database and downloaded files live in Electron's standard per-OS `userData`/`downloads` paths (`app.getPath('userData')` / `app.getPath('downloads')`) when running the packaged app, or in `swiper-backend/data/` when running the backend standalone under plain Node. Nothing is ever sent off your machine.

### Building a release

```bash
cd swiper-backend
npm run dist:win    # or dist:mac / dist:linux
```

Each of these rebuilds the frontend first, then runs `electron-builder`. Output lands in `swiper-backend/dist/` (gitignored). CI (`.github/workflows/build.yml`) does the same across all three platforms on every push to `main` or `dev`, uploading the installers as a 14-day workflow artifact so a build can be sanity-checked without cutting a release. Pushing a `v*` tag runs the same matrix and additionally opens a draft GitHub Release with the results attached.

The macOS build is ad-hoc signed (no paid Apple Developer account, so full notarization isn't possible), so Gatekeeper will flag it as being from an unidentified developer on first launch. Right-click the app and choose **Open**, or clear the quarantine flag manually with `xattr -cr /Applications/Swiper.app`.

Configuration is minimal: the only environment variable read anywhere is `PORT` (default `2900`), and it's optional.

## Legal

- **License:** [GPL-3.0-or-later](LICENSE). This project bundles [`ffmpeg-static`](https://github.com/eugeneware/ffmpeg-static), which ships ffmpeg binaries. ffmpeg's own license and source are available from the [FFmpeg project](https://ffmpeg.org/legal.html); the exact build used here comes from `ffmpeg-static`'s [release assets](https://github.com/eugeneware/ffmpeg-static/releases).
- **yt-dlp** is vendored directly in `swiper-backend/lib/yt-dlp/` under the [Unlicense](https://github.com/yt-dlp/yt-dlp/blob/master/LICENSE) (public domain).
- **Fonts** (Fira Mono, loaded via `next/font/google`) are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org/).
- **Site favicons** shown in the app (YouTube, TikTok, Instagram, Vimeo, Dailymotion) are the trademarks of their respective owners, used only to identify supported sites.
- **Privacy note:** favicons for the URL you're currently typing are resolved through DuckDuckGo's icon service (`icons.duckduckgo.com`).

## Contributing

This is a solo-maintained project and I'm in school, so review/response times can be slow and inconsistent. Issues and pull requests are still welcome, but **forking is genuinely encouraged** if you want something fixed or added faster than I can get to it.

A few things worth knowing if you do send a PR:

- There's no separate lint/test CI gate yet, `npm run lint` in `swiper-frontend` is the only automated check. Run it, and make sure `npm run build` (frontend) still succeeds, before opening a PR.
- Keep yt-dlp invocations going through `execFile` with an argv array (see `swiper-backend/utils/yt-dlp.js`), never a shell string — `extraArgs`/`rateLimit` come from user input.
- Adding a UI locale is one file: drop `messages/<code>.json` into `swiper-frontend/messages/` (mirroring `en.json`'s keys), then add the language to the selector in `swiper-frontend/src/app/settings/page.js`.

## Libraries
[yt-dlp](https://github.com/yt-dlp/yt-dlp), [FFmpeg](https://ffmpeg.org/), [Next.js](https://nextjs.org/), [Electron](https://www.electronjs.org/), and [HeroUI](https://www.heroui.com/).


## Credits
Built by [uzo](https://uzoekume.vercel.app/). 