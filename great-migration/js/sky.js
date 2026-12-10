// THE GREAT MIGRATION — sky dome: gradient, sun, moon, stars, aurora
import * as THREE from 'three';

const vertexShader = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */`
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform float uNight;
uniform float uTime;
uniform float uFlash;
varying vec3 vDir;

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  float horizonBlend = pow(clamp(h * 1.4 + 0.14, 0.0, 1.0), 0.62);
  vec3 col = mix(uHorizon, uZenith, horizonBlend);

  // --- sun ---
  float sd = max(dot(d, uSunDir), 0.0);
  float sunVis = 1.0 - uNight * 0.96;
  col += uSunColor * (pow(sd, 1400.0) * 1.5 + pow(sd, 42.0) * 0.42 + pow(sd, 5.0) * 0.17) * sunVis;

  // --- moon ---
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.74, 0.82, 1.0) * (pow(md, 2800.0) * 1.3 + pow(md, 110.0) * 0.32 + pow(md, 8.0) * 0.08) * uNight;

  // --- stars ---
  vec3 sp = floor(d * 230.0);
  float s = hash13(sp);
  float star = smoothstep(0.9968, 1.0, s);
  float tw = 0.55 + 0.45 * sin(uTime * (0.55 + s * 2.4) + s * 63.0);
  col += vec3(0.86, 0.9, 1.0) * star * tw * uNight * 1.9 * smoothstep(-0.02, 0.16, h);

  // --- aurora veil (restrained, structured) ---
  float band = sin(d.x * 5.4 + uTime * 0.05 + sin(d.z * 4.4 + uTime * 0.022) * 1.9);
  float aur = smoothstep(0.12, 0.55, h) * smoothstep(0.95, 0.3, h) * (0.5 + 0.5 * band);
  col += vec3(0.12, 0.46, 0.36) * pow(aur, 2.6) * 0.22 * uNight;

  // --- lightning flash ---
  col += vec3(0.60, 0.68, 1.0) * uFlash;

  // dither to hide gradient banding
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * (2.2 / 255.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class Sky {
  constructor() {
    this.uniforms = {
      uZenith: { value: new THREE.Color(0x24306b) },
      uHorizon: { value: new THREE.Color(0xffa36b) },
      uSunColor: { value: new THREE.Color(0xffd9a0) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.25, 0.88).normalize() },
      uMoonDir: { value: new THREE.Vector3(-0.4, 0.55, -0.72).normalize() },
      uNight: { value: 0 },
      uTime: { value: 0 },
      uFlash: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
    this.mesh.scale.setScalar(18000);
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
    this.mesh.name = 'sky';
  }

  update(env, camera) {
    this.mesh.position.copy(camera.position);
    const u = this.uniforms;
    u.uTime.value = env.time * (env.motionScale ?? 1);
    u.uNight.value = env.night;
    u.uFlash.value = env.flash;
    u.uSunDir.value.copy(env.sunDir);
    u.uMoonDir.value.copy(env.moonDir);
    u.uSunColor.value.copy(env.sunColor);
    u.uHorizon.value.copy(env.horizonColor);
    u.uZenith.value.copy(env.zenithColor);
  }
}
