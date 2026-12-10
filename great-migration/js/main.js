// THE GREAT MIGRATION — main orchestrator
import * as THREE from 'three';
import { clamp, lerp, smoothstep, gauss, rand, sampleGradient, radialTexture, damp } from './util.js';
import { Sky } from './sky.js';
import { World } from './world.js';
import {
  buildSkyRayGeometry, makeCreatureMaterial, syncCreatureMaterial,
  Herd, RiverSwarm, DistantLife, HaloField, addConstAttr,
} from './creatures.js';
import { Player } from './player.js';
import { AudioEngine } from './audio.js';
import { createAdaptiveResolution, resolveMotionScale, resolveQuality, sampleAdaptiveResolution } from './quality.js';
import { riverSignalEndTime, riverSignalTurnTime } from './signal.js';

// ---------------------------------------------------------------------------
// Quality tiers
// ---------------------------------------------------------------------------
const QUALITY = {
  high: { herd: 110, river: 2600, distant: 1100, puffs: 520, stormPuffs: 130, rain: 2600, dpr: 2 },
  med: { herd: 84, river: 1500, distant: 720, puffs: 380, stormPuffs: 100, rain: 1700, dpr: 1.5 },
  low: { herd: 52, river: 800, distant: 420, puffs: 240, stormPuffs: 72, rain: 950, dpr: 1 },
};

const params = new URLSearchParams(location.search);
const isMobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const quality = resolveQuality(params.get('q'), {
  mobile: isMobile,
  cores: navigator.hardwareConcurrency,
  memory: navigator.deviceMemory,
}, QUALITY);
const DURATION = 660; // seconds for the full migration at cruise

// ---------------------------------------------------------------------------
// Renderer / scene
// ---------------------------------------------------------------------------
const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr, isMobile ? 1.35 : 2));
const adaptiveResolution = createAdaptiveResolution(renderer.getPixelRatio());

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9db8d8, 0.000042);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 4, 26000);

// lights (creatures use custom lighting; these light the mountains)
const sunLight = new THREE.DirectionalLight(0xffe0b8, 2.6);
scene.add(sunLight);
scene.add(sunLight.target);
const hemi = new THREE.HemisphereLight(0x7a86c0, 0x2a2440, 1.15);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0x404868, 0.55);
scene.add(ambient);

// ---------------------------------------------------------------------------
// Curves — one authored migration route, three environments
// ---------------------------------------------------------------------------
const route = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2400, 950, 220),
  new THREE.Vector3(-1250, 880, -260),
  new THREE.Vector3(-250, 770, 320),
  new THREE.Vector3(700, 650, -180),
  new THREE.Vector3(1550, 530, 280),
  new THREE.Vector3(2550, 700, -320),
  new THREE.Vector3(3600, 820, 170),
  new THREE.Vector3(4700, 700, -420),
  new THREE.Vector3(5800, 770, 120),
  new THREE.Vector3(6900, 890, -280),
  new THREE.Vector3(8000, 1010, 220),
  new THREE.Vector3(9100, 1160, -170),
  new THREE.Vector3(10200, 1360, 260),
  new THREE.Vector3(11300, 1650, -210),
  new THREE.Vector3(12400, 1950, 170),
  new THREE.Vector3(13500, 2250, -120),
  new THREE.Vector3(14600, 2450, 110),
  new THREE.Vector3(15700, 2600, -60),
  new THREE.Vector3(16800, 2760, 20),
  new THREE.Vector3(17700, 2880, 0),
], false, 'catmullrom', 0.5);

const riverCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(11400, 2500, -800),
  new THREE.Vector3(12600, 2900, -420),
  new THREE.Vector3(13800, 3250, -90),
  new THREE.Vector3(15000, 3520, 280),
  new THREE.Vector3(16200, 3700, 360),
  new THREE.Vector3(17400, 3820, 40),
  new THREE.Vector3(18600, 3900, -320),
], false, 'catmullrom', 0.5);

// ---------------------------------------------------------------------------
// Environment state (shared with every module)
// ---------------------------------------------------------------------------
const C = (h) => new THREE.Color(h);
const env = {
  time: 0,
  motionScale: 1,
  reducedMotion: false,
  progress: 0,
  night: 0,
  flash: 0,
  sunDir: new THREE.Vector3(0, 0.2, 1).normalize(),
  moonDir: new THREE.Vector3(0, 0.5, -0.8).normalize(),
  sunColor: C(0xffd9a0),
  horizonColor: C(0xffb27a),
  zenithColor: C(0x2b2f63),
  fogColor: C(0xe8b596),
  cloudLight: C(0xffe3c4),
  cloudDark: C(0x8a7fa8),
  stormFog: C(0x2a3050),
  fallColor: C(0xffe8d8),
  skyLight: C(0x7a86c0),
  groundLight: C(0x2a2440),
  fogDensity: 0.000042,
  weather: 0,
  rainIntensity: 0,
  wind: new THREE.Vector3(),
  stormT: -1,
  stormPos: new THREE.Vector3(),
  restFactor: 0,
  restPoint: new THREE.Vector3(),
  riverRise: 0,
  riverGlow: 0,
  influence: new THREE.Vector3(),
  trust: 0.25,
  callPulse: 0,
  signalAt: -1000,
  signalOriginT: 0.5,
  signalStrength: 0,
  herdAnchor: new THREE.Vector3(),
  playerSpeed: 0,
  route,
  riverCurve,
};

// palette gradients over the journey
const gradHorizon = [[0, C(0xffb27a)], [0.28, C(0xffd9a0)], [0.5, C(0xb8a8b8)], [0.62, C(0x8e93b4)], [0.74, C(0xff7e5c)], [0.86, C(0x2c3564)], [1, C(0x22305c)]];
const gradZenith = [[0, C(0x2b2f63)], [0.28, C(0x3a63a8)], [0.5, C(0x39417a)], [0.62, C(0x2a2c4e)], [0.74, C(0x35245c)], [0.86, C(0x080c1c)], [1, C(0x04070f)]];
const gradSun = [[0, C(0xffd9a8)], [0.3, C(0xfff0cc)], [0.55, C(0xe8c8b8)], [0.72, C(0xff9d6a)], [0.85, C(0x6a78b8)], [1, C(0x6a78b8)]];
const gradFog = [[0, C(0xe8b596)], [0.28, C(0xe7d4b8)], [0.52, C(0x6f7494)], [0.72, C(0xb06a70)], [0.86, C(0x16224a)], [1, C(0x101a3c)]];
const gradCloudLight = [[0, C(0xffe3c4)], [0.3, C(0xfff4e0)], [0.55, C(0x9aa0bd)], [0.72, C(0xf0a08c)], [0.86, C(0x2c3c6e)], [1, C(0x22305c)]];
const gradCloudDark = [[0, C(0x8a7fa8)], [0.3, C(0x7e90b8)], [0.55, C(0x343a5c)], [0.72, C(0x4a3a6e)], [0.86, C(0x10162e)], [1, C(0x0a1024)]];
const gradSkyLight = [[0, C(0x7a86c0)], [0.3, C(0x8fa8e0)], [0.55, C(0x5c648c)], [0.72, C(0x7a5c9e)], [0.86, C(0x3c5290)], [1, C(0x3c58a8)]];
const gradGroundLight = [[0, C(0x2a2440)], [0.3, C(0x35406a)], [0.55, C(0x22263e)], [0.72, C(0x2a1e42)], [0.86, C(0x0c1226)], [1, C(0x0a1022)]];
const gradFall = [[0, C(0xffe8d8)], [0.3, C(0xeef4ff)], [0.55, C(0x9aa8cc)], [0.72, C(0xffc0a8)], [0.86, C(0x96c8ff)], [1, C(0x8fc4ff)]];
const sunElevStops = [[0, 3], [0.16, 14], [0.35, 17], [0.5, 11], [0.62, 5], [0.72, -1], [0.82, -8], [1, -16]];

function sampleScalar(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const f = smoothstep(stops[i - 1][0], stops[i][0], t);
      return lerp(stops[i - 1][1], stops[i][1], f);
    }
  }
  return stops[stops.length - 1][1];
}

function updateEnvironment(frameDt = 1 / 60) {
  const p = env.progress;
  sampleGradient(gradHorizon, p, env.horizonColor);
  sampleGradient(gradZenith, p, env.zenithColor);
  sampleGradient(gradSun, p, env.sunColor);
  sampleGradient(gradFog, p, env.fogColor);
  sampleGradient(gradCloudLight, p, env.cloudLight);
  sampleGradient(gradCloudDark, p, env.cloudDark);
  sampleGradient(gradSkyLight, p, env.skyLight);
  sampleGradient(gradGroundLight, p, env.groundLight);
  sampleGradient(gradFall, p, env.fallColor);

  const elevDeg = sampleScalar(sunElevStops, p);
  const elev = THREE.MathUtils.degToRad(elevDeg);
  const az = lerp(2.55, 0.35, p);
  env.sunDir.set(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev)).normalize();
  env.moonDir.set(Math.cos(az + Math.PI * 0.85) * Math.cos(0.42), Math.sin(0.42), Math.sin(az + Math.PI * 0.85) * Math.cos(0.42)).normalize();

  env.night = smoothstep(2.5, -7, elevDeg);
  env.flash *= Math.exp(-frameDt * 5.8);

  // weather front (chapter II)
  const w = gauss(p, 0.525, 0.088);
  env.weather = clamp(w * 1.15, 0, 1);
  env.rainIntensity = clamp(gauss(p, 0.53, 0.075) * 1.1, 0, 1) * (p < 0.7 ? 1 : 0);
  const motionTime = env.time * env.motionScale;
  env.wind.set(Math.sin(motionTime * 0.13) * 20 + env.weather * 130, Math.sin(motionTime * 0.19) * 8, Math.cos(motionTime * 0.11) * 18 + env.weather * 60);

  env.fogDensity = 0.000042 * (1 + env.weather * 2.3 + env.night * 0.22);
  env.stormFog.copy(env.fogColor).multiplyScalar(0.42);

  // storm cluster tracks just behind the herd through the veil
  env.stormT = p - 0.045;
  if (env.stormT > 0 && env.stormT < 1) route.getPointAt(env.stormT, env.stormPos);

  // rest grounds
  env.restFactor = gauss(p, 0.272, 0.036);
  if (env.restFactor > 0.01) {
    route.getPointAt(0.285, env.restPoint);
    env.restPoint.y -= 260;
    env.restPoint.z += 420;
  }

  // signature moment
  env.riverRise = smoothstep(0.772, 0.905, p);
  env.riverGlow = smoothstep(0.755, 0.855, p);

  env.callPulse *= Math.exp(-frameDt * 1.4);
}

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------
const sky = new Sky();
scene.add(sky.mesh);

const world = new World(scene, quality);
world.setRoute(route);

const creatureMat = makeCreatureMaterial();
const creatureMatUnlit = creatureMat;

const herdHalos = new HaloField(quality.herd, radialTexture(64), 1);
scene.add(herdHalos.mesh);
const herd = new Herd(scene, creatureMat, herdHalos, quality);

const riverHalos = new HaloField(quality.river, radialTexture(64), 1);
scene.add(riverHalos.mesh);
const river = new RiverSwarm(scene, creatureMat, riverHalos, quality);

const distant = new DistantLife(scene, creatureMat, quality);

// player creature: one of the herd — younger and smaller than the great adults
const playerGeo = buildSkyRayGeometry(false);
addConstAttr(playerGeo, 'aPhase', 1.7);
addConstAttr(playerGeo, 'aSpeed', 1.1);
addConstAttr(playerGeo, 'aGlow', 0.3);
const playerMat = creatureMat.clone();
const player = new Player(camera, scene, playerGeo, playerMat);
player.mesh.scale.setScalar(0.5);
const audio = new AudioEngine();

// call-effect rings
const ringTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.72, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.85, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const rings = [];
function spawnRing(pos, color = 0xbfe8ff, size = 260) {
  const mat = new THREE.SpriteMaterial({
    map: ringTexture, transparent: true, opacity: 0.85,
    color, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(mat);
  s.position.copy(pos);
  s.scale.setScalar(size);
  scene.add(s);
  rings.push({ s, t: 0, size });
}
function updateRings(dt, motionScale = 1) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t += dt * motionScale;
    const k = r.t / 1.9;
    if (k >= 1) {
      scene.remove(r.s);
      r.s.material.dispose();
      rings.splice(i, 1);
      continue;
    }
    r.s.scale.setScalar(r.size * (1 + k * 7.5 * motionScale));
    r.s.material.opacity = 0.85 * (1 - k) * (1 - k);
  }
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const ui = {
  title: $('ui-title'), begin: $('btn-begin'),
  chapter: $('chapter-card'), chapterName: $('chapter-name'), chapterSub: $('chapter-sub'),
  caption: $('caption'), captionText: $('caption-text'), journey: $('journey-fill'), journeyProgress: $('journey-track'), journeyLabel: $('journey-label'),
  hud: $('hud'), speed: $('speed'), altitude: $('altitude'),
  bond: $('bond-fill'), compass: $('compass-arrow'),
  alert: $('event-alert'), alertText: $('event-alert-text'),
  endCard: $('end-card'), endStats: $('end-stats'), again: $('btn-again'),
  mute: $('btn-mute'), lockHint: $('lock-hint'), riverEcho: $('river-echo'),
  errBox: $('error-box'),
};

const SOUND_PREF_KEY = 'great-migration.sound-muted';
let savedMuted = false;
try { savedMuted = localStorage.getItem(SOUND_PREF_KEY) === 'true'; } catch (_) { /* storage may be disabled */ }
audio.setMuted(savedMuted);
function setSoundMuted(muted) {
  audio.setMuted(muted);
  ui.mute.textContent = muted ? 'Sound off' : 'Sound on';
  ui.mute.setAttribute('aria-pressed', String(!muted));
  ui.mute.setAttribute('aria-label', `Sound ${muted ? 'off' : 'on'}`);
  try { localStorage.setItem(SOUND_PREF_KEY, String(muted)); } catch (_) { /* session still works */ }
}
setSoundMuted(savedMuted);

const captions = [
  [0.012, 'For ten thousand years, the herd has followed the warm winds south.'],
  [0.052, 'Today, you fly with them.'],
  [0.098, 'The elders remember a sky without end.'],
  [0.142, 'Waterfalls spill from islands that touch no sea.'],
  [0.196, 'Stay close. They notice those who fly gently.'],
  [0.258, 'The herd settles onto the rising air. Even giants must rest.'],
  [0.312, 'The wind turns. A storm front waits beyond the pass.'],
  [0.352, 'The sky turns against them.'],
  [0.396, 'Your call can hold the herd together.'],
  [0.452, 'Gale walls rise out of the cloud ocean.'],
  [0.575, 'The herd draws close around the little one.'],
  [0.632, 'Beyond the last wall of rain, the light is going.'],
  [0.682, 'Night falls over the migration.'],
  [0.738, 'Listen — the herd is beginning to sing.'],
  [0.776, 'Look up.'],
  [0.792, 'Ten thousand lights answer the call.'],
  [0.838, 'They have crossed the heavens this way since before memory.'],
  [0.905, 'Not one of them flies alone.'],
  [0.958, 'The journey ends where the light begins.'],
];

const chapters = [
  [0.0, 'Movement I', 'Dawn over the Highlands'],
  [0.335, 'Movement II', 'The Storm Veil'],
  [0.655, 'Movement III', 'The River of Stars'],
];

let captionIdx = 0;
let chapterIdx = -1;
let captionTimer = 0;
let chapterTimer = 0;
let alertTimer = 0;
let riverEchoTimer = 0;
let signalReturnShown = false;
let started = false;
let nightRisePlayed = false;
let calfEvent = null;
let calfEventDone = false;
let ended = false;
const stats = { calls: 0, sooths: 0, calms: 0, startTime: 0 };

function showCaption(text, dur = 6.5) {
  if (!started) return;
  ui.captionText.textContent = text;
  ui.caption.classList.add('show');
  captionTimer = dur;
}
function showAlert(text, dur = 5) {
  if (!started) return;
  ui.alertText.textContent = text;
  ui.alert.classList.add('show');
  alertTimer = dur;
}
function showRiverEcho(text) {
  if (!started || !ui.riverEcho) return;
  ui.riverEcho.textContent = text;
  ui.riverEcho.classList.add('show');
  riverEchoTimer = 3.6;
}
function pulseActionButton(id) {
  const button = $(id);
  if (!button) return;
  button.classList.add('has-response');
  setTimeout(() => button.classList.remove('has-response'), 520);
}
function showChapter(idx) {
  if (!started) return;
  const [, name, sub] = chapters[idx];
  ui.chapterName.textContent = name;
  ui.chapterSub.textContent = sub;
  ui.chapter.classList.add('show');
  chapterTimer = 4.2;
  window.GM?.chaptersShown?.push([idx, +env.progress.toFixed(3), Math.round(performance.now() / 100) / 10]);
}

// ---------------------------------------------------------------------------
// Player actions: calls & gestures
// ---------------------------------------------------------------------------
const herdCenterV = new THREE.Vector3();
const tmpV = new THREE.Vector3();
const signalProbe = new THREE.Vector3();
function registerRiverSignal(strength) {
  // Find the nearest point along the river only on an intentional player action.
  // The resulting wave is a response to the player's call, not ambient decoration.
  let closestT = 0.5, closestD2 = Infinity;
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    riverCurve.getPointAt(t, signalProbe);
    const d2 = player.pos.distanceToSquared(signalProbe);
    if (d2 < closestD2) { closestD2 = d2; closestT = t; }
  }
  env.signalAt = env.time;
  env.signalOriginT = closestT;
  env.signalStrength = strength;
  signalReturnShown = false;
}

player.onCall = (type) => {
  if (!audio.ready) return;
  if (type === 'call' && player.callCooldown <= 0) {
    player.callCooldown = 1.15;
    stats.calls++;
    const fwd = player.forward.clone();
    env.influence.addScaledVector(fwd, 620);
    if (env.influence.length() > 1750) env.influence.setLength(1750);
    env.trust = clamp(env.trust + 0.012, 0, 1);
    env.callPulse = 1;
    registerRiverSignal(0.95);
    pulseActionButton('btn-call');
    if (env.riverGlow > 0.2) showRiverEcho('YOUR CALL MOVES THROUGH THE LIVING CURRENT');
    spawnRing(player.pos.clone().addScaledVector(fwd, 60), 0xbfe8ff, 300);
    audio.call((Math.random() * 2 - 1) * 0.5, stats.calls);
    if (Math.random() < 0.75) setTimeout(() => audio.answer(Math.random() * 2 - 1), 500 + Math.random() * 900);

    // soothe a distressed calf with proximity + call
    const calf = herd.findStrugglingCalf();
    if (calf && calf.pos.distanceTo(player.pos) < 520) {
      herd.calmCalf(calf);
      stats.calms++;
      audio.joyChime();
      showAlert('The calf steadies — the herd breathes again.');
      spawnRing(calf.pos, 0xffe9b8, 500);
    }
  } else if (type === 'soothe' && player.sootheCooldown <= 0) {
    player.sootheCooldown = 2.4;
    stats.sooths++;
    env.callPulse = 0.8;
    registerRiverSignal(0.58);
    pulseActionButton('btn-soothe');
    if (env.riverGlow > 0.2) showRiverEcho('A SOFTER PULSE CARRIES AHEAD');
    env.trust = clamp(env.trust + 0.02, 0, 1);
    audio.soothe();
    spawnRing(player.pos, 0xd8c8ff, 420);
    const calf = herd.findStrugglingCalf();
    if (calf && calf.pos.distanceTo(player.pos) < 700) {
      herd.calmCalf(calf);
      stats.calms++;
      audio.joyChime();
      showAlert('Your song reaches the little one. The herd steadies.');
      spawnRing(calf.pos, 0xffe9b8, 520);
    }
  } else if (type === 'rejoin') {
    herd.center(herdCenterV);
    tmpV.copy(herdCenterV).add(new THREE.Vector3(-260, 40, 240));
    player.pos.copy(tmpV);
    showCaption('You rejoin the migration.', 3.5);
  }
};

// button bindings
$('btn-call')?.addEventListener('click', () => player.onCall('call'));
$('btn-soothe')?.addEventListener('click', () => player.onCall('soothe'));
$('btn-rejoin')?.addEventListener('click', () => player.onCall('rejoin'));
$('btn-guide')?.addEventListener('pointerdown', (e) => { e.preventDefault(); player.setGuideHeld('button', true); });
window.addEventListener('pointerup', () => { player.setGuideHeld('button', false); });
$('btn-guide')?.addEventListener('pointercancel', () => { player.setGuideHeld('button', false); });
for (const pad of document.querySelectorAll('#touch-flight [data-key]')) {
  const setHeld = (held) => { player.keys[pad.dataset.key] = held; pad.classList.toggle('is-held', held); };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); setHeld(true); try { pad.setPointerCapture(e.pointerId); } catch (_) {} });
  pad.addEventListener('pointerup', () => setHeld(false));
  pad.addEventListener('pointercancel', () => setHeld(false));
  pad.addEventListener('lostpointercapture', () => setHeld(false));
}

ui.mute.addEventListener('click', () => setSoundMuted(!audio.muted));
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) setSoundMuted(!audio.muted);
});

// ---------------------------------------------------------------------------
// Begin / restart
// ---------------------------------------------------------------------------
function begin() {
  ui.title.classList.remove('show');
  ui.endCard.classList.remove('show');
  document.body.classList.add('playing');
  started = true;
  ended = false;
  audio.init();
  audio.resume();
  stats.startTime = performance.now();
  stats.calls = stats.sooths = stats.calms = 0;
  captionIdx = 0; chapterIdx = -1; nightRisePlayed = false;
  calfEvent = null; calfEventDone = false;
  env.progress = parseFloat(params.get('p')) || 0;
  env.influence.set(0, 0, 0);
  env.trust = 0.25;
  herd.scatterAt(env.progress, route);
  spawnAt(env.progress);
  if (!isMobile) {
    player.requestLock();
    setTimeout(() => ui.lockHint.classList.add('show'), 2);
    setTimeout(() => ui.lockHint.classList.remove('show'), 9000);
  }
}

/** Place the player behind the herd, with a good view of the migration. */
function spawnAt(p) {
  route.getPointAt(clamp(p - 0.09, 0, 1), tmpV);
  tmpV.y += 130;
  tmpV.x -= 260;
  player.reset(tmpV);
}
ui.begin.addEventListener('click', begin);
ui.again.addEventListener('click', () => location.reload());

canvas.addEventListener('click', () => {
  if (!isMobile && !player.pointerLocked && !ended && ui.title.classList.contains('show') === false) {
    player.requestLock();
  }
});

// ---------------------------------------------------------------------------
// Resize
// ---------------------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------------------
// Debug / test API
// ---------------------------------------------------------------------------
window.GM = {
  errors: [],
  setProgress(p, triggerUI = false) {
    env.progress = clamp(p, 0, 1);
    updateEnvironment();
    herd.scatterAt(env.progress, route);
    spawnAt(env.progress);
    // rewind timeline indexes so frame() fires the nearest narrative beats
    if (triggerUI) {
      captionIdx = 0;
      while (captionIdx + 1 < captions.length && captions[captionIdx + 1][0] < env.progress) captionIdx++;
      chapterIdx = -1;
      for (let i = 0; i < chapters.length; i++) if (chapters[i][0] < env.progress) chapterIdx = i - 1 < -1 ? -1 : i - 1;
      chapterIdx = Math.max(chapterIdx, -1);
      nightRisePlayed = env.progress < 0.772 ? false : true;
    } else {
      while (captionIdx < captions.length && captions[captionIdx][0] < env.progress) captionIdx++;
      for (let i = 0; i < chapters.length; i++) if (chapters[i][0] < env.progress) chapterIdx = i;
      if (env.progress > 0.79) nightRisePlayed = true;
    }
    if (env.progress > 0.5 && env.progress < 0.63 && !calfEventDone && !calfEvent) {
      calfEvent = herd.triggerCalfDistress();
      if (calfEvent) showAlert('A calf is caught in the shear wind — fly close and call to steady it.', 9);
    }
    river.update(0.016, env);
  },
  getState() {
    return {
      progress: env.progress, night: env.night, weather: env.weather,
      reducedMotion: env.reducedMotion, motionScale: env.motionScale,
      riverGlow: env.riverGlow, signalAge: env.time - env.signalAt,
      signalStrength: env.signalStrength, fps: this._fps | 0,
      pixelRatio: renderer.getPixelRatio(), herdVisible: herd.mesh.visible,
    };
  },
  _fps: 0,
  player,
  herd,
  river,
  camera,
  chaptersShown: [],
};
window.addEventListener('error', (e) => {
  window.GM.errors.push(String(e.message));
  if (ui.errBox) {
    ui.errBox.style.display = 'block';
    ui.errBox.textContent = 'Error: ' + e.message;
  }
});

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
let fpsAcc = 0, fpsN = 0;

function frame() {
  requestAnimationFrame(frame);
  const rawDt = Math.min(clock.getDelta(), 0.5);
  let dt = clamp(rawDt, 0.0001, 0.05);
  env.reducedMotion = player.reducedMotion;
  env.motionScale = resolveMotionScale(env.reducedMotion);
  env.time += dt;

  // progress through the journey (slower in the rest grounds & storm for drama)
  if (!ended) {
    const pf = lerp(1, 0.42, smoothstep(0.235, 0.27, env.progress) * (1 - smoothstep(0.3, 0.335, env.progress)));
    const stormDrag = lerp(1, 0.86, env.weather);
    env.progress += (dt / DURATION) * pf * stormDrag;
  }
  updateEnvironment(dt);

  // guide gesture strengthens directional influence
  if (player.guideHeld && player.inputEnabled) {
    env.influence.addScaledVector(player.forward, 1200 * dt);
    if (env.influence.length() > 1750) env.influence.setLength(1750);
  }
  env.influence.multiplyScalar(Math.exp(-dt / 26));
  env.playerSpeed = player.speed * (1 + player.boost * 0.55);

  // modules
  herd.update(dt, env, player);
  herd.center(herdCenterV);
  env.herdAnchor.copy(herdCenterV);

  river.update(dt, env);
  const riverSignalAge = env.time - env.signalAt;
  if (!signalReturnShown && env.signalStrength > 0.01 && env.riverGlow > 0.2 &&
      riverSignalAge >= riverSignalTurnTime(env.signalOriginT) &&
      riverSignalAge < riverSignalEndTime(env.signalOriginT)) {
    signalReturnShown = true;
    showRiverEcho('A DISTANT SHIMMER RETURNS ALONG THE RIVER');
  }
  distant.update(dt, env);
  world.update(dt, env, camera);
  sky.update(env, camera);
  updateRings(dt, env.motionScale);
  player.update(dt, env, herdCenterV);
  syncCreatureMaterial(creatureMatUnlit, env, 0);
  syncCreatureMaterial(playerMat, env, env.night * 0.75);
  audio.update(dt, env);

  // ---- lighting follows the sun ----
  sunLight.position.copy(camera.position).addScaledVector(env.sunDir, 4200);
  sunLight.target.position.copy(camera.position);
  sunLight.color.copy(env.sunColor);
  sunLight.intensity = lerp(3.2, 0.16, env.night) * lerp(1, 0.4, env.weather);
  hemi.color.copy(env.skyLight);
  hemi.groundColor.copy(env.groundLight);
  hemi.intensity = lerp(1.15, 0.5, env.night) * lerp(1, 0.6, env.weather);
  ambient.intensity = lerp(0.55, 0.22, env.night);
  scene.fog.color.copy(env.fogColor).lerp(env.stormFog, env.weather * 0.55);
  scene.fog.density = env.fogDensity;
  renderer.toneMappingExposure = lerp(1.08, 1.22, env.night) * lerp(1, 0.88, env.weather);

  // ---- weather events ----
  if (!env.reducedMotion && env.weather > 0.32 && Math.random() < dt * 0.18) {
    // Distant sheet lightning should punctuate the storm, not strobe the player.
    // Reduced-motion mode keeps the storm's color and rain but omits flashes.
    env.flash = rand(0.28, 0.62);
    audio.thunder(env.weather * rand(0.45, 0.8));
  }

  // ---- timeline: captions, chapters, events ----
  while (captionIdx < captions.length && env.progress >= captions[captionIdx][0]) {
    showCaption(captions[captionIdx][1]);
    captionIdx++;
  }
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (env.progress >= chapters[i][0] && chapterIdx < i) {
      chapterIdx = i;
      showChapter(i);
      break;
    }
  }
  if (!nightRisePlayed && env.progress >= 0.772) {
    nightRisePlayed = true;
    audio.nightRise();
  }
  if (!calfEventDone && env.progress >= 0.5 && env.progress < 0.64) {
    if (!calfEvent) {
      calfEvent = herd.triggerCalfDistress();
      if (calfEvent) showAlert('A calf is caught in the shear wind — fly close and call to steady it.', 9);
    }
    if (calfEvent && calfEvent.state !== 'struggle') {
      calfEventDone = true;
      calfEvent = null;
    }
    if (calfEvent && env.progress >= 0.635) {
      // the adults bring it home either way — the herd never fails
      herd.calmCalf(calfEvent);
      calfEventDone = true;
      calfEvent = null;
    }
  }

  // UI timers (real time — dt is clamped for physics and would crawl on slow frames)
  if (captionTimer > 0) {
    captionTimer -= rawDt;
    if (captionTimer <= 0) ui.caption.classList.remove('show');
  }
  if (chapterTimer > 0) {
    chapterTimer -= rawDt;
    if (chapterTimer <= 0) ui.chapter.classList.remove('show');
  }
  if (alertTimer > 0) {
    alertTimer -= rawDt;
    if (alertTimer <= 0) ui.alert.classList.remove('show');
  }
  if (riverEchoTimer > 0) {
    riverEchoTimer -= rawDt;
    if (riverEchoTimer <= 0) ui.riverEcho?.classList.remove('show');
  }

  // HUD
  ui.speed.textContent = `${Math.round(env.playerSpeed * 1.4)} km/h`;
  ui.altitude.textContent = `${Math.round(player.pos.y)} m`;
  const bondPercent = Math.round(env.trust * 100);
  ui.bond.style.width = `${bondPercent}%`;
  if (ui.bond.getAttribute('aria-valuenow') !== String(bondPercent)) ui.bond.setAttribute('aria-valuenow', String(bondPercent));
  const journeyStage = env.progress < 0.335 ? 'HIGHLANDS' : env.progress < 0.655 ? 'STORM VEIL' : 'RIVER OF STARS';
  const journeyPercent = Math.round(Math.min(env.progress, 1) * 100);
  if (ui.journey) ui.journey.style.width = `${Math.min(env.progress, 1) * 100}%`;
  if (ui.journeyProgress && ui.journeyProgress.getAttribute('aria-valuenow') !== String(journeyPercent)) {
    ui.journeyProgress.setAttribute('aria-valuenow', String(journeyPercent));
    ui.journeyProgress.setAttribute('aria-valuetext', `${journeyStage}, ${journeyPercent} percent`);
  }
  if (ui.journeyLabel) ui.journeyLabel.textContent = journeyStage;

  // compass toward the herd
  const toHerd = tmpV.copy(herdCenterV).sub(player.pos);
  const local = toHerd.clone().applyQuaternion(player.quat.clone().invert());
  const ang = Math.atan2(-local.z, local.x);
  ui.compass.style.transform = `rotate(${ang}rad)`;

  // gentle glow pulse when close to herd
  document.body.classList.toggle('near-herd', toHerd.length() < 900);

  // end of journey
  if (!ended && env.progress >= 0.995) {
    ended = true;
    const mins = Math.round((performance.now() - stats.startTime) / 60000 * 10) / 10;
    ui.endStats.innerHTML =
      `You flew with the herd for <b>${mins} minutes</b>.<br>` +
      `You sounded <b>${stats.calls} calls</b> and <b>${stats.sooths} songs of comfort</b>.<br>` +
      `Calves you steadied: <b>${stats.calms}</b>.<br>` +
      `The bond between you and the herd grew to <b>${Math.round(env.trust * 100)}%</b>.`;
    ui.caption.classList.remove('show');
    ui.chapter.classList.remove('show');
    ui.alert.classList.remove('show');
    captionTimer = chapterTimer = alertTimer = 0;
    ui.endCard.classList.add('show');
    document.exitPointerLock?.();
  }

  renderer.render(scene, camera);

  // FPS governor: downshift only after sustained pressure; restore sharpness
  // more slowly after sustained headroom to avoid visible quality oscillation.
  fpsAcc += rawDt; fpsN++;
  if (fpsAcc > 1) {
    window.GM._fps = Math.round(fpsN / fpsAcc);
    fpsAcc = 0; fpsN = 0;
    const nextRatio = sampleAdaptiveResolution(adaptiveResolution, window.GM._fps);
    if (nextRatio !== renderer.getPixelRatio()) renderer.setPixelRatio(nextRatio);
  }
}

// boot
updateEnvironment();
herd.scatterAt(0, route);
spawnAt(0);
ui.title.classList.add('show');
frame();
