// Arranque, portada, temas de un juego, créditos y cambio de pantalla.
import * as audio from './audio.js';
import { cargarCreditos, cargarIndices, cargarTema, prepararRecursos, rutaPortada, sirve } from './carga.js';
import { DIBUJOS, PORTADA } from './dibujos.js';
import * as progreso from './progreso.js';
import { leerRuta, nombreRuta } from './rutas.js';
import * as ui from './ui.js';

const { el, icono, bi } = ui;
const NOMBRE_SITIO = 'Word Splash!';
const TITULO_PORTADA = document.title;
const pantalla = document.getElementById('pantalla');
const deTexto = html => document.createRange().createContextualFragment(html);

let indices = null;       // {temas, juegos}
let turno = 0;            // cambia con cada pantalla; lo que llegue tarde se descarta
let desmontar = null, estiloJuego = null;

document.body.prepend(
  deTexto(`${DIBUJOS}<svg class="roca" aria-hidden="true"><rect width="100%" height="100%" fill="url(#pared)"/></svg>`),
  el('button', { class: 'saltar', type: 'button', on: () => pantalla.focus() }, bi('Skip to content', 'Saltar al contenido')));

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
  if (estiloJuego) estiloJuego.remove();
  estiloJuego = null;
}

/** Muestra lo que pide el enlace. `primera`: recién abierta la página, no se mueve el foco. */
async function mostrar({ primera = false } = {}) {
  const yo = ++turno, vigente = () => yo === turno;
  const enfocar = () => { if (!primera) ui.enfocarTitulo(pantalla); };
  limpiar();
  try {
    if (!indices) {
      ponerCargando('Loading the games', 'Cargando los juegos');
      const nuevos = await cargarIndices();
      if (!vigente()) return;
      indices = nuevos;
    }
    const { juegos, temas } = indices;
    const ruta = leerRuta(location.hash, juegos.map(j => j.id), temas.map(t => t.id));
    const juego = juegos.find(j => j.id === ruta.juego), tema = temas.find(t => t.id === ruta.tema);

    if (ruta.tipo === 'creditos') await abrirCreditos(vigente);
    else if (ruta.tipo === 'juego') poner(pantallaJuego(juego), `${juego.nombreEn} (${juego.nombre})`);
    else if (ruta.tipo === 'partida' && sirve(juego, tema)) return await abrirPartida(juego, tema, vigente);
    else {
      const nota = ruta.tipo === 'desconocida' ? ['That link does not exist. Choose one from the list.', 'Ese enlace no existe. Elige uno de la lista.']
        : ruta.tipo === 'partida' ? [`“${tema.nombreEn}” is not in this game yet. Choose another topic.`, `“${tema.nombre}” todavía no está en este juego. Elige otro tema.`] : null;
      if (nota) history.replaceState(null, '', location.pathname + location.search);
      poner(portada({ nota }));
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
    el('button', { class: 'btn fuerte', type: 'button', on: () => mostrar() }, bi('Try again', 'Intentar de nuevo')),
    leerRuta(location.hash, [], []).tipo !== 'inicio' && el('a', { class: 'enlace', href: '#' }, bi('Back to home', 'Volver al inicio'))));
  ui.enfocarTitulo(pantalla);
}

/* ---------- portada ---------- */

const GENERAL = 'general';

/** Programas que se pueden elegir. Salen de los temas; el vocabulario general va de último. */
function programas() {
  const lista = [];
  for (const t of indices.temas) {
    if (t.grupo === 'programa' && !lista.some(p => p.id === t.programa)) lista.push({ id: t.programa, nombre: t.programa, nombreEn: t.programaEn, foto: rutaPortada(t.id) });
  }
  const general = indices.temas.find(t => t.grupo === GENERAL);
  if (general) lista.push({ id: GENERAL, nombre: 'Vocabulario general', nombreEn: 'General vocabulary', foto: rutaPortada(general.id) });
  return lista;
}
const elegido = () => programas().find(p => p.id === progreso.programa());

function imagen(src, atributos) {
  const img = el('img', { alt: '', ...atributos, src });
  img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
  return img;
}

function portada({ nota, cambiando = false } = {}) {
  const { juegos } = indices, mio = elegido();
  const secciones = el('div', { class: 'ancho' },
    nota && seccionNota(nota),
    mio && !cambiando ? seccionMiPrograma(mio) : seccionElegir(mio),
    juegos.length === 1 ? seccionesTemas(juegos[0]) : seccionJuegos(juegos),
    el('p', { class: 'grupo' }, el('a', { class: 'enlace', href: '#creditos' }, bi('Credits', 'Créditos'))));
  return el('div', { class: 'portada' },
    el('header', { class: 'poster' }, deTexto(PORTADA),
      el('div', { class: 'ancho' }, titular(), el('p', { lang: 'es' }, '¡Zambúllete en el inglés!'))),
    secciones);
}

/** El nombre del sitio con las letras salpicadas. El lector de pantalla lo lee como una sola frase. */
function titular() {
  let n = 0;
  return el('h1', { tabindex: '-1', lang: 'en' }, el('span', { class: 'sr' }, NOMBRE_SITIO),
    el('span', { class: 'letras', 'aria-hidden': 'true' }, NOMBRE_SITIO.split(' ').map((palabra, i) => [i > 0 && ' ',
      el('span', {}, [...palabra].map(letra => el('i', { style: `--n:${n++}` }, letra)))])));
}

function seccionNota([en, es]) {
  const caja = el('div', { class: 'nota', role: 'status' }, el('p', {}, bi(en, es, { soloEs: true })),
    el('button', { class: 'redondo', type: 'button', 'aria-label': 'Cerrar aviso', on: () => { caja.remove(); ui.enfocarTitulo(pantalla); } }, icono('i-no')));
  return caja;
}

function seccionMiPrograma(mio) {
  return el('section', { class: 'grupo' }, el('div', { class: 'miprograma' },
    imagen(mio.foto, { width: 52, height: 52 }),
    el('p', {}, bi(['You study ', el('b', {}, mio.nombreEn)], `Estudias ${mio.nombre}`)),
    el('button', { class: 'enlace', type: 'button', 'aria-label': 'Cambiar de programa', on: () => {
      poner(portada({ cambiando: true }));
      pantalla.querySelector('.programas [aria-pressed="true"]').focus();
    } }, bi('Change', 'Cambiar'))));
}

function seccionElegir(mio) {
  return el('section', { class: 'grupo' }, el('h2', {}, bi('What do you study?', '¿Qué estudias?')),
    el('ul', { class: 'programas' }, programas().map(p => el('li', {},
      el('button', { type: 'button', 'aria-pressed': String(p === mio || p.id === mio?.id), on: () => {
        progreso.ponerPrograma(p.id);
        poner(portada());
        pantalla.querySelector('.miprograma .enlace').focus();
        ui.anunciar(`Elegiste ${p.nombre}.`);
      } }, imagen(p.foto, { width: 52, height: 52 }), bi(p.nombreEn, p.nombre), icono('i-si'))))));
}

function seccionJuegos(juegos) {
  return el('section', { class: 'grupo' }, el('h2', {}, bi('Games', 'Juegos')),
    el('ul', { class: 'juegos' }, juegos.map(j => el('li', {},
      el('a', { class: 'carta', href: '#' + nombreRuta(j.id) },
        imagen(`juegos/${j.id}/portada.svg`, { width: 640, height: 360, loading: 'lazy' }),
        el('span', { class: 'pie' }, el('b', {}, bi(j.nombreEn, j.nombre)), bi(j.descripcionEn, j.descripcion)))))));
}

/* ---------- temas de un juego ---------- */

/** Primero el programa elegido, luego el vocabulario general y al final los demás programas. */
function seccionesTemas(juego) {
  const mio = elegido(), temas = indices.temas.filter(t => sirve(juego, t));
  const esMio = t => t.grupo === 'programa' && t.programa === mio?.id;
  const grupos = [
    ['Your program', 'Tu programa', temas.filter(esMio)],
    ['General vocabulary', 'Vocabulario general', temas.filter(t => t.grupo !== 'programa')],
    [...(mio && mio.id !== GENERAL ? ['Other programs', 'Otros programas'] : ['Training programs', 'Programas de formación']), temas.filter(t => t.grupo === 'programa' && !esMio(t))],
  ].filter(([, , lista]) => lista.length);
  if (!grupos.length) return el('p', { class: 'grupo' }, bi('This game has no topics yet.', 'Este juego todavía no tiene temas.'));
  return grupos.map(([en, es, lista]) => el('section', { class: 'grupo' }, el('h2', {}, bi(en, es)),
    el('ul', { class: 'temas' }, lista.map(t => cartaTema(juego, t)))));
}

function cartaTema(juego, tema) {
  const nombre = nombreRuta(juego.id, tema.id);
  return el('li', { style: 'display:flex;flex-direction:column' },
    el('a', { class: 'tema', href: '#' + nombre, style: 'height:auto;flex:1' },
      el('span', { class: 'foto' }, imagen(rutaPortada(tema.id), { loading: 'lazy', width: 280, height: 280 })),
      el('span', { class: 'pie' }, el('b', {}, bi(tema.nombreEn, tema.nombre)), el('span', { class: 'logros' },
        ui.estrellas(progreso.estrellas(juego.id, tema.id)), progreso.ganoDificil(juego.id, tema.id) && ui.insigniaDificil()))),
    el('button', { class: 'enlace', type: 'button', style: 'align-self:center;margin-top:5px',
      'aria-label': `Copiar enlace de ${tema.nombre}`, on: e => copiarEnlace(nombre, tema, e.currentTarget) }, bi('Copy link', 'Copiar enlace')));
}

function pantallaJuego(juego) {
  return el('section', { class: 'pantalla' },
    franja(juego.nombreEn, juego.nombre),
    el('div', { class: 'ancho' }, el('p', { style: 'padding-top:20px' }, bi(juego.descripcionEn, juego.descripcion)), seccionesTemas(juego)),
    el('p', { style: 'height:28px' }));
}

const franja = (en, es) => el('header', { class: 'franja' }, el('div', { class: 'ancho' },
  el('a', { class: 'redondo', href: '#', 'aria-label': 'Volver al inicio' }, icono('i-casa')),
  el('h1', { tabindex: '-1' }, bi(en, es))));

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

/* ---------- partida ---------- */

let intentos = 0; // tras una falla se pide con otra dirección: el navegador recuerda los módulos que fallaron

function cargarEstilo(href) {
  return new Promise((listo, mal) => {
    estiloJuego = el('link', { rel: 'stylesheet', href });
    estiloJuego.addEventListener('load', listo);
    estiloJuego.addEventListener('error', () => mal(new Error(`No llegó ${href}`)));
    document.head.append(estiloJuego);
  });
}

async function abrirPartida(juego, temaIndice, vigente) {
  ponerCargando(`Loading ${temaIndice.nombreEn}`, `Cargando ${temaIndice.nombre}`);
  const base = `juegos/${juego.id}/`, otra = intentos ? `?intento=${intentos}` : '';
  let tarde;
  const partes = Promise.all([
    import(new URL(`${base}juego.js${otra}`, document.baseURI).href),
    cargarTema(temaIndice.id).then(tema => ({ tema, recursos: vigente() ? prepararRecursos(tema, progreso.segunTurno(tema.id, ui.mezclar(tema.words))) : null })),
    cargarEstilo(base + 'juego.css'),
  ]);
  const limite = new Promise((_, mal) => { tarde = setTimeout(() => mal(new Error('Tardó demasiado')), 30000); });
  let modulo, tema, recursos;
  try {
    [modulo, { tema, recursos }] = await Promise.race([partes, limite]);
  } catch (e) {
    intentos++;
    throw e;
  } finally { clearTimeout(tarde); }
  if (!vigente()) return;

  const contenedor = el('div', { class: `juego-${juego.id}` });
  poner(contenedor, `${temaIndice.nombreEn} (${temaIndice.nombre})`);
  desmontar = modulo.montar(contenedor, {
    ficha: juego,
    tema,
    recursos,
    audio: {
      desbloquear: audio.desbloquear,
      decir: (palabra, { alSonar, alFallar } = {}) => audio.decir(palabra, { alSonar, alFallar, fuente: recursos.sonido(palabra) }),
      callar: audio.callar,
      acierto: audio.acierto,
    },
    progreso: progreso.progresoDe(juego.id, tema.id),
    ir: { inicio: () => irA(''), juego: () => irA(nombreRuta(juego.id)) },
    ui,
  });
}

/* ---------- créditos ---------- */

const enlaceFuera = (url, texto) => (/^https?:\/\//i.test(url || '')
  ? el('a', { href: url, target: '_blank', rel: 'noopener' }, texto) : texto);

function licencia(nombre = '') {
  const cc = nombre.match(/^CC (BY(?:-SA)?) (\d\.\d)$/i);
  if (cc) return enlaceFuera(`https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/`, nombre);
  return /^CC0/i.test(nombre) ? enlaceFuera('https://creativecommons.org/publicdomain/zero/1.0/', nombre) : nombre;
}

async function abrirCreditos(vigente) {
  ponerCargando('Loading the credits', 'Cargando los créditos');
  const creditos = await cargarCreditos();
  if (!vigente()) return;
  const temas = [...new Set(creditos.map(c => c.tema))];
  poner(el('section', { class: 'pantalla' }, franja('Credits', 'Créditos'),
    el('div', { class: 'ancho cuerpo' },
      el('section', {}, el('h2', {}, bi('Photos', 'Fotos')),
        el('p', {}, bi('Thank you to the people who shared their photos. We cropped them all to a square and made them smaller for this page.',
          'Gracias a quienes compartieron sus fotos. Todas se recortaron en forma cuadrada y se redujeron de tamaño para esta página.'))),
      temas.map(t => el('section', {}, el('h2', {}, bi(t.nombreEn, t.nombre)),
        el('ul', { class: 'fuentes' }, creditos.filter(c => c.tema === t).map(c => el('li', {},
          imagen(c.foto, { loading: 'lazy', width: 60, height: 60 }),
          el('div', {}, el('b', { lang: 'en' }, c.slug.replaceAll('-', ' ')), enlaceFuera(c.url, c.title || bi('See the photo', 'Ver la foto')),
            bi([`Photo by ${c.author || 'unknown author'}. License: `, licencia(c.license)], `Foto de ${c.author || 'autor desconocido'}. Licencia: ${c.license}`))))))),
      el('section', { class: 'fuentes' }, el('h2', {}, bi('Voice and fonts', 'Voz y letras')),
        el('p', {}, bi(['We recorded the words with ', enlaceFuera('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro'),
          ', a computer voice. License: ', enlaceFuera('https://www.apache.org/licenses/LICENSE-2.0', 'Apache 2.0'), '.'],
        'Las palabras se grabaron con Kokoro, una voz hecha por computador. Licencia: Apache 2.0.')),
        el('p', {}, bi(['The fonts are Grandstander and Atkinson Hyperlegible. License: ', enlaceFuera('https://openfontlicense.org/', 'SIL Open Font License 1.1'), '.'],
          'Las letras son Grandstander y Atkinson Hyperlegible. Licencia: SIL Open Font License 1.1.'))),
      el('section', {}, el('h2', {}, bi('About this page', 'Sobre esta página')),
        el('p', {}, bi('An instructor made it to help you practice English. It is not an official SENA page.', 'La hizo un instructor para que practiques inglés. No es una página oficial del SENA.'))))),
  'Credits (Créditos)');
}

/* ---------- arranque ---------- */

addEventListener('hashchange', () => mostrar());
mostrar({ primera: true });
