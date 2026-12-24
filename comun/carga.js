// Todo lo que se descarga: índices, temas, fotos, audios y créditos.
import { el } from './ui.js';

const carpeta = temaId => `contenido/temas/${temaId}/`;
export const rutaPortada = temaId => carpeta(temaId) + 'portada.jpg';
const espera = ms => new Promise(r => setTimeout(r, ms));

/** Pide un archivo. Falla si no llega en `ms` o si llegó una página de error (wifi con registro). */
async function pedir(url, leer, ms = 20000) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), ms);
  try {
    const r = await fetch(url, { signal: corte.signal });
    if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`No llegó ${url}`);
    return await leer(r);
  } finally { clearTimeout(reloj); }
}
const json = url => pedir(url, r => r.json());

export async function cargarIndices() {
  const [temas, juegos] = await Promise.all([json('contenido/indice.json'), json('juegos/indice.json')]);
  return { temas, juegos };
}

const TEMAS = new Map(), RECURSOS = new Map();

export async function cargarTema(id) {
  if (TEMAS.has(id)) return TEMAS.get(id);
  const t = await json(carpeta(id) + 'tema.json');
  const tema = { ...t, words: t.words.map(w => ({
    ...w, foto: `${carpeta(id)}img/${w.slug}.jpg`, audio: `${carpeta(id)}audio/${w.slug}.mp3`,
  })) };
  TEMAS.set(id, tema);
  return tema;
}

/** Empieza a cargar fotos y audios del tema. Si ya se había pedido, solo repite lo que falló. */
export function prepararRecursos(tema) {
  if (!RECURSOS.has(tema.id)) RECURSOS.set(tema.id, crearRecursos(tema));
  const { recursos, pedirFaltantes } = RECURSOS.get(tema.id);
  pedirFaltantes();
  return recursos;
}

function crearRecursos(tema) {
  // Por palabra: img, foto = 'no' | 'pidiendo' | 'si' | 'mal', y lo mismo para el audio.
  const estado = new Map(tema.words.map(p => [p.slug, { foto: 'no', audio: 'no' }]));
  const de = p => estado.get(p.slug);
  const oyentes = new Set();

  function pedirFoto(p) {
    const e = de(p);
    e.foto = 'pidiendo';
    if (!e.img) {
      e.img = new Image();
      e.img.draggable = false;
    }
    const img = e.img;
    e.llegada = new Promise(listo => {
      const fin = como => () => {
        e.foto = como;
        // Si ya estaba en pantalla, en su lugar queda la traducción.
        if (como === 'mal' && img.isConnected) img.replaceWith(sinFoto(p));
        listo();
        oyentes.forEach(f => f());
      };
      img.onload = fin('si');
      img.onerror = fin('mal');
    });
    img.src = p.foto;
  }
  // Los audios quedan en memoria para que cada palabra suene sin demora.
  function pedirAudio(p) {
    const e = de(p);
    e.audio = 'pidiendo';
    e.sonido = pedir(p.audio, r => r.arrayBuffer())
      .then(b => { e.url = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); e.audio = 'si'; })
      .catch(() => { e.audio = 'mal'; });
  }
  function pedirFaltantes() {
    for (const p of tema.words) {
      const e = de(p);
      if (e.foto === 'no' || e.foto === 'mal') pedirFoto(p);
      if (e.audio === 'no' || e.audio === 'mal') pedirAudio(p);
    }
  }
  const sinFoto = p => el('span', { class: 'sinfoto' }, p.es);
  const hayFoto = p => de(p).foto === 'si';

  const recursos = {
    total: tema.words.length,
    hechas: () => tema.words.filter(p => /si|mal/.test(de(p).foto)).length,
    completo: () => tema.words.every(hayFoto),
    hayFoto,
    async listo(alAvanzar) {
      pedirFaltantes();
      const todos = tema.words.map(de);
      if (alAvanzar) { oyentes.add(alAvanzar); alAvanzar(); }
      await Promise.all([
        Promise.race([Promise.all(todos.map(e => e.llegada)), espera(20000)]),
        Promise.race([Promise.all(todos.map(e => e.sonido)), espera(8000)]),
      ]);
      oyentes.delete(alAvanzar);
    },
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
      tema, slug, foto: `${carpeta(tema.id)}img/${slug}.jpg`,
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
