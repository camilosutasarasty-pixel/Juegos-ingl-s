// Cada juego con cada tema: abre desde la portada del juego y se termina una partida completa.
// La lista sale de los índices: un tema nuevo se prueba solo.
import { JUEGOS, PARTIDAS, TEMAS, expect, test } from './ayuda.mjs';

// Regla de docs/FORMATOS.md, sección 3.
const sirve = ({ necesita: n = {} }, t) => {
  const minimo = n.palabras ?? 1;
  return t.palabras >= minimo && (!n.foto || t.fotos >= minimo) && (!n.audio || t.audios >= minimo);
};

test.describe.configure({ mode: 'parallel' });

for (const juego of JUEGOS) for (const tema of TEMAS.filter(t => sirve(juego, t))) {
  test(`${juego.nombre}: ${tema.nombre}`, async ({ page }) => {
    await page.goto(`./#${juego.id}`);
    await page.locator(`a.tema[href="#${juego.id}-${tema.id}"]`).tap();
    await expect(page.locator(`.juego-${juego.id}`).getByRole('heading', { name: tema.nombre })).toBeVisible();
    expect(PARTIDAS[juego.id], `Falta en pruebas/ayuda.mjs cómo se juega "${juego.id}"`).toBeTruthy();
    await PARTIDAS[juego.id](page, tema.id);
  });
}
