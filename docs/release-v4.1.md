# AmPly v4.1

Navidrome (Subsonic / OpenSubsonic API) streaming and library integration for Windows 11.

## What's New

- **Navidrome Server Integration**: Connect directly to your self-hosted Navidrome server via the Subsonic / OpenSubsonic API (token + salt authentication) from **Options → Navidrome Server…** or the new **Navidrome** tab.
- **Server Library Browser**: Browse **Albums** (Newest, Recently played, Most played, Random, A–Z), **Artists**, **Playlists**, and **Search** with album art thumbnails.
- **HiFi Audio Pipeline Streaming**: Stream tracks directly from Navidrome through AmPly's 10-band equalizer, preamp, stereo balance, and beat visualizer.
- **Automatic Scrobbling**: Finished Navidrome tracks automatically scrobble back to your server (toggleable in Navidrome Server settings).
- **Unified & Classic Interfaces**: All v4.0 features remain intact, including the default unified player, three unified skins (Silver, Modern, Matrix), Classic Winamp mode, and offline local playlists.

## Installation & Verification

1. Download **AmPly-V4.1-Setup.exe** from the Assets below.
2. Run the installer. Because the installer is unsigned, Windows SmartScreen may show a warning—click **More info → Run anyway** only if you downloaded it from this repository's official release.
3. Verify the file checksum against **SHA256SUMS.txt** if desired.

## Build & Checks

The release workflow runs unit tests (including Navidrome Subsonic client tests), TypeScript typechecking, and web builds, then compiles and smoke-tests both the packaged Windows executable and a silent installation before publishing.