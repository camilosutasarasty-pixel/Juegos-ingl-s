// Palabra y foto: perder, quedarse sin tiempo, repasar, salir y toques torpes.
import { CLAVE, TEMAS, abrirTema, acertar, boton, empezar, expect, fallar, fotoDe, fotos, guardado, nivel, palabrasDe, pedida, test, vidas } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const TEMA = TEMAS[0].id, OTRO = TEMAS[1], PALABRAS = palabrasDe(TEMA);
const reloj = page => page.locator('.pf-reloj');

test('pierde los corazones, recarga y repasa hasta vaciar la lista', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  const malas = [];
  for (let i = 0; i < 3; i++) {
    malas.push(await fallar(page, PALABRAS, i < 2));
    await expect(vidas(page)).toHaveAttribute('aria-label', `${2 - i} de 3 corazones`);
  }
  await page.clock.runFor(2700);
  await expect(page.getByRole('heading', { name: 'Se acabaron los corazones' })).toBeVisible();
  await expect(page.locator('.repaso li')).toHaveCount(3);
  expect((await guardado(page)).porRepasar[TEMA].sort()).toEqual([...malas].sort());

  await page.reload();
  await empezar(page, 'Repasar 3 palabras');
  await expect(reloj(page)).toHaveCount(0);
  const orden = [await fallar(page, PALABRAS)]; // vuelve después de las otras dos
  for (let i = 0; i < 3; i++) orden.push(await acertar(page, PALABRAS));
  expect(orden[3]).toBe(orden[0]);
  expect(new Set(orden).size).toBe(3);
  await expect(page.getByRole('heading', { name: '¡Repaso terminado!' })).toBeVisible();
  await page.clock.runFor(700); // el resultado ignora los toques del primer medio segundo
  await boton(page, 'Volver a este tema').tap();
  await expect(page.getByRole('button', { name: /Repasar/ })).toHaveCount(0);
  expect((await guardado(page)).porRepasar[TEMA]).toEqual([]);
});

test('se acaba el tiempo: la palabra queda por repasar', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  await acertar(page, PALABRAS);
  const p = await pedida(page, PALABRAS);
  await page.clock.runFor(121_000);
  await expect(page.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeVisible();
  expect((await guardado(page)).porRepasar[TEMA]).toEqual([p.slug]);
});

test('un toque a una foto justo al acabarse el tiempo no abre otra cosa', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  for (let i = 0; i < 3; i++) await acertar(page, PALABRAS);
  const cajas = await Promise.all([0, 1, 2, 3].map(i => fotos(page).nth(i).boundingBox()));
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const [min, seg] = (await reloj(page).textContent()).split(':').map(Number);
  await page.clock.runFor((min * 60 + seg - 2) * 1000);
  const titulo = page.getByRole('heading', { name: 'Se acabó el tiempo' });
  for (let i = 0; i < 20 && !await titulo.count(); i++) await page.clock.runFor(200);
  await expect(titulo).toBeVisible();
  for (const c of cajas) await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
  await page.clock.runFor(100);
  await expect(titulo).toBeVisible();
});

test('acertar cuando el tiempo ya se cumplió: no suena otra palabra en el resultado', async ({ page }) => {
  await abrirTema(page, TEMA);
  await nivel(page, 'Difícil').check();
  await empezar(page);
  const p = await pedida(page, PALABRAS);
  // El reloj mira la hora cada 0,2 s: el toque llega entre dos miradas.
  await page.evaluate(slug => {
    const ahora = performance.now.bind(performance);
    performance.now = () => ahora() + 61_000;
    document.querySelector(`.pf-op img[src$="/${slug}.webp"]`).closest('button').click();
    window.ultimoSonido = null;
  }, p.slug);
  await expect(page.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeVisible();
  await page.clock.runFor(3000);
  expect(await page.evaluate(() => window.ultimoSonido)).toBeNull();
});

test('Solo escuchar: la palabra aparece al acertar y la opción se recuerda', async ({ page }) => {
  await abrirTema(page, TEMA);
  await page.getByRole('switch', { name: /Solo escuchar/ }).tap();
  await empezar(page);
  await expect(reloj(page)).toHaveText(/^1:1[45]$/);
  await expect(page.locator('.pf-palabra')).toContainText('Escucha la palabra');
  // En la primera ronda hay dos fotos: si la primera no es, es la otra.
  await page.clock.runFor(300);
  await fotos(page).nth(0).tap();
  if (await page.locator('.pf-aviso.pf-mal').count()) await fotos(page).nth(1).tap();
  const escrita = await page.locator('.pf-palabra').textContent();
  expect(PALABRAS.map(p => p.en)).toContain(escrita);
  await page.reload();
  await expect(page.getByRole('switch', { name: /Solo escuchar/ })).toBeChecked();
  await expect(nivel(page, 'Normal')).toBeChecked();
});

test('Sin reloj: no hay reloj ni límite; corazones y estrellas siguen igual, y se recuerda', async ({ page }) => {
  // Datos guardados antes de que existieran las dificultades.
  await page.addInitScript(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, '{"programa":null,"soloEscuchar":false,"estrellas":{},"porRepasar":{}}'); }, CLAVE);
  await abrirTema(page, TEMA);
  const opcion = nivel(page, 'Sin reloj');
  await expect(opcion).not.toBeChecked();
  await opcion.tap();
  await empezar(page);
  await expect(reloj(page)).toHaveCount(0);
  await page.clock.runFor(400_000);
  await fallar(page, PALABRAS);
  await expect(vidas(page)).toHaveAttribute('aria-label', '2 de 3 corazones');
  for (let i = 0; i < 11; i++) await acertar(page, PALABRAS);
  await expect(page.getByRole('heading', { name: '¡Muy bien!' })).toBeVisible();
  await expect(page.locator('.pf-podio')).toContainText('Practicaste 12 palabras.');
  expect((await guardado(page)).estrellas[`palabra-y-foto-${TEMA}`]).toBe(2);
  await page.reload();
  await expect(opcion).toBeChecked();
});

test('quien había activado Sin reloj antes de las dificultades lo conserva, con sus estrellas', async ({ page }) => {
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); },
    [CLAVE, JSON.stringify({ soloEscuchar: true, sinReloj: true, estrellas: { [`palabra-y-foto-${TEMA}`]: 2 }, porRepasar: { [TEMA]: [PALABRAS[0].slug] } })]);
  await abrirTema(page, TEMA);
  await expect(nivel(page, 'Sin reloj')).toBeChecked();
  await expect(page.getByRole('switch', { name: /Solo escuchar/ })).toBeChecked();
  await expect(boton(page, 'Repasar 1 palabra')).toBeVisible();
  await nivel(page, 'Normal').check();
  await page.reload();
  await expect(nivel(page, 'Normal')).toBeChecked(); // el dato viejo ya no manda
  expect((await guardado(page)).estrellas[`palabra-y-foto-${TEMA}`]).toBe(2);
});

test('Normal: un minuto. Difícil: la mitad, y el reloj late al final', async ({ page }) => {
  await abrirTema(page, TEMA);
  const dice = (en, es) => expect(page.locator('.eleccion p .bi > *')).toHaveText([en, es]);
  const soloEscuchar = page.getByRole('switch', { name: /Solo escuchar/ });
  await dice('You have 1 minute.', 'Tienes 1 minuto.');
  await soloEscuchar.tap();
  await dice('You have 1 minute and 15 seconds.', 'Tienes 1 minuto y 15 segundos.');
  await nivel(page, 'Difícil').check();
  await dice('You have 45 seconds.', 'Tienes 45 segundos.');
  await soloEscuchar.tap();
  await dice('You have 30 seconds.', 'Tienes 30 segundos.');
  await soloEscuchar.tap();
  await empezar(page);
  await expect(reloj(page)).toHaveText(/^0:4[45]$/);
  await boton(page, 'Salir del juego').tap();
  await boton(page, 'Salir').tap();
  await soloEscuchar.tap();
  await empezar(page);
  await expect(reloj(page)).toHaveText(/^0:(30|29)$/);
  await page.clock.runFor(15_000);
  await expect(reloj(page)).not.toHaveClass(/pf-poco|pf-late/);
  await page.clock.runFor(6_000);
  await expect(reloj(page)).toHaveClass(/pf-late/);
  // Estas pruebas piden menos movimiento: el reloj cambia de color, pero no se mueve.
  expect(await reloj(page).evaluate(r => getComputedStyle(r).animationName)).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await reloj(page).evaluate(r => getComputedStyle(r).animationName)).toBe('palabra-y-foto-late');
  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: 'Se acabó el tiempo' })).toBeVisible();
  await expect(page.locator('.insignia')).toHaveCount(0);
  expect((await guardado(page)).ganoDificil).toEqual({});
});

test('3 estrellas en Normal invitan a Difícil; ganar ahí deja la insignia', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  for (let i = 0; i < 12; i++) await acertar(page, PALABRAS);
  await expect(page.locator('.insignia')).toHaveCount(0);
  await page.clock.runFor(700);
  await boton(page, 'Probar Difícil').tap();
  await expect(fotos(page).first()).toBeVisible();
  await expect(reloj(page)).toHaveText(/^0:(30|29)$/);
  await fallar(page, PALABRAS); // con un fallo también cuenta, y las 3 estrellas de antes no se pierden
  for (let i = 0; i < 11; i++) await acertar(page, PALABRAS);
  await expect(page.locator('.pf-podio .insignia')).toBeVisible();
  expect((await guardado(page)).estrellas[`palabra-y-foto-${TEMA}`]).toBe(3);
  await page.goto('./#palabra-y-foto');
  await page.reload();
  await expect(page.locator(`a.tema[href$="-${TEMA}"]`).getByRole('img', { name: 'Ganaste en difícil' })).toBeVisible();
  await expect(page.locator('.insignia')).toHaveCount(1);
});

test('atajos del teclado: solo con el foco en el juego y sin teclas combinadas', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  await page.clock.runFor(300);
  const tocadas = page.locator('.pf-op[aria-disabled]');
  await page.keyboard.press('Shift+1');
  await page.keyboard.press('Control+1');
  await page.locator('.saltar').focus();
  await page.keyboard.press('1');
  await expect(tocadas).toHaveCount(0);
  await fotos(page).first().focus();
  await page.keyboard.press('1');
  await expect(tocadas).toHaveCount(1);
});

test('Aprender con teclado: el foco no se pierde en ninguna tarjeta', async ({ page }) => {
  await abrirTema(page, TEMA);
  await boton(page, 'Aprender').tap();
  const n = PALABRAS.length;
  await expect(page.locator('.pf-cuenta')).toHaveText(`1 / ${n}`);
  const conFoco = () => page.evaluate(() => { const a = document.activeElement; return a !== document.body && !a.closest('[inert]') && !a.disabled; });
  await boton(page, 'Siguiente').focus();
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Enter');
    expect(await conFoco()).toBe(true);
    await page.clock.runFor(100);
    if (i === 1) await expect(page.locator('p.sr[role="status"]')).toHaveText(`${PALABRAS[2].es}. 3 de ${n}`);
    if (i < n - 1) await expect(page.locator('.pf-cuenta')).toHaveText(`${i + 2} / ${n}`);
  }
  for (let i = 0; i < n; i++) await page.keyboard.press('ArrowLeft');
  expect(await conFoco()).toBe(true);
});

test('Aprender: se puede jugar desde cualquier tarjeta', async ({ page }) => {
  await abrirTema(page, TEMA);
  await boton(page, 'Aprender').tap();
  for (let i = 0; i < 2; i++) await boton(page, 'Siguiente').tap();
  await expect(page.locator('.pf-cuenta')).toHaveText(`3 / ${PALABRAS.length}`);
  const jugar = boton(page.locator('.pf-mando'), 'Jugar');
  await expect(jugar).toBeInViewport({ ratio: 1 });
  await jugar.tap();
  await expect(fotos(page).first()).toBeVisible();
  await acertar(page, PALABRAS);
});

test('dos partidas seguidas: la segunda trae las palabras que no habían salido, y las falladas van primero', async ({ page }) => {
  // Datos de antes de que se recordaran las palabras practicadas.
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); },
    [CLAVE, JSON.stringify({ dificultad: 'sin-reloj', porRepasar: { [TEMA]: [PALABRAS.at(-1).slug] } })]);
  await abrirTema(page, TEMA);
  const partida = async () => {
    await expect(fotos(page).first()).toBeVisible();
    const salen = [await fallar(page, PALABRAS)];
    for (let i = 0; i < 11; i++) salen.push(await acertar(page, PALABRAS));
    await expect(page.locator('.pf-podio')).toBeVisible();
    expect(new Set(salen).size).toBe(12);
    await page.clock.runFor(700);
    return salen;
  };
  await boton(page, 'Jugar').tap();
  const una = await partida();
  expect(una).toContain(PALABRAS.at(-1).slug); // la pendiente no se queda por fuera
  await page.reload(); // también se recuerda al volver otro día
  await boton(page, 'Jugar').tap();
  const dos = await partida();
  expect(dos).toContain(una[0]); // la que se falló
  const nuevas = PALABRAS.map(p => p.slug).filter(s => !una.includes(s));
  expect(dos.filter(s => nuevas.includes(s)).length).toBe(Math.min(11, nuevas.length));
  expect((await guardado(page)).practicadas[TEMA].slice(-12).sort()).toEqual([...dos].sort());
});

test('el reloj espera a que suene la palabra y a que se pueda tocar, y como máximo 0,4 segundos', async ({ page }) => {
  await page.addInitScript(() => {
    // El sonido empieza solo cuando la prueba lo dice.
    HTMLMediaElement.prototype.play = function () { window.sonar = () => this.onplaying?.(); return new Promise(() => {}); };
  });
  await abrirTema(page, TEMA);
  await nivel(page, 'Difícil').check();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const falta = () => reloj(page).textContent();
  await boton(page, 'Jugar').tap();
  await page.clock.runFor(390);
  expect(await falta()).toBe('0:30');
  await page.clock.runFor(1010); // 1,4 s después de salir la palabra, sin sonido: corrió 1 s justo
  expect(await falta()).toBe('0:29');
  await page.clock.runFor(200);
  expect(await falta()).toBe('0:29');
  const p = await pedida(page, PALABRAS); // 0,3 s más
  await fotoDe(page, p.slug).tap();
  await page.clock.runFor(1100); // nueva ronda; van 1,5 s
  await page.evaluate(() => window.sonar());
  await page.clock.runFor(700); // desde 0,25 s, no desde 0,4: van casi 2 s
  expect(await falta()).toBe('0:29');
  await page.clock.runFor(200);
  expect(await falta()).toBe('0:28');
});

test('toques repetidos cuentan una sola vez', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  const p = await pedida(page, PALABRAS), caja = await fotoDe(page, p.slug).boundingBox();
  const tocar = () => page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
  for (let i = 0; i < 5; i++) await tocar();
  const avance = page.getByRole('progressbar');
  await expect(avance).toHaveAttribute('aria-valuenow', '1');
  await expect(vidas(page)).toHaveAttribute('aria-label', '3 de 3 corazones');
  await page.clock.runFor(1200);
  // En la ronda siguiente, tres fallos seguidos de la misma palabra cuestan un solo corazón.
  for (let i = 0; i < 2; i++) await acertar(page, PALABRAS);
  const q = await pedida(page, PALABRAS);
  const malas = page.locator(`.pf-op:not(:has(img[src$="/${q.slug}.webp"]))`);
  await malas.nth(0).tap();
  await malas.nth(1).tap();
  await malas.nth(2).tap({ force: true });
  await expect(vidas(page)).toHaveAttribute('aria-label', '2 de 3 corazones');
  await acertar(page, PALABRAS);
  await expect(avance).toHaveAttribute('aria-valuenow', '4');
});

test('salir pausa el reloj; una partida abandonada no se guarda ni sigue corriendo', async ({ page }) => {
  await page.goto('./#palabra-y-foto');
  await page.locator(`a.tema[href$="-${TEMA}"]`).tap();
  await empezar(page);
  await boton(page, 'Salir del juego').tap();
  const antes = await reloj(page).textContent();
  await page.clock.runFor(60_000);
  await expect(reloj(page)).toHaveText(antes);
  await boton(page, 'Seguir jugando').tap();
  await acertar(page, PALABRAS);

  await boton(page, 'Salir del juego').tap();
  await page.goBack(); // Atrás del celular con la pregunta abierta
  await expect(page.locator('ul.temas').first()).toBeVisible();
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.goForward();
  await empezar(page);
  await page.evaluate(h => { location.hash = h; }, `palabra-y-foto-${OTRO.id}`);
  await expect(page.getByRole('heading', { name: OTRO.nombre })).toBeVisible();
  await page.clock.runFor(130_000);
  await expect(page.getByRole('heading', { name: OTRO.nombre })).toBeVisible();
  expect(await guardado(page)).toBeNull();
});

test('en segundo plano el tiempo no corre', async ({ page }) => {
  await abrirTema(page, TEMA);
  await empezar(page);
  const ocultar = si => page.evaluate(v => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
  }, si);
  await ocultar(true);
  await page.clock.runFor(130_000);
  await ocultar(false);
  await expect(reloj(page)).toHaveText(/^(1:00|0:5\d)$/);
  await acertar(page, PALABRAS);
});

for (const [nombre, viewport] of Object.entries({ 'celular pequeño': { width: 360, height: 640 }, 'celular mediano': { width: 390, height: 844 }, tableta: { width: 720, height: 800 }, 'celular acostado': { width: 740, height: 320 }, computador: { width: 900, height: 800 } })) {
  test(`las 6 fotos caben en la pantalla: ${nombre}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await abrirTema(page, TEMA);
    await empezar(page);
    for (let i = 0; i < 7; i++) await acertar(page, PALABRAS);
    await expect(fotos(page)).toHaveCount(6);
    for (const f of await fotos(page).all()) {
      await expect(f).toBeInViewport({ ratio: 0.99 });
      expect((await f.boundingBox()).width).toBeGreaterThan(80);
    }
    // El aviso de un fallo no corre las fotos ni obliga a desplazarse.
    const antes = await fotos(page).first().boundingBox();
    await fallar(page, PALABRAS, false);
    expect(await fotos(page).first().boundingBox()).toEqual(antes);
    expect(await page.locator('.pf-jugada').evaluate(j => j.scrollHeight - j.clientHeight)).toBeLessThanOrEqual(0);
  });
}
