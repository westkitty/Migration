# Visual finishing follow-up — 2026-12-09

This is a focused continuation, not a replacement of the game's identity or the
historical scorecard in `QUALITY_AUDIT.md`. Full baseline, intervention, evidence,
and rescoring notes for this pass are in `VISUAL_QUALITY_UPLIFT.md`.

## Changes made

- **Route-aware terrain composition:** the old scenery code mixed an offset along
the route's right vector with a fixed world-Z offset. Across much of this route
those vectors were nearly parallel, so random offsets could cancel and put
islands too close to the flight lane. Terrain now uses a signed lateral offset
in the route frame plus a small along-route stagger. Middle and night islands
also have more clearance and restrained maximum scale. It preserves the existing
floating-island style and keeps the player's route, herd, and storm scene legible.
- **World update cleanup:** removed a per-frame temporary nested array and a
no-op opacity assignment from the cloud material update path. Existing materials,
render calls, and visual behavior remain.
- **River call-response:** retains the earlier outward/pause/softer-return wave
and descriptive return status. The complete return status is now confirmed in a
live Chromium path near the River's far end.
- **Reduced-motion support:** scales nonessential scene motion to 0.35 while
keeping flight, migration, and call-response behavior active. Sky/cloud drift,
waterfall/rain motion, creature flex, halo pulses, distant-life bob, and call rings
slow; rain intensity is reduced; storm flashes are omitted. Player weather drift,
camera shake, and boost FOV exaggeration stay suppressed, and UI transitions
collapse. Preference is read at boot and follows live changes.
- README and this note describe current implementation. No external asset,
package, post-processing stack, or invented narrative was added.

## Verification

- `npm test`: PASS, 10 tests (4 signal, 4 quality/motion, 2 route-flank placement).
- `npm run check`: PASS for all listed game modules including the new pure
`terrain-layout.js` helper.
- Desktop Chromium on the actual page: rendered representative dawn/storm/River
states after the terrain change, no page or application errors. Captures are in
`shots/18-dawn-after.png`, `shots/19-storm-after.png`, and
`shots/20-river-after.png`.
- **Live signal integration:** at progress `.87`, a player call with the player
placed near the River's far end produced the outbound status, `.95` signal
strength, then “A DISTANT SHIMMER RETURNS ALONG THE RIVER” during the returning
phase. `signalAge` passed `.75`; no page/app errors. SwiftShader reported 2 FPS.
- Mobile Chromium at 390×844 showed the touch flight pad, HUD, and action row in
separate screen regions with no page/app errors. Capture:
`shots/21-mobile-storm-after.png`.
- Reduced-motion Chromium check changed the live preference from normal→reduced→normal:
`motionScale` reported `1→0.35→1`, `player.reducedMotion` tracked the change, and
UI transition duration computed to `1e-05s`; no page/app errors.

## Limitations

- This is a focused quality/visual pass rather than a full rebuild or a claim of
AAA photorealism. The established stylized game already has authored creatures,
lighting, cloud shaders, weather, audio, responsive UI, and a coherent art
language; the highest-confidence new defect was route terrain occlusion.
- Screenshots made by scrubbing progress directly can retain transient HUD alerts
from an earlier scrub point; they are used to inspect scene composition, not as
evidence that a full 11-minute playthrough was completed in the headless browser.
- Headless SwiftShader reports about 2 FPS; this is not representative of a real
GPU. No real-device performance benchmark, full manual playthrough, CI, Git
revision, remote, or deployment verification is available.
