// Direcciones de la página: lo que va después de "#".
// Lo usan el sitio y herramientas/validar.mjs, para que los dos lean igual los enlaces.

export const NOMBRE_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Las páginas fijas del sitio. Ningún juego, tema ni lección puede producir uno de estos enlaces. */
export const PAGINAS = ['vocabulary', 'verbs', 'grammar', 'program', 'creditos'];

/** Nombre para el enlace, sin "#": '' = portada. */
export const nombreRuta = (juegoId = '', temaId = '') => temaId ? `${juegoId}-${temaId}` : juegoId;
export const rutaPrograma = temaId => `program-${temaId}`;

/**
 * Lee un enlace. Compara con los nombres que existen; nunca parte el texto por los guiones.
 * @param {string} hash  location.hash, con o sin "#"
 * @param {{juegos?:string[], temas?:string[], programas?:string[], lecciones?:string[]}} hay  los `id` que existen;
 *   `programas` son los de los temas de grupo "programa"
 * @returns {{tipo:'inicio'|'desconocida'}|{tipo:'pagina',pagina:string}|{tipo:'programa',tema:string}|{tipo:'leccion',leccion:string}
 *   |{tipo:'juego',juego:string}|{tipo:'partida',juego:string,tema:string}}
 */
export function leerRuta(hash, { juegos = [], temas = [], programas = [], lecciones = [] } = {}) {
  const nombre = String(hash || '').replace(/^#/, '').toLowerCase();
  if (!nombre) return { tipo: 'inicio' };
  if (PAGINAS.includes(nombre)) return { tipo: 'pagina', pagina: nombre };
  if (lecciones.includes(nombre)) return { tipo: 'leccion', leccion: nombre };
  if (juegos.includes(nombre)) return { tipo: 'juego', juego: nombre };
  const programa = programas.find(t => rutaPrograma(t) === nombre);
  if (programa) return { tipo: 'programa', tema: programa };
  for (const juego of juegos) {
    const tema = temas.find(t => nombreRuta(juego, t) === nombre);
    if (tema) return { tipo: 'partida', juego, tema };
  }
  return { tipo: 'desconocida' };
}

/** Enlaces que podrían abrir dos cosas distintas. Vacío = todo bien. */
export function rutasRepetidas({ juegos = [], temas = [], programas = [], lecciones = [] }) {
  const todas = [...PAGINAS, ...lecciones, ...programas.map(rutaPrograma), ...juegos.flatMap(j => ['', ...temas].map(t => nombreRuta(j, t)))];
  return [...new Set(todas.filter((n, i) => todas.indexOf(n) !== i))];
}
