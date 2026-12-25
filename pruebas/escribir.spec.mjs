// Escucha y escribe: fallos, copia, tiempo, repaso, dificultad y teclado.
import { loQueSeArma, revolver } from '../juegos/escucha-y-escribe/juego.js';
import { TEMAS, armar, armarMal, aviso, boton, expect, guardado, letras, nivel, palabrasDe, porArmar, test, tocarLetras } from './ayuda.mjs';

test.describe.configure({ mode: 'parallel' });
const TEMA = 'casa', PALABRAS = palabrasDe(TEMA);
const abrir = async (page, dificultad) => {
  await page.goto(`./#escucha-y-escribe-${TEMA}`);
  await expect(boton(page, 'Jugar')).toBeVisible();
  if (dificultad) await nivel(page, dificultad).check();
  await boton(page, 'Jugar').tap();
};

test('qué se arma y cómo se revuelve, en todas las palabras', () => {
  expect(loQueSeArma('take out the trash')).toEqual({ antes: 'take out the', arma: 'trash', despues: '' });
  expect(loQueSeArma('push a wheelbarrow').arma).toBe('wheelbarrow');
  expect(loQueSeArma('GPS').arma).toBe('GPS');
  for (const t of TEMAS) for (const { en } of palabrasDe(t.id)) {
    const { antes, arma, despues } = loQueSeArma(en);
    expect([antes, arma, despues].filter(Boolean).join(' ')).toBe(en);
    expect(arma, `“${en}” solo tiene letras`).toMatch(/^[A-Za-z]{2,14}$/);
    for (const sobran of [0, 2]) {
      const l = revolver(arma, sobran, x => [...x]);
      expect(l).toHaveLength(arma.length + sobran);
      for (const c of arma) l.splice(l.indexOf(c), 1);
      expect(l.filter(c => arma.includes(c)), 'las que sobran no están en la palabra').toEqual([]);
    }
  }
});

test('un fallo marca las letras; al segundo se copia la palabra, y queda para repasar', async ({ page }) => {
  await abrir(page);
  const p = await armarMal(page, PALABRAS);
  await expect(page.getByRole('img', { name: '2 de 3 corazones' })).toBeVisible();
  await expect(aviso(page)).not.toContainText(p.en);
  await page.clock.runFor(1200);
  const bien = await page.locator('.ee-espacio').evaluateAll(l => l.map(b => b.textContent).join('|').split('|'));
  bien.forEach((l, i) => { if (l) expect(l, 'solo queda lo que está bien').toBe(p.arma[i]); });
  const faltan = [...p.arma].filter((_, i) => !bien[i]);
  await tocarLetras(page, faltan.slice(1).join('') + faltan[0]);
  await expect(page.locator('.ee-copia')).toHaveText(p.arma);
  await expect(page.getByRole('img', { name: '2 de 3 corazones' }), 'el segundo fallo no quita otro').toBeVisible();
  await page.clock.runFor(1200);
  const quedan = await page.locator('.ee-espacio').evaluateAll(l => l.map(b => b.textContent));
  const siguientes = [...p.arma].filter((_, i) => !quedan[i]).join('');
  await tocarLetras(page, siguientes);
  await expect(page.locator('.ee-aviso.ee-bien')).toBeVisible();
  await page.clock.runFor(1600);
  for (let i = 0; i < 7; i++) await armar(page, PALABRAS);
  await expect(page.getByRole('heading', { name: '¡Muy bien!' })).toBeVisible();
  expect(await guardado(page)).toMatchObject({ estrellas: { [`escucha-y-escribe-${TEMA}`]: 2 }, porRepasar: { [TEMA]: [p.slug] } });
  await page.clock.runFor(700);
  await boton(page, 'Repasar').tap();
  await armarMal(page, PALABRAS);
  await page.clock.runFor(1200);
  const q = await page.locator('.ee-espacio').evaluateAll(l => l.map(b => b.textContent));
  await tocarLetras(page, [...p.arma].filter((_, i) => !q[i]).join(''));
  await page.clock.runFor(1600);
  await armar(page, PALABRAS); // la que se falla en el repaso vuelve
  await expect(page.getByRole('heading', { name: '¡Repaso terminado!' })).toBeVisible();
  expect((await guardado(page)).porRepasar[TEMA]).toEqual([]);
});

test('con tres palabras falladas se acaba, y se enseña cómo se escribe', async ({ page }) => {
  await abrir(page, 'Sin reloj');
  await expect(page.locator('.ee-reloj')).toHaveCount(0);
  for (let i = 0; i < 3; i++) {
    const p = await armarMal(page, PALABRAS);
    await page.clock.runFor(1200);
    if (i === 2) {
      expect((await page.locator('.ee-espacio').allTextContents()).join('')).toBe(p.arma);
      break;
    }
    const q = await page.locator('.ee-espacio').evaluateAll(l => l.map(b => b.textContent));
    await tocarLetras(page, [...p.arma].filter((_, k) => !q[k]).join(''));
    await page.clock.runFor(1600);
  }
  await page.clock.runFor(3100);
  await expect(page.getByRole('heading', { name: '¡Se acabaron los corazones!' })).toBeVisible();
  await expect(page.locator('.repaso li')).toHaveCount(3);
});

test('en difícil sobran dos letras, el tiempo es la mitad y se acaba', async ({ page }) => {
  await abrir(page, 'Difícil');
  const p = await porArmar(page, PALABRAS);
  await expect(letras(page)).toHaveCount(p.arma.length + 2);
  await expect(page.locator('.ee-reloj')).toHaveText('1:00');
  await page.clock.runFor(61_500);
  await expect(page.getByRole('heading', { name: '¡Se acabó el tiempo!' })).toBeVisible();
  expect((await guardado(page)).porRepasar[TEMA]).toEqual([p.slug]);
});

test('se puede quitar una letra, oír despacio y escribir con el teclado', async ({ page }) => {
  await abrir(page);
  const p = await porArmar(page, PALABRAS), lleno = page.locator('.ee-lleno');
  await letras(page).first().tap();
  await expect(lleno).toHaveCount(1);
  await boton(page, 'Deshacer').tap();
  await expect(lleno).toHaveCount(0);
  await letras(page).first().tap();
  await lleno.tap();
  await expect(lleno).toHaveCount(0);
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { window.ritmo = this.playbackRate; return play.call(this); };
  });
  await boton(page, 'Despacio').tap();
  expect(await page.evaluate(() => window.ritmo)).toBe(.7);
  await boton(page, 'Oír la palabra otra vez').tap();
  expect(await page.evaluate(() => window.ritmo)).toBe(1);
  await page.keyboard.press(p.arma[0]);
  await expect(lleno).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(lleno).toHaveCount(0);
  await page.keyboard.type(p.arma);
  await expect(page.locator('.ee-aviso.ee-bien')).toBeVisible();
});
