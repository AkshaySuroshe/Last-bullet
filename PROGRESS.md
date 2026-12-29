# Build 1.1

Embedded an original loop with separate music controls. Added gem routes, timed boosts, max power, relay alarms, escalating reinforcements and five run-specific unlocks.

The seeded simulation finished in 358 seconds with 220 kills. Tests cover all five relay conditions, penalties, gem stacking, expiration, and fresh-run reset. Offline Chrome verified music playback, pausing, resuming, a live relay shot, Gem Magnet and Max Power.

# Build 1.0

Implemented five combat stages, seven standard machine types, a three-phase boss, nine upgrades, local scores, graphics settings, sound effects and an offline build.

## Verification

- Core tests passed for movement, camera follow, swept hits, ricochet, penetration, steering, catching, missed catches, energy loss and retrieval.
- The seeded campaign test completed all five stages in 334 simulated seconds with 194 kills, including the final capture, release and victory. The test uses automated aiming and movement. Human completion times will vary.
- TypeScript and Vite production builds passed. The bundle size advisory reflects including Three.js in the offline file.
- Headless Chrome opened the standalone file and exercised help, settings, play, firing, steering, recall, movement, roll, pause and resume. Menu, arena and boss screenshots were reviewed during development.

## Limits

The 60 FPS target has not been benchmarked on a physical GTX 1050 Ti. The renderer uses instanced geometry, contact shadows, sprite glows and a particle pool. Low quality reduces resolution and effects. The game is designed for desktop keyboard and mouse.

