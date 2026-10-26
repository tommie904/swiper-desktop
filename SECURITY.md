# Security Policy

## Supported versions

Only the latest release gets security fixes. Please update before reporting.

## Reporting a vulnerability

Please **don't open a public issue**. Report it privately through GitHub:
[Security → Report a vulnerability](https://github.com/tommie904/swiper-desktop/security/advisories/new).

Include what you found, how to reproduce it, and the Swiper version and OS. You should get a first reply within a week. Once a fix is released, the advisory is published with credit to you, unless you'd rather stay anonymous.

## Scope

Things that are in scope:

- **The local API.** The Express server listens on `127.0.0.1` only and rejects requests whose `Host`/`Origin` isn't the app itself. A website in your browser being able to start downloads or read files through it would be a vulnerability.
- **The Electron shell.** This covers context isolation, the sandbox, navigation and window-open handling, IPC, permissions and fuses. Swiper follows Electron's [security checklist](https://www.electronjs.org/docs/latest/tutorial/security).
- **Extra yt-dlp arguments.** Flags that run commands, load code or config, or write outside the download folder are rejected (`DENIED_LONG_FLAGS` in `swiper-backend/utils/yt-dlp.js`). A way around that list is a vulnerability.
- **Bundled binaries.** yt-dlp is pinned with SHA256 checksums (`swiper-backend/lib/yt-dlp/release.json`). The in-app updater checks downloads against the release's `SHA2-256SUMS`.

Out of scope:

- Bugs in yt-dlp or FFmpeg themselves. Report those upstream.
- Anything that needs an attacker who can already run code as your user.

## Known trade-offs

- macOS builds are ad-hoc signed, not notarized, and Windows builds are unsigned. Verify downloads against `SHA256SUMS.txt` on the release page.
- The `runAsNode` fuse stays enabled. yt-dlp needs a JavaScript runtime for YouTube, and Swiper hands it Electron's own Node runtime rather than requiring a separate install.
