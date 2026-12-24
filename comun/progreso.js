// Lo que la página recuerda en este celular: programa elegido, estrellas y palabras por repasar.
// Si el navegador no deja guardar, todo sigue funcionando y se olvida al cerrar.

const CLAVE = 'juegos-ingles-v1';
const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const textos = x => (Array.isArray(x) ? [...new Set(x.filter(s => typeof s === 'string'))] : []);
export const DIFICULTADES = ['sin-reloj', 'normal', 'dificil'];
const limpiarEstrellas = n => (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0);

function leer() {
  let g = {};
  try { g = objeto(JSON.parse(localStorage.getItem(CLAVE))); } catch { /* dañado o sin permiso */ }
  return {
    programa: typeof g.programa === 'string' && g.programa ? g.programa : null,
    soloEscuchar: g.soloEscuchar === true,
    // Antes solo existía "sinReloj"; quien lo tenía activo sigue sin reloj.
    dificultad: DIFICULTADES.includes(g.dificultad) ? g.dificultad : g.sinReloj === true ? 'sin-reloj' : 'normal',
    estrellas: Object.fromEntries(Object.entries(objeto(g.estrellas)).map(([k, n]) => [k, limpiarEstrellas(n)])),
    ganoDificil: Object.fromEntries(Object.entries(objeto(g.ganoDificil)).filter(([, si]) => si === true)),
    porRepasar: Object.fromEntries(Object.entries(objeto(g.porRepasar)).map(([k, l]) => [k, textos(l)])),
  };
}
let datos = leer();
// Otra pestaña guardó algo: se toma, para no borrarlo después.
addEventListener('storage', e => { if (e.key === CLAVE || e.key === null) datos = leer(); });

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* se queda en memoria */ }
}
const clave = (juegoId, temaId) => `${juegoId}-${temaId}`;

export const programa = () => datos.programa;
export function ponerPrograma(p) { datos.programa = p || null; guardar(); }
export const soloEscuchar = () => datos.soloEscuchar;
export function ponerSoloEscuchar(si) { datos.soloEscuchar = !!si; guardar(); }
export const dificultad = () => datos.dificultad;
export function ponerDificultad(d) { datos.dificultad = DIFICULTADES.includes(d) ? d : 'normal'; guardar(); }
export const ganoDificil = (juegoId, temaId) => datos.ganoDificil[clave(juegoId, temaId)] === true;
export const estrellas = (juegoId, temaId) => limpiarEstrellas(datos.estrellas[clave(juegoId, temaId)]);
export const porRepasar = temaId => textos(datos.porRepasar[temaId]);

export function registrarPartida(juegoId, temaId, { estrellas: n, dificil = false, falladas = [], aciertos = [] } = {}) {
  if (n !== undefined) datos.estrellas[clave(juegoId, temaId)] = Math.max(estrellas(juegoId, temaId), limpiarEstrellas(n));
  if (dificil && n > 0) datos.ganoDificil[clave(juegoId, temaId)] = true;
  const nuevas = textos([...falladas].reverse()); // la última fallada queda primera
  const viejas = porRepasar(temaId).filter(s => !nuevas.includes(s) && !aciertos.includes(s));
  datos.porRepasar[temaId] = [...nuevas, ...viejas];
  guardar();
}

export const progresoDe = (juegoId, temaId) => ({
  estrellas: () => estrellas(juegoId, temaId),
  ganoDificil: () => ganoDificil(juegoId, temaId),
  porRepasar: () => porRepasar(temaId),
  registrarPartida: partida => registrarPartida(juegoId, temaId, partida),
  soloEscuchar,
  ponerSoloEscuchar,
  dificultad,
  ponerDificultad,
});
