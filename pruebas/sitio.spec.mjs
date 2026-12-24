// Portada, enlaces, memoria del celular y mala señal.
import { CLAVE, JUEGOS, TEMAS, abrirTema, acertar, empezar, expect, fotos, palabrasDe, pedida, test } from './ayuda.mjs';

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

  test('sin fotos ni audios se juega con texto, y luego se recuperan', async ({ page }) => {
    const medios = /\/(img|audio)\//;
    await page.route(medios, r => r.abort());
    await abrirTema(page, TEMA.id);
    await page.getByRole('switch').tap(); // aun en Solo escuchar se muestra la palabra
    await empezar(page);
    await expect(page.locator('.pf-aviso')).toContainText('No se pudo oír');
    const p = await pedida(page, PALABRAS);
    await fotos(page).getByText(p.es, { exact: true }).tap();
    await expect(page.locator('.pf-aviso.pf-bien')).toBeVisible();
    await page.unroute(medios);
    await page.reload();
    await empezar(page);
    await expect(fotos(page).locator('img')).toHaveCount(2);
  });

  test('una foto que nunca llega se reemplaza por su traducción', async ({ page }) => {
    await page.route(/\/img\//, () => {}); // el celular se queda esperando
    await page.goto(`./#palabra-y-foto-${TEMA.id}`, { waitUntil: 'commit' }); // la carga de la página nunca termina
    await boton(page, 'Jugar').tap();
    await expect(page.getByText('Preparando las fotos')).toBeVisible();
    await page.clock.runFor(21_000);
    const p = await pedida(page, PALABRAS);
    await expect(fotos(page).getByText(p.es, { exact: true })).toBeVisible();
  });
});
