# Project maintenance

Work in source. Build the standalone HTML with npm run build and copy dist/index.html to the game root. Keep the offline build self-contained and preserve the third-party notices.

- core.ts owns movement and the projectile state machine. Keep a single projectile and test changes with test.mjs.
- game.ts owns waves, scoring, the grid, hit resolution and the boss. Run campaign.mjs through npm test after balance changes.
- view.ts batches geometry and pools effects. art.ts generates the title screen. audio.ts creates the sound effects and controls combat.mp3. Keep its inline import for standalone playback.
- main.ts owns input, the HUD, persistence and menus. index.html contains layout and styles.
- Run npm run smoke after building to check local file playback. Record test outcomes and remaining limits in PROGRESS.md.

