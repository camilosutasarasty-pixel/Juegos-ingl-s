// Revisa que todo el contenido esté completo. Uso: npm run validar
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { NOMBRE_VALIDO, rutasRepetidas } from '../comun/rutas.js';
import { RAIZ, calcularIndices, carpetas, leerJson } from './generar.mjs';

const MIN_PALABRAS = 12, MAX_FOTO = 80, MAX_PORTADA = 12, MAX_AUDIO = 40; // tamaños en KB
const LADO_FOTO = 480; // píxeles
const MAX_AUDIO_FRASE = 80, MAX_LECCION = 700, MAX_ANCHO = 1000; // lecciones: KB por frase, KB de toda la página sin audios, píxeles
const LICENCIAS = /^(CC BY(-SA)? [1-4]\.\d|CC0( 1\.0)?|Dominio público|Unsplash)$/; // sin NC ni ND: las fotos se recortan
const IA = 'Canva AI'; // imágenes hechas con inteligencia artificial: no son fotos de nadie
const problemas = [];
const mal = m => problemas.push(m);
const intentar = f => { try { return f(); } catch (e) { mal(e.message); } };
const lleno = x => typeof x === 'string' && x.trim() !== '' && x === x.trim();
const buffer = r => readFileSync(RAIZ + r);

function archivos(dir) { // todos los archivos de una carpeta, con ruta desde la raíz
  if (!existsSync(RAIZ + dir)) return [];
  return readdirSync(RAIZ + dir, { withFileTypes: true })
    .flatMap(d => d.isDirectory() ? archivos(`${dir}/${d.name}`) : [`${dir}/${d.name}`]);
}
function claves(ruta, obj, permitidas) {
  for (const k of Object.keys(obj)) if (!permitidas.includes(k)) mal(`${ruta}: el dato "${k}" no hace parte del formato.`);
}
function medidas(b) { // ancho y alto de un WebP
  const tipo = b.toString('latin1', 12, 16);
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (tipo === 'VP8L') return [(b.readUInt32LE(21) & 0x3fff) + 1, (b.readUInt32LE(21) >> 14 & 0x3fff) + 1];
  return [0, 0];
}
function medio(ruta, tipo, maxKB, cabe) { // existe, es de verdad del tipo que dice y no pesa de más
  if (!existsSync(RAIZ + ruta)) return mal(`Falta ${ruta}.`);
  const b = buffer(ruta);
  const ok = tipo === 'svg' ? /^<svg [^>]*viewBox="0 0 640 280"/.test(b) && /<\/svg>\s*$/.test(b)
    : tipo === 'webp' ? b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'
    : b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
  if (!ok) mal(`${ruta} está dañado o no es ${tipo}.`);
  else if (cabe && !cabe(...medidas(b))) mal(`${ruta} mide ${medidas(b).join('×')} píxeles; revisa el tamaño en docs/FORMATOS.md.`);
  if (b.length > maxKB * 1024) mal(`${ruta} pesa ${Math.ceil(b.length / 1024)} KB; el máximo es ${maxKB} KB.`);
}

const programasEn = new Map(); // el mismo programa se llama igual en todos sus temas
const categoriasEn = new Map(); // lo mismo, por categoría

function revisarTema(id) {
  const base = `contenido/temas/${id}`, ruta = `${base}/tema.json`;
  if (!NOMBRE_VALIDO.test(id)) mal(`La carpeta ${base} solo puede tener minúsculas sin tilde, números y guiones.`);
  const t = leerJson(ruta), creditos = leerJson(`${base}/creditos.json`);
  claves(ruta, t, ['id', 'nombre', 'nombreEn', 'tipo', 'grupo', 'programa', 'programaEn', 'ficha', 'categoria', 'categoriaEn', 'orden', 'words']);
  if (t.id !== id) mal(`${ruta}: "id" debe ser "${id}", igual que la carpeta.`);
  for (const k of ['nombre', 'nombreEn']) if (!lleno(t[k])) mal(`${ruta}: falta "${k}".`);
  if (!['vocabulario', 'verbos'].includes(t.tipo)) mal(`${ruta}: "tipo" debe ser "vocabulario" o "verbos".`);
  if (t.grupo === 'programa') {
    for (const k of ['programa', 'programaEn']) if (!lleno(t[k])) mal(`${ruta}: falta "${k}".`);
    const enIngles = programasEn.get(t.programa) ?? t.programaEn;
    if (enIngles !== t.programaEn) mal(`${ruta}: "programaEn" debe ser "${enIngles}", como en los otros temas de ese programa.`);
    programasEn.set(t.programa, enIngles);
    if (!/^\d{7}$/.test(t.ficha)) mal(`${ruta}: "ficha" debe tener 7 números.`);
  } else if (t.grupo !== 'general') mal(`${ruta}: "grupo" debe ser "general" o "programa".`);
  else if ('programa' in t || 'programaEn' in t || 'ficha' in t) mal(`${ruta}: un tema general no lleva "programa", "programaEn" ni "ficha".`);
  if ('categoria' in t || 'categoriaEn' in t || 'orden' in t) {
    if (t.grupo !== 'general' || t.tipo !== 'vocabulario') mal(`${ruta}: solo los temas generales de vocabulario llevan "categoria".`);
    for (const k of ['categoria', 'categoriaEn']) if (!lleno(t[k])) mal(`${ruta}: falta "${k}".`);
    if (!Number.isInteger(t.orden)) mal(`${ruta}: "orden" debe ser un número entero.`);
    const enIngles = categoriasEn.get(t.categoria) ?? t.categoriaEn;
    if (enIngles !== t.categoriaEn) mal(`${ruta}: "categoriaEn" debe ser "${enIngles}", como en los otros temas de esa categoría.`);
    categoriasEn.set(t.categoria, enIngles);
  }
  if (!Array.isArray(t.words)) return mal(`${ruta}: falta la lista "words".`);
  if (t.words.length < MIN_PALABRAS) mal(`El tema ${id} tiene ${t.words.length} palabras; el mínimo es ${MIN_PALABRAS}.`);

  const esperados = new Set(['tema.json', 'creditos.json', 'portada.svg'].map(a => `${base}/${a}`));
  const vistos = { slug: new Set(), en: new Set(), es: new Set() };
  for (const w of t.words) {
    claves(`${ruta}, palabra "${w.en}"`, w, ['slug', 'en', 'es']);
    for (const k of ['slug', 'en', 'es']) {
      if (!lleno(w[k])) mal(`${ruta}: la palabra "${w.en || w.slug}" no tiene bien escrito "${k}".`);
      else if (vistos[k].has(w[k].toLowerCase())) mal(`En el tema ${id} se repite "${w[k]}".`);
      else vistos[k].add(w[k].toLowerCase());
    }
    if (!NOMBRE_VALIDO.test(w.slug)) { mal(`${ruta}: "${w.slug}" solo puede tener minúsculas sin tilde, números y guiones.`); continue; }
    const foto = `${base}/img/${w.slug}.webp`, audio = `${base}/audio/${w.slug}.mp3`;
    esperados.add(foto).add(audio);
    medio(foto, 'webp', MAX_FOTO, (ancho, alto) => ancho === LADO_FOTO && alto === LADO_FOTO);
    medio(audio, 'mp3', MAX_AUDIO);
    const c = Object.hasOwn(creditos, w.slug) && creditos[w.slug];
    if (!c) { mal(`La foto "${w.slug}" del tema ${id} no tiene crédito.`); continue; }
    claves(`${base}/creditos.json, "${w.slug}"`, c, ['author', 'url', 'title', 'license', 'src']);
    if (!lleno(c.author)) mal(`El crédito de "${w.slug}" (${id}) no dice el autor.`);
    if (!/^https:\/\/\S+$/.test(c.url || '')) mal(`El crédito de "${w.slug}" (${id}) no tiene un enlace https.`);
    if ((c.author === IA) !== (c.license === IA)) mal(`El crédito de "${w.slug}" (${id}): una imagen hecha con inteligencia artificial lleva "${IA}" en "author" y en "license"; una foto, su autor y su licencia.`);
    else if (c.license !== IA && !LICENCIAS.test(c.license || '')) mal(`La licencia de "${w.slug}" (${id}) no está entre las permitidas: "${c.license || 'sin licencia'}".`);
  }
  for (const s of Object.keys(creditos)) if (!vistos.slug.has(s)) mal(`Sobra el crédito "${s}" en el tema ${id}: esa palabra no existe.`);
  for (const a of archivos(base)) if (!esperados.has(a)) mal(`Sobra el archivo ${a}.`);

  revisarPortada(base);
}

function revisarPortada(base) {
  const portada = `${base}/portada.svg`;
  medio(portada, 'svg', MAX_PORTADA);
  if (existsSync(RAIZ + portada) && /<(text|image|filter|script|style|foreignObject)\b|href=/.test(buffer(portada))) mal(`${portada} es solo un dibujo: sin texto, imágenes, filtros ni enlaces.`);
}

function revisarJuego(id) {
  const base = `juegos/${id}`, ruta = `${base}/ficha.json`;
  if (!NOMBRE_VALIDO.test(id)) mal(`La carpeta ${base} solo puede tener minúsculas sin tilde, números y guiones.`);
  for (const a of ['juego.js', 'juego.css', 'portada.svg']) if (!existsSync(`${RAIZ}${base}/${a}`)) mal(`Falta ${base}/${a}.`);
  for (const a of archivos(base)) if (a !== ruta && !/^[a-z0-9-]+\.(js|css|svg)$/.test(a.slice(base.length + 1))) mal(`Sobra el archivo ${a}.`);
  const f = leerJson(ruta), n = f.necesita || {};
  claves(ruta, f, ['id', 'nombre', 'nombreEn', 'descripcion', 'descripcionEn', 'necesita', 'modos']);
  claves(`${ruta}, "necesita"`, n, ['palabras', 'foto', 'audio']);
  if (f.id !== id) mal(`${ruta}: "id" debe ser "${id}", igual que la carpeta.`);
  for (const k of ['nombre', 'nombreEn', 'descripcion', 'descripcionEn']) if (!lleno(f[k])) mal(`${ruta}: falta "${k}".`);
  if (!Number.isInteger(n.palabras) || n.palabras < 1) mal(`${ruta}: "necesita.palabras" debe ser un número entero.`);
  for (const k of ['foto', 'audio']) if (typeof n[k] !== 'boolean') mal(`${ruta}: "necesita.${k}" debe ser true o false.`);
  if (!Array.isArray(f.modos) || !f.modos.length || !f.modos.every(m => NOMBRE_VALIDO.test(m.id) && lleno(m.nombre))) mal(`${ruta}: cada modo necesita "id" y "nombre".`);
}

function revisarLeccion(id) {
  const base = `lecciones/${id}`, ruta = `${base}/ficha.json`;
  if (!NOMBRE_VALIDO.test(id)) mal(`La carpeta ${base} solo puede tener minúsculas sin tilde, números y guiones.`);
  for (const a of ['leccion.js', 'leccion.css']) if (!existsSync(`${RAIZ}${base}/${a}`)) mal(`Falta ${base}/${a}.`);
  revisarPortada(base);
  const f = leerJson(ruta), { words } = leerJson(`${base}/frases.json`);
  claves(ruta, f, ['id', 'nombre', 'nombreEn', 'descripcion', 'descripcionEn', 'seccion']);
  if (f.id !== id) mal(`${ruta}: "id" debe ser "${id}", igual que la carpeta.`);
  for (const k of ['nombre', 'nombreEn', 'descripcion', 'descripcionEn']) if (!lleno(f[k])) mal(`${ruta}: falta "${k}".`);
  if (f.seccion !== 'grammar') mal(`${ruta}: "seccion" debe ser "grammar".`);
  if (!Array.isArray(words) || !words.length) return mal(`${base}/frases.json: falta la lista "words".`);

  const audios = new Set(), dichas = new Set();
  for (const w of words) {
    claves(`${base}/frases.json, frase "${w.en}"`, w, ['slug', 'en', 'es']);
    for (const k of ['slug', 'en', 'es']) if (!lleno(w[k])) mal(`${base}/frases.json: la frase "${w.en || w.slug}" no tiene bien escrito "${k}".`);
    if (!NOMBRE_VALIDO.test(w.slug)) { mal(`${base}/frases.json: "${w.slug}" solo puede tener minúsculas sin tilde, números y guiones.`); continue; }
    const audio = `${base}/audio/${w.slug}.mp3`;
    if (audios.has(audio)) mal(`En la lección ${id} se repite "${w.slug}".`);
    if (dichas.has(w.en)) mal(`En la lección ${id} se repite la frase "${w.en}".`);
    audios.add(audio);
    dichas.add(w.en);
    medio(audio, 'mp3', MAX_AUDIO_FRASE);
  }
  let pagina = 0;
  for (const a of archivos(base)) {
    if (audios.has(a)) continue;
    pagina += statSync(RAIZ + a).size;
    const nombre = a.slice(base.length + 1);
    if (/^img\/[a-z0-9-]+\.webp$/.test(nombre)) medio(a, 'webp', MAX_FOTO, ancho => ancho > 0 && ancho <= MAX_ANCHO);
    else if (!/^([a-z0-9-]+\.(js|css)|(ficha|frases)\.json|portada\.svg|img\/[a-z0-9-]+\.svg)$/.test(nombre)) mal(`Sobra el archivo ${a}.`);
  }
  if (pagina > MAX_LECCION * 1024) mal(`La lección ${id} pesa ${Math.ceil(pagina / 1024)} KB sin contar los audios; el máximo es ${MAX_LECCION} KB.`);
}

const idsTemas = carpetas('contenido/temas'), idsJuegos = carpetas('juegos'), idsLecciones = carpetas('lecciones');
for (const id of idsTemas) intentar(() => revisarTema(id));
for (const id of idsJuegos) intentar(() => revisarJuego(id));
for (const id of idsLecciones) intentar(() => revisarLeccion(id));
const deProgramas = idsTemas.filter(id => { try { return leerJson(`contenido/temas/${id}/tema.json`).grupo === 'programa'; } catch { return false; } });
for (const r of rutasRepetidas({ juegos: idsJuegos, temas: idsTemas, programas: deProgramas, lecciones: idsLecciones })) mal(`El enlace #${r} abriría dos cosas distintas. Cambia el nombre de la carpeta del juego, del tema o de la lección.`);

intentar(() => {
  for (const [ruta, texto] of Object.entries(calcularIndices()))
    if (!existsSync(RAIZ + ruta) || readFileSync(RAIZ + ruta, 'utf8') !== texto) mal(`${ruta} está desactualizado. Ejecuta: npm run generar`);
});

const sueltos = [
  ...readdirSync(RAIZ + 'contenido').filter(a => !['temas', 'indice.json'].includes(a)).map(a => `contenido/${a}`),
  ...readdirSync(RAIZ + 'contenido/temas').filter(a => !idsTemas.includes(a)).map(a => `contenido/temas/${a}`),
  ...readdirSync(RAIZ + 'juegos').filter(a => a !== 'indice.json' && !idsJuegos.includes(a)).map(a => `juegos/${a}`),
  ...readdirSync(RAIZ + 'lecciones').filter(a => a !== 'indice.json' && !idsLecciones.includes(a)).map(a => `lecciones/${a}`),
  ...archivos('comun').filter(a => !/^comun\/([a-z0-9-]+\.(js|css)|letras\/[A-Za-z0-9-]+\.(woff2|txt))$/.test(a)),
];
for (const a of sueltos) mal(`Sobra el archivo ${a}.`);

// Datos personales. Se quitan antes las fichas del SENA y, en los créditos, los números de las fotos.
const fichas = new Set(idsTemas.map(id => { try { return leerJson(`contenido/temas/${id}/tema.json`).ficha; } catch { return ''; } }));
const CORREO = /[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i;
const NUMERO = /(?<![\w.])(\d{7,}|\d{1,3}(\.\d{3}){2,3}|3\d{2}[ -]\d{3}[ -]?\d{4})(?!\w|\.\d)/g;
const publicos = [...['index.html', 'README.md', 'CLAUDE.md'].filter(a => existsSync(RAIZ + a)),
  ...['contenido', 'juegos', 'lecciones', 'comun', 'docs', 'pruebas'].flatMap(archivos)].filter(a => /\.(html|js|mjs|css|svg|json|md|txt)$/.test(a));
for (const a of publicos) {
  const texto = readFileSync(RAIZ + a, 'utf8');
  const correo = texto.match(CORREO);
  if (correo) mal(`${a} contiene un correo electrónico: ${correo[0]}`);
  if (a.endsWith('/creditos.json')) continue;
  for (const [n] of texto.matchAll(NUMERO)) if (!fichas.has(n)) mal(`${a} contiene un número que parece un documento o un teléfono: ${n}`);
}

if (problemas.length) {
  console.error(`Hay ${problemas.length} ${problemas.length === 1 ? 'cosa' : 'cosas'} por corregir:`);
  for (const p of problemas) console.error('- ' + p);
  process.exit(1);
}
const peso = ['contenido', 'lecciones'].flatMap(archivos).reduce((s, a) => s + statSync(RAIZ + a).size, 0);
console.log(`Todo bien: ${idsTemas.length} temas, ${idsJuegos.length} ${idsJuegos.length === 1 ? 'juego' : 'juegos'}, ${idsLecciones.length} ${idsLecciones.length === 1 ? 'lección' : 'lecciones'}, ${(peso / 1048576).toFixed(1)} MB de contenido.`);
