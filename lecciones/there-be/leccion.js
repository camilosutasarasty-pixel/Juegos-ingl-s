// There is / There are: explicación corta y práctica mirando una escena.
import ESCENAS from './escenas.js';
import { RESPUESTAS, oracion, respuestaCorta } from './oraciones.js';

const TOTAL = 10; // preguntas por ronda
const MODOS = [
  ['afirmar', '+', 'Affirmative', 'Afirmativo', 'Say what you see.', 'Di lo que ves.'],
  ['negar', '–', 'Negative', 'Negativo', 'Say what is not in the picture.', 'Di lo que no está en la imagen.'],
  ['preguntar', '?', 'Questions', 'Preguntas', 'Ask, and then give the short answer.', 'Pregunta y luego da la respuesta corta.'],
  ['mezcla', '+ – ?', 'Mix', 'Mezcla', 'Everything together.', 'Todo junto.'],
];
const OPCIONES = {
  afirmar: ['There is', 'There are'], negar: ["There isn't", "There aren't"],
  preguntar: ['Is there', 'Are there'], mezcla: ['There is', 'There are', "There isn't", "There aren't"],
};

export function montar(contenedor, { base, frases, audio, progreso, ir, ui }) {
  const { el, bi, icono } = ui;
  const porTexto = new Map(frases.map(f => [f.en, f]));
  let modo = 'afirmar', vivo = true;

  const pausar = ui.sinDobleToque(contenedor);
  let esperando;
  const poner = nodo => { audio.callar(); contenedor.replaceChildren(nodo); };
  const en = (...t) => el('span', { lang: 'en' }, t);
  const es = (...t) => el('span', { lang: 'es' }, t);
  const boton = (clase, letra, on, ...mas) => el('button', { class: clase, type: 'button', on }, bi(...letra), ...mas);
  const decir = texto => { const f = porTexto.get(texto); if (f) audio.decir(f); };

  /** La oración con la parte de there be resaltada. */
  const frase = o => el('strong', { class: 'tb-frase', lang: 'en' }, el('mark', {}, o.inicio), ' ' + o.resto);
  function oir(texto, antes) {
    return porTexto.has(texto) && el('button', { class: 'redondo oir', type: 'button', 'aria-label': `Oír: ${texto}`,
      on: () => { if (antes) antes(); audio.desbloquear(); decir(texto); } }, icono('i-oir'));
  }

  /** La escena. Mientras no llega, un aviso ocupa su lugar; `marcar` encierra cosas, pero nunca sobre una imagen que no está. */
  function imagen(escena, alt, alLlegar = () => {}) {
    const marcas = el('div', { class: 'tb-marcas', 'aria-hidden': 'true' });
    const img = el('img', { src: ui.direccion(`${base}img/${escena.id}.webp`), width: 960, height: 720, alt });
    if (esperando) esperando.parar();
    const espera = esperando = ui.esperarImagenes([img], () => {
      const enfocado = espera.nodo.contains(document.activeElement);
      espera.nodo.replaceWith(img);
      caja.lista = true;
      alLlegar(enfocado);
    });
    const caja = el('div', { class: 'tb-escena' }, espera.nodo, marcas);
    caja.marcar = (lugares = []) => caja.lista && marcas.replaceChildren(...lugares.map(([x, y, w, h]) =>
      el('i', { style: `left:${x / 9.6}%;top:${y / 7.2}%;width:${w / 9.6}%;height:${h / 7.2}%` })));
    return caja;
  }

  /* ---------- explicación ---------- */
  function inicio(aPractica = false) {
    const finca = ESCENAS[0], foto = imagen(finca, 'Una finca con dos vacas, un caballo, un establo y un chigüiro que lleva un balde.');
    const cosa = nombre => [...finca.hay, ...finca.noHay].find(c => c.en === nombre);
    const ejemplo = (nombre, forma, notaEn, nota) => {
      const c = cosa(nombre), o = oracion(c, finca.hay.includes(c), forma), corta = forma === 'preguntar' && respuestaCorta(o);
      return el('li', {}, el('div', { class: 'tb-linea' },
        el('div', {}, frase(o), es(o.es)), oir(o.en, forma === 'afirmar' && (() => foto.marcar(c.donde)))),
      corta && el('div', { class: 'tb-linea tb-corta' }, el('div', {}, el('strong', { class: 'tb-frase', lang: 'en' }, corta.en), es(corta.es)), oir(corta.en)),
      notaEn && el('p', { class: 'tb-nota' }, bi(notaEn, nota)));
    };
    const paso = (signo, tituloEn, titulo, ...hijos) => el('section', { class: 'tb-paso' },
      el('h2', {}, el('span', { class: 'tb-signo', 'aria-hidden': 'true' }, signo), bi(tituloEn, titulo)), ...hijos);
    const fila = (signo, nombre, uno, varios) => el('tr', {}, el('th', { scope: 'row' }, el('span', { 'aria-hidden': 'true' }, signo), el('span', { class: 'sr' }, nombre)),
      ...[uno, varios].map(([forma, resto]) => el('td', { lang: 'en' }, el('b', {}, forma), ' ' + resto)));

    const explica = el('p', {}, bi(MODOS.find(m => m[0] === modo)[4], MODOS.find(m => m[0] === modo)[5]));
    const elegirModo = el('fieldset', { class: 'eleccion tb-modos' }, el('legend', {}, bi('1. Choose what to practice', '1. Elige qué practicar')),
      el('div', {}, MODOS.map(([id, signo, nEn, n, dEn, d]) => {
        const r = el('input', { type: 'radio', name: 'tb-modo', value: id, checked: id === modo });
        r.addEventListener('change', () => { modo = id; explica.replaceChildren(bi(dEn, d)); });
        return el('label', {}, r, el('span', {}, el('span', { class: 'tb-signo', 'aria-hidden': 'true' }, signo), bi(nEn, n)));
      })), explica);
    const practica = el('h2', { tabindex: '-1' }, bi('Practice with a picture', 'Practica con una imagen'));
    const credito = ESCENAS.filter(e => e.credito);
    const ganadas = progreso.estrellas();

    poner(el('section', { class: 'pantalla tb-inicio' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver a gramática', on: ir.seccion }, icono('i-atras')),
        el('h1', { tabindex: '-1' }, bi('There is / There are', 'Hay (there be)')))),
      el('div', { class: 'ancho cuerpo' },
        el('section', { class: 'tb-paso tb-idea' }, el('h2', {}, bi('What is it for?', '¿Para qué se usa?')),
          el('p', {}, bi('Use “there is” and “there are” to say what is in a place: a house, a town, a farm.', 'Úsalo para decir qué hay en un lugar: una casa, un pueblo, una finca.')),
          el('p', {}, bi(['One thing: ', el('b', {}, 'there is'), '. Two or more things: ', el('b', {}, 'there are'), '.'],
            ['En español, «hay» sirve para una o para varias cosas. En inglés cambia: ', el('b', { lang: 'en' }, 'there is'), ' para una cosa y ', el('b', { lang: 'en' }, 'there are'), ' para varias.'])),
          el('p', { class: 'tb-nota' }, bi('Do not forget “there”. Say “There is a horse.” Do not say “Have a horse.”', ['No olvides ', el('b', { lang: 'en' }, 'there'), '. «Hay un caballo» es ', el('b', { lang: 'en' }, 'There is a horse'), '. No se dice ', el('b', { lang: 'en' }, 'Have a horse'), ' ni ', el('b', { lang: 'en' }, 'Is a horse'), '.']))),
        boton('btn fuerte', ['Go to the practice', 'Ir a la práctica'], irAPractica),
        paso('+', 'What is there?', 'Decir lo que hay', foto,
          el('p', {}, bi('Tap the speaker. Listen and look at the picture.', 'Toca el altavoz. Escucha y mira la imagen.')),
          el('ul', {},
            ejemplo('a horse', 'afirmar', 'One thing: there is + a / an.', 'Una sola cosa: there is + a / an (an antes de sonido de vocal: an excavator).'),
            ejemplo('cows', 'afirmar', 'Two or more things: there are + a number or “some”.', 'Dos o más: there are + un número o «some». La palabra lleva plural: cows.'),
            ejemplo('grass', 'afirmar', 'We do not count grass, water or milk: there is + some.', 'Lo que no se cuenta, como pasto, agua o leche: there is + some.')),
          el('p', { class: 'tb-nota' }, bi('When we speak: there is = there\'s.', 'Al hablar, «there is» se acorta: there\'s.'))),
        paso('–', 'What is not there?', 'Decir lo que no hay',
          el('p', {}, bi(['Add ', el('b', {}, "n't"), '. It is short for “not”.'], ['Agrega ', el('b', { lang: 'en' }, "n't"), ': es la forma corta de «not».'])),
          el('ul', {},
            ejemplo('a pig', 'negar', "One thing: there isn't + a / an.", "Una sola cosa: there isn't + a / an."),
            ejemplo('chickens', 'negar', "Two or more: there aren't + any.", "Varias: there aren't + any. Ese «any» no se traduce."),
            ejemplo('sand', 'negar', "Things we do not count: there isn't + any.", "Lo que no se cuenta: there isn't + any."))),
        paso('?', 'Is it there?', 'Preguntar si hay',
          el('p', {}, bi(['Change the order: there is → ', el('b', {}, 'is there'), '?'], 'Para preguntar, cambia el orden. La respuesta corta usa la misma palabra: is o are.')),
          el('ul', {}, ejemplo('a horse', 'preguntar'), ejemplo('a pig', 'preguntar'), ejemplo('cows', 'preguntar'), ejemplo('chickens', 'preguntar')),
          el('p', { class: 'tb-nota' }, bi("Say “Yes, there is.” Do not say “Yes, there's.”", "Se dice «Yes, there is». Con «yes» no se acorta: no se dice «Yes, there's»."))),
        el('section', { class: 'tb-paso' }, el('h2', {}, bi('All together', 'Todo junto')),
          el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, bi('One', 'Una')), el('th', { scope: 'col' }, bi('Two or more', 'Varias')))),
            el('tbody', {},
              fila('+', 'Afirmativo', ['There is', 'a horse.'], ['There are', 'two cows.']),
              fila('–', 'Negativo', ["There isn't", 'a pig.'], ["There aren't", 'any chickens.']),
              fila('?', 'Pregunta', ['Is there', 'a horse?'], ['Are there', 'any cows?'])))),
        el('section', { class: 'tb-practica' }, practica, ganadas > 0 && ui.estrellas(ganadas), elegirModo,
          el('h3', {}, bi('2. Choose a picture and start', '2. Elige una imagen y empieza')),
          el('ul', { class: 'tb-escenas' }, ESCENAS.map(e => el('li', {}, el('button', { type: 'button', on: () => { audio.desbloquear(); ronda(e); } },
            el('img', { src: ui.direccion(`${base}img/${e.id}.webp`), alt: '', loading: 'lazy', width: 960, height: 720 }), bi(e.en, e.es))))),
          credito.length > 0 && el('p', { class: 'tb-credito' }, bi(`Picture made with ${credito[0].credito}: ${credito.map(e => e.en).join(', ')}. We made the other pictures for this page, but the capybara in them is made with ${credito[0].credito}.`,
            `Imagen hecha con ${credito[0].credito}: ${credito.map(e => e.es).join(', ')}. Las demás las hicimos para esta página, pero su chigüiro está hecho con ${credito[0].credito}.`))))));

    function irAPractica() {
      practica.focus({ preventScroll: true });
      practica.scrollIntoView({ block: 'start', behavior: ui.menosMovimiento() ? 'auto' : 'smooth' });
    }
    if (aPractica) irAPractica();
  }

  /* ---------- práctica ---------- */

  /** Toma `n` repartiendo entre is y are, sin repetir la misma cosa. En Afirmativo sí salen "two cows" y "some cows":
   *  casi siempre hay menos cosas en plural, y sin eso bastaría con responder siempre "There is". */
  function repartir(oraciones, n, usadas) {
    const grupos = [false, true].map(p => ui.mezclar(oraciones.filter(o => o.plural === p)));
    if (Math.random() < .5) grupos.reverse();
    const elegidas = [];
    while (elegidas.length < n && grupos.some(g => g.length)) {
      const g = grupos[0].length ? grupos[0] : grupos[1], o = g.pop();
      grupos.reverse();
      const clave = modo === 'afirmar' ? o.en : o.cosa;
      if (usadas.has(clave)) continue;
      usadas.add(clave);
      elegidas.push(o);
    }
    return elegidas;
  }

  function preguntasDe(escena) {
    const afirmar = escena.hay.map(c => oracion(c, true, 'afirmar', Math.random() < .7)), negar = escena.noHay.map(c => oracion(c, false, 'negar'));
    const si = escena.hay.map(c => oracion(c, true, 'preguntar')), no = escena.noHay.map(c => oracion(c, false, 'preguntar'));
    const usadas = new Set(), tomar = (lista, n) => repartir(lista, n, usadas);
    const lista = modo === 'afirmar' ? tomar([...afirmar, ...escena.hay.filter(c => c.cuantos).map(c => oracion(c, true, 'afirmar', false)), ...escena.hay.filter(c => c.cuantos).map(c => oracion(c, true, 'afirmar'))], TOTAL) : modo === 'negar' ? tomar(negar, TOTAL)
      : modo === 'preguntar' ? [...tomar(si, TOTAL / 2), ...tomar(no, TOTAL / 2)]
      : [...tomar(afirmar, 3), ...tomar(negar, 3), ...tomar(si, 2), ...tomar(no, 2)];
    return ui.mezclar(lista);
  }

  /** Por qué: primero si es una o varias; después, si está en la imagen. `debida`: lo que había que elegir. */
  function porque(o, elegida, debida) {
    const cual = el('b', { lang: 'en' }, `“${o.cosa.en}”`), tambien = cual.cloneNode(true);
    const verbo = (o.plural ? 'are' : 'is') + (/n't/.test(debida) ? "n't" : ''), numeroMal = /\bare/i.test(elegida) !== o.plural;
    if (numeroMal) {
      if (o.cosa.tipo === 'incontable') return [[cual, ` is something we do not count. Use “${verbo}”.`], [tambien, ` no se cuenta: no decimos uno, dos… Usa «${verbo}».`]];
      return o.plural ? [[cual, ` is plural: more than one. Use “${verbo}”.`], [tambien, ` está en plural: más de uno. Usa «${verbo}».`]]
        : [[cual, ` is only one thing. Use “${verbo}”.`], [tambien, ` es una sola cosa. Usa «${verbo}».`]];
    }
    return o.hay ? [`Look at the yellow box: it is in the picture. Use “${verbo}”, without “not”.`, `Mira el recuadro amarillo: sí está en la imagen. Usa «${verbo}», sin «not».`]
      : [`Look again: it is not in the picture. Use “${verbo}”.`, `Mira otra vez: no está en la imagen. Usa «${verbo}».`];
  }

  function ronda(escena) {
    const cola = preguntasDe(escena).map(o => ({ o, intento: 0 })), total = cola.length;
    const falladas = [];
    let listas = 0;
    const seVe = escena.hay.map(c => oracion(c, true, 'afirmar').es.slice(4, -1)).join(', '); // "Hay dos vacas." → "dos vacas"
    // Sin la imagen no se puede responder: así nadie falla por la señal.
    const activar = () => zona.querySelectorAll('.tb-opciones button').forEach(b => { b.disabled = !foto.lista; });
    const foto = imagen(escena, `${escena.es}. Se ve: ${seVe}.`, enfocado => { activar(); if (enfocado) ui.enfocarTitulo(contenedor); });
    const avance = el('i', {}, icono('delfin', ''));
    const rio = el('div', { class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': 0, 'aria-valuemax': total }, avance);
    const h1 = el('h1', { class: 'sr', tabindex: '-1' }), zona = el('div', { class: 'tb-zona' });
    const rodar = el('div', { class: 'tb-rodar' }, el('div', { class: 'ancho tb-mesa' }, foto, zona)); // .fija oculta el menú: aquí se desplaza lo que no quepa
    poner(el('section', { class: 'pantalla fija tb-ronda' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Salir de la práctica', on: salir }, icono('i-no')), h1, rio)),
      rodar));
    siguiente();

    async function salir() {
      const si = await ui.confirmar({ titulo: ['Do you want to leave?', '¿Quieres salir?'], texto: ['You will lose this round.', 'Pierdes el avance de esta ronda.'],
        si: ['Leave', 'Salir'], no: ['Keep practicing', 'Seguir practicando'] });
      if (si && vivo) inicio(true);
    }

    function siguiente() {
      audio.callar();
      pausar();
      avance.style.width = `${listas / total * 100}%`;
      rio.setAttribute('aria-valuenow', listas);
      if (!cola.length) return resultado(escena, total, falladas);
      const actual = cola.shift(), { o } = actual;
      let bien = true;
      foto.marcar();
      h1.textContent = actual.intento ? 'Otra vez: una que fallaste' : `Pregunta ${listas + cola.filter(c => c.intento).length + 1} de ${total}`;
      // en Mezcla, las opciones solo cambian entre oración y pregunta
      const opciones = o.forma === 'preguntar' ? OPCIONES.preguntar : OPCIONES[modo];
      const hueco = el('span', { class: 'tb-hueco' }, el('span', { class: 'sr', lang: 'es' }, 'espacio para completar'));
      const texto = el('p', { class: 'tb-frase tb-pedida', lang: 'en' }, hueco, ' ' + o.resto);
      const ayuda = el('button', { class: 'enlace tb-ayuda', type: 'button', on: () => ayuda.replaceWith(el('p', { class: 'tb-palabra' }, en(o.cosa.en), ' = ', es(o.cosa.es))) },
        bi(['What is “', o.cosa.en, '”?'], '¿Qué significa?'));
      const abajo = el('div', { class: 'tb-abajo' });
      zona.replaceChildren(
        el('p', { class: 'tb-orden' }, actual.intento ? bi('Try this one again.', 'Inténtalo otra vez.') : bi('Look and complete.', 'Mira y completa.')),
        texto, ayuda, abajo);
      ofrecer(abajo, opciones, 'Completa la oración', elegida => {
        const acerto = elegida === o.inicio;
        pausar();
        bien = acerto;
        hueco.replaceChildren(o.inicio);
        hueco.classList.add('tb-lleno');
        if (o.forma !== 'preguntar') return cerrar(elegida);
        decir(o.en);
        if (acerto) { audio.acierto(); ui.anunciar('Correcto. Ahora la respuesta corta.'); return contestar(); }
        aviso(false, porque(o, elegida, o.inicio), [], ['Now answer', 'Ahora responde'], contestar);
      });
      activar();
      ui.enfocarTitulo(contenedor);
      rodar.scrollTop = 0;

      function contestar() {
        pausar();
        zona.querySelector('.tb-orden').replaceChildren(bi('Now give the short answer.', 'Ahora da la respuesta corta.'));
        const debida = respuestaCorta(o).en;
        ofrecer(abajo, RESPUESTAS.map(r => r.en), 'Elige la respuesta corta', elegida => {
          if (elegida !== debida) bien = false;
          pausar();
          texto.append(' ', el('span', { class: 'tb-contesta' }, debida));
          cerrar(elegida);
        });
        abajo.querySelector('button').focus({ preventScroll: true });
      }

      function cerrar(elegida) {
        const debida = o.forma === 'preguntar' ? respuestaCorta(o).en : o.inicio, acerto = elegida === debida;
        const dicha = o.forma === 'preguntar' ? debida : o.en;
        decir(dicha);
        if (o.hay) foto.marcar(o.cosa.donde);
        if (acerto) audio.acierto();
        if (bien) listas++;
        else {
          if (!actual.intento) falladas.push(o);
          cola.push({ o, intento: actual.intento + 1 });
        }
        avance.style.width = `${listas / total * 100}%`;
        if (ayuda.isConnected) ayuda.remove(); else zona.querySelector('.tb-palabra')?.remove();
        aviso(acerto, acerto ? [o.es, o.es] : porque(o, elegida, debida), [o, dicha], cola.length ? ['Next', 'Siguiente'] : ['See my result', 'Ver mi resultado'], siguiente);
      }

      function aviso(acerto, [porqueEn, porqueEs], [completa, dicha], letra, seguir) {
        const sigue = boton('btn fuerte', letra, seguir, icono('i-sigue'));
        const corta = completa && completa.forma === 'preguntar' ? ' ' + respuestaCorta(completa).es : '';
        abajo.replaceChildren(el('div', { class: `tb-aviso ${acerto ? 'tb-bien' : 'tb-mal'}` }, icono(acerto ? 'i-si' : 'i-no'),
          el('div', {}, el('b', {}, acerto ? bi('Correct!', '¡Correcto!') : bi('Not yet. Look:', 'Todavía no. Mira:')),
            acerto ? el('p', {}, es(porqueEs + corta)) : el('p', {}, bi(porqueEn, porqueEs)),
            !acerto && completa && el('p', { class: 'tb-tambien' }, es(completa.es + corta))),
          oir(dicha || o.en)), sigue);
        ui.anunciar(acerto ? 'Correcto' : `Todavía no. La respuesta es: ${dicha || o.en}`);
        sigue.focus({ preventScroll: true });
        sigue.scrollIntoView({ block: 'nearest' });
      }
    }

    function ofrecer(lugar, opciones, nombre, alElegir) {
      lugar.replaceChildren(el('div', { class: 'tb-opciones', role: 'group', 'aria-label': nombre },
        opciones.map(t => el('button', { class: 'btn', type: 'button', lang: 'en', on: () => alElegir(t) }, t))));
    }
  }

  function resultado(escena, total, falladas) {
    pausar();
    const buenas = total - falladas.length, premio = buenas >= total * .9 ? 3 : buenas >= total * .7 ? 2 : 1;
    progreso.registrarPartida({ estrellas: premio });
    poner(el('section', { class: 'pantalla tb-final' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver a la lección', on: () => inicio(true) }, icono('i-atras')),
        el('h1', { tabindex: '-1' }, premio === 3 ? bi('Excellent!', '¡Excelente!') : premio === 2 ? bi('Very good!', '¡Muy bien!') : bi('You finished!', '¡Terminaste!')))),
      el('div', { class: 'ancho cuerpo' },
        el('div', { class: 'tb-premio' }, ui.estrellas(premio),
          el('p', {}, bi(`${buenas} of ${total} right on the first try.`, `${buenas} de ${total} bien al primer intento.`))),
        falladas.length > 0 && el('section', {}, el('h2', {}, bi('Look at these again', 'Mira estas otra vez')),
          el('ul', { class: 'repaso' }, falladas.map(o => {
            const corta = o.forma === 'preguntar' && respuestaCorta(o);
            return el('li', {}, el('div', { class: 't' }, frase(o), es(o.es), corta && el('strong', { class: 'tb-frase', lang: 'en' }, corta.en)), oir(o.en));
          }))),
        el('div', { class: 'acciones' },
          boton('btn fuerte', ['Practice again', 'Practicar otra vez'], () => { audio.desbloquear(); ronda(escena); }),
          boton('btn', ['Change picture', 'Cambiar de imagen'], () => inicio(true))))));
    ui.enfocarTitulo(contenedor);
    ui.anunciar(`${buenas} de ${total} bien al primer intento. ${premio} de 3 estrellas.`);
  }

  inicio();
  return function desmontar() { vivo = false; if (esperando) esperando.parar(); audio.callar(); };
}
