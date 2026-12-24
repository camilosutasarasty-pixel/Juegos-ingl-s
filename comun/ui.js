// Piezas de pantalla que comparten la portada y todos los juegos.

/** el('p', {class: 'x'}, 'texto', nodo): el texto siempre entra como texto, nunca como HTML. */
export function el(etiqueta, atributos, ...hijos) {
  const n = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos || {})) {
    if (k === 'on') n.addEventListener('click', v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.flat(Infinity).filter(h => h != null && h !== false));
  return n;
}

/** Todo texto de la interfaz: en inglés y, debajo y más pequeño, en español. Cada parte puede ser un texto o una lista con nodos.
 *  `soloEs`: para avisos que el lector de pantalla lee solo (role status o alert); lee nada más el español. */
export function bi(en, es, { soloEs = false } = {}) {
  if (!en || !es) console.error('Falta un idioma en un texto:', en, es); // las pruebas fallan si pasa
  return el('span', { class: 'bi' }, el('span', { lang: 'en', 'aria-hidden': soloEs && 'true' }, en), el('small', { lang: 'es' }, es));
}

export function icono(id, clase = 'ico') {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
  s.setAttribute('class', clase);
  s.setAttribute('aria-hidden', 'true');
  if (id === 'delfin') s.setAttribute('viewBox', '0 0 128 84');
  u.setAttribute('href', '#' + id);
  s.append(u);
  return s;
}

export const estrellas = n => el('span', { class: 'estrellas', role: 'img', 'aria-label': `${n} de 3 estrellas` },
  [1, 2, 3].map(i => icono('i-estrella', 'ico' + (i <= n ? ' si' : ''))));

/** Va junto a las estrellas de un tema que ya se ganó en Difícil. */
export const insigniaDificil = () => el('span', { class: 'insignia', role: 'img', 'aria-label': 'Ganaste en difícil' }, bi('Hard', 'Difícil'));

export function mezclar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const tiempo = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const voz = el('p', { class: 'sr', role: 'status', 'aria-live': 'polite' });
document.body.append(voz);
let turnoVoz;
export function anunciar(texto) {
  voz.textContent = '';
  clearTimeout(turnoVoz);
  turnoVoz = setTimeout(() => { voz.textContent = texto; }, 60); // así se repite aunque sea el mismo texto
}

export function enfocarTitulo(contenedor) {
  const h1 = [...contenedor.querySelectorAll('h1')].find(h => h.getClientRects().length);
  if (h1) h1.focus({ preventScroll: true });
  scrollTo(0, 0);
}

/** Pregunta con dos botones. `no` va primero y resaltado: es la salida segura (también con Escape).
 *  Cada texto es un par [inglés, español].
 *  Si cambia la pantalla, app.js cierra el diálogo y la respuesta es false. */
export function confirmar({ titulo, texto, si, no }) {
  return new Promise(responder => {
    const boton = (clase, letra, valor) => el('button', { class: clase, type: 'button', on: () => d.close(valor) }, bi(...letra));
    const d = el('dialog', { 'aria-labelledby': 'dlg-titulo', 'aria-describedby': 'dlg-texto' },
      el('h2', { id: 'dlg-titulo' }, bi(...titulo)), el('p', { id: 'dlg-texto' }, bi(...texto)),
      boton('btn fuerte', no, ''), boton('btn', si, 'si'));
    if (!d.showModal) return responder(window.confirm(`${titulo[1]}\n${texto[1]}`)); // iPhone muy viejo
    d.addEventListener('close', () => {
      d.remove();
      responder(d.returnValue === 'si');
    });
    document.body.append(d);
    d.showModal();
  });
}

export const menosMovimiento = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
