// To be (am, is, are): explicación corta y práctica de ordenar la frase.
import { ORACIONES, fichasDe, sujetoDe } from './oraciones.js';

const TOTAL = 8; // oraciones por ronda
const MODOS = [
  ['afirmar', '+', 'Affirmative', 'Afirmativo', 'Build sentences: “She is an engineer.”', 'Arma oraciones para afirmar.'],
  ['negar', '–', 'Negative', 'Negativo', 'Build sentences with “not”.', 'Arma oraciones con «not».'],
  ['preguntar', '?', 'Questions', 'Preguntas', 'Build questions.', 'Arma preguntas.'],
  ['mezcla', '+ – ?', 'Mix', 'Mezcla', 'Everything together.', 'Todo junto.'],
];

export function montar(contenedor, { frases, audio, progreso, ir, ui }) {
  const { el, bi, icono } = ui;
  const porTexto = new Map(frases.map(f => [f.en, f]));
  let modo = 'afirmar', vivo = true;

  const pausar = ui.sinDobleToque(contenedor);
  // Mantener Enter oprimido no pasa de largo la corrección.
  contenedor.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
  const poner = nodo => { audio.callar(); contenedor.replaceChildren(nodo); };
  const en = (...t) => el('b', { lang: 'en' }, t);
  const es = (...t) => el('span', { lang: 'es' }, t);
  const boton = (clase, letra, on, ...mas) => el('button', { class: clase, type: 'button', on }, bi(...letra), ...mas);
  const decir = (texto, lento) => { const f = porTexto.get(texto); if (f) audio.decir(f, { lento, alFallar: () => ui.anunciar('No se pudo oír el audio.') }); };
  const oir = texto => el('button', { class: 'redondo oir', type: 'button', 'aria-label': `Oír: ${texto}`,
    on: () => { audio.desbloquear(); decir(texto); } }, icono('i-oir'));

  /** Una oración con am, is o are (y not) resaltados. */
  const frase = texto => el('strong', { class: 'be-frase', lang: 'en' }, texto.split(/\b((?:am|is|are)(?: not|n't)?|I'm not|I'm)\b/i)
    .map((t, i) => (i % 2 ? el('mark', {}, t) : t)));

  /* ---------- explicación ---------- */
  function inicio(aPractica = false) {
    const ejemplo = (texto, notaEn, nota) => el('li', {}, el('div', { class: 'be-linea' },
      el('div', {}, frase(texto), es(porTexto.get(texto).es)), oir(texto)), notaEn && el('p', { class: 'be-nota' }, bi(notaEn, nota)));
    const respuestas = (...textos) => el('li', { class: 'be-cortas' }, textos.map(t => el('div', { class: 'be-linea' }, el('div', {}, frase(t)), oir(t))));
    const paso = (signo, tituloEn, titulo, ...hijos) => el('section', { class: 'be-paso' },
      el('h2', {}, el('span', { class: 'be-signo', 'aria-hidden': 'true' }, signo), bi(tituloEn, titulo)), ...hijos);
    const orden = (...partes) => el('p', { class: 'be-orden' }, partes.map(([a, b, verbo]) => el('span', { class: verbo && 'be-verbo' }, bi(a, b))));
    const quien = ['Who or what', 'Quién o qué'], resto = ['the rest', 'lo demás'];

    const explica = el('p', {}, bi(...MODOS.find(m => m[0] === modo).slice(4)));
    const elegirModo = el('fieldset', { class: 'eleccion be-modos' }, el('legend', {}, bi('Choose what to practice', 'Elige qué practicar')),
      el('div', {}, MODOS.map(([id, signo, nEn, n, dEn, d]) => {
        const r = el('input', { type: 'radio', name: 'be-modo', value: id, checked: id === modo });
        r.addEventListener('change', () => { modo = id; explica.replaceChildren(bi(dEn, d)); });
        return el('label', {}, r, el('span', {}, el('span', { class: 'be-signo', 'aria-hidden': 'true' }, signo), bi(nEn, n)));
      })), explica);
    const practica = el('h2', { tabindex: '-1' }, bi('Practice: put the words in order', 'Practica: pon las palabras en orden'));
    const ganadas = progreso.estrellas();

    poner(el('section', { class: 'pantalla be-inicio' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver a gramática', on: ir.seccion }, icono('i-atras')),
        el('h1', { tabindex: '-1' }, bi('Verb to be: am, is, are', 'Ser y estar (to be)')))),
      el('div', { class: 'ancho cuerpo' },
        el('section', { class: 'be-paso' }, el('h2', {}, bi('What is it for?', '¿Para qué se usa?')),
          el('p', {}, bi('Use it to say who you are, how you are and where you are.', 'Úsalo para decir quién eres, cómo estás y dónde estás.')),
          el('p', {}, bi('Spanish has two verbs for this. English has only one.', ['«Ser» y «estar» son un solo verbo en inglés: ', en('to be'), '. Cambia según de quién hablas:'])),
          el('ul', { class: 'be-tabla' }, [[['I'], 'am', "I'm", 'yo'], [['He', 'She', 'It'], 'is', "he's, she's, it's", 'una persona, un animal o una cosa'], [['You', 'We', 'They'], 'are', "you're, we're, they're", 'tú, usted, ustedes, nosotros, ellos']].map(([q, v, corta, quienes]) =>
            el('li', {}, el('strong', { class: 'be-frase', lang: 'en' }, q.join(' / ') + ' ', el('mark', {}, v)), el('span', { lang: 'en' }, corta), es(quienes)))),
          el('p', { class: 'be-nota' }, bi('When we speak, we use the short form: I am = I\'m. Always use “are” with “you”.', 'Al hablar se acorta: I am = I\'m. «You» siempre lleva «are», aunque sea una sola persona.'))),
        boton('btn fuerte', ['Go to the practice', 'Ir a la práctica'], irAPractica),
        paso('+', 'Say it', 'Afirmar', orden(quien, ['am / is / are', 'ser o estar', true], resto),
          el('ul', {},
            ejemplo('She is an engineer.', 'One person\'s job: use a / an.', 'Con la profesión de una sola persona va a (o an, antes de sonido de vocal). En español no: «es ingeniera».'),
            ejemplo('The boots are dirty.', 'Two or more things: are. The word “dirty” does not change.', 'Dos o más: are. «Dirty» no cambia: en inglés no hay «sucia» ni «sucias».'),
            ejemplo('We are in the classroom.', 'Always say who: “We are…”', 'Siempre di quién. En español basta «estamos»; en inglés hay que decir «we».'))),
        paso('–', 'Say no', 'Negar', orden(quien, ['am / is / are', 'ser o estar', true], ['not', 'no', true], resto),
          el('ul', {},
            ejemplo('The road is closed.'), ejemplo('The bridge is not safe.', 'Put “not” after am, is or are.', 'En español «no» va antes: «no es». En inglés «not» va después: «is not».'),
            ejemplo("She isn't at home.", 'Short: is not = isn\'t, are not = aren\'t. But: I\'m not.', 'Más corto: is not = isn\'t, are not = aren\'t. Pero con «I» se dice «I\'m not».'))),
        paso('?', 'Ask', 'Preguntar', orden(['Am / Is / Are', 'ser o estar', true], quien, resto),
          el('p', {}, bi('Change the order: she is → is she?', 'Cambia el orden: «she is» pasa a «is she?». El verbo va de primero.')),
          el('ul', {}, ejemplo('Are you a student?'), respuestas('Yes, I am.', "No, I'm not."), ejemplo('Is she from Colombia?'), respuestas('Yes, she is.', "No, she isn't."))),
        paso('!', 'Be careful', 'Ojo con estas',
          el('p', {}, bi('Some ideas use “to be” in English, but not in Spanish.', 'En estas, el español usa «tener» o «hacer». El inglés usa to be.')),
          el('ul', {}, ejemplo('I am twenty years old.', 'Do not say “I have twenty years.”', 'No se dice «I have twenty years».'), ejemplo('Are you hungry?'), ejemplo('It is hot today.', 'Do not forget “it”.', 'No olvides «it»: no se dice «Is hot today».'))),
        el('section', { class: 'be-practica' }, practica, ganadas > 0 && ui.estrellas(ganadas), elegirModo,
          boton('btn fuerte', ['Start', 'Empezar'], () => { audio.desbloquear(); ronda(); })))));

    function irAPractica() {
      practica.focus({ preventScroll: true });
      practica.scrollIntoView({ block: 'start', behavior: ui.menosMovimiento() ? 'auto' : 'smooth' });
    }
    if (aPractica) irAPractica(); else ui.enfocarTitulo(contenedor);
  }

  /* ---------- práctica ---------- */
  function sortear() {
    const de = forma => ui.mezclar(ORACIONES.filter(o => o.forma === forma));
    return ui.mezclar(modo === 'mezcla' ? [...de('afirmar').slice(0, 3), ...de('negar').slice(0, 2), ...de('preguntar').slice(0, 3)] : de(modo).slice(0, TOTAL));
  }

  /** Por qué no: primero la forma del verbo y, si está bien, el orden. */
  function porque(o, puesto) {
    const { orden, verbo, sobra } = fichasDe(o), quien = sujetoDe(o);
    if (puesto.includes(sobra)) return [['With ', en(`“${quien}”`), `, use “${verbo}”, not “${sobra}”.`], ['Con ', en(`«${quien}»`), ' va ', en(verbo), ', no ', en(sobra), '.']];
    if (o.forma === 'preguntar' && puesto[0] !== orden[0]) return [`In a question, “${verbo}” goes first.`, ['En una pregunta, ', en(verbo), ' va de primero.']];
    if (o.forma === 'negar' && puesto.indexOf('not') !== puesto.indexOf(verbo) + 1) return [`Put “not” after “${verbo}”.`, [en('Not'), ' va después de ', en(verbo), '.']];
    if (o.forma !== 'preguntar' && puesto.indexOf(verbo) !== orden.indexOf(verbo)) return [`First who or what, then “${verbo}”.`, ['Primero quién o qué, y después ', en(verbo), '.']];
    return ['Look at the order of the other words.', 'Mira el orden de las otras palabras.'];
  }

  function ronda() {
    const cola = sortear().map(o => ({ o, intento: 0 })), total = cola.length, falladas = [];
    let listas = 0;
    const avance = el('i', {}, icono('delfin', ''));
    const rio = el('div', { class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': 0, 'aria-valuemax': total }, avance);
    const h1 = el('h1', { class: 'sr', tabindex: '-1' }), mesa = el('div', { class: 'ancho be-mesa' }), rodar = el('div', { class: 'be-rodar' }, mesa);
    poner(el('section', { class: 'pantalla fija be-ronda' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Salir de la práctica', on: salir }, icono('i-no')), h1, rio)), rodar));
    siguiente();

    async function salir() {
      const si = await ui.confirmar({ titulo: ['Do you want to leave?', '¿Quieres salir?'], texto: ['You will lose this round.', 'Pierdes el avance de esta ronda.'],
        si: ['Leave', 'Salir'], no: ['Keep practicing', 'Seguir practicando'] });
      if (si && vivo) inicio(true);
    }

    function siguiente() {
      audio.callar();
      pausar();
      if (!cola.length) return resultado(total, falladas);
      const actual = cola.shift(), { o } = actual, { orden, final, sobra } = fichasDe(o);
      rio.setAttribute('aria-valuenow', listas);
      h1.textContent = (actual.intento ? 'Otra vez: ' : `Oración ${total - cola.filter(c => !c.intento).length} de ${total}: `) + o.es;
      let puestas = []; // fichas en el orden en que se tocaron
      const linea = el('div', { class: 'be-linea-frase', role: 'group', 'aria-label': 'Tu oración' });
      const abajo = el('div', { class: 'be-abajo' });
      const fichas = ui.mezclar([...orden, sobra]).map(texto => {
        const f = { texto };
        f.boton = el('button', { class: 'be-ficha', type: 'button', lang: 'en', on: () => {
          if (puestas.includes(f) || puestas.length === orden.length) return;
          puestas.push(f);
          pintar();
          ui.anunciar(`${puestas.length} de ${orden.length}`);
          if (puestas.length === orden.length) revisar.focus({ preventScroll: true });
        } }, texto);
        return f;
      });
      const revisar = el('button', { class: 'btn fuerte', type: 'button', on: comprobar }, bi('Check', 'Revisar'));
      const caja = el('div', { class: 'be-fichas', role: 'group', 'aria-label': 'Palabras para elegir. Sobra una.' }, fichas.map(f => f.boton));
      abajo.append(caja, revisar);
      mesa.replaceChildren(
        el('div', { class: 'be-pedida' }, el('p', { class: 'be-instruccion' }, actual.intento ? bi('Try this one again.', 'Inténtalo otra vez.') : bi('Say this in English. One word is extra.', 'Dilo en inglés. Sobra una palabra.')),
          el('p', { class: 'be-idea', lang: 'es' }, o.es)),
        linea, abajo);
      pintar();
      ui.enfocarTitulo(contenedor);
      rodar.scrollTop = 0;

      function pintar() {
        linea.replaceChildren(...orden.map((_, i) => {
          const f = puestas[i];
          if (!f) return el('span', { class: 'be-hueco' }, el('span', { class: 'sr' }, 'vacío'));
          const texto = i ? f.texto : f.texto[0].toUpperCase() + f.texto.slice(1);
          return el('button', { class: 'be-ficha', type: 'button', lang: 'en', 'aria-label': `Quitar ${texto}`, on: () => {
            pausar(); // la siguiente queda en este mismo punto
            puestas = puestas.filter(x => x !== f);
            pintar();
            f.boton.focus({ preventScroll: true });
          } }, texto);
        }), el('b', { class: 'be-final', lang: 'en' }, final));
        for (const f of fichas) {
          const usada = puestas.includes(f);
          f.boton.classList.toggle('be-usada', usada);
          if (usada) f.boton.setAttribute('aria-disabled', 'true'); else f.boton.removeAttribute('aria-disabled');
        }
        if (puestas.length < orden.length) revisar.setAttribute('aria-disabled', 'true'); else revisar.removeAttribute('aria-disabled');
      }

      function comprobar() {
        if (puestas.length < orden.length) return;
        const puesto = puestas.map(f => f.texto), acerto = puesto.every((t, i) => t === orden[i]);
        pausar();
        linea.replaceChildren(frase(o.en));
        linea.classList.add('be-lista');
        if (acerto) audio.acierto();
        decir(o.en);
        if (acerto) listas++;
        else {
          if (!actual.intento) falladas.push(o);
          cola.push({ o, intento: actual.intento + 1 });
        }
        avance.style.width = `${listas / total * 100}%`;
        rio.setAttribute('aria-valuenow', listas);
        const [porqueEn, porqueEs] = acerto ? [] : porque(o, puesto);
        const mia = puesto.join(' ');
        const sigue = boton('btn fuerte', cola.length ? ['Next', 'Siguiente'] : ['See my result', 'Ver mi resultado'], siguiente, icono('i-sigue'));
        abajo.replaceChildren(
          el('div', { class: `be-aviso ${acerto ? 'be-bien' : 'be-mal'}` }, icono(acerto ? 'i-si' : 'i-no'), el('div', {},
            el('b', {}, acerto ? bi('Correct!', '¡Correcto!') : bi('Not yet. Look:', 'Todavía no. Mira:')),
            !acerto && el('p', {}, bi(porqueEn, porqueEs)),
            !acerto && el('p', {}, bi(['Your sentence: ', el('s', {}, mia[0].toUpperCase() + mia.slice(1) + final)], 'Así quedó tu oración.')),
            o.corta && el('p', {}, bi(['When we speak: ', el('b', {}, o.corta)], 'Así se acorta al hablar.')))),
          el('div', { class: 'be-voz' }, oir(o.en), boton('btn be-despacio', ['Slow', 'Despacio'], () => decir(o.en, true))),
          sigue);
        ui.anunciar(acerto ? 'Correcto' : 'Todavía no. Arriba está la oración correcta.');
        sigue.focus({ preventScroll: true });
        sigue.scrollIntoView({ block: 'nearest' });
        linea.scrollIntoView({ block: 'nearest' }); // si no cabe todo, manda la oración correcta
      }
    }
  }

  function resultado(total, falladas) {
    pausar();
    const buenas = total - falladas.length, premio = buenas >= total - 1 ? 3 : buenas >= total * .6 ? 2 : 1;
    progreso.registrarPartida({ estrellas: premio });
    poner(el('section', { class: 'pantalla be-resultado' },
      el('header', { class: 'franja' }, el('div', { class: 'ancho' },
        el('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver a la lección', on: () => inicio(true) }, icono('i-atras')),
        el('h1', { tabindex: '-1' }, premio === 3 ? bi('Excellent!', '¡Excelente!') : premio === 2 ? bi('Very good!', '¡Muy bien!') : bi('You finished!', '¡Terminaste!')))),
      el('div', { class: 'ancho cuerpo' },
        el('div', { class: 'be-premio' }, ui.estrellas(premio),
          el('p', {}, bi(`${buenas} of ${total} right on the first try.`, `${buenas} de ${total} bien al primer intento.`))),
        falladas.length > 0 && el('section', {}, el('h2', {}, bi('Look at these again', 'Mira estas otra vez')),
          el('ul', { class: 'repaso' }, falladas.map(o => el('li', {}, el('div', { class: 't' }, frase(o.en), es(o.es)), oir(o.en))))),
        el('div', { class: 'acciones' },
          boton('btn fuerte', ['Practice again', 'Practicar otra vez'], () => { audio.desbloquear(); ronda(); }),
          boton('btn', ['Back to the lesson', 'Volver a la lección'], () => inicio(true))))));
    ui.enfocarTitulo(contenedor);
    ui.anunciar(`${buenas} de ${total} bien al primer intento. ${premio} de 3 estrellas.`);
  }

  inicio();
  return function desmontar() { vivo = false; audio.callar(); };
}
