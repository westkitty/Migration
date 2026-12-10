# THE GREAT MIGRATION

*An emotionally powerful 3D wildlife experience — fly beside the sky rays and guide their herd across the heavens.*

*Best in Chrome or Edge with headphones.*

## The journey

One beautifully authored migration route, complete from first light to the last:

1. **Movement I — Dawn over the Highlands.** Floating mountain ranges above a
   endless cloud ocean, waterfalls spilling into the atmosphere. The herd gathers
   on the morning thermals. Even giants must rest.
2. **Movement II — The Storm Veil.** A dynamic weather front rises out of the
   cloud ocean — rain, gale shear, lightning, thunder. A calf is caught in the
   shear wind. Your call and your presence steady it. The herd draws close.
3. **Movement III — The River of Stars.** Night falls. The herd begins to sing —
   and the signature moment arrives: the entire herd glows, and thousands of
   luminous creatures emerge from the clouds to form a living river across the
   heavens. The journey ends where the light begins.

## Controls

| Input | Action |
|---|---|
| **Mouse / Arrow keys** | Look & steer (desktop; click the view to capture the cursor) |
| **Touchscreen** | Swipe/drag on the scene to steer; use the on-screen flight pad to rise, sink, adjust speed, and boost |
| **W / S** | Speed up / slow down |
| **Shift** | Boost |
| **Space / Q** | Rise / sink |
| **A / D** | Drift sideways |
| **Left click / C** | **Call** — the herd bends toward your heading; they answer |
| **Hold right click / G** | **Guide gesture** — steer the migration while held |
| **E** | **Soothe** — a song of comfort (calms distressed calves, settles the herd) |
| **H** | Rejoin the herd (glide back to formation) |
| **M / Sound button** | Toggle sound (preference persists between visits) |
| **Esc** | Release the cursor |

There are no puzzles, no locked doors, no fail states. The herd migrates whether
or not you keep up — you are participating in a natural phenomenon, not
completing a level. The herd notices gentle flyers: calls answered grow the
**bond** shown in the corner.

## What's inside

- **Original creatures** — "sky rays": parametric manta/whale bodies with
  broad, eased wingbeats, flexible tails, trailing streamers, soft rim light,
  and bioluminescent stripe patterns that wake up at night. Calls during the
  River of Stars send a visible, fading response along the migration current;
  the wave reaches the far edge, pauses, then returns more softly toward its
  point of origin.
- **Art-directed terrain** — floating mesa crowns, tapered island roots,
  broken ridge silhouettes, cool stone palettes, a shared procedural striation
  map, and distant scale layers frame the migration from the flanks. Route-aware
  placement preserves a clear flight corridor through the storm and night rather
  than allowing procedural offsets to collapse into camera-blocking rocks.
- **Expedition-grade interface** — unified glass instrument panels, bond and
  journey progress, clear chapter labels, high-contrast action controls, visible
  keyboard focus states, responsive touch-flight controls, and reduced-motion
  handling across UI transitions, camera shake/boost zoom, creature and halo
  pulses, sky/cloud drift, waterfall motion, rain, call rings, and storm flashes.
- **Autonomous herd AI** — flocking (separation / alignment / cohesion), route
  seeking, thermal rest behaviour, curiosity toward the player, and protective
  behaviour around calves.
- **Wildlife at multiple scales** — the main herd, distant flocks and speck
  streams, and enormous "elder" silhouettes crossing the horizon.
- **A living world** — procedural floating islands, layered fbm cloud oceans,
  waterfall ribbons that dissolve into atmosphere, drifting cloud puffs.
- **Dynamic weather fronts** — a moving storm cell with rain, restrained sheet
  lightning, thunder, turbulence and local darkening.
- **A full day** — sunrise, golden hour, storm light, sunset, and a starlit
  night with aurora veil and moon glow, all driven by the journey timeline.
- **Procedural audio** — wind, whale-like calls with answering songs, thunder,
  soothing chords, and the night choir that swells with the river of stars.
- **Cinematic rendering** — ACES tone mapping, exponential atmospheric fog,
  additive glow halos, dithered sky gradient, adaptive resolution.

## Running

Serve the folder over HTTP (ES modules require it):

```bash
cd great-migration
python3 -m http.server 8080
# open http://localhost:8080
```

Quality tiers: capable desktop defaults to `high`; mobile or constrained devices
(default 4-or-fewer CPU cores or 4 GB-or-less reported memory) use `med`.
Override with `?q=high`, `?q=med`, or `?q=low`.
Debug jump to any point in the journey: `?p=0.8` (then press Begin).

Run source checks and pure-logic regression tests with `npm run check` and `npm test`.

## Verification

The `shots/` folder contains captured frames from the automated headless test
run (title, dawn, herd, highlands, rest, storm front, storm, dusk, night rise,
the river of stars, the gateway, chapter cards, end card) — the experience was
built and tested against these.
