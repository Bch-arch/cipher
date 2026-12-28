// Pinta las piezas sólidas: mármol, metal, cromo y goma, con un estudio de luces calculado en cada píxel.
import { CAMPOS } from './formas.js';
const VERT = `precision highp float;
attribute vec3 a, b, na, nb, det; attribute vec4 luz;
uniform vec4 vista; uniform mat3 giro; uniform vec3 hoyo, sitio; uniform float pose, entra, abre, talla, cae, vueltas;
varying vec3 P, N, O, B; varying vec4 D; varying vec2 F;
void main() {
  float arco = step(15., det.z); vec3 p = mix(a, b, pose), n = mix(na, nb, pose), l = luz.xyz; O = b;
  // El arco del candado sube y gira sobre su pata larga
  float g = -abre * .7 * arco, c = cos(g), s = sin(g); mat3 y = mat3(c, 0., -s, 0., 1., 0., s, 0., c); vec3 eje = vec3(3.45, 0., 0.) * arco;
  p = y * (p - eje) + eje; p.y += abre * 3.1 * arco; n = y * n; l = y * l; p.x += entra;
  p = giro * p * talla + sitio; N = giro * n; B = giro * l; float calor = 0., resta = 0.;
  // Marea: lo que está más cerca del agujero cae antes, así que todo se estira, gira y acaba en el disco
  if (cae > 0.) {
    vec2 d = p.xy - hoyo.xy; float r = length(d) + 1e-3, t = clamp(cae * 2.2 - 1.2 * min(r / 36., 1.), 0., 1.), e = t * t * (1.7 - .7 * t);
    float r1 = mix(r, hoyo.z * 1.12, e), an = atan(d.y, d.x) + vueltas * e * e, plano = smoothstep(.25, 1., e);
    vec3 q = vec3(cos(an) * r1, sin(an) * r1, p.z * (1. - e)), k = vec3(cos(an) * r1, sin(an) * r1 * .17, -sin(an) * r1); k.xy = mat2(.955, -.296, .296, .955) * k.xy;
    p = vec3(hoyo.xy, 0.) + mix(q, k, plano); calor = t; resta = max(smoothstep(.3, 1., t), smoothstep(12., 32., abs(b.x)) * smoothstep(.3, .72, cae) * 1.4);
  }
  P = p; D = vec4(det.xy, det.z - 20. * arco, luz.w); F = vec2(calor, resta);
  float w = 1. - p.z * .013; gl_Position = vec4(p.xy * vista.xy + vista.zw * w, -p.z / 70. * w, w);
}`;
const FRAG = `precision highp float;
varying vec3 P, N, O, B; varying vec4 D; varying vec2 F;
uniform sampler2D ruido; uniform vec3 hoyo, llama, llamaC, cursor; uniform vec2 mira; uniform float onda, foco, fuego, ardor, reloj, pulso, entero, caida;
const vec3 AMBAR = vec3(1., .52, .17);
float caja(vec3 r, vec3 c, vec3 t, vec2 m, float s) { float d = dot(r, c); if (d < .01) return 0.; vec3 b = cross(c, t); vec2 q = abs(vec2(dot(r, t), dot(r, b))) / d, k = 1. - smoothstep(m - s, m + s, q); return k.x * k.y * smoothstep(0., .05 + s * .5, d) * m.x * m.y / ((m.x + s * .55) * (m.y + s * .55)); }
// El estudio: una ventana grande arriba, dos tiras detrás y un aro de fuego en el horizonte, como el disco del agujero negro
vec3 cielo(vec3 r, float g) {
  r.xz += mira * vec2(.35, .1); r.y += mira.y * .3; r = normalize(r); float s = .02 + g * 1.15;
  vec3 c = mix(vec3(.007, .0065, .007), vec3(.03, .034, .042), smoothstep(-.6, 1., r.y));
  c += vec3(.95, .97, 1.) * .34 * smoothstep(-.1 - g, 1. + g * .4, r.y + r.z * .25); c += vec3(1., .95, .88) * 3.8 * caja(r, vec3(-.337, .843, .421), vec3(.928, .371, 0.), vec2(.95, .3), s);
  c += vec3(.55, .7, 1.) * 1.9 * caja(r, vec3(-.88, .12, -.46), vec3(.463, 0., -.886), vec2(.2, 1.1), s);
  c += vec3(1., .6, .3) * 2.3 * caja(r, vec3(.87, .3, -.39), vec3(.409, 0., .913), vec2(.17, 1.), s);
  c += vec3(.9, .93, 1.) * .55 * caja(r, vec3(.5, .2, .843), vec3(.86, 0., -.51), vec2(.1, .75), s);
  float x = r.y * .97 + r.x * .2 + .12 + g * .05, w = .03 + g * .42, a = atan(r.z, r.x) * .159;
  float hebra = .55 + .9 * texture2D(ruido, vec2(a * 3. + reloj * .004, x * 2.4)).g; c += AMBAR * fuego * exp(-x * x / (w * w)) * mix(hebra, 1., min(1., g * 2.5)) * .03 / w * 2.2;
  return c;
}
// La misma luz sobre una superficie mate: sin cortes, solo sombras suaves
vec3 mate(vec3 n) { vec4 k = max(vec4(dot(n, vec3(-.337, .843, .421)), dot(n, vec3(-.88, .12, -.46)), dot(n, vec3(.87, .3, -.39)), -n.y) * vec4(.93, .85, .85, .8) + vec4(.07, .15, .15, .2), 0.); k *= sqrt(k);
  return vec3(1., .96, .9) * k.x * 1.6 + vec3(.46, .62, 1.) * k.y * .62 + vec3(1., .6, .32) * k.z * .34 + AMBAR * k.w * .06 * fuego + vec3(.016, .02, .028) * (.6 + .4 * n.y) + vec3(.9, .93, 1.) * .1 * max(dot(n, vec3(.5, .2, .843)), 0.); }
float ggx(float nh, float g) { float a = g * g, k = nh * nh * (a * a - 1.) + 1.; return a * a / (3.14159 * k * k); }
vec3 brasa(float t) { return vec3(1.7, .42, .07) * smoothstep(.02, .5, t) + vec3(1.1, 1., .55) * smoothstep(.4, .95, t) + vec3(.4, .7, .9) * smoothstep(.75, 1.1, t); }
void main() {
  vec3 n = normalize(N), v = normalize(vec3(-P.xy * .013, 1.)), b = normalize(B); n = normalize(n - v * min(dot(n, v) - .02, 0.)); float m = floor(D.z + .5), ao = D.w, nz = max(dot(n, v), 0.);
  // Dos muestras de ruido pegadas a la pieza: vetas, huellas y cepillado
  vec2 u = O.xy + O.z * vec2(.71, -.43); vec3 r1 = texture2D(ruido, u * .045).rgb, r2 = texture2D(ruido, u * .17 + r1.xy * .22).rgb;
  vec3 base = vec3(0.), f0 = vec3(.04), luces = vec3(0.); float g = .5, piedra = 0., grieta = 0.;
  if (m < .5) { // mármol
    piedra = 1.; vec2 w = u * .021; vec3 s1 = texture2D(ruido, w, 3.).rgb, s2 = texture2D(ruido, w * 1.9 + s1.gb * .16, 2.4).rgb; float ve = abs(fract(dot(u, vec2(.052, .095)) + (s1.r - .5) * 1.5 + (s2.g - .5) * .5 + (r2.r - .5) * .03) - .5), vf = abs(fract(dot(u, vec2(.13, .19)) + (s1.g - .5) * 2.4 + (s2.r - .5) * .7 + (r2.g - .5) * .06) - .5); grieta = (1. - smoothstep(.0, .012, ve)) * smoothstep(.36, .52, s1.b);
    base = mix(vec3(.93, .925, .91), vec3(.74, .755, .785), smoothstep(.36, .7, s1.g + (r1.r - .5) * .25)); base *= 1. - (.42 * (1. - smoothstep(0., .02, ve)) + .07 * (1. - smoothstep(0., .13, ve))) * smoothstep(.3, .6, s1.b) - .16 * (1. - smoothstep(0., .05, vf)) * smoothstep(.62, .4, s1.b); base = mix(base, vec3(.88, .85, .80), D.x * .5);
    g = mix(.3, .2, D.x) + (r2.r - .5) * .1; f0 = vec3(.05);
  } else if (m < 1.5) { f0 = vec3(.17, .173, .183); base = vec3(.03, .031, .034); g = .27 + (r2.r - .5) * .26 + (1. - ao) * .1; }
  else if (m < 2.5) { float ce = texture2D(ruido, vec2(D.y * .9, D.x * .06)).b; f0 = vec3(.45, .455, .47) * (.8 + .4 * ce); g = .24 + .16 * ce; n = normalize(n + (ce - .5) * .1 * vec3(1., .3, 0.)); }
  else if (m < 3.5) { f0 = vec3(.42, .42, .43); g = .3; vec2 k = normalize(D.xy); float an = atan(k.y, k.x) + mira.x * .9; luces = vec3(.95, .96, 1.) * (.02 + .34 * pow(abs(cos(an - .9)), 14.) + .12 * pow(abs(cos(an + .7)), 20.)) * ao; }
  else if (m < 4.5) { luces = vec3(1., .43, .1) * (.55 + 1.5 * pulso) * (.7 + .6 * nz); }
  else if (m < 5.5) { base = vec3(.012); f0 = vec3(.035); g = .52 + .2 * r2.r; }
  else if (m < 6.5) { f0 = vec3(.74, .735, .73); g = .075 + .07 * smoothstep(.45, .75, r2.r); }
  else if (m < 7.5) { float ce = texture2D(ruido, vec2(O.x * .035 + O.z * .02, O.y * 1.4)).b, cf = texture2D(ruido, vec2(O.x * .012, O.y * .55)).g; f0 = vec3(.25, .26, .285) * (.86 + .28 * ce); g = .27 + .1 * cf; n = normalize(n + vec3(0., (ce - .5) * .045, 0.)); }
  else { // cerradura: disco torneado con la bocallave
    vec2 k = vec2(O.x, O.y + 3.05); float r = length(k), surco = texture2D(ruido, vec2(r * 1.7, .3)).b, llave = min(length(k - vec2(0., .36)) - .56, max(abs(k.x) - .2 - max(0., .36 - k.y) * .13, max(-k.y - 1.02, k.y - .36)));
    f0 = vec3(.4, .4, .41) * (.7 + .6 * surco); g = .24; vec2 t = vec2(-k.y, k.x) / (r + 1e-3); n = normalize(n + vec3(k / (r + 1e-3) * (surco - .5) * .16, 0.)); luces = vec3(.95, .96, 1.) * .2 * pow(abs(dot(k / (r + 1e-3), vec2(.52, .854) + mira.yx * .4)), 12.) * (.6 + .8 * surco) * smoothstep(0., .1, llave);
    float hueco = 1. - smoothstep(-.03, .02, llave); f0 *= 1. - hueco; ao *= 1. - hueco; luces += AMBAR * (hueco * mix(.16, 1.5, pulso) * (.35 + .65 * smoothstep(-.5, 0., llave)) + exp(-max(llave, 0.) * 5.) * (1. - hueco) * mix(.05, .75, pulso)); }
  float nv = max(dot(n, v), .001); vec3 r = reflect(-v, n);
  // Lo que tapan los dedos vecinos no se refleja
  float libre = smoothstep(-.35, .55, dot(r, b) + ao * ao * 1.1 - .25) * mix(ao, 1., .25), fre = pow(1. - nv, 5.); vec3 f = f0 + (max(vec3(1. - g), f0) - f0) * fre;
  float lejos = mix(1., .07 + .93 * exp(-dot(P.xy, P.xy) / 430.), caida), rg = clamp(g, .04, 1.);
  vec3 c = cielo(r, rg * rg * 1.5) * f * libre; c += (base + f0 * .55 * (1. - piedra)) * mate(normalize(n + b * .35)) * mix(ao, ao * ao, .5) * mix(1., 1.22, piedra);
  c *= lejos * (1. + foco);
  // La chispa (que luego es el fuego del agujero) y la luz que llevas en el cursor
  for (int i = 0; i < 2; i++) {
    vec3 L = i == 0 ? llama - P : vec3(cursor.xy, 9.) - P, co = i == 0 ? llamaC : vec3(1., .86, .7) * cursor.z * 46.; float d2 = dot(L, L); L /= sqrt(d2); float nl = dot(n, L), som = smoothstep(-.5, .35, dot(L, b) + ao * .55 - .2);
    vec3 h = normalize(L + v); float esp = ggx(max(dot(n, h), 0.), max(g, .12)) * .25 / max(.25, nv); co *= som / (d2 + (i == 0 ? 1.1 : 14.));
    c += co * max(nl, 0.) * (base * .32 + f * esp); if (piedra > .5) c += co * base * vec3(1., .42, .16) * .16 * smoothstep(-1., .3, nl); // la piedra fina deja pasar la luz
  }
  // Onda de luz al tocarse, brasas en las grietas y calor de la caída
  float ra = length(P.xy - llama.xy), ola = onda > 0. ? exp(-pow((ra - onda) * .4, 2.)) * exp(-onda * .035) : 0.;
  c += AMBAR * grieta * (ola * 2.2 + ardor * exp(-ra * ra / 30.) * .9 + smoothstep(0., .3, F.x) * 3.) + AMBAR * ola * (.12 + f0 * 1.4 + luces); c += luces;
  // Al caer se deshace en hilos que siguen la corriente
  float hilo = texture2D(ruido, vec2(O.y * .23 + O.z * .17, O.x * .013 + O.y * .02)).g * .75 + r2.b * .25, alfa = F.y > 0. ? smoothstep(-.05, .09, hilo * 1.25 - F.y * 1.15 + .12) : 1.; float t = F.x * (.86 + .3 * r2.r); float vivo = smoothstep(.12, .8, F.x + (r1.g - .5) * .5 + (r2.b - .5) * .3 + fre * .25); c = mix(c, c * .25, smoothstep(.3, .8, F.x)) + brasa(t * 1.1 - .12) * vivo * vivo * (.12 + 1.1 * hilo * hilo + .5 * fre) ; if (entero > 0.) { float h = clamp(entero * 1.5 - (r1.g * .55 + r2.r * .3 + fre * .3) * (1.35 - entero), 0., 1.25); c = mix(c, c * .12, smoothstep(.05, .5, h)) + brasa(h) * h * (.35 + .65 * nz) * (.6 + .7 * ao); }
  if (alfa < .02 || F.y > 0. && P.z < 0. && length(P.xy - hoyo.xy) < hoyo.z) discard;
  c = 1. - exp(-c * 1.18); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, 1.) * alfa;
}`;
// Chispa entre los dedos: núcleo, halo y destello alargado
const VCHISPA = `attribute vec3 a; uniform vec4 vista; uniform vec3 sitio; uniform float mide; varying vec2 q; void main() { q = a.xy; gl_Position = vec4((sitio.xy + a.xy * mide) * vista.xy + vista.zw, 0., 1.); }`;
const FCHISPA = `precision highp float; varying vec2 q; uniform float fuerza, reloj; void main() { float r = length(q), a = atan(q.y, q.x), b = max(0., 1. - r); float ray = pow(.5 + .5 * sin(a * 7. + sin(reloj * 1.7) + sin(a * 3. - reloj)), 6.);
  float nu = .0011 / (r * r + .0004), ha = b * b * b * .3, li = exp(-abs(q.y) * 90.) * pow(max(0., 1. - abs(q.x)), 4.) * .5; vec3 c = vec3(1., .9, .76) * nu * b + vec3(1., .5, .16) * (ha + ray * b * b * b * .012 / (r + .05)) + vec3(1., .7, .42) * li; c = 1. - exp(-c * fuerza); gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)) * .55); }`;
const RUIDO = `precision highp float; varying vec2 q; float h(vec2 p) { vec3 k = fract(vec3(p.xyx) * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
float n(vec2 p, float per, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 c = mod(vec4(i, i + 1.), per) + s; return mix(mix(h(c.xy), h(c.zy), f.x), mix(h(c.xw), h(c.zw), f.x), f.y); }
float nube(float per, float s) { vec2 p = q * .5 + .5; float t = 0., k = .5; for (int i = 0; i < 5; i++) { t += n(p * per, per, s) * k; per *= 2.; k *= .56; s += 17.; } return clamp((t / 1.07 - .5) * 1.5 + .5, 0., 1.); }
void main() { gl_FragColor = vec4(nube(8., 5.), nube(12., 81.), nube(16., 143.), 1.); }`;
const VPLANO = `attribute vec3 a; varying vec2 q; void main() { q = a.xy; gl_Position = vec4(a.xy, 0., 1.); }`;

export function creaSolido(gl) {
  const fina = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!fina?.precision) throw new Error('Este equipo no puede con el 3D');
  const crea = (v, f, nombres) => { const p = gl.createProgram(), piezas = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); nombres.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, piezas }; };
  const S = crea(VERT, FRAG, ['a', 'b', 'na', 'nb', 'det', 'luz']), C = crea(VCHISPA, FCHISPA, ['a']), R = crea(VPLANO, RUIDO, ['a']);
  const mira = (x) => { if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error(x.piezas.map((o) => gl.getShaderInfoLog(o)).join(' ')); x.u = {}; for (let i = 0; i < gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(x.p, i); x.u[name] = gl.getUniformLocation(x.p, name); } };
  const cuadro = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cuadro); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  const plano = () => { gl.bindBuffer(gl.ARRAY_BUFFER, cuadro); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const ruido = gl.createTexture(), fb = gl.createFramebuffer(); [S, C, R].forEach(mira); gl.bindTexture(gl.TEXTURE_2D, ruido); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ruido, 0); gl.viewport(0, 0, 512, 512); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.p); plano(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const fil = gl.getExtension('EXT_texture_filter_anisotropic'); if (fil) gl.texParameterf(gl.TEXTURE_2D, fil.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const pon = (u, vals) => { for (const k in vals) { const l = u[k], v = vals[k]; if (!l) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else gl[`uniform${v.length}fv`](l, v); } };
  return {
    sube({ datos, indices }) { const v = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW); return { v, i, n: indices.length }; },
    empieza(comunes) { gl.useProgram(S.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ruido); gl.uniform1i(S.u.ruido, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); pon(S.u, comunes); },
    pinta(m, vals) { gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); let o = 0; [3, 3, 3, 3, 3, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, CAMPOS * 4, o); o += n * 4; }); pon(S.u, vals); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); },
    acaba() { for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); },
    chispa(vals) { gl.useProgram(C.p); pon(C.u, vals); plano(); },
  };
}
