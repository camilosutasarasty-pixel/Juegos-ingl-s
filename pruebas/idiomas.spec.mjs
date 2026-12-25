// Todo texto de la interfaz va en inglés y, debajo y más pequeño, en español. Además, nada se sale del ancho.
import { CLAVE, LECCIONES, TEMAS, abrirTema, acertar, armar, armarMal, boton, empezar, expect, fallar, palabrasDe, pedida, test } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const TEMA = TEMAS.find(t => t.grupo === 'programa'), PALABRAS = palabrasDe(TEMA.id);

// Lo que no es interfaz: el nombre del sitio, el vocabulario y los datos de las fotos.
const APARTE = '.marca, .hechas b, .hechas a, .poster h1, .poster p, .pf-palabra[lang="en"], .pf-dicho p, .repaso .t, .sinfoto, .pf-n, .ee-letra, .ee-espacio, .ee-resto, .fuentes li b, .fuentes li a';

/** Textos visibles a los que les falta un idioma, letras españolas de menos de 13 px y desborde a lo ancho. */
const revisar = page => page.evaluate(aparte => {
  const visible = n => n.getClientRects().length > 0 && !n.closest('.sr, .saltar');
  const fallas = [];
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (andar.nextNode()) {
    const t = andar.currentNode.data.trim(), n = andar.currentNode.parentElement;
    if (/\p{L}/u.test(t) && !n.closest('script, style, noscript') && visible(n) && !n.closest('.bi') && !n.closest(aparte)) fallas.push('solo un idioma: ' + t);
  }
  for (const b of document.querySelectorAll('.bi')) {
    if (!visible(b)) continue;
    const [en, es] = b.children;
    if (en?.lang !== 'en' || es?.lang !== 'es' || !en.textContent.trim() || !es.textContent.trim() || !visible(en) || !visible(es)) fallas.push('incompleto: ' + b.textContent);
    else if (parseFloat(getComputedStyle(es).fontSize) < 13) fallas.push('muy pequeño: ' + es.textContent);
    else if (es.getBoundingClientRect().top < en.getBoundingClientRect().bottom - 2) fallas.push('el español no está debajo: ' + es.textContent);
  }
  // Los nombres para el lector de pantalla van en un solo idioma.
  for (const n of document.querySelectorAll('[aria-label]')) if (/\b(the|play|back|photo|of|listen)\b/i.test(n.ariaLabel)) fallas.push('etiqueta en inglés: ' + n.ariaLabel);
  if (document.documentElement.scrollWidth > innerWidth) fallas.push('se sale a lo ancho');
  return fallas;
}, APARTE);

for (const [nombre, width, letra] of [['320 px', 320, 100], ['360 px con la letra al doble', 360, 200]]) {
  test(`las pantallas principales están en los dos idiomas: ${nombre}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.addInitScript(l => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = l + '%'; }), letra);
    await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); },
      [CLAVE, JSON.stringify({ ganoDificil: { [`palabra-y-foto-${TEMA.id}`]: true } })]);
    const bien = async pantalla => expect(await revisar(page), pantalla).toEqual([]);

    await page.goto('./#nada');
    await expect(page.locator('.nota')).toBeVisible();
    await bien('portada con aviso, sin programa');
    await page.locator('.programas').getByRole('link', { name: new RegExp(TEMA.programa) }).tap();
    await expect(page.locator('ul.temas').first()).toBeVisible();
    await bien('página del programa');
    for (const enlace of ['', 'program', 'vocabulary', 'verbs', 'grammar', `program-${TEMAS.findLast(t => t.grupo === 'programa' && t.programa !== TEMA.programa).id}`]) {
      await page.goto('./#' + enlace);
      await expect(page.locator(enlace ? '.franja' : '.poster')).toBeVisible();
      await bien(enlace || 'portada con programa');
    }
    for (const l of LECCIONES) { // sus frases y las palabras que se oyen van solo en inglés; aquí se mira que quepa y que nada falte
      await page.goto('./#' + l.id);
      await expect(page.locator(`.leccion-${l.id} h1`)).toBeVisible();
      expect((await revisar(page)).filter(f => !/^(solo un idioma|etiqueta en inglés)/.test(f)), l.id).toEqual([]);
    }
    await page.goto('./#palabra-y-foto');
    await expect(page.locator('.franja')).toBeVisible();
    await bien('temas del juego');
    await page.goto('./#escucha-y-escribe');
    await expect(page.locator('.franja')).toBeVisible();
    await bien('temas de escucha y escribe');
    await page.goto(`./#escucha-y-escribe-${TEMA.id}`);
    await expect(boton(page, 'Jugar')).toBeVisible();
    await bien('escucha y escribe: tema');
    await boton(page, 'Jugar').tap();
    await armar(page, PALABRAS);
    await bien('escucha y escribe: ronda');
    await armarMal(page, PALABRAS);
    await bien('escucha y escribe: fallo');
    await page.clock.runFor(123_000);
    await page.clock.runFor(1000);
    await expect(page.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeVisible();
    await bien('escucha y escribe: resultado');
    await page.goto('./#creditos');
    await expect(page.locator('ul.fuentes li').first()).toBeVisible();
    await bien('créditos');

    await abrirTema(page, TEMA.id);
    await bien('tema');
    await boton(page, 'Aprender').tap();
    await bien('aprender');
    await boton(page, 'Volver al tema').tap();
    await empezar(page);
    await bien('primera ronda');
    await boton(page, 'Salir del juego').tap();
    await bien('salir');
    await boton(page, 'Seguir jugando').tap();
    for (let i = 0; i < 3; i++) await acertar(page, PALABRAS);
    await fallar(page, PALABRAS, false);
    await bien('primer fallo');
    const p = await pedida(page, PALABRAS);
    await page.locator(`.pf-op:not([aria-disabled]):not(:has(img[src$="/${p.slug}.webp"]))`).first().tap();
    await expect(page.locator('.pf-tocala')).toBeVisible();
    await bien('segundo fallo');
    await page.locator('.pf-marcada').tap();
    await bien('acierto');
    await page.clock.runFor(121_000);
    await page.clock.runFor(1000);
    await expect(page.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeVisible();
    await bien('resultado');
  });
}

test('el título se lee como una sola frase', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Word Splash!', exact: true })).toBeVisible();
  await expect(page).toHaveTitle(/^Word Splash!/);
});
