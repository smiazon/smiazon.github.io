// ============================================================================
//  Chess, the rules and a small opponent (2026-12-08, for the board on the flat's coffee table: chess.js). No libraries.
//  The board: 64 squares, a1 = 0 … h8 = 63 (sq = rank * 8 + file); 'PNBRQK' white, 'pnbrqk' black, '' empty.
//  A position: { b, w (white to move), cs ('KQkq' rights left), ep (the square a pawn skipped, or -1), hm (half moves since a capture or a
//  pawn move) }. Moves: { f, t, p, c (taken), pr (promoted to), ep (en passant), cs (castling: the rook's from and to) }.
//  The opponent: minimax with alpha-beta (negamax form), material plus small square tables, captures searched on at the leaves, a pinch of
//  chance between moves that score the same, so no two games run alike.
// ============================================================================
const N = [-17, -15, -10, -6, 6, 10, 15, 17], KD = [-9, -8, -7, -1, 1, 7, 8, 9], DIAG = [-9, -7, 7, 9], ORTH = [-8, -1, 1, 8];
const fileOf = s => s & 7, rankOf = s => s >> 3, white = p => p && p === p.toUpperCase(), ofSide = (p, w) => p && (white(p) === w);
/* a step from s by d stays on the board without wrapping round an edge */
const ok = (s, d) => { const t = s + d; if (t < 0 || t > 63) return false; return Math.abs(fileOf(t) - fileOf(s)) <= 2; };

export function startPos() {
  const b = Array(64).fill(''), back = 'RNBQKBNR';
  for (let f = 0; f < 8; f++) { b[f] = back[f]; b[8 + f] = 'P'; b[48 + f] = 'p'; b[56 + f] = back[f].toLowerCase(); }
  return { b, w: true, cs: 'KQkq', ep: -1, hm: 0 };
}
export const sqName = s => 'abcdefgh'[fileOf(s)] + (rankOf(s) + 1);

/* is square s hit by the side w? */
export function attacked(b, s, w) {
  const P = w ? 'P' : 'p', Nn = w ? 'N' : 'n', B = w ? 'B' : 'b', R = w ? 'R' : 'r', Q = w ? 'Q' : 'q', K = w ? 'K' : 'k';
  for (const d of (w ? [-9, -7] : [7, 9])) if (ok(s, d) && Math.abs(fileOf(s + d) - fileOf(s)) === 1 && b[s + d] === P) return true;
  for (const d of N) if (ok(s, d) && b[s + d] === Nn) return true;
  for (const d of KD) if (ok(s, d) && Math.abs(fileOf(s + d) - fileOf(s)) <= 1 && b[s + d] === K) return true;
  for (const d of DIAG) { let t = s; while (ok(t, d) && Math.abs(fileOf(t + d) - fileOf(t)) === 1) { t += d; const p = b[t]; if (p) { if (p === B || p === Q) return true; break; } } }
  for (const d of ORTH) { let t = s; while (ok(t, d) && (d === 8 || d === -8 || rankOf(t + d) === rankOf(t))) { t += d; const p = b[t]; if (p) { if (p === R || p === Q) return true; break; } } }
  return false;
}
export const kingSq = (b, w) => b.indexOf(w ? 'K' : 'k');
export const inCheck = (st, w = st.w) => attacked(st.b, kingSq(st.b, w), !w);

/* every move by the side to move, legal or not (its own king may be left in check) */
function pseudo(st, capsOnly) {
  const { b, w } = st, out = [], add = (f, t, x) => { const m = { f, t, p: b[f], c: b[t] }; if (x) Object.assign(m, x); out.push(m); };
  for (let s = 0; s < 64; s++) { const p = b[s]; if (!ofSide(p, w)) continue; const k = p.toLowerCase();
    if (k === 'p') { const dir = w ? 8 : -8, r = rankOf(s), last = w ? 7 : 0, home = w ? 1 : 6, one = s + dir;
      const push = (t, x) => { if (rankOf(t) === last) add(s, t, { ...x, pr: w ? 'Q' : 'q' }); else add(s, t, x); };
      if (!capsOnly && !b[one]) { push(one); if (r === home && !b[one + dir]) add(s, one + dir); }
      for (const df of [-1, 1]) { const f = fileOf(s) + df; if (f < 0 || f > 7) continue; const t = one + df;
        if (b[t] && !ofSide(b[t], w)) push(t); else if (t === st.ep) add(s, t, { ep: true, c: w ? 'p' : 'P' }); }
      continue; }
    if (k === 'n' || k === 'k') { for (const d of k === 'n' ? N : KD) { if (!ok(s, d)) continue; const t = s + d; if (Math.abs(fileOf(t) - fileOf(s)) > (k === 'n' ? 2 : 1)) continue;
        if (!b[t]) { if (!capsOnly) add(s, t); } else if (!ofSide(b[t], w)) add(s, t); }
      if (k === 'k' && !capsOnly) castles(st, s, add); continue; }
    const dirs = k === 'b' ? DIAG : k === 'r' ? ORTH : KD;
    for (const d of dirs) { let t = s; for (;;) { if (!ok(t, d)) break; const diag = d === 9 || d === -9 || d === 7 || d === -7;
        if (diag ? Math.abs(fileOf(t + d) - fileOf(t)) !== 1 : (d === 1 || d === -1) && rankOf(t + d) !== rankOf(t)) break;
        t += d; if (!b[t]) { if (!capsOnly) add(s, t); continue; } if (!ofSide(b[t], w)) add(s, t); break; } } }
  return out;
}
/* castling: the rights still there, the squares between empty, the king not in, through or into check */
function castles(st, s, add) {
  const { b, w, cs } = st, base = w ? 0 : 56, K = w ? 'K' : 'k', Qs = w ? 'Q' : 'q', R = w ? 'R' : 'r';
  if (s !== base + 4 || attacked(b, s, !w)) return;
  if (cs.includes(K) && b[base + 7] === R && !b[base + 5] && !b[base + 6] && !attacked(b, base + 5, !w) && !attacked(b, base + 6, !w)) add(s, base + 6, { cs: [base + 7, base + 5] });
  if (cs.includes(Qs) && b[base] === R && !b[base + 1] && !b[base + 2] && !b[base + 3] && !attacked(b, base + 3, !w) && !attacked(b, base + 2, !w)) add(s, base + 2, { cs: [base, base + 3] });
}
/* the position after m (a new one: the old one is kept) */
export function make(st, m) {
  const b = st.b.slice(); b[m.t] = m.pr || m.p; b[m.f] = '';
  if (m.ep) b[m.t + (st.w ? -8 : 8)] = '';
  if (m.cs) { b[m.cs[1]] = b[m.cs[0]]; b[m.cs[0]] = ''; }
  let cs = st.cs; if (cs) { const drop = q => { cs = cs.replace(q, ''); };
    if (m.p === 'K') { drop('K'); drop('Q'); } if (m.p === 'k') { drop('k'); drop('q'); }
    for (const s of [m.f, m.t]) { if (s === 0) drop('Q'); if (s === 7) drop('K'); if (s === 56) drop('q'); if (s === 63) drop('k'); } }
  const ep = (m.p === 'P' || m.p === 'p') && Math.abs(m.t - m.f) === 16 ? (m.f + m.t) / 2 : -1;
  return { b, w: !st.w, cs, ep, hm: m.c || m.p === 'P' || m.p === 'p' ? 0 : st.hm + 1 };
}
export function moves(st, capsOnly) { return pseudo(st, capsOnly).filter(m => { const n = make(st, m); return !attacked(n.b, kingSq(n.b, st.w), !st.w); }); }
/* bare kings, or a king and one minor piece against a bare king */
function bare(b) { let n = 0; for (const p of b) if (p && p !== 'K' && p !== 'k') { if (!'NBnb'.includes(p) || ++n > 1) return false; } return true; }
/* 'play', 'check', 'mate', 'stale', 'draw' (fifty moves, or nothing left to mate with) */
export function status(st) {
  const any = moves(st).length > 0, chk = inCheck(st);
  if (!any) return chk ? 'mate' : 'stale';
  if (st.hm >= 100 || bare(st.b)) return 'draw';
  return chk ? 'check' : 'play';
}

// ---------------------------------------------------------------- the opponent
const VAL = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };
/* the square tables, from white's side, a8 first (read as a picture); black reads them mirrored */
const T = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 22, 22, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};
/* the score for the side to move (centipawns) */
function evaluate(st) {
  const b = st.b; let s = 0, mat = 0;
  for (const p of b) if (p && p !== 'K' && p !== 'k' && p !== 'P' && p !== 'p') mat += VAL[p.toLowerCase()];
  const end = mat <= 1600;/* (the queens off, or little else: the king comes out) */
  for (let q = 0; q < 64; q++) { const p = b[q]; if (!p) continue; const k = p.toLowerCase(), w = p !== k, ix = w ? (7 - rankOf(q)) * 8 + fileOf(q) : q, v = VAL[k] + T[k === 'k' && end ? 'ke' : k][ix];
    s += w ? v : -v; }
  return st.w ? s : -s;
}
const MVV = m => (m.c ? VAL[m.c.toLowerCase()] * 10 - VAL[m.p.toLowerCase()] : 0) + (m.pr ? 800 : 0);
const order = ms => ms.sort((a, c) => MVV(c) - MVV(a));
const MATE = 100000;
/* the leaves: only captures, until it's quiet */
function quiet(st, a, bt, d) {
  const sp = evaluate(st); if (d <= 0) return sp; if (sp >= bt) return sp; if (sp > a) a = sp;
  for (const m of order(moves(st, true))) { const v = -quiet(make(st, m), -bt, -a, d - 1); if (v >= bt) return v; if (v > a) a = v; }
  return a;
}
function search(st, d, a, bt, ply, cnt) {
  cnt.n++; if (d <= 0) return quiet(st, a, bt, 4);
  const ms = moves(st); if (!ms.length) return inCheck(st) ? -MATE + ply : 0; if (st.hm >= 100) return 0;
  let best = -Infinity; for (const m of order(ms)) { const v = -search(make(st, m), d - 1, -bt, -a, ply + 1, cnt); if (v > best) best = v; if (v > a) a = v; if (a >= bt) break; }
  return best;
}
/* the reply for the side to move: depth 3 by default (about a tenth of a second); null if there is none */
export function bestMove(st, depth = 3, rnd = Math.random) {
  const ms = order(moves(st)); if (!ms.length) return null; const cnt = { n: 0 };
  let best = null, bv = -Infinity, a = -Infinity;
  for (const m of ms) { const v = -search(make(st, m), depth - 1, -Infinity, -a + 12, 1, cnt) + rnd() * 12;/* (a few points of chance: a different game each time) */
    if (v > bv) { bv = v; best = m; } if (v > a) a = v; }
  return best;
}
