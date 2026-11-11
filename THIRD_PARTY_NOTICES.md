# Third-party notices

Swiper is GPL-3.0-or-later (see [LICENSE](LICENSE)). It ships these programs as separate executables, each under its own license.

## yt-dlp

- Version: the release pinned in [`swiper-backend/lib/yt-dlp/release.json`](swiper-backend/lib/yt-dlp/release.json). The in-app updater can replace it with a newer official release.
- Source: https://github.com/yt-dlp/yt-dlp (the matching tag)
- License: yt-dlp's own code is [Unlicense](https://github.com/yt-dlp/yt-dlp/blob/master/LICENSE). The official executables are built with PyInstaller and bundle other code. Their licenses are listed in [THIRD_PARTY_LICENSES.txt](https://github.com/yt-dlp/yt-dlp/blob/master/THIRD_PARTY_LICENSES.txt), and some of it is GPLv3+.

## FFmpeg (ffmpeg)

- Source of the binaries: [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) (the version is in `swiper-backend/package-lock.json`), which repackages builds from:
  - Windows: https://www.gyan.dev/ffmpeg/builds/
  - Linux: https://johnvansickle.com/ffmpeg/
  - macOS Intel: https://evermeet.cx/ffmpeg/
  - macOS Apple Silicon: https://osxexperts.net/
- FFmpeg source: https://ffmpeg.org/download.html and https://git.ffmpeg.org/ffmpeg.git. The build pages above list the exact versions and configure flags.
- License: these builds enable GPL components, so they're distributed under the GPL. See https://ffmpeg.org/legal.html.

## FFmpeg (ffprobe)

- Source of the binaries: [@ffprobe-installer/ffprobe](https://github.com/SavageCore/node-ffprobe-installer), with per-platform packages under `@ffprobe-installer/*`.
- FFmpeg source: https://ffmpeg.org/download.html
- License: LGPL-2.1-or-later, per those packages.

## Libraries

The app is built on [Electron](https://github.com/electron/electron) (MIT), [Next.js](https://github.com/vercel/next.js) (MIT), [React](https://github.com/facebook/react) (MIT), [HeroUI](https://github.com/heroui-inc/heroui) (MIT), [Express](https://github.com/expressjs/express) (MIT) and [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) (MIT). It also uses the other npm packages listed in each `package-lock.json`, under their own licenses. Electron's own notices ship with the app as `LICENSE.electron.txt` and `LICENSES.chromium.html`.

To ask for the source of any GPL binary in a Swiper release, open an issue at https://github.com/tommie904/swiper-desktop/issues.
