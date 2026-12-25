// El sitio: menú, secciones, páginas de programa, lecciones y enlaces.
import { leerRuta, rutasRepetidas } from '../comun/rutas.js';
import { CLAVE, LECCIONES, TEMAS, boton, empezar, expect, guardado, test } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const DE_PROGRAMA = TEMAS.filter(t => t.grupo === 'programa');
const PROGRAMAS = [...new Set(DE_PROGRAMA.map(t => t.programa))]
  .map(nombre => ({ nombre, id: DE_PROGRAMA.find(t => t.programa === nombre && t.tipo === 'vocabulario').id }));
const generales = tipo => TEMAS.filter(t => t.grupo === 'general' && t.tipo === tipo);
const menu = page => page.getByRole('navigation', { name: 'Menú del sitio' });
const enlaces = page => page.locator('#pantalla a.tema').evaluateAll(l => l.map(a => a.getAttribute('href')).sort());
const jugar = temas => temas.map(t => `#palabra-y-foto-${t.id}`).sort();
const titulo = (page, es) => expect(page.locator('#pantalla').getByRole('heading', { level: 1, name: es })).toBeVisible();

test('el menú lleva a cada sección, y cada tema está en la suya', async ({ page }) => {
  await page.goto('./');
  for (const [es, temas] of [['Vocabulario', generales('vocabulario')], ['Verbos', generales('verbos')]]) {
    await menu(page).getByRole('link', { name: es }).tap();
    await titulo(page, es);
    await expect(menu(page).locator('[aria-current="page"]')).toContainText(es);
    expect(await enlaces(page)).toEqual(jugar(temas));
  }
  await menu(page).getByRole('link', { name: 'Gramática' }).tap();
  await titulo(page, 'Gramática');
  expect(await enlaces(page)).toEqual(LECCIONES.map(l => '#' + l.id).sort());
  await menu(page).getByRole('link', { name: 'Inicio' }).tap();
  await expect(page.locator('.portada')).toBeVisible();
});

test('la portada recuerda el programa y deja cambiarlo', async ({ page }) => {
  const [uno, dos] = PROGRAMAS;
  await page.goto('./');
  await page.locator('.programas').getByRole('link', { name: new RegExp(uno.nombre) }).tap();
  await titulo(page, uno.nombre);
  await page.goto('./#');
  await page.reload();
  await expect(page.locator('.programas')).toHaveCount(0);
  await expect(page.locator(`a.carta[href="#program-${uno.id}"]`)).toContainText(uno.nombre);
  await menu(page).getByRole('link', { name: 'Mi programa' }).tap();
  await titulo(page, uno.nombre);
  await page.getByRole('link', { name: 'Cambiar de programa' }).tap();
  await page.locator('.programas').getByRole('link', { name: new RegExp(dos.nombre) }).tap();
  await titulo(page, dos.nombre);
  expect((await guardado(page)).programa).toBe(dos.nombre);
});

for (const p of PROGRAMAS) {
  test(`${p.nombre}: vocabulario y verbos`, async ({ page }) => {
    await page.goto(`./#program-${p.id}`);
    await titulo(page, p.nombre);
    for (const [es, tipo] of [['Vocabulario', 'vocabulario'], ['Verbos', 'verbos']]) {
      const temas = DE_PROGRAMA.filter(t => t.programa === p.nombre && t.tipo === tipo);
      expect(temas.length, `${es} de ${p.nombre}`).toBeGreaterThan(0);
      const parte = page.locator('section.grupo', { has: page.getByRole('heading', { level: 2, name: es }) });
      await expect(parte.locator('a.tema')).toHaveCount(temas.length);
    }
  });
}

test('un enlace a otro programa se puede ver sin perder el mío', async ({ page }) => {
  const [uno, dos] = PROGRAMAS;
  await page.goto(`./#program-${uno.id}`); // sin programa elegido, el del enlace queda como mío
  await titulo(page, uno.nombre);
  await page.goto(`./#program-${dos.id}`);
  await titulo(page, dos.nombre);
  expect((await guardado(page)).programa).toBe(uno.nombre);
  await boton(page, 'Este es mi programa').tap();
  await expect(boton(page, 'Este es mi programa')).toHaveCount(0);
  expect((await guardado(page)).programa).toBe(dos.nombre);
});

test('durante una ronda no hay menú; al volver se llega a la página del tema', async ({ page }) => {
  const verbos = generales('verbos')[0], [p] = PROGRAMAS;
  await page.goto(`./#palabra-y-foto-${verbos.id}`);
  await expect(menu(page)).toBeVisible();
  await empezar(page);
  await expect(menu(page)).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  await boton(page, 'Salir del juego').tap();
  await page.getByRole('dialog').getByRole('button', { name: /Salir$/ }).tap();
  await boton(page, 'Volver a los temas').tap();
  await titulo(page, 'Verbos');
  await page.goto(`./#palabra-y-foto-${p.id}`);
  await boton(page, 'Volver a los temas').tap();
  await titulo(page, p.nombre);
});

test('lo que guardó la versión anterior se conserva', async ({ page }) => {
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [CLAVE,
    JSON.stringify({ programa: PROGRAMAS[0].nombre, estrellas: { 'palabra-y-foto-acciones': 2 }, porRepasar: { acciones: ['eat'] } })]);
  await page.goto('./');
  await expect(page.locator(`a.carta[href="#program-${PROGRAMAS[0].id}"]`)).toBeVisible();
  await page.goto('./#verbs');
  await expect(page.locator('a.tema[href="#palabra-y-foto-acciones"]').getByRole('img', { name: '2 de 3 estrellas' })).toBeVisible();
  // "general" era una opción de antes: ahora se vuelve a preguntar el programa.
  await page.evaluate(k => localStorage.setItem(k, '{"programa":"general"}'), CLAVE);
  await page.goto('./');
  await page.reload();
  await expect(page.locator('.programas li')).toHaveCount(PROGRAMAS.length);
});

for (const l of LECCIONES) {
  test(`lección: ${l.nombre}`, async ({ page }) => {
    await page.goto('./#grammar');
    await page.locator(`a.tema[href="#${l.id}"]`).tap();
    await expect(page.locator(`.leccion-${l.id} h1`)).toBeVisible();
    await expect(menu(page).locator('[aria-current="page"]')).toContainText('Gramática');
    await page.goBack(); // salir retira lo suyo
    await titulo(page, 'Gramática');
    await expect(page.locator('link[href*="leccion.css"]')).toHaveCount(0);
  });
}

test('cada enlace abre una sola cosa', () => {
  const hay = { juegos: ['a', 'a-b'], temas: ['c', 'b-c', 'verbos-c'], programas: ['c', 'verbos-c'], lecciones: ['there-be'] };
  expect(leerRuta('', hay)).toEqual({ tipo: 'inicio' });
  expect(leerRuta('#Verbs', hay)).toEqual({ tipo: 'pagina', pagina: 'verbs' });
  expect(leerRuta('#program-c', hay)).toEqual({ tipo: 'programa', tema: 'c' });
  expect(leerRuta('#program-b-c', hay)).toEqual({ tipo: 'desconocida' });
  expect(leerRuta('#there-be', hay)).toEqual({ tipo: 'leccion', leccion: 'there-be' });
  expect(leerRuta('#a-verbos-c', hay)).toEqual({ tipo: 'partida', juego: 'a', tema: 'verbos-c' });
  expect(rutasRepetidas(hay)).toEqual(['a-b-c']);
  expect(rutasRepetidas({ juegos: ['g'], temas: ['c'], programas: ['c'], lecciones: ['verbs', 'g-c', 'program-c'] }).sort()).toEqual(['g-c', 'program-c', 'verbs']);
});

test('el vocabulario general se agrupa por categoría, en el orden del índice', async ({ page }) => {
  await page.goto('./#vocabulary');
  await titulo(page, 'Vocabulario');
  const grupos = await page.locator('#pantalla').evaluate(p => [...p.querySelectorAll('.temas')].map(lista => ({
    titulo: lista.closest('section').querySelector('h2').textContent,
    temas: [...lista.querySelectorAll('a.tema')].map(a => a.getAttribute('href').replace('#palabra-y-foto-', '')),
  })));
  const temas = generales('vocabulario'), categorias = [...new Set(temas.map(t => t.categoria))];
  expect(grupos.map(g => g.temas)).toEqual(categorias.map(c => temas.filter(t => t.categoria === c).map(t => t.id)));
  categorias.forEach((c, i) => c && expect(grupos[i].titulo).toContain(c));
});
