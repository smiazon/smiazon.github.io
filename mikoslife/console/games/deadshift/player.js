// DEAD SHIFT — first-person controller: movement, slide, look (mouse + stick with aim assist), health, last stand.
import * as THREE from 'three';

const D2R = Math.PI / 180;

export class Player {
  constructor(game) {
    this.game = game;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.lookDelta = new THREE.Vector2();
    this.reset();
  }
  reset() {
    this.onGround = true; this.crouching = false; this.sprinting = false; this.sliding = 0;
    this.eye = 1.62; this.stamina = 1; this.sprintLock = 0;
    this.hp = 100; this.maxHp = 100; this.lastHit = -10; this.perks = new Set();
    this.downed = false; this.bleedT = 0; this.reviveT = 0; this.dead = false;
    this.grenades = 2; this.shakeAmt = 0; this.landKick = 0; this.stepPhase = 0; this.lastStep = 0;
    this.held = null; this.sink = 0; this.dose = 0; this.slow = 1; this.belt = null; this.recoilApplied = 0; this.recoilRecover = 0; this.speed2d = 0; this.padLookVel = new THREE.Vector2();
    this.vel.set(0, 0, 0);
    this.secondWindUses = 0;
  }
  spawn(x, z, yaw = Math.PI, y = 0) { this.pos.set(x, y, z); this.safe = { x, y, z }; this.lift = 0; this.yaw = yaw; this.pitch = 0; }

  shake(a) { this.shakeAmt = Math.min(0.6, this.shakeAmt + a); }
  stopSprint() { this.sprinting = false; this.sprintLock = 0.2; }
  lunge() {
    const z = this.game.nearestZombieAhead(3.2, 0.6);
    if (z) { const f = this.forward2d(); this.vel.x += f.x * 7; this.vel.z += f.z * 7; }
  }
  /** a slide (with the tea or the boots) takes their feet out */
  slideHits() {
    const g = this.game; if (!(this.perks.has('stride') || g.keep === 'boots')) return;
    for (const z of g.zombies.list) if (!z.dead && z.kind !== 'boss' && z.kind !== 'bruiser' && z.state === 'move' && !z.crawler && Math.hypot(z.x - this.pos.x, z.z - this.pos.z) < 1.35 && Math.abs(z.y - this.pos.y) < 1.2) { z.state = 'down'; z.st = 0; g.audio.thud({ x: z.x, y: z.y + 0.4, z: z.z }); g.damageZombie(z, 60, 'limb', { knife: false, dir: this.forward2d() }); }
  }
  forward2d() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }

  shove(x, z) { this.vel.x += x; this.vel.z += z; this.vel.y = 3; this.onGround = false; this.sprintLock = 0.6; this.sliding = 0; }
  hurt(d, src, soft = false) {
    if (this.downed || this.dead || this.held || this.game.godMode || this.game.over) return;
    if (this.game.night) d *= 1.2;
    this.hp -= d; this.lastHit = this.game.time;
    this.game.audio.hurt(soft); this.shake(soft ? 0.12 : 0.25);
    if (!soft) { this.flinchPitch = (Math.random() - 0.3) * 0.05; this.flinchRoll = (Math.random() - 0.5) * 0.12; } this.game.input.rumble(0.9, 0.6, 180);
    if (src) this.game.hud.damageFrom(Math.atan2(src.x - this.pos.x, src.z - this.pos.z) - Math.atan2(-Math.sin(this.yaw), -Math.cos(this.yaw)));
    if (this.hp <= 0) { this.hp = 0; this.game.playerDown(); }
  }

  update(dt, inp, settings) {
    const g = this.game, L = g.level, ws = g.weapons;
    const enabled = g.inputEnabled;
    // ---------------- look
    const [mdx, mdy] = enabled ? inp.takeMouse() : (inp.takeMouse(), [0, 0]);
    const fovScale = g.camera.fov / g.baseFov;
    const sens = settings.sens * 0.0022 * fovScale;
    let dyaw = -mdx * sens, dpitch = -mdy * sens * (settings.invert ? -1 : 1);
    if (enabled && (inp.lookX || inp.lookY)) {
      const assist = g.aimAssistFactor(); // 1 = none, <1 = slowdown near targets
      const rate = settings.padSens * 3.4 * fovScale * assist;
      // acceleration ramp at full deflection
      const mag = Math.hypot(inp.lookX, inp.lookY);
      this.padLookVel.x += ((mag > 0.95 ? 1.35 : 1) - this.padLookVel.x) * Math.min(1, dt * 3);
      dyaw += -inp.lookX * rate * this.padLookVel.x * dt;
      dpitch += -inp.lookY * rate * 0.7 * dt * (settings.invert ? -1 : 1);
    } else this.padLookVel.x = 1;
    if (enabled && inp.padUsed) { const [ay, ap] = g.aimAssistPull(dt); dyaw += ay; dpitch += ap; }
    this.yaw += dyaw; this.pitch += dpitch;
    this.lookDelta.set(dyaw / Math.max(dt, 1e-3) * 0.02, dpitch / Math.max(dt, 1e-3) * 0.02);
    // recoil
    const rp = ws.recoilP, ry = ws.recoilY;
    const k = Math.min(1, dt * 22);
    this.pitch += rp * k * D2R; this.yaw += ry * k * D2R;
    this.recoilRecover += rp * k * 0.55;
    ws.recoilP -= rp * k; ws.recoilY -= ry * k;
    const rec = this.recoilRecover * Math.min(1, dt * 5);
    if (!inp.held('fire')) { this.pitch -= rec * D2R; this.recoilRecover -= rec; } else this.recoilRecover *= 0.995;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.45, 1.45);

    // ---------------- move
    let mx = enabled ? inp.moveX : 0, my = enabled ? inp.moveY : 0;
    if (this.downed) { mx *= 0.25; my *= 0.25; }
    if (enabled && inp.padUsed && inp.pressed('sprint')) this.padSprint = true;
    if (enabled && inp.pressed('sprint')) inp.aim = false;
    const canSprint = enabled && !this.downed && my > 0.5 && this.stamina > 0.05 && this.sprintLock <= 0 && ws.adsT < 0.3 && ws.state !== 'drink';
    if (!canSprint) this.padSprint = false;
    this.sprinting = canSprint && (inp.held('sprint') || !!this.padSprint);
    this.sprintLock -= dt;
    const tea = this.perks.has('stride');
    this.stamina = THREE.MathUtils.clamp(this.stamina + (this.sprinting ? (tea ? 0 : -dt / 5) : dt / 3), 0, 1);
    if (this.sprinting && this.stamina <= 0.02) { this.sprintLock = 1.4; this.padSprint = false; }
    // crouch / slide
    if (enabled && inp.pressed('crouch') && !this.downed) {
      if (this.sprinting && this.onGround) { this.sliding = 0.65; const f = this.forward2d(); this.vel.x = f.x * 9.5; this.vel.z = f.z * 9.5; this.sprinting = false; this.crouching = true; g.audio.land(); }
      else this.crouching = !this.crouching;
    }
    if (this.sprinting) this.crouching = false;
    if (enabled && inp.pressed('jump') && !this.downed) {
      if (this.crouching && !this.sliding) this.crouching = false;
      else if (this.onGround) { this.vel.y = 4.9; this.onGround = false; this.crouching = false; this.sliding = 0; }
    }
    const def = ws.def;
    let speed = this.sprinting ? (tea ? 7.7 : 6.9) : 4.7;
    if (this.crouching) speed = 2.5;
    speed *= THREE.MathUtils.lerp(1, 0.55, ws.adsT) * (def ? def.move : 1);
    if (this.inAcid) speed *= 0.62; speed *= this.slow;
    if (this.downed) speed = 3.2;
    const fwd = this.forward2d(), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = new THREE.Vector3().addScaledVector(fwd, my).addScaledVector(right, mx);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(speed);
    if (this.sliding > 0) {
      this.sliding -= dt; this.slideHits();
      const drag = Math.max(0, 1 - dt * 2.2); this.vel.x *= drag; this.vel.z *= drag;
      this.vel.x += wish.x * dt * 2; this.vel.z += wish.z * dt * 2;
    } else {
      const accel = this.onGround ? 14 : 2.5;
      this.vel.x += (wish.x - this.vel.x) * Math.min(1, dt * accel);
      this.vel.z += (wish.z - this.vel.z) * Math.min(1, dt * accel);
    }
    this.vel.y -= 15 * dt;
    const wasY = this.pos.y; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; if (this.belt) { this.pos.x += this.belt.x * dt; this.pos.z += this.belt.z * dt; } this.pos.y += this.vel.y * dt;
    if (!(Math.abs(this.pos.x + this.pos.y + this.pos.z + this.vel.x + this.vel.z) < 1e6)) { this.lostPos = (this.lostPos || 0) + 1; this.pos.set(this.safe.x, this.safe.y, this.safe.z); this.vel.set(0, 0, 0); if (!(Math.abs(this.yaw) < 1e6)) this.yaw = 0; if (!(Math.abs(this.pitch) < 9)) this.pitch = 0; } // never let one bad number end a night
    const before = this.pos.clone();
    if (this.vel.y > 0) { const top = L.headAt(this.pos.x, this.pos.z, wasY) - 1.78; if (this.pos.y > top) { this.pos.y = Math.max(wasY, top); this.vel.y = 0; } }
    L.push(this.pos, 0.36, Math.max(wasY, this.pos.y), 'player', this.onGround ? 0.6 : 0.38);
    if (before.distanceToSquared(this.pos) > 1e-8 && this.sliding > 0) this.sliding = Math.min(this.sliding, 0.1);
    // the ground: up small steps, down slopes without hopping, off edges into the air
    const gy = L.groundAt(this.pos.x, this.pos.z, Math.max(wasY, this.pos.y), this.onGround ? 0.6 : 0.38);
    if (this.pos.y <= gy || (this.onGround && this.vel.y <= 0 && this.pos.y - gy < 0.5)) { if (!this.onGround && this.vel.y < -3) { this.landKick = Math.min(2.2, -this.vel.y / 5); g.audio.land(); if (this.vel.y < -11) this.shake(0.25); } this.lift = Math.max(-0.7, Math.min(0.7, (this.lift || 0) + wasY - gy)) * (Math.abs(wasY - gy) < 0.7 ? 1 : 0); this.pos.y = gy; this.vel.y = 0; this.onGround = true; }
    else this.onGround = false;
    if (this.pos.y < -30) { this.pos.set(this.safe.x, this.safe.y, this.safe.z); this.vel.set(0, 0, 0); } else if (this.onGround && g.time - (this.safeT || 0) > 2) { this.safeT = g.time; this.safe = { x: this.pos.x, y: this.pos.y, z: this.pos.z }; }
    if (this.held) { this.pos.copy(this.held); this.vel.set(0, 0, 0); this.onGround = true; this.lift = 0; } // somebody has you by the collar
    this.lift *= Math.max(0, 1 - dt * 11);
    this.speed2d = Math.hypot(this.vel.x, this.vel.z);
    // eye height
    const targetEye = this.downed ? 0.5 : this.sliding > 0 ? 0.85 : this.crouching ? 1.05 : 1.62;
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 12);
    // footsteps
    if (this.onGround && this.speed2d > 1) {
      this.stepPhase += dt * this.speed2d * (this.sprinting ? 1.55 : 1.75);
      const step = Math.floor(this.stepPhase / Math.PI);
      if (step !== this.lastStep) { this.lastStep = step; if (this.sliding <= 0) g.audio.footstep(this.sprinting, L.stepSound?.(this.pos) || L.zoneOfPos(this.pos.x, this.pos.z, this.pos.y)); }
    }
    this.landKick = Math.max(0, this.landKick - dt * 4);
    // health regen
    if (!this.downed && g.time - this.lastHit > 2.4 && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + dt * 140);

    // ---------------- camera
    const cam = g.camera;
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.8);
    const s = this.shakeAmt * this.shakeAmt * (g.calm ? 0.3 : 1);
    this.flinchPitch = (this.flinchPitch || 0) * Math.max(0, 1 - dt * 7); this.flinchRoll = (this.flinchRoll || 0) * Math.max(0, 1 - dt * 6);
    // lean into a strafe
    this.lean = (this.lean || 0) + (-mx * 0.012 * Math.min(1, this.speed2d / 4) * (1 - ws.adsT) - (this.lean || 0)) * Math.min(1, dt * 8);
    const bob = this.onGround ? Math.sin(this.stepPhase * 2) * 0.025 * Math.min(1, this.speed2d / 5) * (1 - ws.adsT * 0.8) : 0;
    cam.position.set(this.pos.x, this.pos.y + (this.lift || 0) - this.sink + this.eye + bob - this.landKick * 0.08, this.pos.z);
    cam.rotation.set(this.pitch + this.flinchPitch + (Math.random() - 0.5) * s * 0.1, this.yaw + (Math.random() - 0.5) * s * 0.1, (this.sliding > 0 ? 0.06 : 0) + this.lean + this.flinchRoll + Math.sin(this.stepPhase) * 0.004 * Math.min(1, this.speed2d / 5) + (this.downed ? 0.25 : 0), 'YXZ');
  }
}
