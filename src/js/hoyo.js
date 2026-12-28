// Agujero negro realista. Cada píxel lanza un rayo de luz y sigue su curva alrededor de un agujero de Schwarzschild
// (u'' = 1,5u² - u, con u = 1/r y el radio del horizonte como unidad) hasta ver dónde corta el disco de gas.
// Como la curva vive en un plano, basta una suma corta por rayo: por eso también va en teléfonos modestos.
const PLANO = `attribute vec2 q; varying vec2 uv; void main() { uv = q * .5 + .5; gl_Position = vec4(q, 0., 1.); }`;
// Ruido que se repite sin costuras: la textura del gas.
const RUIDO = `precision highp float; varying vec2 uv;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n(vec2 p, float per, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 c = mod(vec4(i, i + 1.), per) + s; return mix(mix(h(c.xy), h(c.zy), f.x), mix(h(c.xw), h(c.zw), f.x), f.y); }
float nube(float per, float s) { float t = 0., k = .5; for (int i = 0; i < 4; i++) { t += n(uv * per, per, s) * k; per *= 2.; k *= .55; s += 17.; } return t / .97; }
void main() { gl_FragColor = vec4(nube(8., 3.), nube(8., 71.), nube(16., 137.), 1.); }`;
const TRAZA = `precision highp float;
uniform vec2 centro; uniform float escala, D, u0, raiz, reloj, borde, expo; uniform vec3 ex, ey, ez; uniform sampler2D ruido;
const float PI = 3.14159265, BC = 2.598, RI = 2.5, RO = 11.5;
// Gas en órbita: gira más deprisa por dentro, brilla más donde viene hacia ti y se enfría hacia fuera.
vec4 gas(float u, float v, float fi, vec3 e2, float vuelta) {
  float r = 1. / u; if (r < RI || r > RO) return vec4(0.);
  vec3 p = cos(fi) * ez + sin(fi) * e2;
  float th = atan(p.z, p.x) / 6.2832, om = sqrt(.5 * u * u * u), g = sqrt(1. - 1.5 * u) / (1. - om * vuelta);
  float ci = abs(cos(fi) * e2.y - sin(fi) * ez.y) / sqrt(1. + v * v * r * r), fino = smoothstep(.02, .22, ci), nube = 0., hilo = 0.;
  for (int i = 0; i < 2; i++) { // dos capas que se relevan: el remolino no se enrolla sin fin
    float k = float(i), fase = fract(reloj / 18. + k * .5), a = th - om * (fase - .5) * 108. / 6.2832, w = 1. - abs(2. * fase - 1.);
    nube += w * texture2D(ruido, vec2(a * 2. + k * .37, r * .16 + k * .43)).r; hilo += w * texture2D(ruido, vec2(a * 3. + k * .61, r * .52 + k * .19)).g;
  }
  hilo = mix(.5, hilo, mix(.45, 1., fino));
  float cuerpo = smoothstep(.22, .78, nube * .55 + hilo * .5), dens = mix(.16, 1.5, cuerpo * cuerpo) * smoothstep(RI, RI + .7, r) * pow(smoothstep(RO, RI + 1., r), 1.15);
  float calor = pow(RI / r, .8) * mix(1., g, .6) * mix(.82, 1.12, hilo), luz = 2.7 * pow(RI / r, 1.45) * pow(g, 1.75) * mix(.3, 1.3, cuerpo);
  vec3 tono = mix(mix(vec3(.42, .13, .035), vec3(1., .5, .17), smoothstep(.16, .5, calor)), vec3(1., .86, .68), smoothstep(.48, .98, calor));
  float al = 1. - exp(-dens * .62 / max(ci, .07)); return vec4(tono * luz * al, al);
}
void main() {
  vec2 s = (gl_FragCoord.xy - centro) * escala; float q = length(s) + 1e-5, raya = sqrt(1. + q * q), b = q / raya * D / raiz;
  if (b > RO + 2.5) { gl_FragColor = vec4(0.); return; }
  vec3 e2 = (ex * s.x + ey * s.y) / q; float fi = atan(-ez.y, e2.y); if (fi < 0.) fi += PI;
  float u = u0, v = u0 * raiz / q, vuelta = b * (ez.z * e2.x - ez.x * e2.z) * .72, dh = fi / 18., A = 0.; vec3 col = vec3(0.);
  for (int i = 0; i < 18; i++) { v += (1.5 * u * u - u) * dh * .5; u += v * dh; v += (1.5 * u * u - u) * dh * .5; if (u > 1. || u < 0.) break; }
  if (u > 0. && u < 1.) {
    vec4 g = gas(u, v, fi, e2, vuelta); col = g.rgb; A = g.a;
    // Segunda vuelta: la cara de abajo y la parte de atrás del disco, dobladas por la gravedad
    dh = PI / 16.; for (int i = 0; i < 16; i++) { v += (1.5 * u * u - u) * dh * .5; u += v * dh; v += (1.5 * u * u - u) * dh * .5; if (u > 1. || u < 0.) break; }
    if (u > 0. && u < 1.) { g = gas(u, v, fi + PI, e2, vuelta); col += (1. - A) * g.rgb; A += (1. - A) * g.a; }
  }
  // Anillo de fotones: la luz que da vueltas antes de escapar
  float w = max(.022, borde * .9), aro = (b - BC - w * .6) / w; col += (1. - A) * vec3(1., .84, .62) * exp(-aro * aro) * min(1.5, .05 / w) * (.75 + .45 * e2.x);
  float sombra = 1. - smoothstep(BC - borde * 1.6, BC, b);
  col = 1. - exp(-col * expo); // las zonas más vivas conservan su tono y su textura
  gl_FragColor = vec4(col, 1. - (1. - A) * (1. - sombra));
}`;
// Resplandor: la luz fuerte se derrama alrededor. Se calcula en pequeño.
const DIFUMINA = `precision mediump float; varying vec2 uv; uniform sampler2D foto; uniform vec2 paso; uniform float corte;
vec3 lee(vec2 p) { vec3 c = texture2D(foto, p).rgb; return corte > .5 ? c * smoothstep(.25, .9, max(c.r, max(c.g, c.b))) : c; }
void main() { vec3 s = lee(uv) * .204; s += (lee(uv + paso * 1.41) + lee(uv - paso * 1.41)) * .304; s += (lee(uv + paso * 3.29) + lee(uv - paso * 3.29)) * .094; gl_FragColor = vec4(s, 1.); }`;
const JUNTA = `precision highp float; varying vec2 uv; uniform sampler2D foto, brillo, halo; uniform float vis;
void main() { vec4 c = texture2D(foto, uv); vec3 l = c.rgb + texture2D(brillo, uv).rgb * .34 + texture2D(halo, uv).rgb * .42;
  l += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 220. * step(.004, l.r); l = clamp(l, 0., 1.);
  gl_FragColor = vec4(l, max(c.a, max(l.r, max(l.g, l.b)))) * vis; }`;

const BC = 2.598, FIN = 2.55;
// Tangente del radio aparente de la sombra visto desde la distancia D
const aparente = (D) => { const s = Math.min((BC * Math.sqrt(1 - 1 / D)) / D, 0.9999); return s / Math.sqrt(1 - s * s); };

export function creaHoyo(gl) {
  const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!f || !f.precision) return null;
  // Se compila sin esperar: mientras tanto la escena espera.
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  const crea = (frag) => { const p = gl.createProgram(), piezas = [[gl.VERTEX_SHADER, PLANO], [gl.FRAGMENT_SHADER, frag]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const c = {}; return { p, piezas, u: (n) => (n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n))) }; };
  const R = crea(RUIDO), T = crea(TRAZA), B = crea(DIFUMINA), J = crea(JUNTA), todos = [R, T, B, J];
  const plano = gl.createBuffer(); let estado = 0, nitidez = 0, W = 0, H = 0, w = 0, h = 0, foto, uno, dos, tres, ruido;
  const cuadra = () => { gl.bindBuffer(gl.ARRAY_BUFFER, plano); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const lamina = (an, al, repite) => {
    const t = gl.createTexture(), m = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, an, al, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, m, an, al };
  };
  const tira = (l) => { if (l) { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.m); } };
  const sobre = (l) => { gl.bindFramebuffer(gl.FRAMEBUFFER, l.m); gl.viewport(0, 0, l.an, l.al); };
  const pon = (i, l) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, l.t); };
  const listo = () => {
    if (estado) return estado > 0;
    if (paralelo && !todos.every((x) => gl.getProgramParameter(x.p, paralelo.COMPLETION_STATUS_KHR))) return false;
    const mal = todos.find((x) => !gl.getProgramParameter(x.p, gl.LINK_STATUS));
    if (mal) { estado = -1; console.warn('Sin agujero negro:', mal.piezas.map((o) => gl.getShaderInfoLog(o)).join(' ')); return false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, plano); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    ruido = lamina(256, 256, true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); sobre(ruido); gl.useProgram(R.p); cuadra(); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    estado = 1; return true;
  };
  return {
    listo, fallo: () => estado < 0,
    // Medidas en píxeles de la página. radio: el de la sombra en pantalla; entra: 0 lejos, 1 dentro. Devuelve el radio aparente.
    pinta({ ancho, alto, cx, cy, foco, radio, entra, vis, eleva, gira, ladea, reloj, detalle }) {
      const an = Math.max(2, Math.round(ancho * detalle)), al = Math.max(2, Math.round(alto * detalle));
      if (an !== W || al !== H || detalle !== nitidez) {
        nitidez = detalle; W = an; H = al; for (const l of [foto, uno, dos, tres]) tira(l);
        const k = Math.max(1, Math.max(an, al) / 300); w = Math.max(2, Math.round(an / k)); h = Math.max(2, Math.round(al / k)); foto = lamina(W, H); uno = lamina(w, h); dos = lamina(w, h); tres = lamina(w, h);
      }
      let D = 20; const meta = radio / foco; for (let i = 0; i < 8; i++) D *= aparente(D) / meta; D = Math.max(D, 4);
      D = Math.exp(Math.log(D) * (1 - entra) + Math.log(FIN) * entra);
      const u0 = 1 / D, raiz = Math.sqrt(1 - u0), escala = 1 / (foco * detalle), ce = Math.cos(eleva), se = Math.sin(eleva), ca = Math.cos(gira), sa = Math.sin(gira), cl = Math.cos(ladea), sl = Math.sin(ladea);
      const ez = [sa * ce, se, ca * ce], x = [ca, 0, -sa], y = [-sa * se, ce, -ca * se], ex = x.map((v, i) => cl * v + sl * y[i]), ey = x.map((v, i) => cl * y[i] - sl * v);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      sobre(foto); gl.useProgram(T.p); pon(0, ruido); gl.uniform1i(T.u('ruido'), 0); gl.uniform2f(T.u('centro'), cx * detalle, (alto - cy) * detalle);
      gl.uniform3fv(T.u('ex'), ex); gl.uniform3fv(T.u('ey'), ey); gl.uniform3fv(T.u('ez'), ez);
      gl.uniform1f(T.u('escala'), escala); gl.uniform1f(T.u('D'), D); gl.uniform1f(T.u('u0'), u0); gl.uniform1f(T.u('raiz'), raiz); gl.uniform1f(T.u('reloj'), reloj % 1800); gl.uniform1f(T.u('borde'), (D * escala) / raiz); gl.uniform1f(T.u('expo'), 1.1 - 0.5 * entra); cuadra();
      gl.useProgram(B.p); gl.uniform1i(B.u('foto'), 0);
      const pasa = (de, a, px, py, corte) => { sobre(a); pon(0, de); gl.uniform2f(B.u('paso'), px / w, py / h); gl.uniform1f(B.u('corte'), corte); cuadra(); };
      pasa(foto, uno, 1.2, 0, 1); pasa(uno, dos, 0, 1.2, 0); pasa(dos, uno, 4.2, 0, 0); pasa(uno, tres, 0, 4.2, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.enable(gl.BLEND);
      gl.useProgram(J.p); pon(0, foto); pon(1, dos); pon(2, tres); gl.uniform1i(J.u('foto'), 0); gl.uniform1i(J.u('brillo'), 1); gl.uniform1i(J.u('halo'), 2); gl.uniform1f(J.u('vis'), vis); cuadra(); gl.activeTexture(gl.TEXTURE0);
      return foco * aparente(D);
    },
  };
}
