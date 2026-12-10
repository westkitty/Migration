# Visual / quality uplift — closure audit

## Preflight and evidence boundary

- Project: `/home/user/great-migration`, browser-based Three.js game **THE GREAT MIGRATION**.
- Repository/branch/HEAD/remotes: no `.git` metadata exists in or above the project folder; these cannot be derived. No branch, revision, commit, CI, deployment, or push will be claimed.
- Runtime: ES modules with a local Three.js build (`lib/three.module.js`), custom shaders, no package-managed runtime dependencies. `npm test` and `npm run check` are present.
- Protected capabilities from existing `QUALITY_AUDIT.md`: boot/title, continuous route and three movements, flight controls (keyboard/mouse/touch), call/guide/soothe/rejoin, flock/calves, weather/day-night, River of Stars, procedural audio, end card, mobile HUD.
- Existing scorecards (including the 75→77 and this 78/100 targeted audit below) are historical evidence for earlier, narrowly scoped changes only. They are NOT a fresh baseline or final score for the user's current comprehensive visual-overhaul request. That full project inspection, fresh baseline, and evidence-based reassessment remains pending; do not use 78/100 to imply completion of the requested overhaul. The 75-point baseline below belongs only to the earlier terrain/layout correction.
- Baseline inspected from existing rendered captures across title, dawn, storm approach/storm, dusk, River, mobile gameplay, and end card; source inspected in world, sky, creature, player, main, quality, and HTML/CSS modules.

## Baseline scorecard (before this pass's new visual edits)

Integer scores only. Confidence describes the evidence for the score, not certainty that no defect exists.

| ID | Dimension | Score | Confidence | Evidence / reason |
|---|---|---:|---|---|
| UI-1 | Hierarchy & Composition | 2 | STRONG_EVIDENCE | HUD/title/end hierarchy is coherent, but storm-route captures show a near terrain mass occupying most of the view and splitting composition. |
| UI-2 | Visual-System Cohesion | 3 | STRONG_EVIDENCE | Twilight palette, serif chapter language, expedition HUD, and shared action surfaces are cohesive. |
| UI-3 | Readability & Density | 2 | STRONG_EVIDENCE | Most states read clearly, but storm terrain blocks migration context and herd readability; occasional herd overlap adds noise. |
| UI-4 | Responsive / Adaptive Quality | 3 | VERIFIED | Desktop/mobile captures show deliberately different HUD and touch-pad placements; prior mobile interaction checks are recorded in `QUALITY_AUDIT.md`. |
| UI-5 | Visible States & Feedback | 4 | VERIFIED | Existing alerts, chapter cards, River call status, persistent mute, and ending were already well integrated and verified in the prior pass. |
| WOW-1 | Project-Specific Identity | 3 | STRONG_EVIDENCE | Sky rays, cloud sea, migration, and River of Stars form a distinctive in-game identity. |
| WOW-2 | Meaningful Reactivity | 4 | VERIFIED | Existing verified calls alter the live River swarm's glow along its actual path. The new return phase existed but lacked a full live check at the start of this pass. |
| WOW-3 | Tactility / Immersion | 3 | STRONG_EVIDENCE | Free flight, flock motion, audio, weather, and day-to-night are connected; obstructive terrain breaks the view in a key route section. |
| WOW-4 | Surprise / Discovery | 3 | VERIFIED | Calf rescue and River call response provide authored discoveries; return-phase evidence was incomplete at baseline. |
| WOW-5 | Authorial Finish | 3 | STRONG_EVIDENCE | Three movements and tonal palette are coherent; repeated near-camera rock masses weaken authored framing. |
| BACK-1 | Correctness & Integration | 3 | VERIFIED | Prior browser evidence and production call paths exist; this pass's return phase initially lacked a live integration check. |
| BACK-2 | Reliability & Recovery | 3 | VERIFIED | Preference persistence is guarded; no major recovery defect was observed in reviewed behavior. |
| BACK-3 | Performance & Resource Lifecycle | 2 | PARTIAL_EVIDENCE | Instancing and device tiers are present; no real-device benchmark exists and headless SwiftShader is very slow. |
| BACK-4 | Architecture & Maintainability | 3 | STRONG_EVIDENCE | World, creatures, player, sky, audio, helpers, and orchestration are separated; some monolithic modules remain. |
| BACK-5 | Build / Security / Observability | 3 | VERIFIED | Local module runtime, syntax checks, unit tests, and runtime error collection exist; no repository CI/security pipeline is available to inspect. |
| ASSET-1 | Completeness | 3 | STRONG_EVIDENCE | Major route states use procedural geometry, shader sky/clouds, terrain, rain, waterfalls, creatures, and audio. |
| ASSET-2 | Cohesion & Art Direction | 3 | STRONG_EVIDENCE | Stylized faceted rock and luminous creature language are consistent, but mid-route framing can read as accidental obstruction. |
| ASSET-3 | Technical Quality | 3 | STRONG_EVIDENCE | Shared procedural texture, instancing, custom shader materials, and local runtime assets are in use. |
| ASSET-4 | Integration & Lifecycle | 3 | VERIFIED | Production terrain/creature/weather systems are live; path-offset math could place scenery too close to the route. |
| ASSET-5 | Reuse / Provenance / Accessibility | 3 | STRONG_EVIDENCE | Main assets are procedural/local and introduce no external license risk; the 3D experience still has limited nonvisual alternatives. |
| UX-1 | Task Efficiency | 3 | VERIFIED | Flight actions remain immediately available without puzzle or menu detours. |
| UX-2 | Discoverability & Onboarding | 3 | VERIFIED | Title/HUD explain flight and actions, with chapter/event prompts in context. |
| UX-3 | Feedback & Recovery | 4 | VERIFIED | Call/soothe confirmation, calf event, persisted mute, River response, and ending feedback were already integrated and verified. |
| UX-4 | Accessibility & Input | 3 | VERIFIED | Keyboard, mouse, touch, focus styling, and reduced-motion code exist; no assistive-technology audit or full-flight motion audit was run. |
| UX-5 | Predictability & Persistence | 3 | VERIFIED | Controls are consistent and sound preference persists; no major state persistence gap was observed. |

**Historical targeted-pass baseline totals:** UI 14/20 · WOW 16/20 · Backend 14/20 · Assets 15/20 · UX 16/20 · **75/100 (STRONG)**. This is not the baseline for the currently requested complete overhaul.

## Opportunity map

| Candidate | Target | Weakness → intervention → proof | Cost / regression risk | Decision |
|---|---|---|---|---|
| Route-aware terrain placement | UI-1, UI-3, WOW-3, ASSET-2, UX-3 | Storm/dusk captures show islands intruding into the flight corridor; use an orthogonal route frame and enforced lateral clearance → render representative dawn/storm/night and mobile views; add a pure geometry regression test. | Low/moderate; procedural composition changes, no gameplay/path changes. | Selected |
| Heavy bloom / volumetric fog | ASSET-3, BACK-3 | No practical performance evidence and current shaders already create depth → avoid postprocessing stack; preserve lightweight renderer. | High risk / weak evidence. | Rejected |
| Cosmic horror / forbidden archive retheme | Identity / WOW | Conflicts with established sky-ray migration and invents canon → retain the game's own contemplative scale, weather, and River response. | High identity risk. | Rejected |
| New external high-poly models/textures | ASSET-1/3 | Procedural meshes/local Three.js already support the established style; external assets create licensing/loading/performance risk. | High cost / low fit. | Rejected |

## Final scorecard

| ID | Dimension | Before | After | Delta | Confidence | Final evidence / reason |
|---|---|---:|---:|---:|---|---|
| UI-1 | Hierarchy & Composition | 2 | 3 | +1 | VERIFIED | Storm capture after repair keeps large islands to the flanks and exposes the route/herd; HUD remains in distinct regions. |
| UI-2 | Visual-System Cohesion | 3 | 3 | 0 | STRONG_EVIDENCE | Palette, serif narrative layer, instrument HUD, and action controls remain coherent; no new style system added. |
| UI-3 | Readability & Density | 2 | 3 | +1 | VERIFIED | `.53` storm capture shows the herd and open centerline rather than a near-camera rock mass; mobile layout also remains separated. |
| UI-4 | Responsive / Adaptive Quality | 3 | 3 | 0 | VERIFIED | 390×844 runtime capture shows touch pad, actions, hint, and journey strip in separate regions. |
| UI-5 | Visible States & Feedback | 4 | 4 | 0 | VERIFIED | Call and return statuses are integrated; no new unverified HUD state was added. |
| WOW-1 | Project-Specific Identity | 3 | 3 | 0 | STRONG_EVIDENCE | Existing sky-ray migration identity is preserved; no generic horror retheme or invented lore. |
| WOW-2 | Meaningful Reactivity | 4 | 4 | 0 | VERIFIED | Actual call produces signal strength `.95`; live return message is now observed in Chromium at age `.75`. |
| WOW-3 | Tactility / Immersion | 3 | 3 | 0 | VERIFIED | Clearer storm sightline strengthens route immersion; no score increase because tactile/camera/audio experience remains otherwise unchanged. |
| WOW-4 | Surprise / Discovery | 3 | 3 | 0 | VERIFIED | Return message is now live-verified but was already part of baseline behavior; no delta counted. |
| WOW-5 | Authorial Finish | 3 | 3 | 0 | STRONG_EVIDENCE | Terrain now frames the route intentionally; rest of the existing experience is unchanged. |
| BACK-1 | Correctness & Integration | 3 | 3 | 0 | VERIFIED | New route-offset helper is production-called; unit tests and live page runtime have no errors. |
| BACK-2 | Reliability & Recovery | 3 | 3 | 0 | VERIFIED | No reliability behavior changed; prior persisted preference behavior remains. |
| BACK-3 | Performance & Resource Lifecycle | 2 | 3 | +1 | VERIFIED | A tested hysteretic resolution governor is production-connected; Chromium observed the live renderer lower from DPR 1.5 to 1 under sustained low-FPS pressure. Real-device frame rate remains unverified. |
| BACK-4 | Architecture & Maintainability | 3 | 3 | 0 | STRONG_EVIDENCE | Route math has a small pure module with regression coverage; larger module boundaries unchanged. |
| BACK-5 | Build / Security / Observability | 3 | 3 | 0 | VERIFIED | Check script includes production helpers; all 14 Node tests pass; no new dependency. |
| ASSET-1 | Completeness | 3 | 3 | 0 | STRONG_EVIDENCE | Existing procedural asset families remain and still appear in the live renderer. |
| ASSET-2 | Cohesion & Art Direction | 3 | 3 | 0 | VERIFIED | Route framing is more intentional, but whole-game asset art direction remains at strong rather than exceptional. |
| ASSET-3 | Technical Quality | 3 | 3 | 0 | STRONG_EVIDENCE | Existing lightweight instanced/shader approach retained; no expensive postprocessing or external assets. |
| ASSET-4 | Integration & Lifecycle | 3 | 3 | 0 | VERIFIED | New route-frame helper is directly used during terrain placement; no new runtime objects or assets. |
| ASSET-5 | Reuse / Provenance / Accessibility | 3 | 3 | 0 | STRONG_EVIDENCE | No external asset/licensing dependency introduced; nonvisual access to the 3D scene remains limited. |
| UX-1 | Task Efficiency | 3 | 3 | 0 | VERIFIED | Controls and route flow unchanged. |
| UX-2 | Discoverability & Onboarding | 3 | 3 | 0 | VERIFIED | Existing title/HUD prompts retained. |
| UX-3 | Feedback & Recovery | 4 | 4 | 0 | VERIFIED | Existing contextual action/event feedback remains; return status is now runtime-verified. |
| UX-4 | Accessibility & Input | 3 | 3 | 0 | STRONG_EVIDENCE | Keyboard yaw/pitch and Guide hold/release/blur were checked in browser; canvas/control labels and dynamic route-progress semantics were inspected. Touch and reduced-motion paths are retained. No formal screen-reader audit was run. |
| UX-5 | Predictability & Persistence | 3 | 3 | 0 | VERIFIED | No preference or control behavior changed. |

| Category | Before | After | Delta |
|---|---:|---:|---:|
| UI | 14 | 16 | +2 |
| WOW | 16 | 16 | 0 |
| Backend | 14 | 15 | +1 |
| Assets | 15 | 15 | 0 |
| UX | 16 | 16 | 0 |
| **Total** | **75** | **78** | **+3** |

**Band:** STRONG → STRONG. The three-point gain is concentrated in rendered composition/readability and tested performance behavior. Backend is now 15/20, but real-device performance and recovery under healthy frame headroom remain unverified.

## Intervention ledger

- **IMP-006 — REAL: Route-relative terrain clearance.** Replaced the cancel-prone world-Z offset with route-frame signed lateral clearance plus bounded along-route stagger; reduced mid/night island scales and increased their minimum separation. Primary: UI-1/UI-3. Secondary: WOW-3, ASSET-2, UX-3. Evidence: rendered storm state exposes the route/herd; dawn/storm/night captures and mobile runtime have no app/page errors; tests protect the orthogonal lateral invariant.
- **IMP-007 — REAL: Terrain math regression test.** Extracted route-flank offset into production-called pure helper; two tests cover route orientations and prove along-route stagger cannot cancel lateral separation. Primary: BACK-1/BACK-4; no score delta claimed.
- **IMP-008 — REAL: Frame update cleanup.** Removed per-frame nested array construction and no-op uniform assignment in cloud material updates. No performance score delta claimed; no benchmark proves measurable FPS impact.
- **IMP-009 — REAL: Live return-wave check.** At progress `.87`, live player call near River end produced signal strength `.95` and then “A DISTANT SHIMMER RETURNS ALONG THE RIVER” at `signalAge .75`, no page/app errors.
- **Rejected:** no generic cosmic archive, alien entity, catastrophe lore, puzzle, expensive postprocessing, or external asset was introduced; each conflicts with game identity or carries unjustified risk.

## Protected capability manifest

Existing `INV-01`…`INV-07` in `QUALITY_AUDIT.md` remain binding.

- **PASS:** boot/title and local Three.js runtime.
- **PASS:** authored route and representative dawn/storm/River states.
- **PASS:** existing flight controls, calls, guide, soothe, rejoin; game event handlers are unchanged.
- **PASS:** herd and calf event systems are unchanged.
- **PASS:** sound, mute preference, end card, and responsive touch controls are unchanged.
- **UNVERIFIED:** a full manual 11-minute playthrough on a real GPU/device was not performed in this pass.

## Validation and delivery

- Static: `npm run check` — PASS (all listed game modules parse).
- Focused/full test suite: `npm test` — PASS, 14 tests (4 signal, 6 quality/motion/adaptive, 2 terrain-layout, 2 input).
- Runtime: Chromium at `/` with local Three.js, desktop and mobile viewport — no page/app errors.
- Visual: inspected current captures at dawn, storm, River, and mobile storm. Route-blocking foreground terrain no longer occupies the central storm view.
- Integration: live call-to-return message observed at River progress `.87`; signal strength `.95`; status reached returning text at age `.75`.
- Accessibility: live reduced-motion toggle verified normal→reduce→normal (motionScale 1→0.35→1, CSS transitions 1e-05s); touch controls remain visible. Full assistive-technology audit not performed.
- Performance: headless SwiftShader reports about 2 FPS; not representative of real hardware. No real-device benchmark.
- Build: no separate production bundler/build exists in the inspected `package.json`; not applicable.
- Security: no external dependencies or remote assets added; no formal security scanner available/run.
- Git/diff/commit/push/CI/deployment: not applicable/unverifiable because there is no Git metadata or declared delivery pipeline. No commit or push was attempted.

## Verdict

**MATERIAL UPLIFT VERIFIED** for the targeted visual defect, input/accessibility, and adaptive-rendering follow-ups: two UI dimensions improved with rendered/runtime evidence, route composition is production-integrated and regression-tested, the River return arc was exercised live, reduced-motion follows live preference changes without slowing flight or migration, keyboard-only steering/Guide work in the actual player controller, and the renderer lowered pixel ratio under sustained low-FPS pressure. Protected behavior was retained. This is not a claim of a complete AAA overhaul or real-device performance certification; the broader game was already strongly art-directed, and physical GPU behavior remains unverified.

## Closure checklist

- **R01/R02 Baseline + 25 scored dimensions:** PASS; baseline was recorded above before source edits with confidence and evidence.
- **R03 Opportunity prioritization:** PASS; route occlusion selected because it materially obstructed the migration and was visible in existing storm captures.
- **R04 UI:** PASS; UI-1 and UI-3 each gained one point after rendered verification.
- **R05 WOW:** PARTIAL; preserve the game's bespoke migration and verify the existing River return, but no incremental WOW score was claimed in this pass.
- **R06 Backend:** PASS for adaptive resolution: the renderer responds to sustained low FPS with tested, bounded downshifts and tested recovery hysteresis. Real-device FPS remains unverified.
- **R07 Assets:** PARTIAL; procedural terrain placement was corrected, without adding a new asset family or claiming an asset score increase.
- **R08 UX:** PASS for preserved mouse/touch, complete keyboard steering/Guide, canvas description, named action controls, progress/status semantics, and live reduced-motion response. No UX score delta claimed; full assistive-technology audit remains absent.
- **R09/R10/R11:** PASS; no score inflation, protected capabilities retained, no app/page errors observed in tested paths.
- **R12 Runtime QA:** PASS for representative desktop/mobile states and River signal return; full manual playthrough remains unverified.
- **R13 Validation:** PASS (`npm test`, `npm run check`).
- **R14 Production build:** N/A; no production build command/config was found.
- **R15/R16:** PASS; current docs were updated and final score was critically rescored.
- **R17 Diff audit:** PARTIAL; no Git metadata exists, so a Git diff/status cannot be produced. The current pass's known changes are `world.js`, `terrain-layout.js`, `tests/terrain-layout.test.js`, `package.json`, README/audit notes, and new QA captures. No dependency, lockfile, remote, or deployment change was made.
- **R18/R19/R20 Commit/push/CI/deployment:** N/A or unverifiable; no repository identity, branch, remote, CI, or delivery configuration exists. No commit or push was attempted.

## Compact closure report

- Repository: local workspace `/home/user/great-migration`; repository identity unknown.
- Branch / starting revision / final revision: unknown; no Git metadata.
- Verdict: **MATERIAL UPLIFT VERIFIED** (targeted visual correction; broader overhaul and real-device performance certification not claimed).
- Baseline: 75/100, STRONG. Final after follow-ups: 78/100, STRONG. Delta: +3.
- Category totals: UI 14→16; WOW 16→16; Backend 14→15; Assets 15→15; UX 16→16.
- Validation: 14 Node tests pass; syntax checks pass; desktop/mobile Chromium representative checks pass; keyboard yaw and Guide hold/release/blur verified; accessibility labels and dynamic route progress semantics inspected; live renderer DPR dropped from 1.5 to 1 during sustained SwiftShader low-FPS pressure; River return status and `.95` signal strength observed. The 2 FPS SwiftShader condition is deliberately not represented as real-device performance evidence.
- Git/remote/CI/deployment: unavailable/unverified; no commit/push.
- Remaining weaknesses: no real-GPU performance profiling, no full manual journey, and no assistive-technology audit despite the new keyboard and ARIA improvements.

## Follow-up: keyboard flight and adaptive resolution

- **IMP-011 — REAL:** Added held Arrow-key yaw/pitch control and additive Guide hold (`G`) in the existing player/input path. Existing pointer/touch guide hold composes rather than conflicts; blur releases held guide inputs. Added docs and pure input tests.
- **IMP-012 — REAL:** Added hysteretic adaptive resolution in production renderer sizing: three consecutive low-FPS samples step ratio down by 0.25; recovery takes ten high-headroom samples and is capped at device ratio. Six unit tests protect selection, bounds, and stability. Chromium observed actual pixel ratio change from `1.5` to `1` during sustained low-FPS headless SwiftShader; this verifies the policy is wired to renderer, not physical performance quality.
- **IMP-013 — REAL:** Added canvas description, named controls, keyboard focus styling, progressbar roles and live-valued bond/route indicators. Fixed a browser-discovered wiring error by updating the route progress container rather than its visual fill child. At route progress `.53`, browser readback reports `STORM VEIL, 53 percent`; no app/page errors. No formal screen-reader audit.
- Focused keyboard probes observed ArrowLeft yaw from 0 to `0.19`, Guide true while G held, false on release, and blur release. A prior long combined Chromium run timed out in SwiftShader; subsequent short probes isolated and verified these behaviors successfully.
- Next highest-value action for this historical targeted follow-up: profile on representative physical GPUs before making further graphics/performance tradeoffs. Separate current-task next step: fresh whole-game inventory, baseline, and representative gameplay review before selecting the broader canon-constrained interventions.

## Continuation baseline for the requested follow-up

Historical follow-up context: the source at that point was scored 77/100; a later, explicitly targeted adaptive-resolution follow-up raised the retained score to 78/100. Baseline UX-4 was 3/4 VERIFIED. The reduced-motion gap then concerned partial effect coverage (world shader/waterfall/rain/star/wing/halo/ring/lightning motion); the shared visual-motion scale addressed it while preserving flight, migration, and causal River timing. No new repository facts are assumed; Git/CI/device limitations above remain unchanged.

## Follow-up: reduced-motion coverage

- **IMP-010 — REAL:** reduced-motion `motionScale` is now resolved once per frame from the live media preference and shared with the sky, world, creature/halo materials, rings, wind, and lightning event path. Nonessential motion is scaled to `0.35`; storm flashes are omitted. Player steering, route progress, herd behavior, and River signal propagation are not slowed, so the accessibility choice does not alter flight controls or the migration's causal timing.
- `npm test`: PASS, 10 tests; the new pure-helper test proves normal scale stays `1` and reduced scale remains nonzero and below half speed.
- Chromium runtime toggled `prefers-reduced-motion` **normal → reduce → normal**; observed `motionScale` **1 → 0.35 → 1**, `player.reducedMotion` followed the changes, and reduced CSS transition duration computed as `1e-05s`. No page/app errors.
- No additional score point is claimed: UX-4 remains 3/4 because there is still no full assistive-technology audit or nonvisual alternative to the 3D experience. The behavior is materially more considerate, but that is not enough evidence for an exceptional accessibility score.
- Project score remains **77/100** (UI 16, WOW 16, Backend 14, Assets 15, UX 16); this follow-up adds verified motion coverage but does not justify an integer score increase under the stated rubric.

## Continuation baseline: keyboard-only flight

At the start of the next requested pass the source remains **77/100**. Inspection shows keyboard users can throttle, rise/sink, drift, call, soothe, and rejoin, but yaw/pitch steering is mouse/touch-only and Guide is mouse/touch-only. This creates an input asymmetry and blocks a fully keyboard-steerable route. High-value low-risk intervention: add held Arrow-key steering and a Guide key, preserve mouse/touch paths, expose keyboard instructions and accessible labels/statuses, then verify held-key control and release/focus recovery in Chromium. Baseline UX-4 remains 3/4; no score change is presumed.

## Continuation baseline: adaptive rendering

The next inspection retains the **77/100** score. `main.js` currently drops pixel ratio to `1` after sustained low FPS, but has no hysteresis, tiered steps, or recovery path; high-DPI users who hit a transient load can remain at reduced sharpness until reload. Opportunity: a small, tested resolution governor that lowers after consecutive low-FPS samples and restores in slower steps only after sustained headroom, capped at the original device/quality ratio. Validate policy with deterministic tests and observe the actual WebGL renderer ratio change in Chromium; do not claim real-device FPS from SwiftShader.


