// THE GREAT MIGRATION — the player: free flight alongside the herd, calls & gestures
import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from './util.js';
import { applyKeyboardAxis, isGuideActive } from './input.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _qFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); // camera looks along creature +X nose
const _e1 = new THREE.Euler(0, 0, 0, 'YZX');

export class Player {
  constructor(camera, scene, geometry, material) {
    this.camera = camera;
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.bank = 0;
    this.speed = 42;
    this.targetSpeed = 42;
    this.boost = 0;
    this.keys = Object.create(null);
    this.pointerLocked = false;
    this.touchPointerId = null;
    this.touchLast = { x: 0, y: 0 };
    this.motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)') || null;
    this.reducedMotion = !!this.motionPreference?.matches;
    this.motionPreference?.addEventListener?.('change', (e) => { this.reducedMotion = e.matches; });
    this.guideHeld = false;
    this.callCooldown = 0;
    this.sootheCooldown = 0;
    this.lastCall = -10;
    this.inputEnabled = true;
    this.guideSources = new Set();

    this.camera.position.set(0, 0, -80);

    this._bind();
  }

  setGuideHeld(source, held) {
    if (held) this.guideSources.add(source);
    else this.guideSources.delete(source);
    this.guideHeld = isGuideActive(this.keys, this.guideSources);
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow') && document.body.classList.contains('playing')) e.preventDefault();
      if (e.repeat) return;
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = Object.create(null);
      this.guideSources.clear();
      this.guideHeld = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || !this.inputEnabled) return;
      this._steerBy(e.movementX, e.movementY, 0.0021);
    });
    const canvas = document.getElementById('viewport');
    document.addEventListener('pointerdown', (e) => {
      if (e.target !== canvas || e.pointerType !== 'touch' || this.pointerLocked || !this.inputEnabled) return;
      this.touchPointerId = e.pointerId;
      this.touchLast.x = e.clientX; this.touchLast.y = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.touchPointerId || !this.inputEnabled) return;
      const dx = e.clientX - this.touchLast.x, dy = e.clientY - this.touchLast.y;
      this.touchLast.x = e.clientX; this.touchLast.y = e.clientY;
      this._steerBy(dx, dy, 0.0034);
    });
    const releaseTouch = (e) => { if (e.pointerId === this.touchPointerId) this.touchPointerId = null; };
    document.addEventListener('pointerup', releaseTouch);
    document.addEventListener('pointercancel', releaseTouch);
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement != null;
      document.body.classList.toggle('locked', this.pointerLocked);
    });
    document.addEventListener('mousedown', (e) => {
      if (!this.inputEnabled) return;
      if (e.button === 0 && this.pointerLocked) this.onCall?.('call');
      if (e.button === 2) this.setGuideHeld('mouse', true);
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.setGuideHeld('mouse', false);
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _steerBy(dx, dy, sensitivity) {
    this.yaw -= dx * sensitivity;
    this.pitch = clamp(this.pitch - dy * sensitivity, -1.25, 1.25);
  }

  requestLock() {
    const el = document.getElementById('viewport');
    try {
      const p = el?.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) { /* headless / denied */ }
  }

  reset(pos, yaw = 0) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0.035;
    this.speed = this.targetSpeed = 42;
  }

  update(dt, env, herdCenter) {
    if (this.inputEnabled) {
      // throttle
      if (this.keys['KeyW']) this.targetSpeed += 62 * dt;
      if (this.keys['KeyS']) this.targetSpeed -= 72 * dt;
      this.targetSpeed = clamp(this.targetSpeed, 16, 135);
      // Keyboard steering complements mouse/touch without changing their feel.
      this.yaw = applyKeyboardAxis(this.yaw, this.keys, 'ArrowLeft', 'ArrowRight', 0.95, dt, -Infinity, Infinity);
      this.pitch = applyKeyboardAxis(this.pitch, this.keys, 'ArrowUp', 'ArrowDown', 0.72, dt, -1.25, 1.25);
      this.guideHeld = isGuideActive(this.keys, this.guideSources);
      const boosting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
      this.boost = damp(this.boost, boosting ? 1 : 0, 5, dt);
      const effSpeed = this.targetSpeed * (1 + this.boost * 0.55);

      // call & soothe
      if (this.keys['KeyC'] || this.keys['KeyF']) this.onCall?.('call');
      if (this.keys['KeyE']) this.onCall?.('soothe');
      if (this.keys['KeyH']) { this.onCall?.('rejoin'); this.keys['KeyH'] = false; }
    }

    this.callCooldown = Math.max(0, this.callCooldown - dt);
    this.sootheCooldown = Math.max(0, this.sootheCooldown - dt);

    // orientation: yaw about world-up, pitch about lateral axis (nose up = +pitch)
    _e1.set(0, this.yaw, this.pitch, 'YZX');
    this.quat = this.quat || new THREE.Quaternion();
    this.quat.setFromEuler(_e1);

    // forward motion
    const fwd = _v1.set(1, 0, 0).applyQuaternion(this.quat);
    const up = _v2.set(0, 1, 0).applyQuaternion(this.quat);
    this.speed = damp(this.speed, this.targetSpeed, 2.2, dt);
    const effSpeed = this.speed * (1 + this.boost * 0.55);

    this.vel.copy(fwd).multiplyScalar(effSpeed);
    // gentle lift/drop
    if (this.inputEnabled && this.keys['Space']) this.vel.y += 42;
    if (this.inputEnabled && (this.keys['ControlLeft'] || this.keys['KeyQ'])) this.vel.y -= 42;
    // side-slip
    const right = _v2.crossVectors(fwd, up).normalize();
    if (this.inputEnabled && this.keys['KeyA']) this.vel.addScaledVector(right, -34);
    if (this.inputEnabled && this.keys['KeyD']) this.vel.addScaledVector(right, 34);

    this.pos.addScaledVector(this.vel, dt);

    // soft world bounds — a gentle push, never a wall
    const margin = 2400;
    if (this.pos.y < 60) this.pos.y = lerp(this.pos.y, 60 + margin * 0.05, 1 - Math.exp(-dt * 1.2));
    if (this.pos.y > 3400) this.pos.y = lerp(this.pos.y, 3400, 1 - Math.exp(-dt * 1.2));
    if (env.route) {
      // keep near the route corridor
      _v1.copy(env.herdAnchor);
      const away = _v2.copy(this.pos).sub(_v1);
      const d = away.length();
      const maxDist = 3600;
      if (d > maxDist) {
        away.normalize();
        this.pos.lerp(_v1.clone().addScaledVector(away, maxDist), 1 - Math.exp(-dt * 0.9));
      }
    }

    // weather buffets the player slightly
    if (!this.reducedMotion && env.weather > 0.02) {
      this.pos.x += Math.sin(env.time * 1.8) * 7 * env.weather * dt * 8;
      this.pos.y += Math.sin(env.time * 2.3 + 1.2) * 5 * env.weather * dt * 8;
    }

    // mesh pose
    this.mesh.position.copy(this.pos);
    this.mesh.quaternion.copy(this.quat);
    // bank roll from turning
    const bankT = clamp((this.keys['KeyA'] ? 0.45 : 0) - (this.keys['KeyD'] ? 0.45 : 0), -0.5, 0.5);
    this.bank = damp(this.bank, bankT, 4, dt);
    this.mesh.rotateX(this.bank);

    // ---- camera: smooth follow behind the creature ----
    const camOffset = _v1.set(-118, 30, 0).applyQuaternion(this.quat);
    const desired = _v2.copy(this.pos).add(camOffset);
    // shake in weather
    if (!this.reducedMotion && env.weather > 0.02) {
      const sh = env.weather * (1.2 + this.boost * 1.6);
      desired.x += Math.sin(env.time * 13.1) * sh * 2.2;
      desired.y += Math.sin(env.time * 17.3) * sh * 2.2;
      desired.z += Math.cos(env.time * 11.7) * sh * 2.2;
    }
    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 5.2));

    // camera looks along the creature's nose (+X), composed with the yaw/pitch rig
    _q1.copy(this.quat).multiply(_qFix);
    this.camera.quaternion.slerp(_q1, 1 - Math.exp(-dt * 6.5));

    // FOV responds to speed
    const targetFov = this.reducedMotion ? 62 : 62 + this.boost * 12 + (this.speed / 135) * 8;
    this.camera.fov = damp(this.camera.fov, targetFov, 3, dt);
    this.camera.updateProjectionMatrix();
  }

  get forward() {
    return _v1.set(1, 0, 0).applyQuaternion(this.quat).normalize();
  }
}
