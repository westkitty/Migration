# Quality Uplift Audit

**Assessment date:** 2026-12-09  
**Project root:** `/home/user/great-migration`  
**Snapshot note:** Scores and browser evidence below describe the prior uplift only. Later focused finishing/visual work and its separate scorecard are recorded in `FINISHING_PASS_NOTES.md` and `VISUAL_QUALITY_UPLIFT.md`; those later changes are not reflected in this historical table. The current comprehensive-overhaul baseline and limited in-progress evidence are in `COMPREHENSIVE_OVERHAUL_AUDIT.md` (fresh baseline 76/100; interim targeted score 77/100, not a completed overhaul).  
**Repository / branch / starting revision:** No Git repository is present in this folder or its `/home` parent. Branch, revision, remotes, and upstream are therefore unknown. No repository was initialized and no commit or push was fabricated.

## Scope and interpretation

The verified project is **THE GREAT MIGRATION**, a Three.js browser game about flying with an autonomous herd of sky rays. Protected behavior includes its continuous flight loop, three authored route movements, call/guide/soothe/rejoin actions, calf-protection event, day-to-night transition, River of Stars, procedural audio, and ending.

The added cosmic-awe direction was applied *inside that identity*: calls made beneath the River of Stars now create a real signal that travels along the flock's route and alters the rays' bioluminescence. I rejected replacing the game with a generic sci-fi archive or adding an unsupported alien/catastrophe canon; that would violate the existing game's identity and its no-puzzle, continuous-journey structure.

## Baseline

Baseline is the project as inspected before this pass's signal-response, preference, test, and device-quality changes. It already contained the earlier art/HUD/mobile/terrain improvements. Scores are integers. Confidence tags: `VERIFIED`, `STRONG_EVIDENCE`, `PARTIAL_EVIDENCE`, `UNVERIFIED`.

| ID | Dimension | Score | Confidence | Baseline evidence |
|---|---|---:|---|---|
| UI-1 | Hierarchy & Composition | 3 | STRONG_EVIDENCE | Gameplay HUD, chapter cards, controls, and end card had clear distinct regions in captured desktop states. |
| UI-2 | Visual-System Cohesion | 3 | STRONG_EVIDENCE | Shared palette, glass instrument surfaces, serif narrative typography, and matching action controls were present. |
| UI-3 | Readability & Density | 3 | STRONG_EVIDENCE | Bond, speed, altitude, help, captions, and alerts were legible in desktop captures; some scenes remained visually dense. |
| UI-4 | Responsive Quality | 3 | VERIFIED | Mobile title/gameplay captures and touch interaction tests existed; this pass rechecked mobile after the new runtime modules. |
| UI-5 | States & Feedback | 3 | VERIFIED | Existing captions, calf alert, chapter transitions, call rings, and end card worked, but River calls had no dedicated status or large-scale visual acknowledgment. |
| WOW-1 | Project Identity | 3 | STRONG_EVIDENCE | Sky-ray migration and luminous River of Stars were distinctive and specific to this game. |
| WOW-2 | Meaningful Reactivity | 3 | VERIFIED | Herd AI, call influence, protection behavior, and night emergence reacted to state; the River did not yet respond to player calls. |
| WOW-3 | Tactility / Immersion | 3 | STRONG_EVIDENCE | Free flight, flock animation, procedural audio, rings, weather, and day/night transitions were integrated. |
| WOW-4 | Surprise / Intelligence | 2 | VERIFIED | The calf event and night rise were authored discoveries, but interaction outcomes beyond the local herd were limited. |
| WOW-5 | Authorial Finish | 3 | STRONG_EVIDENCE | Three movements, visual palette, captions, and the migration climax formed a coherent experience. |
| BACK-1 | Correctness & Integration | 3 | VERIFIED | Browser smoke and route-state tests had exercised the actual renderer, timeline, calf alert, and ending. |
| BACK-2 | Reliability & Recovery | 2 | STRONG_EVIDENCE | Core flows worked; sound preference did not persist and call-pulse decay was frame-rate dependent. |
| BACK-3 | Performance & Lifecycle | 2 | PARTIAL_EVIDENCE | Instancing and quality tiers existed, but no target GPU benchmark was available and headless SwiftShader was slow. |
| BACK-4 | Architecture & Maintainability | 3 | STRONG_EVIDENCE | Rendering, world, creatures, player, sky, audio, and utilities were separated into modules. |
| BACK-5 | Build / Security / Observability | 2 | VERIFIED | Static ES modules ran locally and a runtime error hook existed, but the project had no in-project test/check commands. |
| ASSET-1 | Completeness | 3 | STRONG_EVIDENCE | Major game states used procedural geometry, cloud layers, waterfalls, rain, lighting, and audio rather than missing external assets. |
| ASSET-2 | Cohesion & Art Direction | 3 | STRONG_EVIDENCE | A consistent twilight/bioluminescent palette and manta-like silhouettes tied the route together. |
| ASSET-3 | Technical Quality | 3 | STRONG_EVIDENCE | Three.js instancing and shader-driven deformation/glow were already in use; geometry remained intentionally faceted. |
| ASSET-4 | Integration & Lifecycle | 3 | VERIFIED | Terrain maps, halos, creatures, and effects were used by the live renderer; the new call response was not yet wired into the River material. |
| ASSET-5 | Reuse / Provenance / Accessibility | 2 | STRONG_EVIDENCE | Runtime visuals were locally generated with no added external licenses, but 3D assets have limited semantic/assistive alternatives. |
| UX-1 | Task Efficiency | 3 | VERIFIED | Flight and herd actions were directly available without traversal gates or puzzle detours. |
| UX-2 | Discoverability & Onboarding | 3 | VERIFIED | Title controls, in-game help, chapter labels, and event alerts introduced the core loop. |
| UX-3 | Feedback & Recovery | 3 | VERIFIED | Existing action rings, bond meter, rescue alert, and ending feedback worked; mute and River-call feedback could be clearer. |
| UX-4 | Accessibility & Input | 3 | VERIFIED | Keyboard, mouse, touch steering/pad, focus styling, and large touch targets were present; reduced-motion support remains absent. |
| UX-5 | Predictability & Persistence | 2 | VERIFIED | Controls behaved consistently, but sound preference reset on reload and there was no stored preference. |

**Baseline totals:** UI 15/20 · WOW 14/20 · Backend 12/20 · Assets 14/20 · UX 14/20 · **69/100 (FUNCTIONAL)**

## Opportunity map and selected hypothesis

| Candidate | Target | Observed weakness → intervention → proof | Cost / risk | Decision |
|---|---|---|---|---|
| Route-coupled call response | WOW-2, ASSET-4, UX-3 | Call had local feedback but no effect on the signature River → sample the nearest actual River-curve point, propagate a decaying wave along instance parameters, update glow buffers, and show a short in-world status → assert actual instance-buffer deltas and toast state in browser. | Moderate / low; reuses existing instancing and shader. | Selected |
| Durable sound preference + keyboard toggle | UI-5, UX-5, BACK-2 | Mute reset on reload and was button-only → safe localStorage persistence, `aria-pressed`, and M shortcut → reload and keyboard browser test. | Low / low; no new dependency. | Selected |
| Device-aware quality default | BACK-3 | Mobile was handled but low-core/low-memory desktops defaulted high → tested pure quality resolver with explicit override support → Node unit cases. | Low / low; existing tiers retained. | Selected |
| Testable signal math and project checks | BACK-1, BACK-5 | Browser behavior had external scripts but no in-project unit/check command → isolate pure signal/quality functions; add built-in Node tests and syntax check script → `npm test`, `npm run check`. | Low / low; Node built-ins only. | Selected |
| Generic sci-fi archive, alien entity, or catastrophe lore | Identity / WOW | The appended direction asks for cosmic dread, but existing canon is an emotionally powerful natural migration → would retheme/replace the game and invent unsupported canon. | High / high identity risk. | Rejected |
| Heavy bloom / volumetric postprocessing | Assets / performance | Runtime uses lightweight custom WebGL shaders and SwiftShader validation is slow → likely cost without necessary capability. | High / high performance risk. | Rejected |

## Final quality scorecard

| ID | Dimension | Before | After | Delta | Confidence | Evidence / reason |
|---|---|---:|---:|---:|---|---|
| UI-1 | Hierarchy & Composition | 3 | 3 | 0 | STRONG_EVIDENCE | Layout structure stayed intact; the new status is deliberately small and only appears after a River action. |
| UI-2 | Visual-System Cohesion | 3 | 3 | 0 | STRONG_EVIDENCE | New echo uses the existing dark-glass/blue-current language; no unrelated visual system was added. |
| UI-3 | Readability & Density | 3 | 3 | 0 | STRONG_EVIDENCE | No persistent HUD density was added; status clears after 3.6 seconds. |
| UI-4 | Responsive Quality | 3 | 3 | 0 | VERIFIED | Mobile drag steering and touch speed pad were rerun; responsive title/gameplay still rendered. |
| UI-5 | States & Feedback | 3 | 4 | +1 | VERIFIED | River-call toast, temporary action-button response, `aria-live`, mute pressed state, and M shortcut were runtime-checked. |
| WOW-1 | Project Identity | 3 | 3 | 0 | STRONG_EVIDENCE | Work deepens sky-ray ecology rather than replacing it with generic cosmic UI. |
| WOW-2 | Meaningful Reactivity | 3 | 4 | +1 | VERIFIED | At `q=low`, a call at progress .87 changed 42 instance glow values by >0.1 in one captured run (max delta .60); a later sweep observed 41 values >1.35. The wave is routed from the nearest sampled river point and decays along the live curve. |
| WOW-3 | Tactility / Immersion | 3 | 3 | 0 | STRONG_EVIDENCE | Existing ring/audio response remains; new signal adds scale but does not claim a complete camera/audio redesign. |
| WOW-4 | Surprise / Intelligence | 2 | 3 | +1 | VERIFIED | Calls at the climax now produce a farther-reaching, fading response; browser test verified the signal strength and visible status. |
| WOW-5 | Authorial Finish | 3 | 3 | 0 | STRONG_EVIDENCE | The added moment reinforces the existing migration/current metaphor. |
| BACK-1 | Correctness & Integration | 3 | 3 | 0 | VERIFIED | Actual call → sampled path position → signal envelope → instanced glow → status path was exercised in Chromium. |
| BACK-2 | Reliability & Recovery | 2 | 3 | +1 | VERIFIED | Call-pulse fade now uses elapsed time; sound preference storage is guarded and mute is honored when WebAudio initializes. |
| BACK-3 | Performance & Lifecycle | 2 | 2 | 0 | PARTIAL_EVIDENCE | Resolver moves mobile/≤4-core/≤4-GB-reported devices to `med`; the new wave reuses existing instance buffers and adds no draw calls. Real GPU performance remains unverified; SwiftShader reports ~2 FPS. |
| BACK-4 | Architecture & Maintainability | 3 | 3 | 0 | STRONG_EVIDENCE | Pure signal/quality helpers have clear ownership and are directly called by production code. |
| BACK-5 | Build / Security / Observability | 2 | 3 | +1 | VERIFIED | Added `npm test` and `npm run check`; seven Node built-in tests pass, no package dependency was added, and runtime diagnostics remained empty. |
| ASSET-1 | Completeness | 3 | 3 | 0 | STRONG_EVIDENCE | No missing asset area was introduced; current procedural world and creature assets remain. |
| ASSET-2 | Cohesion & Art Direction | 3 | 3 | 0 | STRONG_EVIDENCE | Call-response color is the existing luminous current palette. |
| ASSET-3 | Technical Quality | 3 | 3 | 0 | STRONG_EVIDENCE | Existing instanced geometry and shader materials remain; no new texture or external asset was required for the response. |
| ASSET-4 | Integration & Lifecycle | 3 | 4 | +1 | VERIFIED | The signal uses the actual production `InstancedBufferAttribute`, existing halo field, and one shared material; no per-creature objects or new draw calls are created. Buffer changes were observed in the browser. |
| ASSET-5 | Reuse / Provenance / Accessibility | 2 | 2 | 0 | STRONG_EVIDENCE | No third-party asset was added. Assistive alternatives to the 3D world remain limited. |
| UX-1 | Task Efficiency | 3 | 3 | 0 | VERIFIED | Core route/action sequence remains unchanged. |
| UX-2 | Discoverability & Onboarding | 3 | 3 | 0 | VERIFIED | Existing control hints remain; the new echo status appears only when relevant. |
| UX-3 | Feedback & Recovery | 3 | 4 | +1 | VERIFIED | Call/soothe confirmation is announced in a live region; the visible River response and action affordance are tested. |
| UX-4 | Accessibility & Input | 3 | 3 | 0 | VERIFIED | Mute now exposes `aria-pressed` and M shortcut; touch controls remain tested. Reduced-motion support is still a gap. |
| UX-5 | Predictability & Persistence | 2 | 3 | +1 | VERIFIED | Sound-off survived page reload; keyboard M toggled back on and updated stored preference. |

| Category | Before | After | Delta |
|---|---:|---:|---:|
| UI | 15 | 16 | +1 |
| WOW | 14 | 16 | +2 |
| Backend | 12 | 14 | +2 |
| Assets | 14 | 15 | +1 |
| UX | 14 | 16 | +2 |
| **Total** | **69** | **77** | **+8** |

**Band:** FUNCTIONAL (69) → STRONG (77). Backend remains the weakest category at 14/20; the preferred 15-point floor is not claimed as met. The main reason is absence of real-device GPU profiling.

## Intervention ledger

- **IMP-001 — REAL:** Route-coupled River signal. `js/signal.js` pure envelope/band functions are called from `RiverSwarm`; `main.js` finds the nearest river parameter on call/soothe; actual instance glow and a transient status update. Primary: WOW-2. Secondary: ASSET-4, UX-3. Evidence: Chromium observed signal strength `.95`, toast visible, and changed instance values; no app errors.
- **IMP-002 — REAL:** Mute preference, M shortcut, and accessible pressed state. Primary: UX-5. Secondary: UI-5, BACK-2. Evidence: browser reload retained mute; M toggled it and preference.
- **IMP-003 — REAL:** Device-aware default tier. Primary: BACK-3. Evidence: three unit cases cover manual overrides, constrained device hints, and absent hints. Real-device frame-rate proof remains partial.
- **IMP-004 — REAL:** Built-in test/check scripts. Primary: BACK-5. Evidence: seven Node tests pass and `npm run check` parses all project JS modules.
- **IMP-005 — REAL:** Time-based call-pulse decay. Primary: BACK-2. Evidence: production timeline now decays by elapsed frame time, not render count.
- **Rejected:** No generic cosmic archive, alien entity, added puzzle, postprocessing stack, or external asset dependency was introduced; those would add risk or conflict with the game's identity and protected no-puzzle flow.

## Protected capability manifest

- **INV-01 PASS:** Browser launches Three.js scene and title screen.
- **INV-02 PASS:** Three chapter route/day-night timeline and end card remain reachable.
- **INV-03 PASS:** Keyboard/mouse flight, call, guide, soothe, rejoin, and touch steering/pad remain available.
- **INV-04 PASS:** Herd behavior and calf distress/rescue remain functional; smoke test observed calf alert.
- **INV-05 PASS:** River of Stars emergence and existing luminous swarm remain; new effect is additive and only follows a valid player signal.
- **INV-06 PASS:** Procedural sound starts from user gesture; mute now persists and has an M shortcut.
- **INV-07 PASS:** No puzzle, locked traversal, or fail-state was added.

## Validation

- **Static:** `npm run check` — PASS (all JS modules parsed).
- **Focused:** `npm test` — PASS (7 tests: four signal cases, three quality-selection cases).
- **Integration:** Chromium test at progress `.87` invoked the real player call handler; observed `signalStrength: .95`, visible River toast, and 42 per-instance glow values changing by >.1 in one run; no page or app errors.
- **Full route:** A screenshot-heavy sweep on the current working source timed out at progress `.72` after 360 seconds, in the SwiftShader/readback-limited environment. It did not report an application error before timeout. A no-screenshot Chromium sweep then passed nine states: `.03, .12, .28, .42, .53, .72, .80, .87, .97`, plus River signal and end card; zero page/app errors. A prior screenshot-heavy full sweep of the earlier visually overhauled revision completed all 10 route points and chapter/end checks.
- **Mobile:** Browser-tested swipe movement (`yaw` changed), touch speed-pad increase, responsive title/gameplay, no page errors.
- **Persistence/accessibility:** Browser-tested mute → reload → M key toggle; `aria-pressed` and localStorage value matched.
- **Visual:** Inspected title, dawn/highlands, storm, River of Stars, mobile gameplay, and call-response captures in `shots/`.
- **Performance:** No real GPU/device benchmark available. Headless SwiftShader reported approximately 2 FPS and screenshot `ReadPixels` stalls; do not interpret this as representative hardware FPS. No new draw calls, per-creature allocations, packages, or post-processing were introduced by the signal feature.
- **Build:** No bundler/production-build configuration exists; static ES modules are served over HTTP. Syntax checks substitute only for source compilation, not a production bundle.
- **Security:** No new dependency, remote asset, credential, API, or network call was introduced.

## Requirements / delivery gates

| Gate | Status | Evidence / limitation |
|---|---|---|
| R01 Baseline before implementation | PASS | Baseline recorded above before this pass's changes. |
| R02 25 dimensions scored with evidence | PASS | Baseline and final dimension tables include confidence and reasons. |
| R03 Highest-value work prioritized | PASS | Route signal, preference correctness, tests, and device-tier default selected; unrelated retheme rejected. |
| R04 UI improved | PASS | Contextual call status, action feedback, accessible mute state. |
| R05 WOW improved | PASS | Player action visibly propagates through actual luminous river instances. |
| R06 Backend improved | PASS | Pure tested logic, elapsed-time signal fade, preference fallback, device-tier resolver. |
| R07 Assets improved | PASS | Existing instanced creature material is driven by actual signal state; no unused asset. |
| R08 UX improved | PASS | Call/soothe consequences and persistent mute behavior. |
| R09 No score inflation | PASS | Performance remains 2; reduced-motion and hardware uncertainty disclosed. |
| R10 Protected capabilities survived | PASS | Manifest above and route/calf/touch tests. |
| R11 Major regressions absent | PASS | Focused/full-fast route, smoke, mobile, and sound tests pass. |
| R12 Runtime QA | PASS | Browser flows exercised. |
| R13 Relevant validation | PASS | Node tests/check and Chromium tests pass; screenshot-heavy run timeout noted. |
| R14 Production build | N/A | No production build system exists. |
| R15 Documentation current | PASS | README and this audit describe actual behavior and commands. |
| R16 Adversarial rescoring | PASS | Backend-3 held at 2; accessibility and reduced-motion gap retained. |
| R17 Git diff understood | BLOCKED | Folder is not a Git repository; no diff/index exists. Changed scope is enumerated below. |
| R18 Only authorized work committed | BLOCKED | No repository metadata; no commit created. |
| R19 Push remotely verified | BLOCKED | No remote/upstream exists to derive or verify. |
| R20 CI/deployment revision verified | N/A / UNVERIFIED | No CI/deployment configuration found. Live preview is a local workspace server, not a deployment. |

## Diff scope (filesystem inspection; not Git diff)

Authorized source/documentation changes for this pass: `index.html`, `js/main.js`, `js/creatures.js`, `js/audio.js`, `js/signal.js` (new), `js/quality.js` (new), `tests/signal.test.js` (new), `tests/quality.test.js` (new), `package.json`, `README.md`.

Verification images in `shots/` are retained as visual evidence. No package dependency or lockfile was added. Because there is no `.git`, pre-existing/untracked status cannot be independently classified by Git.

## Remaining weaknesses

1. Backend performance is not hardware-benchmarked; low-resolution headless software rendering is not a substitute.
2. Reduced-motion preference and a first-class accessibility alternative to the 3D scene are not implemented.
3. Repository/remote/CI delivery cannot be verified because the supplied project folder is not a Git repository and has no deployment config.
4. The cosmic-awe request was constrained to existing canon; no new catastrophe or alien lore was invented.

## Final verdict

**UPLIFT PARTIALLY VERIFIED** — local quality delta is evidenced (+8 points), all five categories improved, project behavior passed focused route and interaction checks, and no runtime errors were found. Git commit/push, CI, and real-device performance verification are unavailable, so release-consistency closure is not proven.
