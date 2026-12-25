// Arranque, menú, páginas del sitio, créditos y cambio de pantalla.
import { actualizar } from './actualizar.js';
import * as audio from './audio.js';
import { cargarCreditos, cargarFrases, cargarIndices, cargarTema, carpetaLeccion, prepararRecursos, rutaPortada, sirve } from './carga.js';
import { DIBUJOS, PORTADA } from './dibujos.js';
import * as progreso from './progreso.js';
import { leerRuta, nombreRuta, rutaPrograma } from './rutas.js';
import * as ui from './ui.js';

const { el, icono, bi } = ui;
const NOMBRE_SITIO = 'Word Splash!';
const TITULO_PORTADA = document.title;
const pantalla = document.getElementById('pantalla');
const deTexto = html => document.createRange().createContextualFragment(html);

let indices = null;       // {temas, juegos, lecciones}
let turno = 0;            // cambia con cada pantalla; lo que llegue tarde se descarta
let desmontar = null, estiloPropio = null;

/* ---------- secciones, menú y pie ---------- */

// Las páginas que agrupan contenido. El enlace es la clave.
const SECCIONES = {
  vocabulary: { en: 'Vocabulary', es: 'Vocabulario', textoEn: 'Everyday words with pictures and sound: food and the house.', texto: 'Palabras de todos los días con imágenes y audio: la comida y la casa.' },
  verbs: { en: 'Verbs', es: 'Verbos', textoEn: 'Actions you do every day.', texto: 'Acciones de todos los días.' },
  grammar: { en: 'Grammar', es: 'Gramática', textoEn: 'Short lessons with examples and practice.', texto: 'Lecciones cortas con ejemplos y práctica.' },
};
const MENU = [['', 'Home', 'Inicio'], ...Object.entries(SECCIONES).map(([id, s]) => [id, s.en, s.es]), ['program', 'My program', 'Mi programa']];

const menu = el('header', { class: 'sitio' }, el('div', { class: 'ancho' },
  el('a', { class: 'marca', href: '#', lang: 'en', 'aria-hidden': 'true', tabindex: '-1' }, icono('delfin', 'delfin'), NOMBRE_SITIO),
  el('nav', { 'aria-label': 'Menú del sitio' }, el('ul', {}, MENU.map(([id, en, es]) => el('li', {}, el('a', { href: '#' + id, 'data-menu': id }, bi(en, es))))))));
const pie = el('footer', { class: 'pie-sitio' }, el('div', { class: 'ancho' },
  el('p', {}, bi('An instructor made this page to help you practice English. It is not an official SENA page.', 'La hizo un instructor para que practiques inglés. No es una página oficial del SENA.')),
  el('a', { class: 'enlace', href: '#creditos' }, bi('Credits', 'Créditos'))));

pantalla.before(
  deTexto(`${DIBUJOS}<svg class="roca" aria-hidden="true"><rect width="100%" height="100%" fill="url(#pared)"/></svg>`),
  el('button', { class: 'saltar', type: 'button', on: () => pantalla.focus() }, bi('Skip to content', 'Saltar al contenido')), menu);
pantalla.after(pie);

/** Marca en el menú la parte del sitio donde se está. "My program" abre el programa elegido. */
function marcarMenu(activa) {
  for (const a of menu.querySelectorAll('[data-menu]')) {
    const id = a.getAttribute('data-menu');
    if (id === 'program') a.setAttribute('href', '#' + (elegido() ? rutaPrograma(elegido().id) : 'program'));
    if (id === activa) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

/** El enlace de la página donde está un tema. */
const paginaDe = tema => (tema.grupo === 'programa' ? rutaPrograma(programaDe(tema).id) : tema.tipo === 'verbos' ? 'verbs' : 'vocabulary');
const parteDelMenu = pagina => (pagina === 'program' || (elegido() && pagina === rutaPrograma(elegido().id)) ? 'program' : pagina);

/* ---------- cambio de pantalla ---------- */

const irA = nombre => { location.hash = nombre; };

function poner(nodo, titulo) {
  document.title = titulo ? `${titulo} - ${NOMBRE_SITIO}` : TITULO_PORTADA;
  pantalla.replaceChildren(nodo);
}

function limpiar() {
  if (desmontar) try { desmontar(); } catch (e) { console.error(e); }
  desmontar = null;
  audio.callar();
  for (const d of document.querySelectorAll('dialog[open]')) d.close(''); // antes de mover el foco al título nuevo
  if (estiloPropio) estiloPropio.remove();
  estiloPropio = null;
}

/** Muestra lo que pide el enlace. `primera`: recién abierta la página, no se mueve el foco. */
async function mostrar({ primera = false } = {}) {
  const yo = ++turno, vigente = () => yo === turno;
  const enfocar = () => { if (!primera) ui.enfocarTitulo(pantalla); };
  limpiar();
  try {
    if (!indices) {
      ponerCargando('Loading the page', 'Cargando la página');
      const nuevos = await cargarIndices();
      if (!vigente()) return;
      indices = nuevos;
    }
    const { juegos, temas, lecciones } = indices, ids = lista => lista.map(x => x.id);
    const ruta = leerRuta(location.hash, { juegos: ids(juegos), temas: ids(temas), programas: ids(temas.filter(t => t.grupo === 'programa')), lecciones: ids(lecciones) });
    const juego = juegos.find(j => j.id === ruta.juego), tema = temas.find(t => t.id === ruta.tema);

    if (ruta.tipo === 'pagina') {
      marcarMenu(ruta.pagina);
      if (ruta.pagina === 'creditos') await abrirCreditos(vigente);
      else if (ruta.pagina === 'program') poner(paginaElegir(), 'My program (Mi programa)');
      else poner(paginaSeccion(ruta.pagina), `${SECCIONES[ruta.pagina].en} (${SECCIONES[ruta.pagina].es})`);
    } else if (ruta.tipo === 'programa') {
      const p = programaDe(tema);
      if (!elegido()) progreso.ponerPrograma(p.nombre); // quien llega por el enlace de su instructor no tiene que elegir
      marcarMenu(parteDelMenu(rutaPrograma(p.id)));
      poner(paginaPrograma(p), `${p.nombreEn} (${p.nombre})`);
    } else if (ruta.tipo === 'leccion') {
      marcarMenu('grammar');
      return await abrirLeccion(lecciones.find(l => l.id === ruta.leccion), vigente);
    } else if (ruta.tipo === 'juego') {
      marcarMenu();
      poner(paginaJuego(juego), `${juego.nombreEn} (${juego.nombre})`);
    } else if (ruta.tipo === 'partida' && sirve(juego, tema)) {
      marcarMenu(parteDelMenu(paginaDe(tema)));
      return await abrirPartida(juego, tema, vigente);
    } else {
      // un enlace recién publicado no existe en la versión que el celular tenía guardada
      if (ruta.tipo === 'desconocida' && await actualizar({ yaMismo: true })) return;
      if (!vigente()) return;
      const nota = ruta.tipo === 'desconocida' ? ['That link does not exist. Choose an option on this page.', 'Ese enlace no existe. Elige una opción de esta página.']
        : ruta.tipo === 'partida' ? [`“${tema.nombreEn}” is not in this game yet. Choose another topic.`, `“${tema.nombre}” todavía no está en este juego. Elige otro tema.`] : null;
      if (nota) history.replaceState(null, '', location.pathname + location.search);
      marcarMenu('');
      poner(portada(nota));
    }
    if (vigente()) enfocar();
  } catch (e) {
    if (!vigente()) return;
    console.error(e);
    limpiar();
    ponerSinConexion();
  }
}

function ponerCargando(en, es) {
  poner(el('div', { class: 'estado', role: 'status' }, icono('delfin', 'delfin nada'), el('h2', {}, bi(en, es, { soloEs: true }))));
}

function ponerSinConexion() {
  poner(el('div', { class: 'estado', role: 'alert' }, icono('delfin', 'delfin'),
    el('h1', { tabindex: '-1' }, bi('We could not load this', 'No se pudo cargar', { soloEs: true })),
    el('p', {}, bi('Check your data or Wi-Fi and try again.', 'Revisa tus datos o el wifi y vuelve a intentar.', { soloEs: true })),
    el('button', { class: 'btn fuerte', type: 'button', on: () => mostrar() }, bi('Try again', 'Intentar de nuevo'))));
  ui.enfocarTitulo(pantalla);
}

/* ---------- programas ---------- */

/** Los programas salen de los temas. El `id` es el de su tema de vocabulario: con él se arma su enlace. */
function programas() {
  const lista = [];
  for (const t of indices.temas.filter(x => x.grupo === 'programa')) {
    let p = lista.find(x => x.nombre === t.programa);
    if (!p) lista.push(p = { nombre: t.programa, nombreEn: t.programaEn, temas: [] });
    p.temas.push(t);
  }
  return lista.map(p => ({ ...p, id: (p.temas.find(t => t.tipo !== 'verbos') || p.temas[0]).id }));
}
const elegido = () => (indices ? programas().find(p => p.nombre === progreso.programa()) : null);
const programaDe = tema => programas().find(p => p.nombre === tema.programa);

function listaProgramas() {
  const mio = elegido();
  return el('ul', { class: 'programas' }, programas().map(p => el('li', {},
    el('a', { href: '#' + rutaPrograma(p.id), 'aria-current': p.nombre === mio?.nombre && 'true', on: () => progreso.ponerPrograma(p.nombre) },
      imagen(rutaPortada(p.id), { width: 60, height: 60 }), bi(p.nombreEn, p.nombre), icono('i-si')))));
}

const cartaPrograma = p => carta('#' + rutaPrograma(p.id), rutaPortada(p.id), p.nombreEn, p.nombre, 'Vocabulary and verbs for your work.', 'Vocabulario y verbos para tu trabajo.');

const paginaElegir = () => pagina('My program', 'Mi programa', null,
  grupo('What do you study?', '¿Qué estudias?', listaProgramas()));

function paginaPrograma(p) {
  const mio = p.nombre === elegido()?.nombre;
  const partes = [['Vocabulary', 'Vocabulario', p.temas.filter(t => t.tipo !== 'verbos')], ['Verbs', 'Verbos', p.temas.filter(t => t.tipo === 'verbos')]];
  return pagina(p.nombreEn, p.nombre, null,
    partes.map(([en, es, temas]) => grupoTemas(en, es, temas)),
    otrosJuegos(),
    el('p', { class: 'grupo acciones' },
      !mio && el('button', { class: 'btn', type: 'button', on: () => {
        progreso.ponerPrograma(p.nombre);
        mostrar();
        ui.anunciar(`Tu programa ahora es ${p.nombre}.`);
      } }, bi('This is my program', 'Este es mi programa')),
      el('a', { class: 'enlace', href: '#program' }, mio ? bi('Change program', 'Cambiar de programa') : bi('See all programs', 'Ver todos los programas'))));
}

/* ---------- piezas de las páginas ---------- */

function imagen(src, atributos) {
  const img = el('img', { alt: '', ...atributos, src });
  img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
  return img;
}

/** Una página del sitio: franja con el título y contenido que se desplaza. */
function pagina(en, es, texto, ...contenido) {
  return el('section', { class: 'pantalla' },
    el('header', { class: 'franja' }, el('div', { class: 'ancho' }, el('h1', { tabindex: '-1' }, bi(en, es)))),
    el('div', { class: 'ancho pagina' }, texto && el('p', {}, bi(...texto)), contenido));
}

const grupo = (en, es, ...contenido) => el('section', { class: 'grupo' }, el('h2', {}, bi(en, es)), contenido);

/** Entrada a una parte del sitio: dibujo, nombre y una línea que dice qué hay. */
const carta = (href, foto, nombreEn, nombre, textoEn, texto) => el('a', { class: 'carta', href },
  imagen(foto, { width: 640, height: 280, loading: 'lazy' }),
  el('span', { class: 'pie' }, el('b', {}, bi(nombreEn, nombre)), bi(textoEn, texto)));

// Las tarjetas de tema abren este juego. Si algún día un tema no le sirve, abren el primero que pueda usarlo.
const JUEGO_PRINCIPAL = 'palabra-y-foto';
const juegoPara = tema => [...indices.juegos].sort((a, b) => (b.id === JUEGO_PRINCIPAL) - (a.id === JUEGO_PRINCIPAL)).find(j => sirve(j, tema));

/** Los demás juegos: practican los mismos temas de otra manera. */
const otrosJuegos = () => {
  const otros = indices.juegos.filter(j => j.id !== JUEGO_PRINCIPAL);
  return otros.length > 0 && grupo('Practice in another way', 'Practica de otra manera', el('div', { class: 'juegos secciones' }, otros.map(cartaJuego)));
};
const cartaJuego = j => carta('#' + nombreRuta(j.id), `juegos/${j.id}/portada.svg`, j.nombreEn, j.nombre, j.descripcionEn, j.descripcion);

/** Tarjetas de temas; `junto`: más pequeñas, de a dos en el celular. Sin `juego`, cada una abre el principal. Un tema a medio hacer no sale. */
function grupoTemas(en, es, temas, juego, junto = false) {
  const listos = temas.map(t => [juego || juegoPara(t), t]).filter(([j, t]) => j && sirve(j, t));
  return listos.length > 0 && grupo(en, es, listaTemas(listos, junto));
}
const listaTemas = (pares, junto) => el('ul', { class: junto ? 'temas juntos' : 'temas' }, pares.map(([juego, t]) => cartaTema(nombreRuta(juego.id, t.id), t, rutaPortada(t.id),
  progreso.estrellas(juego.id, t.id), progreso.ganoDificil(juego.id, t.id))));

/** Tarjeta de un tema o de una lección, con sus estrellas y el botón para compartirla. */
function cartaTema(enlace, { nombre, nombreEn, descripcion, descripcionEn }, foto, estrellas, dificil) {
  return el('li', {},
    el('a', { class: 'tema', href: '#' + enlace }, imagen(foto, { loading: 'lazy', width: 640, height: 280 }),
      el('b', {}, bi(nombreEn, nombre)), descripcion && el('span', { class: 'sobre' }, bi(descripcionEn, descripcion)),
      el('span', { class: 'logros' }, ui.estrellas(estrellas), dificil && ui.insigniaDificil())),
    el('button', { class: 'enlace', type: 'button', 'aria-label': `Copiar enlace de ${nombre}`,
      on: e => copiarEnlace(enlace, { nombre, nombreEn }, e.currentTarget) }, bi('Copy link', 'Copiar enlace')));
}

/* ---------- portada ---------- */

function portada(nota) {
  const { juegos } = indices, mio = elegido();
  return el('div', { class: 'portada' },
    el('header', { class: 'poster' }, deTexto(PORTADA),
      el('div', { class: 'ancho' }, titular(), el('p', { lang: 'es' }, '¡Zambúllete en el inglés!'))),
    el('div', { class: 'ancho' },
      nota && avisoNota(nota),
      mio ? grupo('Your program', 'Tu programa', el('div', { class: 'juegos secciones' }, cartaPrograma(mio)),
        el('a', { class: 'enlace', href: '#program' }, bi('Change program', 'Cambiar de programa')))
        : grupo('What do you study?', '¿Qué estudias?', listaProgramas()),
      grupo('English for everyone', 'Inglés para todos', el('ul', { class: 'juegos secciones' },
        Object.entries(SECCIONES).map(([id, s]) => el('li', {}, carta('#' + id, fotoSeccion(id), s.en, s.es, s.textoEn, s.texto))))),
      juegos.length > 1 && grupo('Games', 'Juegos', el('ul', { class: 'juegos' }, juegos.map(j => el('li', {}, cartaJuego(j)))))));
}

/** El nombre del sitio con las letras salpicadas. El lector de pantalla lo lee como una sola frase. */
function titular() {
  let n = 0;
  return el('h1', { tabindex: '-1', lang: 'en' }, el('span', { class: 'sr' }, NOMBRE_SITIO),
    el('span', { class: 'letras', 'aria-hidden': 'true' }, NOMBRE_SITIO.split(' ').map((palabra, i) => [i > 0 && ' ',
      el('span', {}, [...palabra].map(letra => el('i', { style: `--n:${n++}` }, letra)))])));
}

function avisoNota([en, es]) {
  const caja = el('div', { class: 'nota', role: 'status' }, el('p', {}, bi(en, es, { soloEs: true })),
    el('button', { class: 'redondo', type: 'button', 'aria-label': 'Cerrar aviso', on: () => { caja.remove(); ui.enfocarTitulo(pantalla); } }, icono('i-no')));
  return caja;
}

/* ---------- secciones y temas de un juego ---------- */

const temasGenerales = tipo => indices.temas.filter(t => t.grupo !== 'programa' && (t.tipo === 'verbos') === (tipo === 'verbos'));
const temasDe = seccion => temasGenerales(seccion === 'verbs' ? 'verbos' : 'vocabulario');

/** El vocabulario general, repartido en sus categorías ("Food", "The house"); lo que no tiene categoría va al final. */
function gruposVocabulario(juego) {
  const temas = temasGenerales('vocabulario'), nombres = [...new Set(temas.map(t => t.categoria))];
  return nombres.map(c => {
    const suyos = temas.filter(t => t.categoria === c), sueltos = nombres.length > 1 ? ['More topics', 'Más temas'] : ['Vocabulary', 'Vocabulario'];
    return grupoTemas(...(c ? [suyos[0].categoriaEn, c] : sueltos), suyos, juego, true);
  });
}

/** El dibujo de una sección es el de lo primero que tiene. */
function fotoSeccion(id) {
  const primero = id === 'grammar' ? indices.lecciones[0] : temasDe(id)[0];
  return !primero ? 'juegos/palabra-y-foto/portada.svg' : id === 'grammar' ? carpetaLeccion(primero.id) + 'portada.svg' : rutaPortada(primero.id);
}

function paginaSeccion(id) {
  const s = SECCIONES[id], mio = elegido();
  const lista = id === 'grammar'
    ? indices.lecciones.length > 0 && el('ul', { class: 'temas' }, indices.lecciones.map(l => cartaTema(l.id, l, carpetaLeccion(l.id) + 'portada.svg', progreso.progresoDeLeccion(l.id).estrellas())))
    : id === 'vocabulary' ? gruposVocabulario()
    : listaTemas(temasDe(id).map(t => [juegoPara(t), t]).filter(([j]) => j));
  return pagina(s.en, s.es, [s.textoEn, s.texto],
    lista || el('p', {}, bi('There is nothing here yet.', 'Todavía no hay nada aquí.')),
    id !== 'grammar' && otrosJuegos(),
    id !== 'grammar' && mio && grupo('For your program', 'Para tu programa', el('div', { class: 'juegos secciones' }, cartaPrograma(mio))));
}

/** Todos los temas de un juego. */
function paginaJuego(juego) {
  const mio = elegido(), suyos = p => indices.temas.filter(t => t.grupo === 'programa' && (t.programa === mio?.nombre) === p);
  const grupos = [
    grupoTemas('Your program', 'Tu programa', suyos(true), juego),
    ...gruposVocabulario(juego),
    grupoTemas('Verbs', 'Verbos', temasGenerales('verbos'), juego),
    grupoTemas(...(mio ? ['Other programs', 'Otros programas'] : ['Training programs', 'Programas de formación']), suyos(false), juego),
  ].filter(Boolean);
  return pagina(juego.nombreEn, juego.nombre, [juego.descripcionEn, juego.descripcion],
    grupos.length ? grupos : el('p', {}, bi('This game has no topics yet.', 'Este juego todavía no tiene temas.')));
}

/* ---------- compartir ---------- */

async function copiarEnlace(nombre, tema, boton) {
  const url = `${location.origin}${location.pathname}#${nombre}`;
  try {
    await navigator.clipboard.writeText(url);
    boton.replaceChildren(bi('Link copied', 'Enlace copiado'));
    ui.anunciar('Enlace copiado');
    setTimeout(() => { boton.replaceChildren(bi('Copy link', 'Copiar enlace')); }, 2500);
  } catch {
    mostrarEnlace(url, tema);
  }
}

/** Si el navegador no deja copiar, el enlace queda a la vista y seleccionado. */
function mostrarEnlace(url, tema) {
  const campo = el('input', { type: 'text', readonly: true, value: url, 'aria-label': 'Enlace',
    style: 'width:100%;margin-top:12px;padding:12px;font:inherit;border:2px solid;border-radius:12px' });
  const d = el('dialog', { 'aria-labelledby': 'dlg-enlace' }, el('h2', { id: 'dlg-enlace' }, bi(tema.nombreEn, tema.nombre)),
    el('p', {}, bi('Press and hold the link to copy it.', 'Mantén presionado el enlace para copiarlo.')), campo,
    el('button', { class: 'btn fuerte', type: 'button', on: () => d.close() }, bi('Done', 'Listo')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  campo.focus();
  campo.select();
}

/* ---------- juegos y lecciones ---------- */

let intentos = 0; // tras una falla se pide con otra dirección: el navegador recuerda los módulos que fallaron

function cargarEstilo(href) {
  return new Promise((listo, mal) => {
    estiloPropio = el('link', { rel: 'stylesheet', href });
    estiloPropio.addEventListener('load', listo);
    estiloPropio.addEventListener('error', () => mal(new Error(`No llegó ${href}`)));
    document.head.append(estiloPropio);
  });
}

/** Trae el código, el estilo y los datos de un juego o de una lección. Falla si en 30 segundos no han llegado. */
async function traer(base, archivo, datos) {
  let tarde;
  const limite = new Promise((_, mal) => { tarde = setTimeout(() => mal(new Error('Tardó demasiado')), 30000); });
  try {
    return await Promise.race([limite, Promise.all([
      import(new URL(`${base}${archivo}.js${intentos ? `?intento=${intentos}` : ''}`, document.baseURI).href),
      datos,
      cargarEstilo(`${base}${archivo}.css`),
    ])]);
  } catch (e) {
    intentos++;
    throw e;
  } finally { clearTimeout(tarde); }
}

/** Lo de audio.js que usan juegos y lecciones. `fuente` dice de dónde sale el sonido de una palabra. */
const audioPara = fuente => ({
  desbloquear: audio.desbloquear,
  decir: (palabra, { lento, alSonar, alFallar } = {}) => audio.decir(palabra, { lento, alSonar, alFallar, fuente: fuente(palabra) }),
  callar: audio.callar,
  acierto: audio.acierto,
});

async function abrirPartida(juego, temaIndice, vigente) {
  ponerCargando(`Loading ${temaIndice.nombreEn}`, `Cargando ${temaIndice.nombre}`);
  const [modulo, { tema, recursos }] = await traer(`juegos/${juego.id}/`, 'juego', cargarTema(temaIndice.id)
    .then(t => ({ tema: t, recursos: vigente() ? prepararRecursos(t, progreso.segunTurno(t.id, ui.mezclar(t.words))) : null })));
  if (!vigente()) return;

  const contenedor = el('div', { class: `juego-${juego.id}` });
  poner(contenedor, `${temaIndice.nombreEn} (${temaIndice.nombre})`);
  desmontar = modulo.montar(contenedor, {
    ficha: juego,
    tema,
    recursos,
    audio: audioPara(recursos.sonido),
    progreso: progreso.progresoDe(juego.id, tema.id),
    ir: { inicio: () => irA(''), juego: () => irA(juego.id === JUEGO_PRINCIPAL ? paginaDe(temaIndice) : nombreRuta(juego.id)) },
    ui,
  });
}

async function abrirLeccion(leccion, vigente) {
  ponerCargando(`Loading ${leccion.nombreEn}`, `Cargando ${leccion.nombre}`);
  const base = carpetaLeccion(leccion.id);
  const [modulo, frases] = await traer(base, 'leccion', cargarFrases(leccion.id));
  if (!vigente()) return;

  const contenedor = el('div', { class: `leccion-${leccion.id}` });
  poner(contenedor, `${leccion.nombreEn} (${leccion.nombre})`);
  desmontar = modulo.montar(contenedor, {
    ficha: leccion,
    base,
    frases,
    audio: audioPara(frase => frase.audio),
    progreso: progreso.progresoDeLeccion(leccion.id),
    ir: { inicio: () => irA(''), seccion: () => irA(leccion.seccion) },
    ui,
  });
}

/* ---------- créditos ---------- */

const enlaceFuera = (url, texto) => (/^https?:\/\//i.test(url || '')
  ? el('a', { href: url, target: '_blank', rel: 'noopener' }, texto) : texto);

function licencia(nombre = '') {
  const cc = nombre.match(/^CC (BY(?:-SA)?) (\d\.\d)$/i);
  if (cc) return enlaceFuera(`https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/`, nombre);
  if (nombre === 'Unsplash') return enlaceFuera('https://unsplash.com/license', nombre);
  return /^CC0/i.test(nombre) ? enlaceFuera('https://creativecommons.org/publicdomain/zero/1.0/', nombre) : nombre;
}

async function abrirCreditos(vigente) {
  ponerCargando('Loading the credits', 'Cargando los créditos');
  const creditos = await cargarCreditos();
  if (!vigente()) return;
  const temas = [...new Set(creditos.map(c => c.tema))];
  const ia = () => enlaceFuera('https://www.canva.com/ai-image-generator/', 'Canva AI');
  const persona = c => el('li', {},
    imagen(c.foto, { loading: 'lazy', width: 60, height: 60 }),
    el('div', {}, el('b', { lang: 'en' }, c.slug.replaceAll('-', ' ')), enlaceFuera(c.url, c.title || bi('See the photo', 'Ver la foto')),
      bi([`Photo by ${c.author || 'unknown author'}. License: `, licencia(c.license)], `Foto de ${c.author || 'autor desconocido'}. Licencia: ${c.license}`)));
  // Las hechas con inteligencia artificial van juntas: todas dicen lo mismo y nadie las fotografió.
  const hechas = lista => lista.length > 0 && el('div', { class: 'hechas' },
    el('p', {}, bi(['AI-generated pictures, made with ', ia(), '. They are not real photos.'], 'Imágenes generadas con inteligencia artificial, hechas con Canva AI. No son fotos reales.')),
    el('ul', {}, lista.map(c => el('li', {}, imagen(c.foto, { loading: 'lazy', width: 60, height: 60 }), el('b', { lang: 'en' }, c.slug.replaceAll('-', ' '))))));
  poner(el('section', { class: 'pantalla' }, el('header', { class: 'franja' }, el('div', { class: 'ancho' }, el('h1', { tabindex: '-1' }, bi('Credits', 'Créditos')))),
    el('div', { class: 'ancho cuerpo creditos' },
      el('section', {}, el('h2', {}, bi('Pictures', 'Imágenes')),
        el('p', {}, bi('Thank you to the people who shared their photos. We cropped them all to a square and made them smaller for this page.',
          'Gracias a quienes compartieron sus fotos. Todas se recortaron en forma cuadrada y se redujeron de tamaño para esta página.')),
        el('p', {}, bi(['Some pictures are not photos: we made them with artificial intelligence, with ', ia(), '. Each topic says which ones. The pictures in the grammar lessons are our own or made with Canva AI. Some of ours include a capybara made with Canva AI.'],
          'Algunas imágenes no son fotos: se hicieron con inteligencia artificial, con Canva AI. Cada tema dice cuáles. Las imágenes de las lecciones de gramática son nuestras o se hicieron con Canva AI. Algunas de las nuestras incluyen un chigüiro hecho con Canva AI.'))),
      temas.map(t => {
        const suyas = creditos.filter(c => c.tema === t), fotos = suyas.filter(c => c.license !== 'Canva AI');
        return el('section', {}, el('h2', {}, bi(t.nombreEn, t.nombre)),
          fotos.length > 0 && el('ul', { class: 'fuentes' }, fotos.map(persona)), hechas(suyas.filter(c => !fotos.includes(c))));
      }),
      el('section', { class: 'fuentes' }, el('h2', {}, bi('Voice and fonts', 'Voz y letras')),
        el('p', {}, bi(['We recorded the words and sentences with ', enlaceFuera('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro'),
          ', a computer voice. License: ', enlaceFuera('https://www.apache.org/licenses/LICENSE-2.0', 'Apache 2.0'), '.'],
        'Las palabras y las frases se grabaron con Kokoro, una voz hecha por computador. Licencia: Apache 2.0.')),
        el('p', {}, bi(['The fonts are Grandstander and Atkinson Hyperlegible. License: ', enlaceFuera('https://openfontlicense.org/', 'SIL Open Font License 1.1'), '.'],
          'Las letras son Grandstander y Atkinson Hyperlegible. Licencia: SIL Open Font License 1.1.'))))),
  'Credits (Créditos)');
}

/* ---------- arranque ---------- */

addEventListener('hashchange', () => { mostrar(); actualizar(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizar(); });
mostrar({ primera: true });
actualizar();
