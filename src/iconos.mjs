// Iconos de acero, como el candado y la mano robot: cada uno tiene un trazo de metal y una pieza encendida. Rejilla de 24 × 24.
const ICONOS = {
  datos: ['<ellipse cx="12" cy="5.4" rx="7.5" ry="2.9" pathLength="1"/><path d="M4.5 5.4v13.2c0 1.6 3.36 2.9 7.5 2.9s7.5-1.3 7.5-2.9V5.4" pathLength="1"/>', '<path d="M4.5 12c0 1.6 3.36 2.9 7.5 2.9s7.5-1.3 7.5-2.9" pathLength="1"/>'],
  claves: ['<circle cx="7.5" cy="12" r="5" pathLength="1"/><path d="M12.5 12H22v4M17.7 12v3.2" pathLength="1"/>', '<circle cx="7.5" cy="12" r="1.2" pathLength="1"/>'],
  permisos: ['<path d="M12 2.3 4 5.4v6.1c0 5 3.3 8.4 8 10.2 4.7-1.8 8-5.2 8-10.2V5.4z" pathLength="1"/>', '<path d="m8.3 11.9 2.7 2.7 4.8-5.3" pathLength="1"/>'],
  cuentas: ['<circle cx="12" cy="7.5" r="4.6" pathLength="1"/><path d="M3.5 20.5c.5-4.3 4-6.6 8.5-6.6s8 2.3 8.5 6.6" pathLength="1"/>', '<path d="M8.5 20.5h7" pathLength="1"/>'],
  formularios: ['<rect x="2" y="6" width="20" height="12" rx="2.6" pathLength="1"/><path d="M11 12h6.5" pathLength="1"/>', '<path d="M6.6 9.4v5.2" pathLength="1"/>'],
  pagos: ['<rect x="2" y="4.5" width="20" height="15" rx="2.6" pathLength="1"/><path d="M2 9.6h20" pathLength="1"/>', '<path d="M6 15h5" pathLength="1"/>'],
  limites: ['<path d="M5 19a9.5 9.5 0 1 1 14 0" pathLength="1"/><circle cx="12" cy="12.6" r="1.4" pathLength="1"/>', '<path d="m13.1 11.5 3.3-3.3" pathLength="1"/>'],
  archivos: ['<rect x="2.5" y="3.5" width="19" height="17" rx="2.6" pathLength="1"/><path d="m2.8 17.2 5.2-5.6 4.7 4.7 3-2.9 5.5 5" pathLength="1"/>', '<circle cx="15.8" cy="8.6" r="1.4" pathLength="1"/>'],
  ia: ['<path d="M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6.5L7 21.5V17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" pathLength="1"/>', '<path d="M12 6c.5 2.7 1.3 3.5 4 4-2.7.5-3.5 1.3-4 4-.5-2.7-1.3-3.5-4-4 2.7-.5 3.5-1.3 4-4z" pathLength="1"/>'],
  paquetes: ['<path d="M12 2.2 3.3 6.8v10.4L12 21.8l8.7-4.6V6.8z" pathLength="1"/><path d="M3.3 6.8 12 11.4l8.7-4.6" pathLength="1"/>', '<path d="M12 11.6v10" pathLength="1"/>'],
  servidor: ['<rect x="2.5" y="3.2" width="19" height="7.6" rx="2.2" pathLength="1"/><rect x="2.5" y="13.2" width="19" height="7.6" rx="2.2" pathLength="1"/>', '<path d="M6.5 7h3" pathLength="1"/><path d="M6.5 17h3" pathLength="1"/>'],
  copias: ['<rect x="8" y="8" width="13.5" height="13.5" rx="2.6" pathLength="1"/><path d="M16 8V5a2.5 2.5 0 0 0-2.5-2.5H5A2.5 2.5 0 0 0 2.5 5v8.5A2.5 2.5 0 0 0 5 16h3" pathLength="1"/>', '<path d="M14.75 11.3v6.4m-2.6-2.6 2.6 2.6 2.6-2.6" pathLength="1"/>'],
  reglas: ['<path d="M14 2.2H6.4a2.2 2.2 0 0 0-2.2 2.2v15.2a2.2 2.2 0 0 0 2.2 2.2h11.2a2.2 2.2 0 0 0 2.2-2.2V8z" pathLength="1"/><path d="M14 2.2V8h5.8" pathLength="1"/>', '<path d="M8.3 13h7.4" pathLength="1"/><path d="M8.3 17.2h4.4" pathLength="1"/>'],
  capas: ['<path d="m12 2.3 9.5 4.9L12 12.1 2.5 7.2z" pathLength="1"/><path d="m2.5 12 9.5 4.9 9.5-4.9" pathLength="1"/>', '<path d="m2.5 16.8 9.5 4.9 9.5-4.9" pathLength="1"/>'],
  alerta: ['<path d="M12 2.8 1.9 20.3h20.2z" pathLength="1"/>', '<path d="M12 9.3v4.6" pathLength="1"/><path d="M12 17.1v.1" pathLength="1"/>'],
  ojo: ['<path d="M1.8 12C4.4 7.4 7.9 5 12 5s7.6 2.4 10.2 7c-2.6 4.6-6.1 7-10.2 7s-7.6-2.4-10.2-7z" pathLength="1"/>', '<circle cx="12" cy="12" r="3" pathLength="1"/>'],
  lupa: ['<circle cx="10" cy="10" r="7.2" pathLength="1"/><path d="m15.3 15.3 6.2 6.2" pathLength="1"/>', '<path d="M10 6.4A3.6 3.6 0 0 0 6.4 10" pathLength="1"/>'],
  diana: ['<circle cx="12" cy="12" r="7.6" pathLength="1"/><path d="M12 1.5v6" pathLength="1"/><path d="M12 16.5v6" pathLength="1"/><path d="M1.5 12h6" pathLength="1"/><path d="M16.5 12h6" pathLength="1"/>', '<circle cx="12" cy="12" r="1.1" pathLength="1"/>'],
  rayo: ['<path d="M13.6 1.8 4 13.6h7.2L9.9 22.2 20 10.2h-7.6z" pathLength="1"/>', ''],
  rama: ['<circle cx="6" cy="5" r="2.8" pathLength="1"/><circle cx="6" cy="19" r="2.8" pathLength="1"/><path d="M6 7.8v8.4" pathLength="1"/><path d="M18 9.8c0 5-12 2.7-12 6.4" pathLength="1"/>', '<circle cx="18" cy="7" r="2.8" pathLength="1"/>'],
  equipo: ['<rect x="2" y="15" width="7" height="6.5" rx="1.6" pathLength="1"/><rect x="15" y="15" width="7" height="6.5" rx="1.6" pathLength="1"/><path d="M12 9v3M5.5 15v-3h13v3" pathLength="1"/>', '<rect x="8.5" y="2.5" width="7" height="6.5" rx="1.6" pathLength="1"/>'],
  escaner: ['<path d="M2.5 8V5A2.5 2.5 0 0 1 5 2.5h3" pathLength="1"/><path d="M16 2.5h3A2.5 2.5 0 0 1 21.5 5v3" pathLength="1"/><path d="M21.5 16v3a2.5 2.5 0 0 1-2.5 2.5h-3" pathLength="1"/><path d="M8 21.5H5A2.5 2.5 0 0 1 2.5 19v-3" pathLength="1"/><rect x="7.3" y="7.3" width="9.4" height="9.4" rx="1.8" pathLength="1"/>', '<path d="M2.5 12h19" pathLength="1"/>'],
  matraz: ['<path d="M8.5 2.3h7" pathLength="1"/><path d="M10 2.3v6.9L4.2 18.4a2.2 2.2 0 0 0 1.9 3.4h11.8a2.2 2.2 0 0 0 1.9-3.4L14 9.2V2.3" pathLength="1"/>', '<path d="M7.6 15.7h8.8" pathLength="1"/>'],
  lista: ['<path d="M11 5.5h11" pathLength="1"/><path d="M11 12h11" pathLength="1"/><path d="M11 18.5h11" pathLength="1"/>', '<path d="m2 5.5 1.9 1.9L7.2 4" pathLength="1"/><path d="m2 12 1.9 1.9 3.3-3.4" pathLength="1"/><path d="m2 18.5 1.9 1.9L7.2 17" pathLength="1"/>'],
  terminal: ['<rect x="2" y="3.5" width="20" height="17" rx="2.6" pathLength="1"/><path d="m6.3 8.8 3.3 3.2-3.3 3.2" pathLength="1"/>', '<path d="M12.8 15.2h4.7" pathLength="1"/>'],
};
// Sombra, metal, brillo y, al señalarlo, el fuego que lo recorre
export const icono = (nombre) => {
  if (!ICONOS[nombre]) throw new Error(`Falta el icono: ${nombre}`); const [, luz] = ICONOS[nombre], m = `href="#i-${nombre}"`, l = `href="#l-${nombre}"`;
  return `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><use class="canto" ${m}/><use class="metal" stroke="url(#acero)" ${m}/><use class="filo" ${m}/>${luz ? `<use class="halo" ${l}/><use class="led" ${l}/>` : ''}<use class="fuego" stroke="url(#ascua)" ${m}/></svg>`;
};
const degradado = (id, tonos) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="3" y1="1" x2="21" y2="23">${tonos.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const piezas = (html) => { const usa = Object.keys(ICONOS).filter((n) => html.includes(`#i-${n}"`)); return usa.length ? `<defs>${degradado('acero', [[0, '#fbf8f2'], [0.22, '#b9b4aa'], [0.42, '#5d5850'], [0.5, '#e9e4da'], [0.66, '#8d877c'], [0.86, '#4a463f'], [1, '#cfc9bd']])}${degradado('ascua', [[0, '#ffe2b0'], [0.5, '#e0a458'], [1, '#a85a1c']])}${usa.map((n) => `<g id="i-${n}">${ICONOS[n][0]}</g>${ICONOS[n][1] && `<g id="l-${n}">${ICONOS[n][1]}</g>`}`).join('')}</defs>` : ''; };
const TRAZOS = {
  github: '<path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/>',
  estrella: '<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>',
  fuera: '<path d="M5 3h8v8M13 3 3 13" class="linea"/>', cierra: '<path d="m3 3 10 10M13 3 3 13" class="linea"/>',
  previa: '<path d="M10 3 5 8l5 5" class="linea"/>', siguiente: '<path d="m6 3 5 5-5 5" class="linea"/>',
  copia: '<path d="M5.5 5.5h8v8h-8zM10.500 5.500v-3h-8v8h3" class="linea"/>', baja: '<path d="M8 2v8M4.500 7 8 10.500 11.500 7M3 13.500h10" class="linea"/>',
};
// Cada trazo se dibuja una vez por página y se reutiliza con <use>.
export const trazo = (n) => `<svg class="trazo ${n}" aria-hidden="true"><use href="#t-${n}"/></svg>`;
export const trazos = (html) => `<svg class="oculto" aria-hidden="true">${piezas(html)}${Object.entries(TRAZOS).filter(([n]) => html.includes(`#t-${n}"`)).map(([n, d]) => `<symbol id="t-${n}" viewBox="0 0 16 16">${d}</symbol>`).join('')}</svg>`;
