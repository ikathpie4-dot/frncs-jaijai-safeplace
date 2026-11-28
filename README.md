# Safe Space

Monochrome chrome-glass Discord couple profile page powered by [Lanyard](https://github.com/Phineas/lanyard) and [Three.js](https://threejs.org/).

## Previewing Locally

Because this project uses standard HTML, CSS, and classic JavaScript (no build step or ES modules), you can open [index.html](./index.html) directly in **Microsoft Edge** (double-click it or drag it into an Edge window), or run a local static server:

```bash
npx serve .
```

or with Python:

```bash
python -m http.server 8080
```

## Discord Presence Setup (Lanyard)

Configured Discord IDs in `app.js`:

- **Profile 1:** `285061795029450754` (currently monitored by Lanyard)
- **Profile 2:** `591587857454465041` (must join [discord.gg/lanyard](https://discord.gg/lanyard) at least once for live status, avatar, activity, and Spotify presence to appear)

Once both accounts are in the Lanyard Discord server, their avatars, display names, online statuses, custom statuses/activities, and Spotify "Now Playing" HUDs update automatically via REST polling and WebSockets.

## Customization

Edit `CONFIG` at the top of [app.js](./app.js):

- **Discord IDs & Copy:** Update `DISCORD_ID_1`, `DISCORD_ID_2`, `SITE_TITLE`, `HERO_TITLE`, `EYEBROW`, `FALLBACK_NAME_1`, `FALLBACK_NAME_2`, and `FOOTER_TEXT`.
- **Music & Synced Lyrics:** Configured for **Sailor Song** by **Gigi Perez** (`sailor-song.mp3`). Synced lyrics load automatically from [LRCLIB](https://lrclib.net/), and if `sailor-song.mp3` isn't in the folder yet, official cover art and a 30-second preview load automatically via the iTunes Search API. Place `sailor-song.mp3` next to [index.html](./index.html) (or click **Load MP3** in the player) for full-track playback synced to the lyrics, or paste `[mm:ss.xx]` lines into `LRC_TEXT` in `app.js` to override.
