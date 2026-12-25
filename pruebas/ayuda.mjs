// Lo que comparten las pruebas: contenido real, vigilancia de errores y cómo se juega cada juego.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { loQueSeArma } from '../juegos/escucha-y-escribe/juego.js';

export { expect };
const archivo = ruta => readFileSync(new URL('../' + ruta, import.meta.url));
const json = ruta => JSON.parse(archivo(ruta));
export const TEMAS = json('contenido/indice.json');
export const JUEGOS = json('juegos/indice.json');
export const LECCIONES = json('lecciones/indice.json');
export const palabrasDe = tema => json(`contenido/temas/${tema}/tema.json`).words;
export const creditosDe = tema => json(`contenido/temas/${tema}/creditos.json`);
export const CLAVE = 'juegos-ingles-v1';

// Toda prueba falla si la página pide algo a otro sitio o deja errores en la consola.
// Las pruebas sin conexión apagan solo lo segundo con test.use({ conErrores: true }).
export const test = base.extend({
  conErrores: [false, { option: true }],
  page: async ({ page, baseURL, conErrores }, use) => {
    const errores = [], fuera = [], sitio = new URL(baseURL).origin;
    page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
    page.on('pageerror', e => errores.push(String(e)));
    page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(sitio)) fuera.push(r.url()); });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.ultimoSonido = this.src; return play.call(this); };
    });
    await page.clock.install(); // las pausas y los relojes se adelantan, no se esperan
    await use(page);
    expect(fuera, 'direcciones de otros sitios').toEqual([]);
    if (!conErrores) expect(errores, 'errores en la consola').toEqual([]);
  },
});

/** Un botón por su texto en español. Los que llevan texto dicen primero el inglés: "Play Jugar". */
export const boton = (page, es) => page.getByRole('button', { name: new RegExp(`(^|[a-z0-9] )${es}$`) });
export const nivel = (page, es) => page.getByRole('radio', { name: new RegExp(` ${es}$`) });

/* ---------- Palabra y foto ---------- */

export const fotos = page => page.locator('.pf-op');
export const vidas = page => page.locator('.pf-vidas');
export const fotoDe = (page, slug) => page.locator(`.pf-op:has(img[src$="/${slug}.webp"])`);
export const guardado = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), CLAVE);

export async function abrirTema(page, tema) {
  await page.goto(`./#palabra-y-foto-${tema}`);
  await expect(boton(page, 'Jugar')).toBeVisible();
}
export async function empezar(page, name = 'Jugar') {
  await boton(page, name).tap();
  await expect(fotos(page).first()).toBeVisible();
}
/** La palabra de la ronda. El juego no acepta toques en el primer cuarto de segundo. */
export async function pedida(page, palabras) {
  await page.clock.runFor(300);
  const escrita = await page.locator('.pf-palabra').textContent();
  const p = palabras.find(x => x.en === escrita);
  expect(p, `“${escrita}” es una palabra del tema`).toBeTruthy();
  return p;
}
export async function acertar(page, palabras) {
  const p = await pedida(page, palabras);
  await fotoDe(page, p.slug).tap();
  await expect(page.locator('.pf-aviso.pf-bien')).toContainText(`“${p.es}”`);
  await page.clock.runFor(1200);
  return p.slug;
}
/** Un fallo y, si quedan corazones, el acierto que deja seguir. */
export async function fallar(page, palabras, seguir = true) {
  const p = await pedida(page, palabras);
  await page.locator(`.pf-op:not(:has(img[src$="/${p.slug}.webp"]))`).first().tap();
  await expect(page.locator('.pf-aviso.pf-mal')).toBeVisible();
  if (seguir) await acertar(page, palabras);
  return p.slug;
}

/** El audio que acaba de sonar es, byte por byte, el de esa palabra. */
async function suena(page, tema, slug) {
  const huella = createHash('sha1').update(archivo(`contenido/temas/${tema}/audio/${slug}.mp3`)).digest('hex');
  expect(await page.evaluate(async () => {
    const h = await crypto.subtle.digest('SHA-1', await (await fetch(window.ultimoSonido)).arrayBuffer());
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  }), `audio de ${slug}`).toBe(huella);
}

/* ---------- Escucha y escribe ---------- */

export const letras = page => page.locator('.ee-letra:not([aria-disabled])');
export const aviso = page => page.locator('.ee-aviso');
/** La palabra de la ronda: la de la foto. Devuelve también la parte que se arma. */
export async function porArmar(page, palabras) {
  await expect(letras(page).first()).toBeVisible();
  const slug = (await page.locator('.ee-foto img').getAttribute('src')).match(/([^/]+)\.webp$/)[1];
  const p = palabras.find(x => x.slug === slug);
  return { ...p, arma: loQueSeArma(p.en).arma };
}
export async function tocarLetras(page, texto) {
  for (const l of texto) await letras(page).getByText(l, { exact: true }).first().tap();
}
export async function armar(page, palabras) {
  const p = await porArmar(page, palabras);
  await tocarLetras(page, p.arma);
  await expect(page.locator('.ee-aviso.ee-bien')).toContainText(`“${p.es}”`);
  await page.clock.runFor(1600);
  return p.slug;
}
/** Llena la palabra con las letras al revés de lo debido. */
export async function armarMal(page, palabras) {
  const p = await porArmar(page, palabras), alReves = [...p.arma].reverse().join('');
  await tocarLetras(page, alReves !== p.arma ? alReves : p.arma.slice(1) + p.arma[0]);
  await expect(page.locator('.ee-aviso.ee-mal')).toBeVisible();
  return p;
}

/** Por cada juego, cómo se juega una partida completa sin fallar. Un juego nuevo agrega aquí la suya. */
export const PARTIDAS = {
  'palabra-y-foto': async (page, tema) => {
    const palabras = palabrasDe(tema), vistas = new Set();
    await boton(page, 'Aprender').tap();
    await expect.poll(() => page.locator('.pf-carril img').evaluateAll(l => l.filter(i => i.naturalWidth).length)).toBe(palabras.length);
    await boton(page, 'Volver al tema').tap();
    await empezar(page);
    for (const n of [2, 2, 2, 4, 4, 4, 4, 6, 6, 6, 6, 6]) {
      const p = await pedida(page, palabras);
      await expect(fotos(page)).toHaveCount(n);
      await suena(page, tema, p.slug);
      vistas.add(await acertar(page, palabras));
    }
    expect(vistas.size, 'palabras distintas').toBe(12);
    await expect(page.getByRole('heading', { name: '¡Sin un solo error!' })).toBeVisible();
    expect((await guardado(page)).estrellas[`palabra-y-foto-${tema}`]).toBe(3);
  },
  'escucha-y-escribe': async (page, tema) => {
    const palabras = palabrasDe(tema), vistas = new Set();
    await boton(page, 'Jugar').tap();
    for (let i = 0; i < 8; i++) {
      const p = await porArmar(page, palabras);
      await suena(page, tema, p.slug);
      vistas.add(await armar(page, palabras));
    }
    expect(vistas.size, 'palabras distintas').toBe(8);
    await expect(page.getByRole('heading', { name: '¡Sin un solo error!' })).toBeVisible();
    expect((await guardado(page)).estrellas[`escucha-y-escribe-${tema}`]).toBe(3);
  },
};
