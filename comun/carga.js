// Todo lo que se descarga: índices, temas, lecciones, fotos, audios y créditos.
import { el } from './ui.js';

const carpeta = temaId => `contenido/temas/${temaId}/`;
export const rutaPortada = temaId => carpeta(temaId) + 'portada.svg';
export const carpetaLeccion = id => `lecciones/${id}/`;

/** Pide un archivo. Falla si no llega en `ms` o si llegó una página de error (wifi con registro). */
async function pedir(url, leer, ms = 20000, corte = new AbortController()) {
  const reloj = setTimeout(() => corte.abort(), ms);
  try {
    const r = await fetch(url, { signal: corte.signal });
    if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`No llegó ${url}`);
    return await leer(r);
  } finally { clearTimeout(reloj); }
}
const json = url => pedir(url, r => r.json());

export async function cargarIndices() {
  const [temas, juegos, lecciones] = await Promise.all(['contenido', 'juegos', 'lecciones'].map(c => json(c + '/indice.json')));
  return { temas, juegos, lecciones };
}

const TEMAS = new Map(), RECURSOS = new Map(), FRASES = new Map();

/** Las frases de una lección, con la dirección de su audio. Los audios se piden al tocarlos, no antes. */
export async function cargarFrases(id) {
  if (!FRASES.has(id)) {
    const { words } = await json(carpetaLeccion(id) + 'frases.json');
    FRASES.set(id, words.map(w => ({ ...w, audio: `${carpetaLeccion(id)}audio/${w.slug}.mp3` })));
  }
  return FRASES.get(id);
}

export async function cargarTema(id) {
  if (TEMAS.has(id)) return TEMAS.get(id);
  const t = await json(carpeta(id) + 'tema.json');
  const tema = { ...t, words: t.words.map(w => ({
    ...w, foto: `${carpeta(id)}img/${w.slug}.webp`, audio: `${carpeta(id)}audio/${w.slug}.mp3`,
  })) };
  TEMAS.set(id, tema);
  return tema;
}

/** Empieza a cargar fotos y audios del tema, en el `orden` dado. Si ya se había pedido, solo repite lo que falló. */
export function prepararRecursos(tema, orden) {
  if (!RECURSOS.has(tema.id)) RECURSOS.set(tema.id, crearRecursos(tema, orden));
  const { recursos, pedirFaltantes } = RECURSOS.get(tema.id);
  pedirFaltantes();
  return recursos;
}

const A_LA_VEZ = 3, ESPERA = 15000;

function crearRecursos(tema, orden) {
  // Por palabra, foto y audio: 'no' (falta) | 'si' | 'mal'. Al reintentar siguen en 'mal' hasta que lleguen.
  const estado = new Map(tema.words.map(p => {
    const img = new Image();
    img.draggable = false;
    return [p.slug, { img, foto: 'no', audio: 'no' }];
  }));
  const de = p => estado.get(p.slug);
  const oyentes = new Set();
  const avisar = () => oyentes.forEach(f => f());
  const sinFoto = p => el('span', { class: 'sinfoto' }, p.es);
  const hayFoto = p => de(p).foto === 'si';
  const lista = p => de(p).foto !== 'no' && de(p).audio !== 'no';

  function pedirFoto(p, e, corte) {
    const { img } = e;
    return new Promise(listo => {
      const fin = como => {
        clearTimeout(reloj);
        img.onload = img.onerror = null;
        if (como === 'mal') {
          img.removeAttribute('src'); // corta la descarga que no avanza
          if (img.isConnected) img.replaceWith(sinFoto(p)); // si ya estaba en pantalla, queda la traducción
        }
        e.foto = como;
        listo();
        avisar();
      };
      const reloj = setTimeout(fin, ESPERA, 'mal');
      corte.signal.addEventListener('abort', () => { if (img.onload) fin('mal'); });
      img.onload = () => fin('si');
      img.onerror = () => fin('mal');
      img.src = p.foto;
    });
  }
  // Los audios quedan en memoria para que cada palabra suene sin demora.
  const pedirAudio = (p, e, corte) => pedir(p.audio, r => r.arrayBuffer(), ESPERA, corte)
    .then(b => { e.url = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); e.audio = 'si'; })
    .catch(() => { e.audio = 'mal'; });

  // Una sola fila para todo el tema: pocas palabras a la vez, cada una con su foto y su audio,
  // para que las primeras lleguen completas pronto.
  let fila = [], activas = 0;
  async function siguiente() {
    const p = fila.shift(), e = de(p), corte = new AbortController();
    e.corte = corte;
    activas++;
    await Promise.all([e.foto !== 'si' && pedirFoto(p, e, corte), e.audio !== 'si' && pedirAudio(p, e, corte)]);
    activas--;
    if (e.corte === corte) e.corte = null;
    avanzar();
    avisar();
  }
  function avanzar() { while (activas < A_LA_VEZ && fila.length) siguiente(); }
  function adelantar(palabras) { fila = [...palabras.filter(p => fila.includes(p)), ...fila.filter(p => !palabras.includes(p))]; }
  function pedirFaltantes(primero = []) {
    fila.push(...orden.filter(p => (de(p).foto !== 'si' || de(p).audio !== 'si') && !de(p).corte && !fila.includes(p)));
    adelantar(primero);
    avanzar();
  }

  const recursos = {
    total: tema.words.length,
    orden,
    hayFoto,
    lista,
    pedir: pedirFaltantes,
    adelantar,
    reintentar(primero) {
      for (const p of tema.words) {
        const e = de(p);
        if (e.corte) { e.corte.abort(); e.corte = null; }
        if (e.foto === 'mal') e.foto = 'no';
        if (e.audio === 'mal') e.audio = 'no';
      }
      pedirFaltantes(primero);
    },
    alLlegar(f) { oyentes.add(f); return () => oyentes.delete(f); },
    foto(p, alt) {
      const e = de(p);
      if (e.foto === 'mal') return sinFoto(p);
      e.img.alt = alt;
      return e.img;
    },
    sonido: p => de(p).url || p.audio,
  };
  return { recursos, pedirFaltantes };
}

export async function cargarCreditos() {
  const { temas } = await cargarIndices();
  const partes = await Promise.all(temas.map(async tema => {
    const c = await json(carpeta(tema.id) + 'creditos.json');
    return Object.entries(c).map(([slug, x]) => ({
      tema, slug, foto: `${carpeta(tema.id)}img/${slug}.webp`,
      author: x.author, url: x.url, title: x.title, license: x.license,
    }));
  }));
  return partes.flat();
}

/** ¿Este tema tiene lo que el juego necesita? */
export function sirve(ficha, tema) {
  const { palabras = 1, foto, audio } = ficha.necesita || {};
  return tema.palabras >= palabras && (!foto || tema.fotos >= palabras) && (!audio || tema.audios >= palabras);
}
