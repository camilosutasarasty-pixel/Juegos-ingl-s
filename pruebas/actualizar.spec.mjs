// Después de publicar un cambio, el celular se pone al día solo y sin repetir la recarga.
import { readFileSync } from 'node:fs';
import { test, expect } from './ayuda.mjs';

const real = JSON.parse(readFileSync(new URL('../version.json', import.meta.url)));
const CLAVE = 'juegos-ingles-version';
const guardada = page => page.evaluate(c => localStorage.getItem(c), CLAVE);

test('en la primera visita no recarga; con una versión nueva recarga una sola vez y sigue en el mismo enlace', async ({ page }) => {
  let cargas = 0;
  page.on('load', () => cargas++);
  await page.goto('./#verbs');
  await expect.poll(() => guardada(page)).toBe(real.version);
  expect(cargas).toBe(1);

  await page.route('**/version.json', r => r.fulfill({ json: { ...real, version: 'nueva' } }));
  await page.reload();
  await expect.poll(() => guardada(page)).toBe('nueva');
  await expect.poll(() => cargas).toBe(3);
  await expect(page.locator('h1')).toContainText('Verbs');
  await expect(page).toHaveURL(/#verbs$/);
  await page.goto('./#grammar');
  await expect(page.locator('h1')).toContainText('Grammar');
  expect(cargas).toBe(3);
});

test('un enlace que la versión guardada no conoce se actualiza antes de decir que no existe', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => guardada(page)).toBe(real.version);
  await page.route('**/version.json', r => r.fulfill({ json: { ...real, version: 'nueva' } }));
  const recarga = page.waitForEvent('load');
  await page.evaluate(() => { location.hash = 'seccion-nueva'; });
  await recarga;
  await expect(page.getByText('Ese enlace no existe')).toBeVisible(); // ya con la versión nueva: ahí sí se avisa
});

test('no interrumpe una partida', async ({ page }) => {
  let cargas = 0;
  page.on('load', () => cargas++);
  await page.goto('./#prepositions-of-place');
  await expect.poll(() => guardada(page)).toBe(real.version);
  await page.locator('[data-modo=mirar]').click();
  await expect(page.locator('.pantalla.fija')).toBeVisible();
  const pedida = page.waitForResponse('**/version.json');
  await page.route('**/version.json', r => r.fulfill({ json: { ...real, version: 'nueva' } }));
  await page.clock.fastForward(6 * 60000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await pedida;
  await page.waitForTimeout(300);
  expect(cargas).toBe(1);
  await expect(page.locator('.pantalla.fija')).toBeVisible();
});
