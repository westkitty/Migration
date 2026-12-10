# Comprehensive visual-overhaul audit — current source baseline

**Assessment date:** 2026-12-09 (America/Detroit)  
**Project:** THE GREAT MIGRATION, browser-based Three.js wildlife flight experience.  
**Scope boundary:** This is a new snapshot assessment for the requested whole-game overhaul. It is not the earlier 75→77 terrain pass nor the later 78/100 targeted follow-up. Those remain historical artifacts. This baseline is freshly rescored before the broader overhaul's first implementation.  
**Evidence boundary:** Inspected `README.md`, `QUALITY_AUDIT.md`, `index.html`, `main.js`, `player.js`, `world.js`, `sky.js`, `creatures.js`, `quality.js`, `signal.js`, and `input.js`; reviewed existing state captures and generated a fresh current `.53` storm/chapter frame. Existing route/interaction evidence is retained as prior work evidence, not represented as a full journey in this assessment. A current source baseline test/check run is recorded after this inspection. Headless Chromium uses SwiftShader (~2 FPS here), so its visual/runtime observations do not establish physical GPU quality.

## Protected-capability manifest

The following are explicit non-regression constraints from the project README and existing source/audits; protect them during every intervention:

1. Three.js title, playable continuous journey, one authored route, three movements, time-of-day transitions, and ending.
2. Sky-ray player and autonomous herd identities, flocking, migration timing, curiosity/protection, and calf-in-shear-wind event.
3. Flight on desktop and mobile; mouse/touch and keyboard steering; throttle, boost, rise/sink, drift; call, Guide hold, soothe, rejoin.
4. Clouds, floating Highlands, waterfalls, weather/rain/lightning, dusk/night, aurora/moon/stars, River of Stars emergence, Gateway, and existing procedural audio.
5. Bond, route progress/chapter label, speed/altitude, action feedback, sound preference, touch controls, reduced-motion response, and accessible descriptions/labels.
6. No puzzles, locked traversal, fail states, unsupported canon, or external asset/runtime dependency.

## Fresh baseline scorecard

Five categories, each five dimensions scored 1–4 (20/category; 100 total). Scores reflect the current experience, not the effort already invested. Confidence is about the evidence available.

| ID | Dimension | Score | Confidence | Current evidence / reason |
|---|---|---:|---|---|
| UI-1 | Hierarchy & composition | 3 | STRONG_EVIDENCE | Consistent HUD corners, centered route rail, actions, and scene; transition card and event alert can compete for vertical space. |
| UI-2 | Visual-system cohesion | 3 | STRONG_EVIDENCE | Serif expedition typography, gold/blue night palette, glass controls, and sky-ray identity cohere; some runtime effects create a busier surface than the authored UI. |
| UI-3 | Legibility & density | 2 | VERIFIED | At 640×360, the live River caption occupied the same region as the persistent touch-steering hint (pre-fix browser rectangles overlapped). Storm captures also show thin streaks crossing the view. The layered chapter/calf screen in the direct-jump `.53` QA frame is a test artifact, not claimed as a normal-play collision. |
| UI-4 | Responsive layout | 3 | VERIFIED | Existing 390px mobile storm capture confirms separated bond/speed/progress, touch pad, hint, and action row; no broad device matrix or physical-device test. |
| UI-5 | State/feedback clarity | 3 | STRONG_EVIDENCE | Chapter, calf, signal, end states and progress feedback exist; prior direct-progress test captures can preserve transient calf state and are not canonical journey evidence. |
| WOW-1 | Project-specific identity | 4 | STRONG_EVIDENCE | Sky rays, cloud ocean, migration, Highlands, Storm Veil, and River of Stars remain distinct and canon-consistent. |
| WOW-2 | Meaningful reactivity | 4 | VERIFIED | Actual River call propagates and changes the live instanced swarm; signal return/status was previously observed in browser. |
| WOW-3 | Scale / immersion / tactility | 3 | STRONG_EVIDENCE | Free flight, flocking, atmospheric route, audio, and weather are integrated; foreground creature scale and storm overlays can sometimes distract from distant herd readability. |
| WOW-4 | Discovery & consequence | 3 | VERIFIED | Calf response and River call/answer have authored consequences; no claim that the full journey was just replayed. |
| WOW-5 | Art-directed finish | 3 | STRONG_EVIDENCE | Three movements and palette transitions are authored; current storm presentation and transition-state layering leave refinement headroom. |
| BACK-1 | Correctness & production integration | 3 | VERIFIED | Helpers are production-connected; current 14-test suite and earlier Chromium behavior checks cover signal/input paths. |
| BACK-2 | Reliability & recovery | 3 | STRONG_EVIDENCE | Safe preference handling and focus-release behavior exist; no complete reload/route/peripheral matrix in this assessment. |
| BACK-3 | Performance & resource quality | 3 | PARTIAL_EVIDENCE | Tested governor changes live renderer DPR under sustained low FPS and is bounded; SwiftShader runs around 2 FPS and does not predict actual-device performance. |
| BACK-4 | Architecture & maintainability | 3 | STRONG_EVIDENCE | Rendering domains and pure signal/input/quality/layout helpers are separated; main/world/creature modules remain substantial. |
| BACK-5 | Build, checks & observability | 3 | VERIFIED | `npm test`, `npm run check`, runtime error collection exist; no production build or CI configuration was found. |
| ASSET-1 | Asset/system completeness | 3 | STRONG_EVIDENCE | Procedural creatures, terrain, cloud layers, waterfalls, rain, sky, stars, and audio cover the authored route. |
| ASSET-2 | Cohesion / material art direction | 3 | STRONG_EVIDENCE | Faceted rock, luminous rays, bespoke sky, and local assets fit; storm streaks and some silhouettes risk reading as visual noise. |
| ASSET-3 | Technical rendering quality | 3 | STRONG_EVIDENCE | Instancing, custom shaders, tone mapping, fog, and local procedural textures are in production use; physical GPU inspection is absent. |
| ASSET-4 | Integration / lifecycle | 3 | VERIFIED | Procedural systems run in game states; recent keyboard and adaptive-resolution paths are wired and targeted-checked. |
| ASSET-5 | Provenance / accessibility | 3 | STRONG_EVIDENCE | No external assets/dependencies introduced; nonvisual access to a 3D game remains limited, and no assistive-tech audit occurred. |
| UX-1 | Task efficiency | 3 | VERIFIED | Flight/actions remain direct and route has no puzzle/gate detours. |
| UX-2 | Discoverability / onboarding | 3 | STRONG_EVIDENCE | Title/in-game controls, touch hints, and chapter labels explain actions; transition overlays can compete in the small viewport. |
| UX-3 | Feedback / recovery | 3 | VERIFIED | Calls, calf, Guide, chapter/end feedback exist; selected inputs and blur cleanup checked, but no whole-session journey replay. |
| UX-4 | Accessibility / input | 3 | PARTIAL_EVIDENCE | Keyboard steering/Guide, named controls, scene description, dynamic progress semantics, and reduced motion have targeted evidence; formal screen-reader/AT audit absent. |
| UX-5 | Predictability / persistence | 3 | STRONG_EVIDENCE | Sound preference persists, controls are stable, and route/progress are visible; no new persistence gap found. |

**Fresh pre-overhaul baseline:** UI **14/20** · WOW **17/20** · Backend **15/20** · Assets **15/20** · UX **15/20** · **76/100 (STRONG)**. This score is deliberately distinct from historical 75, 77, and 78 assessments and is not a completed-overhaul score.

## Opportunities, ordered by evidence and expected value

1. **Short-viewport caption lane (verified defect):** at 640×360, a live River caption overlapped the persistent touch-steering hint. Reserve space above touch hints/actions and verify desktop, short landscape, and portrait layouts.
2. **Storm visual hierarchy:** storm captures show line-like rain over a busy atmospheric field; a restrained alpha/tint adjustment is low risk, but direct-jump transition screenshots are weak A/B evidence.
3. **Route framing / scale readability:** still images show foreground sky-ray silhouettes and terrain near the flight view, but do not establish an actual gameplay obstruction. Review moving gameplay before camera/scale changes; no source edit selected yet.
4. **Backend/performance:** keep the governor as safety behavior; physical-GPU measurement remains an external limitation, not justification for costly graphics.

A direct progress jump at `.53` displayed a chapter card and calf alert together. These events occur far apart on the normal authored timeline, so this is a QA-artifact combination and not an accepted transition-layout defect.

## Selected first intervention

**Selected, two low-risk fixes:** move the caption lane clear of the persistent touch hint on short screens; soften rain streak contrast without changing weather timing, count, route, or controls. No particles, external art, postprocessing, or lore. A clean storm before/after A/B remains incomplete; the captures made so far are low-confidence because of debug-jump overlays and SwiftShader.

## Validation status for this new pass

- Current pre-visual-edit baseline `npm test`: PASS, 14/14; `npm run check`: PASS. This run preceded the visual changes below.
- Fresh screenshots: `shots/overhaul-storm-clean-check.png` at `.48`, with no active alert/chapter/caption; `shots/overhaul-river-clean-check.png` at `.82`, with night `1` and River glow `.736`. No page/app errors. SwiftShader is ~2 FPS.
- `shots/baseline-current-053.png` and paired storm images are direct-jump transition frames; do not use them as evidence of natural event overlap or definitive visual A/B.
- No full manual journey, physical GPU/device, formal accessibility-tree, or screen-reader audit claimed.

## Implemented, evidence-limited improvements

- **IMP-001 — REAL, responsive caption/touch-hint separation:** At short viewport heights (≤520px), the persistent touch hint moves below the bond meter at top-left; the story caption stays in its lower-third lane above actions, protecting the herd view. Before CSS change at 640×360, the active River caption overlapped the hint (caption y≈233–292, hint y≈250–265). After, caption remains y≈233–292 while hint is y≈75–90; actions y≈304–348. Repeat checks at 640×320, 390×844 portrait, and 1280×720 desktop found no caption/hint, caption/action, or hint/bond overlap. `shots/overhaul-caption-short-landscape.png` shows the layout; QA hid only the chapter card triggered by the direct `.82` jump. No page/app errors. This fixes the confirmed UI legibility defect and earns **UI-3: 2→3** in this interim targeted reassessment.
- **IMP-002 — REAL, restrained storm rain:** `js/world.js` rain fragment uses a slightly cooler, desaturated tint and streak alpha `0.7×`; storm timing, rain count, shader structure, route, controls, and quality tiers are unchanged. Same-viewport `.53` before/after frames are saved, but their debug-jumped chapter/calf overlays and low SwiftShader FPS limit the A/B; only a subtle change is seen and no score gain is claimed.
- Post-edit `npm test`: PASS 14/14; `npm run check`: PASS.
- **Interim targeted score only:** baseline 76/100 → **77/100**, with UI 14→15 and all other category scores unchanged; no claim that the overall visual overhaul is complete. The larger art-direction/scale, environmental polish, and representative natural-route validation remain open.
