// Portada, enlaces, memoria del celular y mala señal.
import { CLAVE, JUEGOS, TEMAS, abrirTema, acertar, empezar, expect, fotoDe, fotos, palabrasDe, pedida, test } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const TEMA = TEMAS[0], PALABRAS = palabrasDe(TEMA.id);
const boton = (page, name) => page.getByRole('button', { name, exact: true });

test('la portada recuerda el programa y deja cambiarlo', async ({ page }) => {
  const programa = TEMAS.find(t => t.grupo === 'programa').programa;
  await page.goto('./');
  await boton(page, programa).tap();
  await page.reload();
  await expect(page.locator('.miprograma')).toContainText(programa);
  if (JUEGOS.length === 1) {
    const mios = page.locator('section', { has: page.getByRole('heading', { name: 'Tu programa' }) });
    await expect(mios.locator('a.tema')).toHaveCount(TEMAS.filter(t => t.programa === programa).length);
  }
  await page.getByRole('button', { name: 'Cambiar de programa' }).tap();
  await boton(page, 'Vocabulario general').tap();
  await expect(page.locator('.miprograma')).toContainText('Vocabulario general');
});

test('copiar enlace abre ese mismo tema', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#palabra-y-foto');
  await page.getByRole('button', { name: `Copiar enlace de ${TEMA.nombre}` }).tap();
  await expect(page.getByText('Enlace copiado').first()).toBeVisible();
  const enlace = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto('about:blank');
  await page.goto(enlace);
  await expect(page.getByRole('heading', { name: TEMA.nombre })).toBeVisible();
});

test('un enlace que no existe lleva a la portada con un aviso', async ({ page }) => {
  for (const malo of ['nada', 'palabra-y-foto-no-existe', '__proto__']) {
    await page.goto('about:blank');
    await page.goto('./#' + malo);
    await expect(page.locator('.nota')).toContainText('Ese enlace no existe');
    expect(page.url()).not.toContain('#');
  }
});

test('los créditos muestran todas las fotos', async ({ page }) => {
  await page.goto('./#creditos');
  await expect(page.locator('ul.fuentes li')).toHaveCount(TEMAS.reduce((n, t) => n + palabrasDe(t.id).length, 0));
});

test('con la memoria dañada la página abre y se puede jugar', async ({ page }) => {
  for (const dato of ['{', '[]', '{"programa":5,"estrellas":[],"porRepasar":{"x":3},"soloEscuchar":"si"}',
    JSON.stringify({ estrellas: { [`palabra-y-foto-${TEMA.id}`]: 99 }, porRepasar: { [TEMA.id]: [PALABRAS[0].slug, 'no-existe', 3] } })]) {
    await page.goto('./');
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CLAVE, dato]);
    await page.reload();
    await expect(page.locator('a.tema, a.carta').first()).toBeVisible();
  }
  await abrirTema(page, TEMA.id);
  await expect(boton(page, 'Repasar 1 palabra')).toBeVisible();
  await empezar(page);
  await acertar(page, PALABRAS);
});

test.describe('mala señal', () => {
  test.use({ conErrores: true });

  test('sin conexión avisa, y al volver se puede seguir', async ({ page, context }) => {
    await page.goto('./#palabra-y-foto');
    await context.setOffline(true);
    await page.locator('a.tema').first().tap();
    await expect(page.getByRole('heading', { name: 'No se pudo cargar' })).toBeVisible();
    await context.setOffline(false);
    await boton(page, 'Intentar de nuevo').tap();
    await empezar(page);
  });

  // Deja pasar las fotos y audios de estas palabras; con las demás hace lo que diga `resto`.
  const soloLlegan = (page, palabras, resto) => page.route(/\/(img|audio)\//, r =>
    palabras.some(p => new RegExp(`/${p.slug}\\.(webp|mp3)$`).test(r.request().url())) ? r.continue() : resto(r));

  test('sin ninguna foto avisa que no hay conexión; con algunas se juega con texto', async ({ page }) => {
    await page.route(/\/(img|audio)\//, r => r.abort());
    await abrirTema(page, TEMA.id);
    await page.getByRole('switch', { name: /^Solo escuchar/ }).tap(); // aun en Solo escuchar se muestra la palabra
    await boton(page, 'Jugar').tap();
    await expect(page.getByRole('heading', { name: 'No hay conexión' })).toBeVisible();
    await expect(fotos(page)).toHaveCount(0);

    await page.unroute(/\/(img|audio)\//);
    await page.route(/\/audio\//, r => r.abort());
    await page.route(/\/img\//, r => (PALABRAS.slice(0, 2).some(p => r.request().url().endsWith(`/${p.slug}.webp`)) ? r.continue() : r.abort()));
    await boton(page, 'Intentar de nuevo').tap();
    await expect(fotos(page).first()).toBeVisible();
    await expect(page.locator('.pf-aviso')).toContainText('No se pudo oír');
    const p = await pedida(page, PALABRAS);
    await (PALABRAS.indexOf(p) < 2 ? fotoDe(page, p.slug) : fotos(page).getByText(p.es, { exact: true })).tap();
    await expect(page.locator('.pf-aviso.pf-bien')).toBeVisible();
    await page.unroute(/\/audio\//);
    await page.unroute(/\/img\//);
    await page.reload();
    await empezar(page);
    await expect(fotos(page).locator('img')).toHaveCount(2);
  });

  test('una foto que nunca llega se reemplaza por su traducción', async ({ page }) => {
    const llegan = PALABRAS.slice(3); // las fotos de las tres primeras palabras se quedan esperando
    await soloLlegan(page, llegan, () => {});
    await page.goto(`./#palabra-y-foto-${TEMA.id}`, { waitUntil: 'commit' });
    await boton(page, 'Jugar').tap();
    for (let i = 0; i < 2; i++) await page.clock.runFor(16_000); // cada foto se espera 15 segundos
    await expect(fotos(page).first()).toBeVisible();
    // Salen las 12 palabras y nunca hay un recuadro vacío: cada opción tiene su foto o su traducción.
    const vistas = new Set();
    for (let i = 0; i < 12; i++) {
      const p = await pedida(page, PALABRAS);
      await expect(fotos(page).locator('.sinfoto, img')).toHaveCount(await fotos(page).count());
      expect(await fotos(page).locator('img').evaluateAll(l => l.every(x => x.naturalWidth > 0))).toBe(true);
      await (llegan.includes(p) ? fotoDe(page, p.slug) : fotos(page).getByText(p.es, { exact: true })).tap();
      await expect(page.locator('.pf-aviso.pf-bien')).toBeVisible();
      await page.clock.runFor(1200);
      vistas.add(p.slug);
    }
    expect(vistas.size).toBe(12);
  });

  test('si nada llega, avisa en vez de empezar', async ({ page }) => {
    await soloLlegan(page, [], () => {});
    await page.goto(`./#palabra-y-foto-${TEMA.id}`, { waitUntil: 'commit' });
    await boton(page, 'Jugar').tap();
    await page.clock.runFor(21_000);
    await expect(page.getByRole('heading', { name: 'No hay conexión' })).toBeVisible();
    await page.unroute(/\/(img|audio)\//);
    await boton(page, 'Intentar de nuevo').tap();
    await expect(fotos(page)).toHaveCount(2);
    await acertar(page, PALABRAS);
  });

  test('empieza con 4 palabras; si faltan fotos, el reloj espera', async ({ page }) => {
    // Las cuatro primeras palabras que se pidan llegan; las demás quedan retenidas.
    const primeras = new Set(), retenidas = [];
    let abierto = false;
    await page.route(/\/(img|audio)\//, r => {
      const slug = r.request().url().match(/\/([a-z0-9-]+)\.\w+$/)[1];
      if (primeras.size < 4) primeras.add(slug);
      if (abierto || primeras.has(slug)) return r.continue();
      retenidas.push(r);
    });
    await page.goto(`./#palabra-y-foto-${TEMA.id}`, { waitUntil: 'commit' });
    await empezar(page);
    for (let i = 0; i < 4; i++) {
      await expect(fotos(page)).toHaveCount(i < 3 ? 2 : 4);
      expect(primeras).toContain(await acertar(page, PALABRAS));
    }
    expect(retenidas.length).toBeGreaterThan(0);
    await expect(page.locator('.pf-aviso')).toContainText('Cargando más fotos');
    await expect(fotos(page)).toHaveCount(0);
    const reloj = page.locator('.pf-reloj'), antes = await reloj.textContent();
    await page.clock.runFor(8000);
    await expect(reloj).toHaveText(antes);
    abierto = true;
    for (const r of retenidas) await r.continue();
    await expect(fotos(page)).toHaveCount(4);
    await acertar(page, PALABRAS);
  });

  test('repasar una sola palabra espera a que esa llegue', async ({ page }) => {
    const p = PALABRAS[5];
    let soltar;
    await page.route(new RegExp(`/img/${p.slug}\\.webp$`), r => { soltar = () => r.continue(); });
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [CLAVE, JSON.stringify({ porRepasar: { [TEMA.id]: [p.slug] } })]);
    await page.goto(`./#palabra-y-foto-${TEMA.id}`, { waitUntil: 'commit' });
    await boton(page, 'Repasar 1 palabra').tap();
    await expect(page.getByText('Preparando las fotos')).toBeVisible();
    await expect.poll(() => !!soltar).toBe(true);
    await soltar();
    await expect(fotos(page)).toHaveCount(4);
    expect(await acertar(page, PALABRAS)).toBe(p.slug);
    await expect(page.getByRole('heading', { name: '¡Repaso terminado!' })).toBeVisible();
  });
});
