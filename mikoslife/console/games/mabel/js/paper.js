// The page: takes the flat drawing (a 2D canvas) and lays it on paper as dry gouache. Edges break up along the paper's tooth, pigment pools and
// thins, and every line shifts a little 8 times a second. One WebGL2 pass. Without WebGL2 the flat drawing is shown as it is.
const N = 512;
function noiseTile() {   // r fine tooth, g fibres, b soft cloud, a softer cloud (all tile)
  const d = new Uint8Array(N * N * 4), R = new Float32Array(N * N); let s = 12345; const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N * N; i++) R[i] = rnd(); const at = (x, y) => R[((y + N) % N) * N + ((x + N) % N)];
  const smoothN = (sz, off) => { const m = N / sz, L = new Float32Array(m * m); for (let i = 0; i < m * m; i++) L[i] = rnd(); return (x, y) => { const u = x / sz, v = y / sz, i = u | 0, j = v | 0, f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (p, r) => L[(r % m) * m + (p % m)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const A = smoothN(4), F1 = smoothN(8), B1 = smoothN(32), B2 = smoothN(16), C1 = smoothN(128), C2 = smoothN(64), S1 = smoothN(2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 255 * (.30 * at(x, y) + .42 * S1(x, y) + .28 * A(x, y)); d[i + 1] = 255 * (.6 * F1((x * 1) % N, (y * 4) % N) + .4 * A((x * 1) % N, (y * 3) % N)); d[i + 2] = 255 * (.62 * B1(x, y) + .38 * B2(x, y)); d[i + 3] = 255 * (.6 * C1(x, y) + .4 * C2(x, y)); }
  return d;
}
const VS = `#version 300 es
in vec2 p; out vec2 u; void main(){ u = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 u; out vec4 O; uniform sampler2D T, Nz; uniform vec4 V; uniform vec2 Tx; uniform float k, dry; uniform vec3 pap;
vec4 q(vec2 l){ return texture(T, l*Tx); }
void main(){
  vec2 l = vec2(u.x, 1.-u.y)*V.xy + V.zw;                       // where we are on the page, in page units
  vec2 b = vec2(fract(k*.3713), fract(k*.7291));                // a new drawing
  vec4 n0 = texture(Nz, l/512.), nb = texture(Nz, l/760. + b), nc = texture(Nz, l/230. + b.yx);
  vec2 wob = (nb.ba - .5)*2.6 + (nc.bg - .5)*1.7;               // the hand is never in the same place twice
  vec2 fine = (texture(Nz, l/96. + b*.13).ra - vec2(.5,.5));
  float an = (n0.a + nb.b)*6.2832; vec2 dir = vec2(cos(an), sin(an));
  vec4 A = q(l + wob + fine*1.2), C = q(l + wob - dir*(1. + 2.6*dry*n0.b) + fine*2.6);
  float tooth = texture(Nz, l/vec2(190.,120.)).r*.62 + n0.g*.38;
  float m = smoothstep(.57,.64, tooth); vec4 P = mix(A, C, m);  // dry brush: at an edge the two samples differ, inside they do not
  float edge = clamp(length(A.rgb-C.rgb)+abs(A.a-C.a), 0., 1.);
  vec3 col = P.a > .001 ? P.rgb/P.a : pap;
  float streak = texture(Nz, vec2(l.x/900. + l.y/2400., l.y/300. + n0.a*.12)).b*.6 + texture(Nz, vec2(l.x/520. - l.y/1500., l.y/150.)).a*.4;
  float lum = dot(col, vec3(.3,.59,.11));
  col *= 1. + (streak-.5)*.10 + (n0.a-.5)*.13;                  // pigment thicker here, thinner there
  col -= edge*.05;                                              // it pools where the brush stopped
  col += (n0.r-.5)*mix(.13,.05,lum);                            // the tooth catches the light, more so in the darks
  float thin = smoothstep(.70,.80, tooth + (n0.a-.5)*.30)*dry*.5; float a = P.a*(1.-thin*.35);
  vec3 pp = pap*(1. + (n0.r-.5)*.055 + (n0.g-.5)*.05 + (n0.a-.5)*.045);
  O = vec4(mix(pp, col, a), 1.);
}`;
export function makePaper(view, src) {
  const gl = view.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { const g = view.getContext('2d'); return { flat: true, draw(V, k, pap) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgb(${pap.map((x) => x * 255 | 0)})`; g.fillRect(0, 0, view.width, view.height); g.drawImage(src, 0, 0, view.width, view.height); } }; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['T', 'Nz', 'V', 'Tx', 'k', 'dry', 'pap']) U[n] = gl.getUniformLocation(p, n);
  const tn = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const ts = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ts); for (const [w, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, w, v);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.uniform1i(U.T, 0); gl.uniform1i(U.Nz, 1);
  // V: page units shown (w, h) and where the picture starts
  return { gl, draw(V, k, pap, dry = 1) { gl.viewport(0, 0, view.width, view.height); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.uniform4f(U.V, V[0], V[1], 0, 0); gl.uniform2f(U.Tx, 1 / V[0], 1 / V[1]); gl.uniform1f(U.k, k); gl.uniform1f(U.dry, dry); gl.uniform3fv(U.pap, pap); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
