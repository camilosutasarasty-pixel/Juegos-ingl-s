// Las lecciones de gramática, jugadas de principio a fin y con fallos.
import { existsSync } from 'node:fs';
import { ESCENAS, ORDEN } from '../lecciones/prepositions-of-place/escenas.js';
import LUGARES from '../lecciones/there-be/escenas.js';
import { oracion, oracionesDe, respuestaCorta } from '../lecciones/there-be/oraciones.js';
import { ORACIONES, fichasDe, sujetoDe } from '../lecciones/to-be/oraciones.js';
import { boton, expect, guardado, test } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const enTarjeta = async (page, leccion, n) => {
  expect((await guardado(page)).estrellas[leccion]).toBe(n);
  await page.goto('./#grammar');
  await expect(page.locator(`a.tema[href="#${leccion}"]`).getByRole('img', { name: `${n} de 3 estrellas` })).toBeVisible();
};
const avance = page => page.getByRole('progressbar', { name: 'Avance' });

/* ---------- Prepositions of place ---------- */

for (const modo of ['mirar', 'escuchar']) {
  test(`preposiciones, ${modo}: lo fallado vuelve y las estrellas se guardan`, async ({ page }) => {
    await page.goto('./#prepositions-of-place');
    await expect(page.locator('.escenas .escena')).toHaveCount(ORDEN.length);
    await page.locator(`[data-modo="${modo}"]`).tap();
    const respuestas = page.locator('.ronda [data-prep]'), pedidas = [], falladas = [];
    for (let turno = 0; turno < ORDEN.length + 2; turno++) {
      await expect(respuestas).toHaveCount(4);
      await page.clock.runFor(350); // un toque muy seguido no cuenta
      const id = modo === 'mirar' ? await page.locator('.grande [data-escena]').getAttribute('data-escena')
        : (await page.locator('.dictado .frase').textContent()).replace(/^The capybara is | the box(es)?\.$/g, '').replaceAll(' ', '-');
      expect(ORDEN).toContain(id);
      pedidas.push(id);
      const otras = (await respuestas.evaluateAll(l => l.map(b => b.dataset.prep))).filter(p => p !== id);
      expect(otras, 'la respuesta correcta está una sola vez').toHaveLength(3);
      for (const p of otras) expect(modo === 'mirar' ? ESCENAS[id].tambien : ESCENAS[p].tambien, `${id} y ${p} son ciertas a la vez`).not.toContain(modo === 'mirar' ? p : id);
      const fallar = turno < 2;
      await page.locator(`.ronda [data-prep="${fallar ? otras[0] : id}"]`).tap();
      const respuesta = page.locator('.respuesta');
      await expect(respuesta).toContainText(fallar ? 'Todavía no' : '¡Correcto!');
      await expect(respuesta).toContainText(`The capybara is ${id.replaceAll('-', ' ')} the`);
      if (fallar) {
        falladas.push(id);
        for (const texto of ESCENAS[id].pista) await expect(respuesta).toContainText(texto);
      }
      await expect(avance(page)).toHaveAttribute('aria-valuenow', String(Math.max(0, turno - 1)));
      await page.clock.runFor(350);
      await boton(page, 'Siguiente').tap();
    }
    expect([...new Set(pedidas)].sort(), 'salen todas').toEqual([...ORDEN].sort());
    for (const id of falladas) expect(pedidas.filter(x => x === id), `${id} vuelve`).toHaveLength(2);
    await expect(page.locator('.resultado')).toContainText('10 de 12 bien a la primera');
    expect((await page.locator('.resultado [data-escena]').evaluateAll(l => l.map(n => n.dataset.escena))).sort()).toEqual([...falladas].sort());
    await enTarjeta(page, 'prepositions-of-place', 2);
  });
}

/* ---------- There is / There are ---------- */

const MODOS = { afirmar: ['afirmar'], negar: ['negar'], preguntar: ['preguntar'], mezcla: ['afirmar', 'negar', 'preguntar'] };
/** La oración cierta que se completa con lo que se ve escrito; `forma` sale de cómo termina y de la escena. */
function buscar(lugar, escrito, formas) {
  const todas = [...lugar.hay.map(c => [c, true]), ...lugar.noHay.map(c => [c, false])];
  const halladas = formas.flatMap(f => todas.filter(([, hay]) => f === 'preguntar' || hay === (f === 'afirmar'))
    .flatMap(([c, hay]) => [oracion(c, hay, f), oracion(c, hay, f, false)])).filter(o => o.resto === escrito);
  expect(new Set(halladas.map(o => o.en)).size, `“${escrito}” tiene una sola respuesta`).toBe(1);
  return halladas[0];
}

Object.entries(MODOS).forEach(([modo, formas], i) => {
  const lugar = LUGARES[i];
  test(`there be, ${modo}: lo fallado vuelve y las estrellas se guardan`, async ({ page }) => {
    await page.goto('./#there-be');
    await page.locator(`.tb-modos label:has([value="${modo}"])`).tap();
    await page.locator('.tb-escenas button').nth(i).tap();
    const opciones = page.locator('.tb-opciones button'), vistas = [];
    for (let turno = 0; turno < 12; turno++) {
      await expect(opciones.first()).toBeEnabled();
      const escrito = await page.locator('.tb-pedida').evaluate(p => p.lastChild.textContent.trim());
      const o = buscar(lugar, escrito, formas), fallar = turno < 2;
      vistas.push(o.en);
      const tocar = async (texto, bien) => {
        await page.clock.runFor(350); // un toque muy seguido no cuenta
        await (bien ? opciones.getByText(texto, { exact: true }) : opciones.filter({ hasNotText: texto }).first()).tap();
      };
      await tocar(o.inicio, !fallar);
      if (o.forma === 'preguntar') {
        await page.clock.runFor(350);
        if (fallar) await boton(page, 'Ahora responde').tap();
        await expect(opciones.first()).toHaveText(/^(Yes|No), /);
        await tocar(respuestaCorta(o).en, true);
      } else if (fallar) await expect(page.locator('.tb-aviso.tb-mal')).toContainText(o.es);
      if (o.hay) await expect(page.locator('.tb-marcas i').first()).toBeVisible(); // se encierra lo que hay
      await page.clock.runFor(350);
      await page.getByRole('button', { name: /(Siguiente|Ver mi resultado)$/ }).tap();
    }
    for (const en of vistas.slice(0, 2)) expect(vistas.filter(x => x === en).length, `“${en}” vuelve`).toBe(2);
    expect(new Set(vistas).size).toBe(10);
    await expect(page.locator('.tb-final')).toContainText('8 de 10 bien al primer intento');
    await expect(page.locator('.tb-final .repaso li')).toHaveCount(2);
    await enTarjeta(page, 'there-be', 2);
  });
});

/* ---------- To be ---------- */

for (const modo of ['afirmar', 'negar', 'preguntar', 'mezcla']) {
  test(`to be, ${modo}: se ordena la frase, lo fallado vuelve y las estrellas se guardan`, async ({ page }) => {
    await page.goto('./#to-be');
    await page.locator(`.be-modos label:has([value="${modo}"])`).tap();
    await boton(page, 'Empezar').tap();
    const libres = page.locator('.be-fichas .be-ficha:not([aria-disabled])'), vistas = [];
    for (let turno = 0; turno < 10; turno++) {
      const es = await page.locator('.be-idea').textContent(), o = ORACIONES.find(x => x.es === es), { orden, verbo, sobra } = fichasDe(o);
      if (modo !== 'mezcla') expect(o.forma).toBe(modo);
      vistas.push(o.en);
      await expect(libres).toHaveCount(orden.length + 1);
      const poner = turno === 0 ? orden.map(p => (p === verbo ? sobra : p)) // la forma equivocada
        : turno === 1 ? [...orden].reverse() : orden;
      await page.clock.runFor(350); // un toque muy seguido no cuenta
      for (const p of poner) await libres.getByText(p, { exact: true }).first().tap();
      await page.clock.runFor(350);
      await boton(page, 'Revisar').tap();
      const respuesta = page.locator('.be-aviso');
      await expect(respuesta).toContainText(turno < 2 ? 'Todavía no' : '¡Correcto!');
      if (turno === 0) await expect(respuesta).toContainText(`With “${sujetoDe(o)}”, use “${verbo}”`);
      await expect(page.locator('.be-lista')).toHaveText(o.en);
      await page.clock.runFor(350);
      await page.getByRole('button', { name: /(Siguiente|Ver mi resultado)$/ }).tap();
    }
    for (const en of vistas.slice(0, 2)) expect(vistas.filter(x => x === en), `“${en}” vuelve`).toHaveLength(2);
    expect(new Set(vistas).size).toBe(8);
    await expect(page.locator('.be-premio')).toContainText('6 de 8 bien al primer intento');
    await expect(page.locator('.repaso li')).toHaveCount(2);
    await enTarjeta(page, 'to-be', 2);
  });
}

test('to be: cada oración tiene un solo verbo y su sujeto', () => {
  const quien = { am: /^I$/i, is: /^(he|she|it|the \w+)$/i, are: /^(you|we|they|the \w+s)$/i };
  for (const o of ORACIONES) {
    const { orden, verbo, sobra } = fichasDe(o);
    expect(orden.filter(p => ['am', 'is', 'are'].includes(p)), o.en).toEqual([verbo]);
    expect(orden).not.toContain(sobra);
    expect(sujetoDe(o), o.en).toMatch(quien[verbo]);
  }
  expect(new Set(ORACIONES.map(o => o.es)).size).toBe(ORACIONES.length);
});

/* ---------- Señal débil y dobles toques ---------- */

test.describe('sin la imagen', () => {
  test.use({ conErrores: true });
  test('no se puede responder hasta que llegue, y se puede pedir otra vez', async ({ page }) => {
    let como = 'espera';
    const trabadas = [];
    await page.route(/\/img\/.*\.(webp|svg)/, r => (como === 'espera' ? trabadas.push(r) : como === 'falla' ? r.abort() : r.continue()));
    for (const [leccion, empezar, opciones] of [
      ['prepositions-of-place', '[data-modo="mirar"]', '.opcion'],
      ['prepositions-of-place', '[data-modo="escuchar"]', '.ronda [data-prep]'],
      ['there-be', '.tb-escenas button >> nth=1', '.tb-opciones button'],
    ]) {
      como = 'espera';
      await page.goto('./#' + leccion);
      await page.reload();
      await page.clock.runFor(350);
      await page.locator(empezar).tap();
      await expect(page.locator('.espera')).toContainText('Cargando la imagen');
      const cerradas = () => page.locator(opciones).evaluateAll(l => l.every(b => b.disabled));
      expect(await cerradas()).toBe(true);
      await page.clock.runFor(15_000);
      await expect(page.locator('.espera')).toContainText('La imagen no cargó');
      como = 'falla';
      await boton(page, 'Intentar de nuevo').tap();
      await expect(boton(page, 'Intentar de nuevo')).toBeVisible();
      expect(await cerradas()).toBe(true);
      await expect(page.locator('.tb-marcas i')).toHaveCount(0);
      como = 'llega';
      await boton(page, 'Intentar de nuevo').tap();
      await expect(page.locator('.espera')).toHaveCount(0);
      await expect(page.locator(opciones).first()).toBeEnabled();
      await expect(avance(page)).toHaveAttribute('aria-valuenow', '0');
      await expect(page.locator('.respuesta:not(:empty), .tb-aviso')).toHaveCount(0);
    }
  });
});

test('un doble toque no se salta la explicación ni responde solo', async ({ page }) => {
  const doble = l => l.evaluate(b => { // el segundo toque cae en lo que aparezca en ese mismo punto
    b.click();
    const nuevo = document.querySelector('.tb-abajo .btn, .respuesta .btn');
    if (nuevo) nuevo.click();
  });
  await page.goto('./#there-be');
  await page.locator('.tb-modos label:has([value="preguntar"])').tap();
  await page.locator('.tb-escenas button').first().tap();
  const opciones = page.locator('.tb-opciones button'), pedida = page.locator('.tb-pedida');
  await expect(opciones.first()).toBeEnabled();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  const plural = /any .*s\?$|any people\?$/.test(await pedida.textContent());
  await doble(opciones.filter({ hasText: plural ? 'Are there' : 'Is there' }));
  await expect(opciones, 'pide la respuesta corta y espera').toHaveCount(4);
  await page.clock.runFor(350);
  await doble(opciones.filter({ hasText: plural ? 'there is.' : 'there are.' })); // siempre mal
  await expect(page.locator('.tb-aviso.tb-mal')).toBeVisible();
  await page.clock.runFor(350);
  await doble(boton(page, 'Siguiente'));
  await expect(opciones).toHaveCount(2);
  await expect(page.locator('.tb-aviso')).toHaveCount(0);
});

test('there be: cada oración posible tiene su audio, y nada está y no está a la vez', () => {
  for (const lugar of LUGARES) {
    const hay = lugar.hay.map(c => c.en);
    expect(lugar.noHay.filter(c => hay.includes(c.en)), lugar.id).toEqual([]);
    for (const { en } of oracionesDe(lugar)) {
      const slug = en.toLowerCase().replaceAll("'", '').replace(/[^a-z]+/g, '-').replace(/-$/, '');
      expect(existsSync(new URL(`../lecciones/there-be/audio/${slug}.mp3`, import.meta.url)), en).toBe(true);
    }
  }
});
