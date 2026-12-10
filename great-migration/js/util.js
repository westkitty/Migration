// THE GREAT MIGRATION — shared utilities
import * as THREE from 'three';

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const gauss = (x, mu, sigma) => Math.exp(-((x - mu) * (x - mu)) / (2 * sigma * sigma));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

// ---------------------------------------------------------------------------
// Hash-based 3D value noise (deterministic, allocation free)
// ---------------------------------------------------------------------------
function hash3i(x, y, z) {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263 + (z | 0) * 2147483647;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  return ((n & 0x7fffffff) / 0x7fffffff);
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = fade(xf), v = fade(yf), w = fade(zf);
  const n000 = hash3i(xi, yi, zi), n100 = hash3i(xi + 1, yi, zi);
  const n010 = hash3i(xi, yi + 1, zi), n110 = hash3i(xi + 1, yi + 1, zi);
  const n001 = hash3i(xi, yi, zi + 1), n101 = hash3i(xi + 1, yi, zi + 1);
  const n011 = hash3i(xi, yi + 1, zi + 1), n111 = hash3i(xi + 1, yi + 1, zi + 1);
  return lerp(
    lerp(lerp(n000, n100, u), lerp(n010, n110, u), v),
    lerp(lerp(n001, n101, u), lerp(n011, n111, u), v),
    w
  );
}
export function fbm3(x, y, z, octaves = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise3(x * f, y * f, z * f);
    f *= 2.03; amp *= 0.5;
  }
  return v;
}

// ---------------------------------------------------------------------------
// Canvas textures (no external assets)
// ---------------------------------------------------------------------------
export function radialTexture(size = 128, stops = null) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const st = stops || [
    [0.0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(255,255,255,0.62)'],
    [0.55, 'rgba(255,255,255,0.22)'],
    [1.0, 'rgba(255,255,255,0)'],
  ];
  for (const [o, col] of st) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function softDotTexture(size = 64) {
  return radialTexture(size, [
    [0, 'rgba(255,255,255,0.9)'],
    [0.5, 'rgba(255,255,255,0.28)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
}

// ---------------------------------------------------------------------------
// Minimal geometry merge (non-indexed concat of shared attribute names)
// ---------------------------------------------------------------------------
export function mergeGeometries(geoms) {
  const prepared = geoms.map((g) => (g.index ? g.toNonIndexed() : g));
  const attrNames = Object.keys(prepared[0].attributes);
  const merged = new THREE.BufferGeometry();
  for (const name of attrNames) {
    const itemSize = prepared[0].attributes[name].itemSize;
    let total = 0;
    for (const g of prepared) total += g.attributes[name].count;
    const ArrayType = prepared[0].attributes[name].array.constructor;
    const arr = new ArrayType(total * itemSize);
    let offset = 0;
    for (const g of prepared) {
      arr.set(g.attributes[name].array, offset);
      offset += g.attributes[name].array.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
  }
  return merged;
}

export function setVertexAttr(geom, name, itemSize, fn) {
  const pos = geom.attributes.position;
  const arr = new Float32Array(pos.count * itemSize);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = fn(v, i);
    if (itemSize === 1) arr[i] = r;
    else for (let k = 0; k < itemSize; k++) arr[i * itemSize + k] = r[k];
  }
  geom.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
}

// ---------------------------------------------------------------------------
// GLSL snippets shared by custom shaders
// ---------------------------------------------------------------------------
export const GLSL_NOISE = /* glsl */`
float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash21(i), b = hash21(i+vec2(1,0)), c = hash21(i+vec2(0,1)), d = hash21(i+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = p*2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return v;
}
`;

// piecewise-linear gradient sampler: stops = [[t, THREE.Color], ...]
export function sampleGradient(stops, t, out) {
  if (t <= stops[0][0]) return out.copy(stops[0][1]);
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const f = (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return out.copy(stops[i - 1][1]).lerp(stops[i][1], smoothstep(0, 1, f));
    }
  }
  return out.copy(stops[stops.length - 1][1]);
}
