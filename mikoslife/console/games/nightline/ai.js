// NIGHTLINE: rival AI. Free-route pathing on the road graph, pure pursuit, and a driving style per rival:
//   draft  tucks into the slipstream of whoever is ahead, then pulls out
//   block  when ahead, covers the side you are attacking; when level, leans on you
//   burn   spends nitro the moment it has any
//   wild   brakes late, runs wide out of corners
//   dark   enormous on the straights, careful in corners
//   mirror answers your nitro with its own and keeps a reserve for the end
export class AIDriver {
  constructor(car, rival, graph) {
    this.car = car; this.rival = rival; this.graph = graph;
    this.prev = -1; this.next = -1; this.stuckT = 0; this.revT = 0; this.lastSteer = 0; this.totalStuck = 0;
    this.nitroWant = 0; this.dodge = 0; this.handT = 0; this.rerouteT = 0;
    this.field = null; this.finished = false;
    this.skillJit = 0.97 + Math.random() * 0.06; this.wetK = 1; this.wideT = 0; this.style = rival.style || '';
  }
  startAt(nodeId, prevPos) { this.next = nodeId; this.prev = -1; this.prevPos = prevPos; }
  _bestNext(from, avoid) {
    const f = this.field; let best = -1, bv = 1e12;
    for (const e of this.graph.adj[from]) {
      if (e.to === avoid && this.graph.adj[from].length > 1) continue;
      const v = e.d + f[e.to];
      if (v < bv) { bv = v; best = e.to; }
    }
    return best;
  }
  /** ctx: { player, traffic, gapToPlayer (m, + = AI ahead), dt, world } */
  update(dt, ctx) {
    const car = this.car, inp = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, analog: true };
    if (!this.field || this.next < 0) return inp;
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), rx = -fz, rz = fx;
    const N = this.graph.nodes;
    let nd = N[this.next];
    // advance along graph when reaching node
    const toN = Math.hypot(nd.x - car.pos.x, nd.z - car.pos.z);
    const pp = this.prev >= 0 ? N[this.prev] : this.prevPos;
    const segx = nd.x - pp.x, segz = nd.z - pp.z, segL = Math.hypot(segx, segz) || 1;
    const passed = ((car.pos.x - nd.x) * segx + (car.pos.z - nd.z) * segz) / segL > -2;
    if (toN < (nd.bend ? 5 : 11) || (passed && toN < 30)) {
      const nn = this._bestNext(this.next, this.prev);
      if (nn >= 0) { this.prev = this.next; this.next = nn; nd = N[nn]; }
    }
    let P = this.prev >= 0 ? N[this.prev] : this.prevPos;
    // off the planned segment (flew past a junction, got knocked into an alley...) -> re-route from the nearest road
    {
      const sx = nd.x - P.x, sz = nd.z - P.z, L2 = sx * sx + sz * sz || 1;
      const t = Math.max(0, Math.min(1, ((car.pos.x - P.x) * sx + (car.pos.z - P.z) * sz) / L2));
      const off = Math.hypot(P.x + sx * t - car.pos.x, P.z + sz * t - car.pos.z);
      this.rerouteT -= dt;
      if (off > 20 && car.grounded && this.rerouteT <= 0) {
        this.rerouteT = 1.0;
        const q = this.graph.nearestOnRoad(car.pos.x, car.pos.z, car.pos.y);
        const A = N[q.a], Bn = N[q.b];
        const ca = Math.hypot(A.x - car.pos.x, A.z - car.pos.z) + this.field[q.a];
        const cb = Math.hypot(Bn.x - car.pos.x, Bn.z - car.pos.z) + this.field[q.b];
        if (ca < cb) { this.next = q.a; this.prev = q.b; } else { this.next = q.b; this.prev = q.a; }
        nd = N[this.next]; P = N[this.prev];
      }
    }
    const nn = this._bestNext(this.next, this.prev);
    const NN = nn >= 0 ? N[nn] : nd;
    // segment directions
    let s1x = nd.x - P.x, s1z = nd.z - P.z; const l1 = Math.hypot(s1x, s1z) || 1; s1x /= l1; s1z /= l1;
    let s2x = NN.x - nd.x, s2z = NN.z - nd.z; const l2 = Math.hypot(s2x, s2z) || 1; s2x /= l2; s2z /= l2;
    const theta = Math.acos(Math.max(-1, Math.min(1, s1x * s2x + s1z * s2z)));
    // lateral offset (racing line + dodge)
    const E = this.prev >= 0 ? this.graph.edge(this.prev, this.next) : null, room = E ? Math.max(1.2, E.hw - 2) : 7, off0 = this.rival.line * 0.6 + this.dodge + (this.cover || 0) + (this.wideT > 0 ? this.wideSide * 3.2 : 0), off = Math.max(-room, Math.min(room, off0));
    // projection onto segment 1
    const t1 = Math.max(0, Math.min(l1, (car.pos.x - P.x) * s1x + (car.pos.z - P.z) * s1z));
    const spd = car.speed;
    let look = 10 + spd * 0.5;
    // the next few junctions and bends, as far as the brakes need to know
    const V = this._v || (this._v = []); V.length = 0; { let a = this.prev, b = this.next, px = s1x, pz = s1z, pl = l1, d = l1 - t1; const reach = 40 + spd * spd / 34; for (let k = 0; k < 14 && d < reach; k++) { const c = this._bestNext(b, a); if (c < 0) break; const A = N[b], C = N[c], l = Math.hypot(C.x - A.x, C.z - A.z) || 1, ux = (C.x - A.x) / l, uz = (C.z - A.z) / l; V.push({ d, x: A.x, z: A.z, ux, uz, l, th: Math.acos(Math.max(-1, Math.min(1, px * ux + pz * uz))), pl }); d += l; a = b; b = c; px = ux; pz = uz; pl = l; } }
    let tx, tz;
    const remain1 = l1 - t1;
    if (look < remain1 || !V.length) { tx = P.x + s1x * (t1 + look); tz = P.z + s1z * (t1 + look); tx += -s1z * off; tz += s1x * off; }
    else { let k = 0; while (k < V.length - 1 && V[k + 1].d < look && V[k].th < 0.7) k++; const q = V[k], m = Math.min(q.l, look - q.d); tx = q.x + q.ux * m - q.uz * off; tz = q.z + q.uz * m + q.ux * off; }
    // aggression: lean into the player
    const pl = ctx.player;
    this.cover = (this.cover || 0) * (1 - Math.min(1, dt * 1.5));
    if (pl && (this.style === 'block' || this.style === 'mirror')) {
      const ox = pl.pos.x - car.pos.x, oz = pl.pos.z - car.pos.z, back = -(ox * s1x + oz * s1z), side = ox * -s1z + oz * s1x;
      if (back > 5 && back < 26 && Math.abs(side) < 7) this.cover = Math.max(-5, Math.min(5, side * (this.style === 'block' ? 1 : 0.6)));
    }
    if (this.style === 'draft' && ctx.cars) for (const o of ctx.cars) {
      if (o === car) continue; const ox = o.pos.x - car.pos.x, oz = o.pos.z - car.pos.z, d = Math.hypot(ox, oz), al = ox * fx + oz * fz;
      if (d > 6 && d < 34 && al / d > 0.93 && o.speed > 18) { const side = ox * -s1z + oz * s1x; this.cover = d > 10 ? side - this.rival.line * 0.6 : (side > 0 ? -3.4 : 3.4); car.draft = Math.min(1, car.draft + dt * 2); break; }
    }
    if (pl && this.rival.aggro > 0.5) {
      const dx = pl.pos.x - car.pos.x, dz = pl.pos.z - car.pos.z, d = Math.hypot(dx, dz);
      if (d < 14 && d > 2) { tx += dx * 0.35 * this.rival.aggro; tz += dz * 0.35 * this.rival.aggro; }
    }
    const dx = tx - car.pos.x, dz = tz - car.pos.z;
    const lx = dx * rx + dz * rz, lz = dx * fx + dz * fz;
    const ang = Math.atan2(lx, lz);
    inp.steer = Math.max(-1, Math.min(1, ang * 2.4));

    // dodge traffic ahead
    this.dodge *= 1 - Math.min(1, dt * 0.8);
    if (ctx.traffic) for (const c of ctx.traffic.cars) {
      const ox = c.pos.x - car.pos.x, oz = c.pos.z - car.pos.z;
      const ahead = ox * fx + oz * fz, side = ox * rx + oz * rz;
      if (ahead > 3 && ahead < 18 + spd * 0.6 && Math.abs(side) < 2.6) { this.dodge = side > 0 ? -4 : 4; break; }
    }

    // speed plan
    const skill = (this.skill ?? this.rival.skill) * this.skillJit;
    const k0 = (0.72 + skill * 0.4) * this.wetK * (this.style === 'dark' ? 0.93 : this.style === 'wild' ? 1.08 : 1) * Math.sqrt(Math.max(0.4, car.ground)); let cornerV = 1e3, brake = false;
    for (const q of V) { // a real corner is taken at a set speed; a bend by how tight it is
      if (q.th < 0.06) continue; const v = q.th > 0.62 && Math.min(q.l, q.pl) > 24 ? (13 + (1 - Math.min(1, q.th / (Math.PI / 2))) * 28) * k0 : Math.sqrt(21 * (Math.min(q.l, q.pl) / q.th + 5)) * k0; if (v < cornerV && q.d < 30) cornerV = v; if (spd > v && (spd * spd - v * v) / 44 > q.d - (this.style === 'wild' ? 2 : 6)) { brake = true; cornerV = Math.min(cornerV, v); }
    }
    if (this.style === 'wild' && theta > 0.6 && toN < 14 && this.wideT <= 0) { this.wideT = 1.6; this.wideSide = Math.sign(s1x * s2z - s1z * s2x) * -1 || 1; }
    this.wideT -= dt;
    const dNode = Math.hypot(nd.x - car.pos.x, nd.z - car.pos.z);
    // rubber band
    const gap = ctx.gapToPlayer ?? 0;
    let rb = 1;
    // a rival far behind finds a little more, one far ahead eases a little. Less of it in the later races.
    const band = ctx.band ?? 0.12;
    if (gap < -40) rb = 1 + Math.min(band, (-gap - 40) / 900);
    else if (gap > 70) rb = 1 - Math.min(band, (gap - 70) / 700);
    car.rubber += (rb * (0.86 + skill * 0.16) * (this.style === 'dark' ? 1.03 : 1) - car.rubber) * Math.min(1, dt);
    if (brake) { inp.brake = spd - cornerV > 8 ? 1 : 0.6; inp.throttle = 0; }
    else inp.throttle = Math.abs(ang) > 1.1 && spd > 12 ? 0.4 : 1;
    if (brake && theta > 1.0 && spd > cornerV + 6 && dNode < 26) { inp.handbrake = true; }
    // nitro on straights
    const straight = !V.some((q) => q.th > 0.3 && q.d < 110);
    if (straight && car.nitro > 0.25 && Math.abs(ang) < 0.15 && spd > 20 && (Math.random() < this.rival.nitroLove * 0.05 || gap < -60)) this.nitroWant = 1.2 + Math.random();
    if (this.style === 'burn' && straight && !brake && car.nitro > 0.12 && spd > 12 && Math.abs(ang) < 0.25) this.nitroWant = 0.4;
    if (this.style === 'mirror') { const last = ctx.remain !== undefined && ctx.remain < 420; if (last || (ctx.playerNitro && car.nitro > 0.45 && Math.abs(gap) < 60)) this.nitroWant = Math.max(this.nitroWant, 0.5); else if (gap > -80) this.nitroWant = Math.min(this.nitroWant, 0.2); }
    this.nitroWant -= dt;
    inp.nitro = this.nitroWant > 0 && !brake && Math.abs(ang) < 0.3;
    car.nitro = Math.min(1, car.nitro + dt * (0.03 + (gap < -30 ? 0.05 : 0)) * (this.style === 'burn' ? 1.35 : 1));

    // stuck recovery
    if (spd < 2.5 && this.revT <= 0) this.stuckT += dt; else if (spd > 6) this.stuckT = 0;
    if (spd < 5) this.totalStuck += dt; else if (spd > 12) this.totalStuck = Math.max(0, this.totalStuck - dt * 0.5);
    if (this.stuckT > 1.2) { this.revT = 1.1; this.stuckT = 0; this.lastSteer = inp.steer; }
    if (this.revT > 0) { this.revT -= dt; inp.throttle = 0; inp.brake = 1; inp.steer = -this.lastSteer; inp.nitro = false; }
    if (this.totalStuck > 6) { this.totalStuck = 0; this.respawn = true; }
    return inp;
  }
}
