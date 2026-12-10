// THE GREAT MIGRATION — creatures: geometry, animation shader, flocking herd, river swarm
import * as THREE from 'three';
import { rand, clamp, lerp, smoothstep, damp, setVertexAttr, mergeGeometries } from './util.js';
import { riverSignalAt, riverSignalCenter, riverSignalEnvelope } from './signal.js';

// ===========================================================================
// Parametric sky-ray geometry
//   +X = forward (nose), +Y = up, Z = wingspan
// ===========================================================================
function paramGrid(nu, nv, fn, flexFn, uFn) {
  const positions = [], uvs = [], flexes = [], us = [], indices = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv;
      const p = fn(u, v);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
      flexes.push(flexFn(u, v, p));
      us.push(uFn(u, v, p));
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + 1, c = a + (nv + 1), d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aFlex', new THREE.Float32BufferAttribute(flexes, 1));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(us, 1));
  g.setIndex(indices);
  g.computeVertexNormals(); // smooth normals per part, before merge
  return g;
}

export function addConstAttr(geom, name, value) {
  const arr = new Float32Array(geom.attributes.position.count).fill(value);
  geom.setAttribute(name, new THREE.BufferAttribute(arr, 1));
}

function profileRadius(u) {
  // teardrop body: nose -> belly -> tail base
  const keys = [
    [0.0, 1.1], [0.1, 6.0], [0.26, 11.6], [0.42, 12.8],
    [0.6, 11.2], [0.78, 7.2], [0.9, 4.2], [1.0, 2.3],
  ];
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const t = (u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      const s = t * t * (3 - 2 * t);
      return lerp(keys[i - 1][1], keys[i][1], s);
    }
  }
  return keys[keys.length - 1][1];
}

export function buildSkyRayGeometry(low = false) {
  const parts = [];
  const L = low ? [10, 8, 6, 4, 8, 3] : [26, 14, 8, 10, 18, 6];
  const [bodyL, wingS, wingC, tailL, streamL, dorsL] = L;

  // --- body ---
  parts.push(paramGrid(
    bodyL, low ? 8 : 16,
    (u, v) => {
      const x = lerp(48, -42, u);
      const r = profileRadius(u);
      const a = v * Math.PI * 2;
      const y = Math.cos(a) * r * (Math.cos(a) > 0 ? 0.42 : 0.52);
      const z = Math.sin(a) * r;
      return new THREE.Vector3(x, y, z);
    },
    (u) => 0.18 + 0.82 * smoothstep(0.35, 1.0, u),
    (u) => u
  ));

  // --- wings ---
  for (const side of [-1, 1]) {
    parts.push(paramGrid(
      wingS, wingC,
      (u, v) => {
        const s = u; // spanwise
        const z = side * (5 + s * 58);
        const leading = 24 - 26 * Math.pow(s, 1.15);
        const chord = 30 - 16 * s;
        const x = leading - v * chord;
        const y = -0.5 + s * s * 16 - Math.sin(s * Math.PI) * 3 + (1 - v) * 1.6;
        return new THREE.Vector3(x, y, z);
      },
      (u, v) => 0.5 + 0.55 * u + 0.25 * v,
      (u) => 0.42 - 0.22 * u
    ));
  }

  // --- tail ribbon ---
  parts.push(paramGrid(
    tailL, low ? 2 : 4,
    (u, v) => {
      const x = lerp(-38, -72, u);
      const w = lerp(5.2, 1.5, u);
      const z = (v - 0.5) * 2 * w;
      const y = -u * u * 3.2;
      return new THREE.Vector3(x, y, z);
    },
    (u) => 1.05 + 0.25 * u,
    () => 0.86
  ));

  // --- tail flukes ---
  for (const side of [-1, 1]) {
    parts.push(paramGrid(
      low ? 4 : 8, low ? 2 : 3,
      (u, v) => {
        const z = side * (2 + u * 17);
        const x = -70 - u * 11 - v * 9;
        const y = -u * u * 3.5 + Math.sin(u * Math.PI) * 1.6;
        return new THREE.Vector3(x, y, z);
      },
      () => 0.95,
      () => 0.78
    ));
  }

  // --- long streamers ---
  for (const side of [-1, 1]) {
    parts.push(paramGrid(
      streamL, 2,
      (u, v) => {
        const t = u;
        const x = -66 - 70 * t;
        const z = side * (6 + 4.5 * t) + Math.sin(t * 5.2 + side) * 2.6 + (v - 0.5) * 3.6;
        const y = Math.sin(t * 7.1 + side * 1.6) * 2.0 - t * 2.4;
        return new THREE.Vector3(x, y, z);
      },
      (u) => 0.9 + 0.6 * u,
      () => 0.12
    ));
  }

  // --- dorsal crest ---
  if (!low) {
    parts.push(paramGrid(
      dorsL, 3,
      (u, v) => {
        const x = lerp(10, -28, u);
        const y = 2.2 + v * 15 * Math.sin((1 - u) * Math.PI * 0.72 + 0.25);
        const z = (v - 0.5) * 1.4;
        return new THREE.Vector3(x, y, z);
      },
      () => 0.32,
      () => 0.3
    ));
  }

  return mergeGeometries(parts);
}

// ===========================================================================
// Creature shader (shared by herd, player, swarms)
// ===========================================================================
const creatureVert = /* glsl */`
attribute float aFlex;
attribute float aU;
attribute float aPhase;
attribute float aSpeed;
attribute float aGlow;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
varying float vU;
varying float vGlow;
varying float vFlex;
varying vec3 vTint;
#include <fog_pars_vertex>

void main() {
  vUv = uv;
  vU = aU;
  vGlow = aGlow;
  vFlex = aFlex;
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #else
    vTint = vec3(1.0);
  #endif

  vec3 p = position;
  float t = uTime * (1.15 * aSpeed);
  // flexible body: two overlapping waves running nose -> tail
  float w1 = sin(p.x * 0.042 + t * 1.85 + aPhase);
  float w2 = sin(p.x * 0.0165 + t * 0.75 + aPhase * 1.7);
  p.y += (w1 * 2.1 + w2 * 3.6) * aFlex;
  p.z += sin(p.x * 0.028 + t * 1.05 + aPhase * 1.2) * 1.5 * aFlex;
  // fin/streamer flutter
  // broad manta fins lead each stroke; smaller trailing oscillations add follow-through
  float span = smoothstep(0.22, 0.96, abs(p.z) / 63.0);
  float wingBeat = sin(t * 1.55 + aPhase * 0.8);
  p.y += wingBeat * 4.6 * span;
  p.x += cos(t * 1.55 + aPhase * 0.8) * 1.25 * span;
  float fl = sin(p.x * 0.11 + t * 3.1 + aPhase * 2.0 + p.z * 0.02);
  p.y += fl * 1.1 * (aFlex - 0.4) * step(0.45, aFlex);
  p.z += fl * 0.8 * (aFlex - 0.4) * step(0.45, aFlex);

  #ifdef USE_INSTANCING
    vec4 ip = instanceMatrix * vec4(p, 1.0);
  #else
    vec4 ip = vec4(p, 1.0);
  #endif
  vec4 worldPos = modelMatrix * ip;
  vWorldPos = worldPos.xyz;

  vec3 n = normal;
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix) * n;
  #endif
  vNormal = normalize(mat3(modelMatrix) * n);

  vec4 mvPosition = viewMatrix * worldPos;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const creatureFrag = /* glsl */`
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform vec3 uGroundColor;
uniform vec3 uBaseColor;
uniform vec3 uGlowColor;
uniform float uTime;
uniform float uGlowBoost;
uniform float uFlash;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
varying float vU;
varying float vGlow;
varying float vFlex;
varying vec3 vTint;
#include <fog_pars_fragment>

void main() {
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);

  float ndl = max(dot(n, uSunDir), 0.0);
  float hemi = n.y * 0.5 + 0.5;
  vec3 ambient = mix(uGroundColor, uSkyColor, hemi);
  vec3 base = uBaseColor * vTint;
  vec3 col = base * (ambient * 1.05 + uSunColor * ndl * 1.18);

  // soft belly glow (bioluminescent underside)
  float belly = smoothstep(0.15, -0.85, n.y) * 0.22;
  // fresnel rim
  float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 2.6);
  col += uSkyColor * fres * 0.58 + uSunColor * fres * 0.2 + uGlowColor * belly * (0.18 + vGlow * 0.46 + uGlowBoost);

  // luminous pattern: travelling stripes + fin-edge light (soft, restrained)
  float stripes = smoothstep(0.42, 0.72, sin(vUv.x * 8.5 + vU * 5.0 + sin(vUv.y * 5.0) * 1.3) * 0.5 + 0.5);
  float finEdge = smoothstep(0.68, 1.0, vUv.y) * smoothstep(0.45, 0.8, vFlex);
  float pulse = 0.62 + 0.38 * sin(uTime * 1.35 + vU * 8.0);
  float glow = (stripes * 0.38 + finEdge * 0.62) * pulse * (vGlow + uGlowBoost) * 0.85;
  col += uGlowColor * min(glow * 1.55, 2.2);

  // lightning
  col += vec3(0.62, 0.7, 1.0) * uFlash * 0.32;

  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;

export function makeCreatureMaterial() {
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
      uSkyColor: { value: new THREE.Color(0.4, 0.5, 0.8) },
      uGroundColor: { value: new THREE.Color(0.18, 0.2, 0.32) },
      uBaseColor: { value: new THREE.Color(0x33456e) },
      uGlowColor: { value: new THREE.Color(0x86e2ff) },
      uGlowBoost: { value: 0 },
      uFlash: { value: 0 },
    },
  ]);
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: creatureVert,
    fragmentShader: creatureFrag,
    side: THREE.DoubleSide,
    fog: true,
  });
}

export function syncCreatureMaterial(mat, env, glowBoost) {
  const u = mat.uniforms;
  u.uTime.value = env.time * (env.motionScale ?? 1);
  u.uSunDir.value.copy(env.sunDir);
  u.uSunColor.value.copy(env.sunColor);
  u.uSkyColor.value.copy(env.skyLight);
  u.uGroundColor.value.copy(env.groundLight);
  u.uGlowBoost.value = glowBoost;
  u.uFlash.value = env.flash;
}

// ===========================================================================
// Additive glow halos (billboarded) for bioluminescence
// ===========================================================================
const haloVert = /* glsl */`
attribute float aGlow;
varying vec2 vUv;
varying vec3 vColor;
varying float vGlow;
void main() {
  vUv = uv;
  vec4 center = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING_COLOR
    vColor = instanceColor;
  #else
    vColor = vec3(1.0);
  #endif
  vGlow = aGlow;
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
  float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));
  vec3 world = center.xyz + camRight * position.x * sx + camUp * position.y * sy;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`;

const haloFrag = /* glsl */`
uniform sampler2D uMap;
uniform float uIntensity;
uniform float uTime;
varying vec2 vUv;
varying vec3 vColor;
varying float vGlow;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  float pulse = 0.75 + 0.25 * sin(uTime * 1.2 + vGlow * 20.0);
  gl_FragColor = vec4(vColor * 1.6, tex.a * uIntensity * vGlow * pulse);
}
`;

export class HaloField {
  constructor(count, texture, sizeScale = 1) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const glow = new Float32Array(count);
    for (let i = 0; i < count; i++) glow[i] = Math.random();
    geo.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 1));
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uIntensity: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: haloVert,
      fragmentShader: haloFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.material, count);
    this.mesh.frustumCulled = false;
    this.count = count;
    this.sizeScale = sizeScale;
  }
  setTransform(i, pos, scale) {
    _dummy.position.copy(pos);
    _dummy.scale.setScalar(scale * this.sizeScale);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    this.mesh.setMatrixAt(i, _dummy.matrix);
  }
  update(env, intensity = 0.5) {
    this.material.uniforms.uTime.value = env.time * (env.motionScale ?? 1);
    this.material.uniforms.uIntensity.value = intensity;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================
// Shared scratch
// ===========================================================================
const _dummy = new THREE.Object3D();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _m1 = new THREE.Matrix4();
const _color = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
// dedicated scratch for matrix composition (never collides with caller scratch)
const _f1 = new THREE.Vector3();
const _f2 = new THREE.Vector3();
const _f3 = new THREE.Vector3();
const _fq = new THREE.Quaternion();

function composeCreatureMatrix(pos, vel, bank, scale, out) {
  _dummy.position.copy(pos); // copy first — caller vectors are foreign
  const fwd = _f1.copy(vel);
  if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0);
  fwd.normalize();
  const up = _f2.copy(UP);
  up.applyAxisAngle(fwd, bank);
  const right = _f3.crossVectors(fwd, up).normalize();
  up.crossVectors(right, fwd).normalize();
  out.makeBasis(fwd, up, right);
  _fq.setFromRotationMatrix(out);
  _dummy.quaternion.copy(_fq);
  _dummy.scale.setScalar(scale);
  _dummy.updateMatrix();
  out.copy(_dummy.matrix);
}

// ===========================================================================
// The Herd — autonomous flocking migration
// ===========================================================================
export class Herd {
  constructor(scene, material, halos, quality) {
    this.count = quality.herd;
    this.geometry = buildSkyRayGeometry(false);
    const phase = new Float32Array(this.count);
    const speed = new Float32Array(this.count);
    const glow = new Float32Array(this.count);
    this.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    this.geometry.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speed, 1));
    this.geometry.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 1));
    this.mesh = new THREE.InstancedMesh(this.geometry, material, this.count);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.halos = halos;
    this.glowAttr = this.geometry.attributes.aGlow;

    this.members = [];
    for (let i = 0; i < this.count; i++) {
      const isCalf = i % 14 === 3 || i % 14 === 9;
      const isElder = i < 4;
      this.members.push({
        lag: (i / this.count) * 0.038 + rand(0, 0.008),
        angle: rand(0, Math.PI * 2),
        spin: rand(-0.05, 0.05),
        radius: rand(70, 430),
        yOff: rand(-190, 150),
        scale: isCalf ? rand(0.3, 0.46) : isElder ? rand(1.35, 1.6) : rand(0.78, 1.22),
        isCalf,
        isElder,
        mother: null,
        state: 'migrate',
        stateT: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(28, 0, 0),
        bank: 0,
        glowPulse: 0,
        seeded: false,
        curiousT: 0,
      });
      phase[i] = rand(0, Math.PI * 2);
      speed[i] = isCalf ? rand(1.15, 1.5) : rand(0.85, 1.12);
      glow[i] = isCalf ? rand(0.35, 0.55) : rand(0.12, 0.32);
    }
    // mothers for calves
    for (let i = 0; i < this.count; i++) {
      if (this.members[i].isCalf) {
        const m = this.members[Math.max(0, i - 1)];
        this.members[i].mother = m;
        m.hasCalf = this.members[i];
      }
    }
    this.restPoint = new THREE.Vector3();
  }

  /** Snap everyone onto the route at a given progress (used at boot & debug jumps). */
  scatterAt(progress, route) {
    const pos = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();
    for (const m of this.members) {
      const t = clamp(progress - m.lag, 0, 1);
      route.getPointAt(t, pos);
      route.getTangentAt(t, tan);
      right.crossVectors(tan, UP).normalize();
      pos.addScaledVector(right, Math.cos(m.angle) * m.radius);
      pos.addScaledVector(UP, m.yOff + Math.sin(m.angle) * m.radius * 0.4);
      m.pos.copy(pos);
      m.vel.copy(tan).multiplyScalar(28);
      m.seeded = true;
    }
  }

  update(dt, env, player) {
    const route = env.route;
    const members = this.members;
    const n = members.length;
    const progress = env.progress;

    // --- flock pair queries (simple O(n^2), n is modest) ---
    for (let i = 0; i < n; i++) {
      const m = members[i];
      const t = clamp(progress - m.lag, 0, 1);

      // orbital anchor along the route
      route.getPointAt(t, _v1);
      route.getTangentAt(t, _v2);
      const right = _v3.crossVectors(_v2, UP).normalize();
      const upv = _v4.crossVectors(right, _v2).normalize();

      // behaviour state
      m.stateT -= dt;
      if (m.stateT <= 0) {
        if (m.state === 'curious') m.state = 'migrate';
        else if (m.state === 'rest' && env.restFactor < 0.25) m.state = 'migrate';
        else m.stateT = rand(2, 6);
      }
      // rest behaviour near rest grounds
      if (env.restFactor > 0.45 && m.state !== 'struggle' && m.state !== 'protect') {
        if (m.state !== 'rest') { m.state = 'rest'; m.stateT = 4; }
      }
      // curiosity toward player
      if (player && m.state === 'migrate' && !m.isCalf) {
        const d = m.pos.distanceTo(player.pos);
        if (d < 820 && Math.random() < dt * 0.055) {
          m.state = 'curious';
          m.stateT = rand(5, 9);
          m.glowPulse = 1;
        }
      }

      // anchor
      if (m.state === 'rest') {
        // gentle thermal orbit around rest grounds
        m.angle += m.spin * dt * 2.2;
        _v1.copy(env.restPoint);
        _v1.addScaledVector(right, Math.cos(m.angle) * (m.radius * 1.6 + 240));
        _v1.addScaledVector(UP, Math.sin(m.angle * 0.7) * 160 + m.yOff * 0.5);
      } else if (m.state === 'curious' && player) {
        _v1.copy(player.pos);
        _v1.addScaledVector(right, Math.cos(m.angle) * 120);
        _v1.addScaledVector(UP, 40 + Math.sin(m.angle) * 60);
      } else if (m.state === 'protect' && m.guard) {
        _v1.copy(m.guard.pos);
        _v1.addScaledVector(_v2, -140);
        _v1.addScaledVector(UP, 30);
      } else if (m.state === 'struggle') {
        // flagging calf: falls behind and below
        _v1.addScaledVector(UP, -260);
        _v1.addScaledVector(_v2, -220);
      } else {
        m.angle += m.spin * dt;
        _v1.addScaledVector(right, Math.cos(m.angle) * m.radius);
        _v1.addScaledVector(upv, Math.sin(m.angle) * m.radius * 0.45);
        _v1.addScaledVector(UP, m.yOff);
        // look ahead so they flow forward
        _v1.addScaledVector(_v2, 240);
      }

      // player steering influence (calls & gestures)
      if (env.influence.lengthSq() > 0.0001) {
        const w = 0.55 + env.trust * 1.15;
        _v1.addScaledVector(env.influence, w);
      }

      // --- steering ---
      const desired = _v4.copy(_v1).sub(m.pos);
      const dist = desired.length();
      const maxSpeed = m.state === 'rest' ? 14 : m.state === 'struggle' ? 12 : 46;
      if (dist > 1e-3) {
        const arrive = clamp(dist * 0.42, 6, maxSpeed);
        desired.multiplyScalar(arrive / dist);
      }
      const steer = desired.sub(m.vel).clampLength(0, 30);

      // separation / alignment / cohesion
      let sepX = 0, sepY = 0, sepZ = 0, aliX = 0, aliY = 0, aliZ = 0, cohX = 0, cohY = 0, cohZ = 0;
      let aliN = 0, cohN = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const o = members[j];
        const dx = m.pos.x - o.pos.x, dy = m.pos.y - o.pos.y, dz = m.pos.z - o.pos.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        const sepR = 60 + m.scale * 55 + o.scale * 55;
        if (d2 < sepR * sepR && d2 > 1e-4) {
          const inv = 1 / d2;
          sepX += dx * inv * sepR; sepY += dy * inv * sepR; sepZ += dz * inv * sepR;
        }
        if (d2 < 300 * 300) {
          aliX += o.vel.x; aliY += o.vel.y; aliZ += o.vel.z; aliN++;
        }
        if (d2 < 520 * 520) {
          cohX += o.pos.x; cohY += o.pos.y; cohZ += o.pos.z; cohN++;
        }
      }
      steer.x += sepX * 34; steer.y += sepY * 34; steer.z += sepZ * 34;
      if (aliN > 0) {
        steer.x += (aliX / aliN - m.vel.x) * 0.32;
        steer.y += (aliY / aliN - m.vel.y) * 0.32;
        steer.z += (aliZ / aliN - m.vel.z) * 0.32;
      }
      if (cohN > 0) {
        steer.x += (cohX / cohN - m.pos.x) * 0.045;
        steer.y += (cohY / cohN - m.pos.y) * 0.045;
        steer.z += (cohZ / cohN - m.pos.z) * 0.045;
      }

      // weather turbulence
      if (env.weather > 0.01) {
        const w = env.weather;
        steer.x += (Math.sin(env.time * 1.7 + m.angle * 3.1) * 16) * w;
        steer.y += (Math.sin(env.time * 2.3 + m.angle * 2.2) * 22 - 9) * w;
        steer.z += (Math.cos(env.time * 1.9 + m.angle * 2.7) * 16) * w;
      }
      // soft bob
      steer.y += Math.sin(env.time * 0.7 + m.angle * 5.0) * 1.6;

      m.vel.addScaledVector(steer, dt * (m.isCalf ? 1.15 : 1));
      m.vel.clampLength(0, maxSpeed * 1.12);
      m.pos.addScaledVector(m.vel, dt);

      // banking from lateral acceleration
      const bankTarget = clamp(-steer.z * 0.016 - (m.angle > Math.PI ? 0.05 : -0.05), -0.55, 0.55);
      m.bank = damp(m.bank, bankTarget, 3, dt);

      // glow
      const nightGlow = env.night * (m.isCalf ? 0.6 : 1.0);
      m.glowPulse = Math.max(0, m.glowPulse - dt * 0.45);
      const baseGlow = m.isCalf ? 0.4 : m.isElder ? 0.18 : 0.24;
      const g = baseGlow + nightGlow * 1.05 + m.glowPulse * 0.85 + env.callPulse * 0.8;
      this.glowAttr.array[i] = g;

      composeCreatureMatrix(m.pos, m.vel, m.bank, m.scale, _m1);
      this.mesh.setMatrixAt(i, _m1);
      if (this.halos) {
        this.halos.setTransform(i, m.pos, 66 * m.scale * (0.3 + g * 0.6));
        this.halos.mesh.geometry.attributes.aGlow.array[i] = clamp(g * 0.8, 0, 1.4);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.glowAttr.needsUpdate = true;
    if (this.halos) {
      this.halos.mesh.geometry.attributes.aGlow.needsUpdate = true;
      this.halos.update(env, 0.42 + env.night * 0.3);
    }
  }

  /** average world position of the herd */
  center(out) {
    out.set(0, 0, 0);
    for (const m of this.members) out.add(m.pos);
    return out.multiplyScalar(1 / this.members.length);
  }

  findStrugglingCalf() {
    return this.members.find((m) => m.state === 'struggle') || null;
  }

  triggerCalfDistress() {
    const calves = this.members.filter((m) => m.isCalf);
    if (!calves.length) return null;
    const calf = calves[Math.floor(Math.random() * calves.length)];
    calf.state = 'struggle';
    calf.stateT = 999;
    calf.glowPulse = 1;
    // nearby adults become protectors
    for (const m of this.members) {
      if (!m.isCalf && m.pos.distanceTo(calf.pos) < 1000) {
        m.state = 'protect';
        m.stateT = 999;
        m.guard = calf;
        m.glowPulse = 0.7;
      }
    }
    return calf;
  }

  calmCalf(calf) {
    calf.state = 'migrate';
    calf.stateT = 3;
    calf.glowPulse = 1.2;
    for (const m of this.members) {
      if (m.guard === calf) {
        m.state = 'migrate';
        m.stateT = 3;
        m.guard = null;
        m.glowPulse = 1;
      }
    }
  }
}

// ===========================================================================
// The River of Stars — thousands of luminous creatures across the heavens
// ===========================================================================
export class RiverSwarm {
  constructor(scene, material, halos, quality) {
    this.count = quality.river;
    this.geometry = buildSkyRayGeometry(true);
    const phase = new Float32Array(this.count);
    const speed = new Float32Array(this.count);
    const glow = new Float32Array(this.count);
    this.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    this.geometry.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speed, 1));
    this.geometry.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 1));
    this.glowAttr = this.geometry.attributes.aGlow;
    this.mesh = new THREE.InstancedMesh(this.geometry, material, this.count);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.halos = halos;

    this.data = [];
    for (let i = 0; i < this.count; i++) {
      const g = rand(0.85, 1.3);
      glow[i] = g;
      phase[i] = rand(0, Math.PI * 2);
      speed[i] = rand(0.75, 1.35);
      this.data.push({
        base: Math.random(),
        lat: rand(-2050, 2050),
        latFreq: rand(0.4, 1.4),
        latPhase: rand(0, Math.PI * 2),
        yAmp: rand(70, 360),
        yFreq: rand(0.25, 0.9),
        riseBase: Math.random() * 0.72,
        scale: rand(0.36, 1.02) * (Math.random() < 0.035 ? 1.65 : 1),
        glow: g,
      });
    }
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.count * 3), 3);
    for (let i = 0; i < this.count; i++) {
      _color.setHSL(0.52 + rand(-0.05, 0.09), rand(0.35, 0.75), rand(0.62, 0.8));
      this.mesh.setColorAt(i, _color);
    }
    if (halos) {
      for (let i = 0; i < Math.min(this.count, halos.count); i++) {
        _color.setHSL(0.5 + rand(-0.06, 0.12), rand(0.3, 0.7), rand(0.6, 0.85));
        halos.mesh.setColorAt(i, _color);
      }
    }
  }

  update(dt, env) {
    const active = env.riverRise > 0.001 || env.riverGlow > 0.001;
    this.mesh.visible = active;
    if (!active) return;
    const motionTime = env.time * (env.motionScale ?? 1);
    const curve = env.riverCurve;
    const pos = _v1;
    const tan = _v2;
    const right = _v3;
    const cloudY = curve.getPointAt(0, _v4).y - 1300;
    const signalAge = env.time - env.signalAt;
    const signalEnvelope = riverSignalEnvelope(signalAge, env.signalStrength, env.riverGlow, env.signalOriginT);
    const signalCenter = riverSignalCenter(env.signalOriginT, signalAge);
    for (let i = 0; i < this.count; i++) {
      const d = this.data[i];
      const t = (d.base + env.time * 0.0075 * d.glow) % 1;
      curve.getPointAt(t, pos);
      curve.getTangentAt(t, tan);
      right.crossVectors(tan, UP).normalize();
      pos.addScaledVector(right, Math.cos(d.latFreq * t * 8 + d.latPhase) * d.lat);
      pos.y += Math.sin(d.yFreq * t * 12 + d.latPhase) * d.yAmp;

      // emergence: rise from the cloud deck into the sky river
      const rise = smoothstep(d.riseBase, d.riseBase + 0.26, env.riverRise);
      pos.y = lerp(cloudY + Math.sin(d.latPhase) * 200, pos.y, rise);

      // A call made beneath the River of Stars becomes a travelling response,
      // carried along the real route and fading with distance and time.
      const response = riverSignalAt(t, signalCenter, signalEnvelope);
      const baseGlow = d.glow * rise * (0.72 + env.riverGlow * 0.23);
      const creatureGlow = clamp(baseGlow + response * rise * 1.15, 0, 1.5);
      this.glowAttr.array[i] = creatureGlow;

      const heading = _v4.copy(tan);
      heading.y += Math.sin(d.latFreq * t * 8 + d.latPhase) * 0.12;
      composeCreatureMatrix(pos, heading, Math.sin(d.latPhase + motionTime * 0.2) * 0.18, d.scale * 1.1, _m1);
      this.mesh.setMatrixAt(i, _m1);
      if (this.halos) {
        this.halos.setTransform(i, pos, 55 * d.scale * (0.3 + rise * 0.9));
        this.halos.mesh.geometry.attributes.aGlow.array[i] = clamp(creatureGlow, 0, 1.3);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.glowAttr.needsUpdate = true;
    if (this.halos) {
      this.halos.mesh.geometry.attributes.aGlow.needsUpdate = true;
      this.halos.update(env, 0.32 + 0.3 * env.riverGlow);
    }
  }
}

// ===========================================================================
// Distant wildlife at multiple scales
// ===========================================================================
export class DistantLife {
  constructor(scene, material, quality) {
    this.geometry = buildSkyRayGeometry(true);

    // mid-distance flocks + speck streams (instanced, formula-driven paths)
    this.count = quality.distant;
    const phase = new Float32Array(this.count);
    const speed = new Float32Array(this.count);
    const glow = new Float32Array(this.count);
    this.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    this.geometry.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speed, 1));
    this.geometry.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 1));
    this.mesh = new THREE.InstancedMesh(this.geometry, material, this.count);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.data = [];
    const flocks = 7;
    for (let i = 0; i < this.count; i++) {
      const flock = i % flocks;
      const big = i % 37 === 0;
      phase[i] = rand(0, Math.PI * 2);
      speed[i] = rand(0.7, 1.2);
      glow[i] = rand(0.1, 0.3);
      this.data.push({
        flock,
        off: new THREE.Vector3(rand(-700, 700), rand(-260, 260), rand(-700, 700)),
        scale: big ? rand(1.6, 2.4) : rand(0.22, 0.75),
        phase: rand(0, Math.PI * 2),
      });
    }
    this.flockDefs = [];
    for (let f = 0; f < flocks; f++) {
      this.flockDefs.push({
        t: rand(0, 1),
        speed: rand(0.0016, 0.0034),
        side: rand(-1, 1),
        alt: rand(-1200, 1400),
        radius: rand(2400, 6800),
      });
    }

    // elders — truly enormous silhouettes
    this.elders = [];
    for (let i = 0; i < 4; i++) {
      const eGeo = buildSkyRayGeometry(true);
      addConstAttr(eGeo, 'aPhase', rand(0, Math.PI * 2));
      addConstAttr(eGeo, 'aSpeed', rand(0.55, 0.8));
      addConstAttr(eGeo, 'aGlow', 0.16);
      const mesh = new THREE.Mesh(eGeo, material);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      this.elders.push({
        mesh,
        t: rand(0, 1),
        speed: rand(0.0011, 0.0021),
        alt: rand(-900, 1900),
        side: rand(-1, 1) * rand(1800, 4200),
        scale: rand(3.4, 6.2),
        phase: rand(0, Math.PI * 2),
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(20, 0, 0),
      });
    }
  }

  update(dt, env) {
    const route = env.route;
    const motionTime = env.time * (env.motionScale ?? 1);
    const motionScale = env.motionScale ?? 1;
    for (let i = 0; i < this.count; i++) {
      const d = this.data[i];
      const f = this.flockDefs[d.flock];
      f.t = (f.t + f.speed * dt * 22) % 1;
      route.getPointAt(f.t, _v1);
      route.getTangentAt(f.t, _v2);
      const right = _v3.crossVectors(_v2, UP).normalize();
      _v1.addScaledVector(right, f.side * f.radius + d.off.x);
      _v1.addScaledVector(UP, f.alt + d.off.y + Math.sin(motionTime * 0.25 + d.phase) * 60 * motionScale);
      _v1.addScaledVector(_v2, d.off.z);
      _v4.copy(_v2).multiplyScalar(24);
      composeCreatureMatrix(_v1, _v4, Math.sin(d.phase + motionTime * 0.15) * 0.12 * motionScale, d.scale, _m1);
      this.mesh.setMatrixAt(i, _m1);
    }
    this.mesh.instanceMatrix.needsUpdate = true;

    for (const e of this.elders) {
      e.t = (e.t + e.speed * dt * 20) % 1;
      route.getPointAt(e.t, _v1);
      route.getTangentAt(e.t, _v2);
      const right = _v3.crossVectors(_v2, UP).normalize();
      _v1.addScaledVector(right, e.side);
      _v1.addScaledVector(UP, e.alt + Math.sin(motionTime * 0.12 + e.phase) * 140 * motionScale);
      e.vel.copy(_v2).multiplyScalar(19);
      composeCreatureMatrix(_v1, e.vel, Math.sin(e.phase + motionTime * 0.08) * 0.1 * motionScale, e.scale, _m1);
      e.mesh.matrix.copy(_m1);
    }
  }
}
