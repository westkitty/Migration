// THE GREAT MIGRATION — the world: cloud ocean, floating mountains, waterfalls, weather
import * as THREE from 'three';
import { rand, clamp, smoothstep, fbm3, noise3, GLSL_NOISE, softDotTexture, radialTexture } from './util.js';
import { routeFlankOffset } from './terrain-layout.js';

// ===========================================================================
// Cloud ocean layers (giant fbm planes)
// ===========================================================================
function makeStoneTexture() {
  // A single shared, tileable striation map keeps the floating rock forms from
  // reading as untextured primitives without adding image dependencies.
  const width = 256, height = 512;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const bedding = Math.sin(v * 48 + Math.sin(v * 13) * 2.1 + Math.sin(x * 0.025 + v * 8) * 0.7 + Math.sin(x * 0.1 - v * 4) * 0.22);
      const seam = Math.pow(Math.max(0, 1 - Math.abs(bedding) * 3.8), 4);
      const grain = Math.sin(x * 12.9898 + y * 78.233) * Math.sin(x * 4.31 - y * 2.17);
      const value = clamp(243 + grain * 7 - seam * 25 + Math.sin(v * 31) * 2, 211, 255);
      data[i] = value - 4;
      data[i + 1] = value;
      data[i + 2] = Math.min(255, value + 7);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const cloudLayerVert = /* glsl */`
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const cloudLayerFrag = /* glsl */`
uniform float uTime;
uniform vec2 uDrift;
uniform vec3 uLight;
uniform vec3 uDark;
uniform float uOpacity;
uniform float uScale;
uniform float uThreshold;
varying vec2 vUv;
varying vec3 vWorld;
${GLSL_NOISE}
void main() {
  vec2 p = vWorld.xz * uScale + uDrift * uTime;
  float n = fbm(p);
  float n2 = fbm(p * 3.05 + n * 1.7);
  float a = smoothstep(uThreshold, uThreshold + 0.34, n * 0.72 + n2 * 0.38);
  vec2 e = abs(vUv - 0.5) * 2.0;
  float edge = 1.0 - smoothstep(0.7, 1.0, max(e.x, e.y));
  float lit = fbm(p + vec2(0.38, -0.24));
  vec3 col = mix(uDark, uLight, clamp(lit * 1.3, 0.0, 1.0));
  gl_FragColor = vec4(col, a * uOpacity * edge);
}
`;

// ===========================================================================
// Billboard puffs (instanced)
// ===========================================================================
const puffVert = /* glsl */`
varying vec2 vUv;
varying vec3 vColor;
varying float vDist;
void main() {
  vUv = uv;
  vec4 center = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING_COLOR
    vColor = instanceColor;
  #else
    vColor = vec3(1.0);
  #endif
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
  float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));
  vec3 world = center.xyz + camRight * position.x * sx + camUp * position.y * sy;
  vec4 mv = viewMatrix * vec4(world, 1.0);
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const puffFrag = /* glsl */`
uniform sampler2D uMap;
uniform float uOpacity;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec2 vUv;
varying vec3 vColor;
varying float vDist;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vDist * vDist);
  vec3 col = mix(vColor, uFogColor, fogFactor * 0.85);
  gl_FragColor = vec4(col, tex.a * uOpacity * (1.0 - fogFactor * 0.55));
}
`;

// ===========================================================================
// Waterfall ribbons
// ===========================================================================
const fallVert = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fallFrag = /* glsl */`
uniform float uTime;
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
  float streaks = fbm(vec2(vUv.x * 13.0, vUv.y * 1.6 - uTime * 0.42));
  float fine = fbm(vec2(vUv.x * 34.0 + 4.0, vUv.y * 3.2 - uTime * 1.1));
  float body = smoothstep(0.3, 0.72, streaks * 0.72 + fine * 0.38);
  float side = smoothstep(0.02, 0.3, vUv.x) * smoothstep(0.98, 0.7, vUv.x);
  float fadeTop = smoothstep(1.0, 0.86, vUv.y);
  float fadeBottom = smoothstep(0.0, 0.48, vUv.y);
  gl_FragColor = vec4(uColor, body * side * fadeTop * fadeBottom * uOpacity);
}
`;

// ===========================================================================
// Rain streaks
// ===========================================================================
const rainVert = /* glsl */`
attribute float aSeed;
uniform float uTime;
uniform vec3 uBox;
uniform vec3 uWind;
uniform float uIntensity;
varying float vA;
void main() {
  vec3 base = position;
  float fall = 260.0 * (0.65 + 0.7 * aSeed);
  base.y = mod(base.y - uTime * fall, uBox.y);
  base.xz += uWind.xz * (1.0 - base.y / uBox.y) * 9.0;
  vec3 local = mod(base - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
  vec3 world = cameraPosition + local;
  vec4 mv = viewMatrix * vec4(world, 1.0);
  float dist = length(mv.xyz);
  vA = uIntensity * (0.05 + 0.11 * aSeed) * smoothstep(2400.0, 700.0, dist) * smoothstep(15.0, 120.0, dist);
  gl_Position = projectionMatrix * mv;
}
`;

const rainFrag = /* glsl */`
varying float vA;
void main() {
  // Rain should read as atmosphere and motion, not a bright screen-space grid.
  gl_FragColor = vec4(0.56, 0.66, 0.84, vA * 0.7);
}
`;

// ===========================================================================
// World
// ===========================================================================
export class World {
  constructor(scene, quality) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'world';
    scene.add(this.group);
    this.quality = quality;

    this.fogColor = new THREE.Color(0x9db8d8);
    this._tmpColor = new THREE.Color();
    this._tmpColor2 = new THREE.Color();

    this._buildCloudOcean();
    this._buildPuffs();
    this._buildMountains();
    this._buildWaterfalls();
    this._buildRain();
    this._buildStorm();
    this._buildGateway();
  }

  // ---------------------------------------------------------------- cloud ocean
  _buildCloudOcean() {
    this.cloudLayers = [];
    const defs = [
      { y: -160, scale: 0.00021, drift: [0.006, 0.0022], opacity: 0.92, thresh: 0.30, size: 46000 },
      { y: -520, scale: 0.00013, drift: [-0.004, 0.0031], opacity: 0.8, thresh: 0.36, size: 52000 },
      { y: -1050, scale: 0.00008, drift: [0.0025, -0.0018], opacity: 0.72, thresh: 0.4, size: 58000 },
      { y: 240, scale: 0.00034, drift: [0.009, -0.004], opacity: 0.34, thresh: 0.52, size: 40000 },
    ];
    for (const d of defs) {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDrift: { value: new THREE.Vector2(d.drift[0], d.drift[1]) },
          uLight: { value: new THREE.Color(0xf2f6ff) },
          uDark: { value: new THREE.Color(0x6d7fae) },
          uOpacity: { value: d.opacity },
          uScale: { value: d.scale },
          uThreshold: { value: d.thresh },
        },
        vertexShader: cloudLayerVert,
        fragmentShader: cloudLayerFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.size, d.size, 1, 1), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = d.y;
      mesh.renderOrder = -5;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.cloudLayers.push({ mesh, mat, baseY: d.y });
    }
  }

  // ---------------------------------------------------------------- puffs
  _buildPuffs() {
    const tex = radialTexture(128, [
      [0, 'rgba(255,255,255,0.85)'],
      [0.35, 'rgba(255,255,255,0.5)'],
      [0.7, 'rgba(255,255,255,0.16)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    const makePuffMesh = (count, opacity) => {
      const geo = new THREE.PlaneGeometry(1, 1);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uOpacity: { value: opacity },
          uFogColor: { value: new THREE.Color(0x9db8d8) },
          uFogDensity: { value: 0.00004 },
        },
        vertexShader: puffVert,
        fragmentShader: puffFrag,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.frustumCulled = false;
      mesh.renderOrder = -3;
      return { mesh, mat };
    };

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // ambient puffs scattered around the corridor and cloud ocean
    const ambient = makePuffMesh(this.quality.puffs, 0.42);
    for (let i = 0; i < this.quality.puffs; i++) {
      const x = rand(-4000, 20500);
      const z = rand(-4200, 4200);
      const y = Math.random() < 0.62 ? rand(-520, 120) : rand(-200, 780);
      const s = rand(280, 980) * (y < -200 ? 1.5 : 1.0);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s * rand(0.45, 0.72), s);
      dummy.updateMatrix();
      ambient.mesh.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.6 + rand(-0.02, 0.02), rand(0.12, 0.3), rand(0.62, 0.86));
      ambient.mesh.setColorAt(i, color);
    }
    this.group.add(ambient.mesh);
    this.puffMesh = ambient.mesh;
    this.puffMat = ambient.mat;

    // low-hanging ocean haze puffs (dense, low)
    const haze = makePuffMesh(Math.floor(this.quality.puffs * 0.45), 0.5);
    for (let i = 0; i < haze.mesh.count; i++) {
      const x = rand(-4000, 20500);
      const z = rand(-5200, 5200);
      const y = rand(-760, -160);
      const s = rand(700, 1700);
      dummy.position.set(x, y, z);
      dummy.scale.set(s, s * 0.4, s);
      dummy.updateMatrix();
      haze.mesh.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.6, 0.18, rand(0.68, 0.9));
      haze.mesh.setColorAt(i, color);
    }
    this.group.add(haze.mesh);
    this.hazeMat = haze.mat;
    this.cloudMaterials = [this.puffMat, this.hazeMat];
  }

  // ---------------------------------------------------------------- mountains
  _buildMountains() {
    // Floating islands: wide rocky plateaus that taper to jagged points,
    // and tall peak-islands rising from them.
    const buildIslandGeometry = (seed, peak = false) => {
      const radialSegs = 16, heightSegs = 12;
      const topR = peak ? rand(230, 390) : rand(350, 620);
      const height = peak ? rand(650, 1150) : rand(300, 620);
      const depth = peak ? rand(500, 900) : rand(700, 1700);
      // A broad weathered crown above a tapered floating root reads as a mesa, not a shard.
      const g = new THREE.CylinderGeometry(topR, topR * 0.18, height, radialSegs, heightSegs, false);
      // morph into island: wide top, tapering craggy bottom
      const pos = g.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const yn = clamp((v.y + height / 2) / height, 0, 1); // 0 bottom .. 1 top (clamped: pow of tiny negative = NaN)
        const ang = Math.atan2(v.z, v.x);
        const r0 = Math.sqrt(v.x * v.x + v.z * v.z);
        // crag
        const crag = 1 + (fbm3(Math.cos(ang) * 2.4 + seed, yn * 4.2 + seed * 0.7, Math.sin(ang) * 2.4, 4) - 0.5) * 0.85;
        // bottom narrows to jagged point
        const taper = 0.08 + 0.92 * Math.pow(yn, 0.62);
        const r = r0 * crag * taper + (1 - yn) * 8;
        v.x = Math.cos(ang) * r;
        v.z = Math.sin(ang) * r;
        // vertical crag + slight top flattening
        v.y = v.y + (fbm3(v.x * 0.004 + seed, v.y * 0.003, v.z * 0.004, 3) - 0.5) * height * 0.16;
        if (peak) v.y += (1 - yn) * 0 + yn * height * 0.12;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      // Vertex tint; the cylinder's native UVs feed the shared stone striation map.
      const count = pos.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        v.fromBufferAttribute(pos, i);
        const yn = (v.y + height / 2) / height;
        const rockNoise = noise3(v.x * 0.002, v.y * 0.002, v.z * 0.002);
        const snowline = peak ? smoothstep(0.78, 0.96, yn) : smoothstep(0.91, 1.03, yn);
        const c = new THREE.Color().setHSL(0.60 + rockNoise * 0.035, 0.24, 0.16 + yn * 0.21 + noise3(v.x * 0.01, 0, v.z * 0.01) * 0.065);
        c.lerp(new THREE.Color(0xd5dce6), snowline * (peak ? 0.54 : 0.18));
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return g;
    };

    const rockTexture = makeStoneTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: rockTexture,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.04,
      flatShading: true,
    });
    this.mountainMat = mat;

    // variants
    const variants = [];
    for (let i = 0; i < 3; i++) variants.push(buildIslandGeometry(i * 13.7, false));
    for (let i = 0; i < 2; i++) variants.push(buildIslandGeometry(40 + i * 9.1, true));

    const placements = [];
    // dense highlands near the start
    for (let i = 0; i < 20; i++) {
      placements.push({ t: rand(-0.02, 0.32), dist: rand(2700, 6200), y: rand(-560, 180), s: rand(0.52, 1.18), peak: Math.random() < 0.28 });
    }
    // The storm and night corridor need a clean sightline to the herd. Keep
    // these framing islands outside the flight lane instead of letting random
    // world-axis offsets cancel one another and pull a rock into the camera.
    for (let i = 0; i < 12; i++) {
      placements.push({ t: rand(0.34, 0.68), dist: rand(2100, 4700), y: rand(-380, 520), s: rand(0.7, 1.45), peak: Math.random() < 0.24 });
    }
    // Dusk/night isles sit a little farther out so the River and silhouettes
    // stay legible against the darkening sky.
    for (let i = 0; i < 10; i++) {
      placements.push({ t: rand(0.7, 1.05), dist: rand(2300, 5200), y: rand(-200, 900), s: rand(0.8, 1.55), peak: Math.random() < 0.5 });
    }
    // giant silhouettes far away
    for (let i = 0; i < 8; i++) {
      placements.push({ t: rand(0, 1), dist: rand(6500, 12000), y: rand(-800, 700), s: rand(2.4, 4.8), peak: Math.random() < 0.6 });
    }

    this.islandPlacements = placements;
    // store for later route-aware positioning (World.positionAlongRoute called after route exists)
    this._islandData = [];
    const byVariant = variants.map(() => []);
    for (const p of placements) {
      const vi = p.peak ? 3 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 3);
      byVariant[vi].push(p);
    }
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    this.islandMeshes = [];
    for (let vi = 0; vi < variants.length; vi++) {
      const list = byVariant[vi];
      if (!list.length) continue;
      const mesh = new THREE.InstancedMesh(variants[vi], mat, list.length);
      mesh.castShadow = false; mesh.receiveShadow = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        dummy.position.set(0, -99999, 0); // set properly once route known
        dummy.rotation.set(0, rand(0, Math.PI * 2), 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        color.setHSL(0.62 + rand(-0.03, 0.03), rand(0.1, 0.2), rand(0.5, 0.7));
        mesh.setColorAt(i, color);
        this._islandData.push({ mesh, index: i, p });
      }
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.islandMeshes.push(mesh);
    }
  }

  /** Called once the route exists — places islands around it. */
  positionAlongRoute(route) {
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();
    const pos = new THREE.Vector3();
    for (const d of this._islandData) {
      const t = clamp(d.p.t, 0, 1);
      route.getPointAt(t, pos);
      route.getTangentAt(t, tan);
      right.crossVectors(tan, up).normalize();
      // Use an orthogonal route frame. Mixing a route-right offset with a
      // fixed world-Z offset made the two vectors nearly parallel on much of
      // this route; they could cancel and put an island directly in the lane.
      // A fixed signed lateral clearance plus a small along-route stagger keeps
      // the landscape flanking the migration while preserving varied framing.
      if (d.p.side == null) d.p.side = Math.random() < 0.5 ? -1 : 1;
      if (d.p.along == null) d.p.along = rand(-0.22, 0.22);
      pos.add(routeFlankOffset(right, tan, d.p.dist, d.p.side, d.p.along));
      pos.y = d.p.y;
      dummy.position.copy(pos);
      dummy.rotation.set(rand(-0.06, 0.06), rand(0, Math.PI * 2), rand(-0.06, 0.06));
      dummy.scale.setScalar(d.p.s);
      dummy.updateMatrix();
      d.mesh.setMatrixAt(d.index, dummy.matrix);
      d.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- waterfalls
  _buildWaterfalls() {
    this.waterfalls = [];
    const spots = [
      { t: 0.035, dist: 520, side: 1, h: 2100, w: 170 },
      { t: 0.075, dist: 380, side: -1, h: 1700, w: 130 },
      { t: 0.115, dist: 640, side: 1, h: 2400, w: 210 },
      { t: 0.165, dist: 420, side: -1, h: 1500, w: 115 },
      { t: 0.215, dist: 560, side: 1, h: 2000, w: 165 },
      { t: 0.265, dist: 480, side: -1, h: 1800, w: 140 },
      { t: 0.315, dist: 620, side: 1, h: 2200, w: 185 },
      { t: 0.395, dist: 700, side: -1, h: 1900, w: 150 },
      { t: 0.575, dist: 520, side: 1, h: 1600, w: 125 },
      { t: 0.635, dist: 600, side: -1, h: 1750, w: 145 },
      { t: 0.725, dist: 540, side: 1, h: 1500, w: 120 },
    ];
    this._fallSpots = spots;
    const mistTex = softDotTexture(64);
    this.mistSprites = [];
    for (const s of spots) {
      const geo = new THREE.PlaneGeometry(s.w, s.h, 4, 22);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(0xdcecff) },
          uOpacity: { value: 0.5 },
        },
        vertexShader: fallVert,
        fragmentShader: fallFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      // mist at the base
      for (let m = 0; m < 4; m++) {
        const smat = new THREE.SpriteMaterial({
          map: mistTex, transparent: true, opacity: 0.16,
          color: 0xd8e8ff, depthWrite: false, blending: THREE.AdditiveBlending,
        });
        const spr = new THREE.Sprite(smat);
        spr.scale.setScalar(s.w * rand(4, 8));
        this.group.add(spr);
        this.mistSprites.push({ spr, baseScale: spr.scale.x, basePos: new THREE.Vector3(), phase: rand(0, 6.28), spot: s });
      }
      this.waterfalls.push({ mesh, mat, spot: s });
    }
    this.positionWaterfalls();
  }

  positionWaterfalls() {
    // waterfalls hang in mid-air beside the route (islands above, clouds below)
    const route = this.route;
    if (!route) return;
    const pos = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (const w of this.waterfalls) {
      route.getPointAt(clamp(w.spot.t, 0, 1), pos);
      route.getTangentAt(clamp(w.spot.t, 0, 1), tan);
      right.crossVectors(tan, up).normalize();
      pos.addScaledVector(right, w.spot.dist * w.spot.side);
      pos.y += 320;
      w.mesh.position.copy(pos);
      w.mesh.lookAt(pos.clone().add(right)); // face across the route
      for (const m of this.mistSprites) {
        if (m.spot === w.spot) {
          m.spr.position.copy(pos).add(new THREE.Vector3(rand(-w.spot.w, w.spot.w), -w.spot.h / 2 + 60, rand(-80, 80)));
          m.basePos.copy(m.spr.position);
        }
      }
    }
  }

  // ---------------------------------------------------------------- rain
  _buildRain() {
    const n = this.quality.rain;
    const positions = new Float32Array(n * 2 * 3);
    const seeds = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = rand(0, 1600), y = rand(0, 900), z = rand(0, 1600);
      const s = Math.random();
      positions[i * 6 + 0] = x; positions[i * 6 + 1] = y; positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 1.2; positions[i * 6 + 4] = y + rand(9, 17); positions[i * 6 + 5] = z;
      seeds[i * 2] = s; seeds[i * 2 + 1] = s;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBox: { value: new THREE.Vector3(1600, 900, 1600) },
        uWind: { value: new THREE.Vector3() },
        uIntensity: { value: 0 },
      },
      vertexShader: rainVert,
      fragmentShader: rainFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.rain = new THREE.LineSegments(geo, mat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.group.add(this.rain);
  }

  // ---------------------------------------------------------------- storm
  _buildStorm() {
    const tex = radialTexture(128, [
      [0, 'rgba(255,255,255,0.95)'],
      [0.3, 'rgba(255,255,255,0.6)'],
      [0.65, 'rgba(255,255,255,0.2)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    const count = this.quality.stormPuffs;
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uOpacity: { value: 0.0 },
        uFogColor: { value: new THREE.Color(0x2a3050) },
        uFogDensity: { value: 0.00004 },
      },
      vertexShader: puffVert,
      fragmentShader: puffFrag,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const rad = Math.pow(Math.random(), 0.6) * 1500;
      dummy.position.set(Math.cos(ang) * rad, rand(-500, 620) - rad * 0.12, Math.sin(ang) * rad * 0.8);
      const s = rand(420, 1250);
      dummy.scale.set(s, s * rand(0.5, 0.85), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.63, rand(0.12, 0.3), rand(0.1, 0.3));
      mesh.setColorAt(i, color);
    }
    mesh.frustumCulled = false;
    this.stormGroup = new THREE.Group();
    this.stormGroup.add(mesh);
    this.group.add(this.stormGroup);
    this.stormMat = mat;
    this.stormMesh = mesh;
  }

  // ---------------------------------------------------------------- gateway
  _buildGateway() {
    const tex = radialTexture(256, [
      [0, 'rgba(255,255,255,1)'],
      [0.2, 'rgba(255,244,220,0.7)'],
      [0.5, 'rgba(255,220,180,0.22)'],
      [1, 'rgba(255,220,180,0)'],
    ]);
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0,
      color: 0xfff2dd, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.gateway = new THREE.Sprite(mat);
    this.gateway.scale.setScalar(2600);
    this.gateway.renderOrder = 5;
    this.group.add(this.gateway);
    this.gatewayMat = mat;

    const ringTex = radialTexture(256, [
      [0.0, 'rgba(255,255,255,0)'],
      [0.42, 'rgba(255,240,210,0.0)'],
      [0.56, 'rgba(255,238,205,0.85)'],
      [0.68, 'rgba(255,238,205,0.12)'],
      [1, 'rgba(255,238,205,0)'],
    ]);
    const ringMat = new THREE.SpriteMaterial({
      map: ringTex, transparent: true, opacity: 0,
      color: 0xffe9c4, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.gatewayRing = new THREE.Sprite(ringMat);
    this.gatewayRing.scale.setScalar(5200);
    this.gatewayRing.renderOrder = 5;
    this.group.add(this.gatewayRing);
    this.gatewayRingMat = ringMat;
  }

  setRoute(route) {
    this.route = route;
    this.positionAlongRoute(route);
    this.positionWaterfalls();
    if (this.gateway) {
      route.getPointAt(1, this.gateway.position);
      this.gateway.position.add(new THREE.Vector3(600, 260, 0));
      this.gatewayRing.position.copy(this.gateway.position);
    }
  }

  // ---------------------------------------------------------------- update
  update(dt, env, camera) {
    const motionTime = env.time * (env.motionScale ?? 1);
    const motionScale = env.motionScale ?? 1;
    // cloud colors track the light; reduced motion slows their drift, not the world state.
    for (const layer of this.cloudLayers) {
      layer.mat.uniforms.uTime.value = motionTime;
      layer.mat.uniforms.uLight.value.copy(env.cloudLight);
      layer.mat.uniforms.uDark.value.copy(env.cloudDark);
      layer.mesh.position.x = camera.position.x * 0.82;
      layer.mesh.position.z = camera.position.z * 0.82;
    }

    for (const mat of this.cloudMaterials) {
      mat.uniforms.uFogColor.value.copy(env.fogColor);
      mat.uniforms.uFogDensity.value = env.fogDensity;
    }
    // weather darkens ambient puffs slightly
    const dark = env.weather;
    this.puffMat.uniforms.uFogColor.value.lerpColors(env.fogColor, env.stormFog, dark * 0.7);

    // waterfalls
    for (const w of this.waterfalls) {
      w.mat.uniforms.uTime.value = motionTime;
      w.mat.uniforms.uColor.value.copy(env.fallColor);
      w.mat.uniforms.uOpacity.value = 0.15 + 0.06 * Math.sin(motionTime * 0.4 + w.spot.t * 20);
    }
    for (const m of this.mistSprites) {
      const t = motionTime * 0.12 + m.phase;
      m.spr.position.y = m.basePos.y + Math.sin(t) * 10 * motionScale;
      m.spr.material.opacity = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.7));
    }

    // rain
    const rainI = env.rainIntensity;
    this.rain.visible = rainI > 0.015;
    if (this.rain.visible) {
      this.rain.material.uniforms.uTime.value = motionTime;
      this.rain.material.uniforms.uIntensity.value = rainI * motionScale;
      this.rain.material.uniforms.uWind.value.copy(env.wind);
      this.rain.position.set(0, 0, 0);
    }

    // storm cluster follows a point along the route
    if (env.stormT >= 0 && env.stormT <= 1.02 && env.weather > 0.01) {
      this.stormGroup.visible = true;
      const p = env.stormPos;
      this.stormGroup.position.lerp(p, 1 - Math.exp(-dt * 0.8));
      this.stormMat.uniforms.uOpacity.value = clamp(env.weather * 1.25, 0, 1);
      this.stormMat.uniforms.uFogColor.value.copy(env.stormFog);
      this.stormMat.uniforms.uFogDensity.value = env.fogDensity;
    } else {
      this.stormGroup.visible = false;
    }

    // gateway glow at journey's end
    const g = smoothstep(0.86, 0.985, env.progress);
    this.gatewayMat.opacity = g * 0.95;
    this.gatewayRingMat.opacity = g * 0.8;
    this.gateway.scale.setScalar(2600 + Math.sin(motionTime * 0.6) * 120 * motionScale);
    this.gatewayRing.scale.setScalar(5200 + Math.sin(motionTime * 0.45 + 1.2) * 220 * motionScale);
  }
}
