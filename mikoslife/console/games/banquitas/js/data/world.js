const K = (c1, c2, pattern, shorts, socks, num, trim) => ({ c1, c2, pattern, shorts, socks, num, trim });
const KEEP = [K('#3f9a5a', '#2c7a44', 'print', '#2c7a44', '#3f9a5a', '#ffffff', '#1c3a26'), K('#e8883a', '#c96a22', 'print', '#c96a22', '#e8883a', '#1c1c22', '#1c1c22'), K('#8a5ab0', '#6c3f92', 'print', '#6c3f92', '#8a5ab0', '#ffffff', '#2c1a3c'), K('#e6d23c', '#c2ae22', 'print', '#26262c', '#e6d23c', '#26262c', '#26262c')];
// place on the pitch and how far from the side's own number, in the order the names are written
const SPOTS = [['GK', 0], ['LB', -2], ['CB', 0], ['CB', -1], ['RB', -1], ['CDM', 0], ['CM', 1], ['CM', -1], ['LW', 2], ['ST', 3], ['RW', 1], ['GK', -6], ['CB', -4], ['CM', -3], ['CAM', -2], ['ST', -3]];
const T = (id, name, short, ovr, stand, field, look, home, away, gk, names, o = {}) => ({ id, name, short, say: name, ovr, stand, field, ground: o.ground || '', form: o.form || '4-3-3', style: o.style || 'patient', motto: '', real: true, ...look, home, away, gk: KEEP[gk], names, ...o });

export const CLASSICS = [];

export const WORLD = [];
/** the rows the roster understands: name | animal | place | rating | club | coat | hair | hair colour */
export function rows(t) {
  const L = [], re = /(\S[^:]*?):(\S+)(?=\s|$)/g; let m; while ((m = re.exec(t.names))) L.push([m[1], m[2]]);
  return L.map(([n, sp], i) => [n, sp, SPOTS[i][0], Math.min(93, t.ovr + SPOTS[i][1]), t.id, i > 10 ? 1 : 0, ['', '', '', '', 'band', '', 'tuft', '', 'quiff', '', '', '', '', 'curls', 'bun', 'mohawk'][i], ''].join('|'));
}
