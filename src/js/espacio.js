// El fondo: estrellas a distintas distancias. Cerca se mueven más que lejos, y la gravedad del cursor (o del agujero negro) dobla su luz.
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), lienzo = document.createElement('canvas');
lienzo.className = 'espacio'; lienzo.setAttribute('aria-hidden', 'true'); document.body.prepend(lienzo);
const V = `attribute vec4 a; attribute float fin; uniform vec2 tam, mira; uniform vec3 dedo, hoyo, tunel; uniform float baja, corre, px, reloj, trazo; varying vec4 color; varying float blando;
vec2 dobla(vec2 p, vec3 m) { vec2 d = p - m.xy; float b = length(d) + .01; return m.xy + d / b * (b + sqrt(b * b + 4. * m.z * m.z)) * .5; }
void main() {
  float z = a.z, cerca = mix(.03, .42, z * z), foco = step(.975, z); vec2 m = tam + 160.;
  vec2 p = mod(a.xy * m + vec2(-mira.x * 90. + reloj * 2.2, -baja - mira.y * 60.) * cerca, m) - 80.;
  p = dobla(dobla(p, vec3(hoyo.xy, hoyo.z * 1.15)), dedo); p.y += fin * corre * cerca * 2.4; p += (p - tunel.xy) * tunel.z * fin * mix(.12, .75, z);
  gl_Position = vec4(p.x / tam.x * 2. - 1., 1. - p.y / tam.y * 2., 0., 1.);
  float brilla = .72 + .28 * sin(reloj * (.4 + a.w * 1.6) + a.w * 47.); blando = foco;
  gl_PointSize = px * mix(mix(1.2, 3., z * z * z), 9., foco);
  vec3 tinta = mix(vec3(.80, .83, .86), a.w > .86 ? vec3(.94, .62, .28) : vec3(.96, .925, .87), step(.4, a.w));
  float v = mix(mix(.3, 1., z * z) * brilla, .1, foco); if (trazo > .5) v *= (1. - foco) * (1. - fin) * min(abs(corre) / 60. + tunel.z * 1.4, 1.) * .8;
  color = vec4(tinta * v, v);
}`;
const F = `precision mediump float; varying vec4 color; varying float blando; uniform float trazo2;
void main() { float r = length(gl_PointCoord - .5) * 2., k = trazo2 > .5 ? 1. : mix(smoothstep(1., .35, r), smoothstep(1., .0, r), blando); gl_FragColor = color * k; }`;
// Polvo: manchas muy tenues calculadas una sola vez y guardadas como imagen.
const VQ = `attribute vec2 q; varying vec2 uv; void main() { uv = q * .5 + .5; gl_Position = vec4(q, 0., 1.); }`;
const FN = `precision highp float; varying vec2 uv;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
float m(vec2 p) { float s = 0., k = .5; for (int i = 0; i < 6; i++) { s += n(p) * k; p = mat2(1.6, 1.2, -1.2, 1.6) * p; k *= .5; } return s; }
void main() { vec2 p = uv * 3.2; vec2 d = vec2(m(p + 3.1), m(p + 8.7)); gl_FragColor = vec4(m(p + d * 2.2), m(p * 1.3 - d * 1.8 + 5.), m(p * .7 + 11.), 1.); }`;
const FP = `precision highp float; varying vec2 uv; uniform sampler2D foto; uniform vec2 pasa, prop; uniform float baja2;
void main() { vec3 t = texture2D(foto, uv * prop + pasa + vec2(0., baja2)).rgb; float a = smoothstep(.48, .86, t.r) * smoothstep(.3, .62, t.b), b = smoothstep(.5, .9, t.g) * smoothstep(.62, .34, t.b);
  float ruido = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(vec3(.29, .19, .115) * a * .5 + vec3(.13, .14, .16) * b * .7 + ruido / 200., 1.); }`;
function monta() {
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('sin WebGL');
  const programa = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); return { p, u: new Proxy({}, { get: (c, k) => c[k] ??= gl.getUniformLocation(p, k) }) }; };
  const E = programa(V, F), N = programa(VQ, FN), P = programa(VQ, FP), n = innerWidth < 700 ? 420 : 1100, d = new Float32Array(n * 10);
  for (let i = 0; i < n; i++) { const s = [Math.random(), Math.random(), Math.random(), Math.random()]; d.set([...s, 0, ...s, 1], i * 10); }
  const estrellas = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, estrellas); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  const plano = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, plano); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const cuadra = (p) => { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, plano); const l = gl.getAttribLocation(p, 'q'); for (let i = 0; i < 4; i++) if (i !== l) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const foto = gl.createTexture(), marco = gl.createFramebuffer(), L = 512; gl.bindTexture(gl.TEXTURE_2D, foto); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, L, L, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, foto, 0); gl.viewport(0, 0, L, L); cuadra(N.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.blendFunc(gl.ONE, gl.ONE);

  let ancho, alto, px, afloja = 1, lentos = 0, vistos = 0, antes = 0, y = scrollY, corre = 0, pide = 0, espera = 0, activo = 0; const mira = { x: 0, y: 0, tx: 0, ty: 0 }, dedo = { x: -999, y: -999, f: 0, t: 0 }; let hoyo = [0, 0, 0], tunel = 0, tapado = false;
  const mide = () => { ancho = innerWidth; alto = lienzo.clientHeight || innerHeight; px = Math.min(devicePixelRatio || 1, 1.5) * afloja; const w = Math.round(ancho * px), h = Math.round(alto * px); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } };
  function pinta(ms) {
    const baja = quieto.matches ? 0 : y, reloj = quieto.matches ? 9 : ms / 1000;
    gl.viewport(0, 0, lienzo.width, lienzo.height); gl.disable(gl.BLEND); gl.useProgram(P.p); gl.uniform2f(P.u.pasa, mira.x * 0.008 + reloj * 0.0004, -mira.y * 0.008); gl.uniform2f(P.u.prop, ancho / 1700, alto / 1700); gl.uniform1f(P.u.baja2, -baja * 0.00004); cuadra(P.p);
    gl.enable(gl.BLEND); gl.useProgram(E.p); gl.bindBuffer(gl.ARRAY_BUFFER, estrellas); const u = E.u, A = gl.getAttribLocation(E.p, 'a'), B = gl.getAttribLocation(E.p, 'fin');
    gl.uniform2f(u.tam, ancho, alto); gl.uniform2f(u.mira, mira.x, mira.y); gl.uniform3f(u.dedo, dedo.x, dedo.y, dedo.f); gl.uniform3fv(u.hoyo, hoyo); gl.uniform3f(u.tunel, hoyo[0], hoyo[1], tunel); gl.uniform1f(u.baja, baja); gl.uniform1f(u.corre, corre); gl.uniform1f(u.px, px); gl.uniform1f(u.reloj, reloj);
    const traza = (modo, paso) => { gl.enableVertexAttribArray(A); gl.enableVertexAttribArray(B); gl.vertexAttribPointer(A, 4, gl.FLOAT, false, paso, 0); gl.vertexAttribPointer(B, 1, gl.FLOAT, false, paso, 16); const si = modo === gl.LINES ? 1 : 0; gl.uniform1f(u.trazo, si); gl.uniform1f(u.trazo2, si); gl.drawArrays(modo, 0, si ? n * 2 : n); };
    traza(gl.POINTS, 40); if (Math.abs(corre) > 3 || tunel > 0.01) traza(gl.LINES, 20);
  }
  const cuadro = (ms) => {
    pide = 0; if (document.hidden) return;
    const real = ms - antes, dt = Math.min(real, 60); if (ms > activo && real < 80) { espera ||= setTimeout(() => { espera = 0; mueve(); }, 80 - real); return; } // en calma bastan doce fotogramas por segundo: menos batería
    // Si la máquina no da abasto (sin tarjeta gráfica, por ejemplo), menos detalle y quieto salvo al bajar.
    if (ms < activo && real < 1000 && vistos++ > 4) { lentos += real > 55 ? 1 : -0.5; lentos = Math.max(lentos, 0); if (lentos > 8 && afloja === 1) { afloja = 0.5; mide(); } }
    antes = ms; const r = 1 - Math.exp(-dt / 220), nueva = scrollY; corre += (Math.max(-90, Math.min(90, (nueva - y) * (16 / Math.max(dt, 8)))) - corre) * (1 - Math.exp(-dt / 90)); y = nueva;
    mira.x += (mira.tx - mira.x) * r; mira.y += (mira.ty - mira.y) * r; dedo.f += (dedo.t - dedo.f) * r; if (!tapado) pinta(ms); if (!quieto.matches && (afloja === 1 || ms < activo)) mueve();
  };
  const mueve = () => { pide ||= requestAnimationFrame(cuadro); }, despierta = () => { activo = performance.now() + 1200; mueve(); };
  mide(); addEventListener('resize', () => { mide(); despierta(); }, { passive: true }); addEventListener('visibilitychange', mueve); addEventListener('scroll', despierta, { passive: true });
  document.addEventListener('cipher:lente', ({ detail: d }) => { hoyo = [d.x, d.y, d.radio]; tunel = d.tunel; tapado = d.tapado; if (quieto.matches) mueve(); else if (d.tunel) activo = Math.max(activo, performance.now() + 200); });
  if (!quieto.matches) {
    addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'mouse') return; mira.tx = (ev.clientX / ancho) * 2 - 1; mira.ty = (ev.clientY / alto) * 2 - 1; dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.t = 40; despierta(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { dedo.t = 0; });
    addEventListener('pointerdown', (ev) => { dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.f = 95; dedo.t = ev.pointerType === 'mouse' ? 40 : 0; despierta(); }, { passive: true });
  }
  lienzo.addEventListener('webglcontextlost', () => lienzo.remove());
  if (document.readyState === 'complete') mueve(); else addEventListener('load', mueve, { once: true });
}
try { monta(); } catch (error) { console.warn('Fondo liso:', error.message); lienzo.remove(); }
