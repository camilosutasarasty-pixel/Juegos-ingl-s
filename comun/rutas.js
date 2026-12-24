// Direcciones de la página: lo que va después de "#".
// Lo usan el sitio y herramientas/validar.mjs, para que los dos lean igual los enlaces.

export const NOMBRE_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CREDITOS = 'creditos';

/** Nombre para el enlace, sin "#": '' = portada. */
export const nombreRuta = (juegoId = '', temaId = '') => temaId ? `${juegoId}-${temaId}` : juegoId;

/**
 * Lee un enlace. Compara con los nombres que existen; nunca parte el texto por los guiones.
 * @param {string} hash  location.hash, con o sin "#"
 * @param {string[]} juegos  ids de los juegos
 * @param {string[]} temas  ids de los temas
 * @returns {{tipo:'inicio'|'creditos'|'desconocida'}|{tipo:'juego',juego:string}|{tipo:'partida',juego:string,tema:string}}
 */
export function leerRuta(hash, juegos, temas) {
  const nombre = String(hash || '').replace(/^#/, '').toLowerCase();
  if (!nombre) return { tipo: 'inicio' };
  if (nombre === CREDITOS) return { tipo: 'creditos' };
  if (juegos.includes(nombre)) return { tipo: 'juego', juego: nombre };
  for (const juego of juegos) {
    if (!nombre.startsWith(juego + '-')) continue;
    const tema = nombre.slice(juego.length + 1);
    if (temas.includes(tema)) return { tipo: 'partida', juego, tema };
  }
  return { tipo: 'desconocida' };
}

/** Enlaces que podrían abrir dos cosas distintas. Vacío = todo bien. */
export function rutasRepetidas(juegos, temas) {
  const vistas = new Set([CREDITOS]), repetidas = new Set();
  for (const j of juegos) for (const t of ['', ...temas]) {
    const n = nombreRuta(j, t);
    if (vistas.has(n)) repetidas.add(n);
    vistas.add(n);
  }
  return [...repetidas];
}
