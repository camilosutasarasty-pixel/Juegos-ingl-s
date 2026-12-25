// Escribe contenido/indice.json, juegos/indice.json y lecciones/indice.json a partir de las carpetas,
// y version.json con comun/version.js, que cambian cuando cambia la página: así cada celular sabe que debe actualizarse.
// Uso: npm run generar
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RAIZ = fileURLToPath(new URL('..', import.meta.url));

export function leerJson(ruta) {
  let texto;
  try { texto = readFileSync(RAIZ + ruta, 'utf8'); } catch { throw new Error(`Falta el archivo ${ruta}.`); }
  try { return JSON.parse(texto); } catch { throw new Error(`${ruta} está mal escrito: revisa comas y comillas.`); }
}

export const carpetas = ruta => !existsSync(RAIZ + ruta) ? [] : readdirSync(RAIZ + ruta, { withFileTypes: true })
  .filter(d => d.isDirectory()).map(d => d.name).sort();

const texto = lista => !lista.length ? '[]\n' : '[\n' + lista.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n';
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es') || (a.id < b.id ? -1 : 1);

/** Los archivos que forman la página, sin fotos ni audios. Son los que un celular vuelve a pedir cuando hay cambios. */
function archivosDeLaPagina() {
  const de = (dir, tipo) => readdirSync(RAIZ + dir).filter(a => tipo.test(a)).sort().map(a => `${dir}/${a}`);
  return ['index.html', ...de('comun', /\.(js|css)$/),
    ...carpetas('juegos').flatMap(c => de(`juegos/${c}`, /\.(js|css)$/)),
    ...carpetas('lecciones').flatMap(c => de(`lecciones/${c}`, /\.(js|css)$|^frases\.json$/)),
    ...carpetas('contenido/temas').map(c => `contenido/temas/${c}/tema.json`)].filter(a => a !== 'comun/version.js');
}

/** Devuelve { archivo: texto } de todo lo que se genera. */
export function calcularIndices() {
  const temas = carpetas('contenido/temas').map(c => {
    const base = `contenido/temas/${c}/`, t = leerJson(base + 'tema.json');
    if (!Array.isArray(t.words) || typeof t.nombre !== 'string') throw new Error(`${base}tema.json no tiene "nombre" o "words".`);
    const con = (dir, ext) => t.words.filter(w => existsSync(`${RAIZ}${base}${dir}/${w.slug}.${ext}`)).length;
    return {
      id: t.id, nombre: t.nombre, nombreEn: t.nombreEn, tipo: t.tipo, grupo: t.grupo, programa: t.programa, programaEn: t.programaEn, categoria: t.categoria, categoriaEn: t.categoriaEn,
      palabras: t.words.length, fotos: con('img', 'webp'), audios: con('audio', 'mp3'), orden: t.orden,
    };
  }).sort((a, b) => (a.grupo === 'programa') - (b.grupo === 'programa')
    || (a.categoria || 'ÿ').localeCompare(b.categoria || 'ÿ', 'es') || (a.orden || 0) - (b.orden || 0) || porNombre(a, b))
    .map(({ orden, ...t }) => t);
  const fichas = lugar => carpetas(lugar).map(c => {
    const f = leerJson(`${lugar}/${c}/ficha.json`);
    if (typeof f.nombre !== 'string') throw new Error(`${lugar}/${c}/ficha.json no tiene "nombre".`);
    return f;
  }).sort(porNombre);
  const indices = { 'contenido/indice.json': texto(temas), 'juegos/indice.json': texto(fichas('juegos')), 'lecciones/indice.json': texto(fichas('lecciones')) };
  const archivos = archivosDeLaPagina(), huella = createHash('sha256');
  for (const a of archivos) huella.update(a).update(readFileSync(RAIZ + a));
  for (const t of Object.values(indices)) huella.update(t);
  const version = huella.digest('base64url').slice(0, 10);
  return {
    ...indices,
    'comun/version.js': `// Lo escribe \`npm run generar\`. No se edita a mano.\nexport const VERSION = '${version}';\n`,
    'version.json': JSON.stringify({ version, archivos: [...archivos, ...Object.keys(indices), 'comun/version.js'] }) + '\n',
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    for (const [ruta, t] of Object.entries(calcularIndices())) {
      writeFileSync(RAIZ + ruta, t);
      console.log(`Listo: ${ruta}`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
