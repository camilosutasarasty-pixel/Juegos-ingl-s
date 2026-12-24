// Lección "Prepositions of place": mirar y oír las 12 escenas, comparar las que se confunden y practicar de dos maneras.
import { ESCENAS, ORDEN, crearEscena } from './escenas.js';

const CONSEJOS = [
  ['on', 'above', ['On: it touches the box. Above: it is higher and does not touch.', 'On: toca la caja. Above: está más arriba y no la toca.']],
  ['under', 'below', ['Under: right under the box, very close. Below: lower, with space. Often, both are correct.', 'Under: justo debajo, muy cerca. Below: más abajo, con espacio. Muchas veces sirven las dos.']],
  ['between', 'among', ['Between: one box on each side. Among: in the middle of many boxes.', 'Between: una caja a cada lado. Among: en medio de muchas cajas.']],
  ['next-to', 'against', ['Next to: at the side, very near. Against: at the side, and it touches.', 'Next to: al lado, muy cerca. Against: al lado y tocando.']],
];
const POR_PREGUNTA = 4;

export function montar(contenedor, contexto) {
  const { base, frases, audio, progreso, ir, ui } = contexto;
  const { el, bi, icono, mezclar, anunciar } = ui;
  const frase = Object.fromEntries(frases.map(f => [f.slug, f]));
  const plural = id => id === 'between' || id === 'among';
  const prep = id => id.replaceAll('-', ' ');
  const escena = (id, mas) => crearEscena(id, { el, base, direccion: ui.direccion, menosMovimiento: ui.menosMovimiento, ...mas });
  const pausar = ui.sinDobleToque(contenedor);
  let limpiar = () => {}, reloj;

  /** La frase en inglés con la preposición resaltada. */
  const resaltada = (id, hueco) => {
    const [antes, despues] = frase[id].en.split(` ${prep(id)} `);
    return [`${antes} `, hueco || el('mark', {}, prep(id)), ` ${despues.replace(' ', '\u00a0')}`];
  };
  const oir = f => { audio.desbloquear(); audio.decir(f); };
  const redondo = (aria, ico, on, clase = '') => el('button', { class: 'redondo ' + clase, type: 'button', 'aria-label': aria, on }, icono(ico));
  /** `fija`: la práctica ocupa toda la pantalla y el sitio esconde su menú. */
  function pantalla(fija, ...hijos) {
    limpiar(); limpiar = () => {};
    clearTimeout(reloj); audio.callar();
    contenedor.replaceChildren(el('section', { class: 'pantalla' + (fija ? ' fija' : '') }, hijos));
  }

  // ---------- la página de la lección ----------
  function inicio(aPractica = false) {
    const tarjetas = ORDEN.map(id => {
      const e = escena(id, { lento: true });
      const li = el('li', {},
        el('button', { class: 'carta-escena', type: 'button', 'aria-label': `Ver otra vez y oír: ${prep(id)}. ${ESCENAS[id].describe}`, on: () => { fila = fila.filter(x => x !== t); oir(frase[id]); e.mover(); } },
          e.nodo, el('span', { class: 'parlante' }, icono('i-oir'))),
        el('p', {}, el('span', { class: 'bi' }, el('span', { lang: 'en' }, resaltada(id)), el('small', { lang: 'es' }, frase[id].es))),
        el('p', { class: 'uso' }, bi(...ESCENAS[id].uso)));
      const t = { li, e };
      return t;
    });

    const practica = el('section', { class: 'practica' },
      el('h2', { tabindex: '-1' }, bi('Now you practice', 'Ahora practica tú')),
      progreso.estrellas() > 0 && el('p', { class: 'mejor' }, bi('Your best result', 'Tu mejor resultado'), ui.estrellas(progreso.estrellas())),
      el('div', { class: 'acciones' },
        el('button', { class: 'btn fuerte', type: 'button', 'data-modo': 'mirar', on: () => { audio.desbloquear(); jugar('mirar'); } }, bi('Look and choose', 'Mira y elige')),
        el('button', { class: 'btn', type: 'button', 'data-modo': 'escuchar', on: () => { audio.desbloquear(); jugar('escuchar'); } }, icono('i-oir'), bi('Listen and choose', 'Escucha y elige'))));
    const irPractica = () => {
      practica.scrollIntoView({ behavior: ui.menosMovimiento() ? 'auto' : 'smooth', block: 'start' });
      practica.firstChild.focus({ preventScroll: true });
    };

    pantalla(false,
      el('header', { class: 'franja' }, el('div', { class: 'ancho' }, redondo('Volver a gramática', 'i-atras', () => ir.seccion()),
        el('h1', { tabindex: '-1' }, bi('Prepositions of place', 'Preposiciones de lugar')))),
      el('div', { class: 'ancho cuerpo' },
        el('section', { class: 'intro' },
          el('h2', {}, bi(frase.where.en, frase.where.es), redondo('Oír la pregunta', 'i-oir', () => oir(frase.where), 'oir')),
          el('p', {}, bi('Use prepositions of place to say where something is. They answer the question “Where?”', 'Usa las preposiciones de lugar para decir dónde está una persona, un animal o una cosa. Responden a la pregunta «¿dónde?».')),
          el('p', { class: 'formula', lang: 'en' }, el('span', {}, 'The capybara is'), el('mark', {}, 'in'), el('span', {}, 'the box.')),
          el('p', {}, bi('First, say who or what. Then “is” or “are”. Then the preposition and the place.', ['Primero va quién o qué. Luego ', el('b', { lang: 'en' }, 'is'), ', si es uno, o ', el('b', { lang: 'en' }, 'are'), ', si son varios. Al final, la preposición y el lugar.'])),
          el('p', { class: 'ojo' }, bi('“In” and “on” are different. “In the box” means inside. “On the box” means on top.', ['En español decimos «en la caja» para las dos. En inglés eliges: ', el('b', { lang: 'en' }, 'in'), ' es adentro y ', el('b', { lang: 'en' }, 'on'), ' es encima.'])),
          el('button', { class: 'enlace', type: 'button', on: irPractica }, bi('Go to the practice', 'Ir a la práctica'))),
        el('section', {},
          el('h2', {}, bi('Look, tap and listen', 'Mira, toca y escucha')),
          el('ul', { class: 'escenas' }, tarjetas.map(t => t.li))),
        el('section', {},
          el('h2', {}, bi('Do not mix them up', 'No las confundas')),
          el('ul', { class: 'consejos' }, CONSEJOS.map(([a, b, texto]) => el('li', {},
            el('div', { class: 'par' }, [a, b].map(id => el('div', {}, escena(id, { lento: true }).nodo, el('b', { lang: 'en' }, prep(id))))),
            el('p', {}, bi(...texto)))))),
        practica,
        el('p', { class: 'creditos' }, bi('Capybara pictures made with artificial intelligence (Canva).', 'Dibujos del chigüiro hechos con inteligencia artificial (Canva).'))));

    // Solo se mueven las tarjetas que se ven, y de a una, para poder seguirlas con la vista.
    let fila = [], turno, vigia;
    const sigue = () => {
      clearTimeout(turno);
      const t = fila.shift();
      if (!t) { turno = null; return; }
      t.soltar();
      turno = setTimeout(sigue, 900);
    };
    if ('IntersectionObserver' in window && !ui.menosMovimiento()) {
      tarjetas.forEach(t => { t.soltar = t.e.mover(true); });
      vigia = new IntersectionObserver(cambios => {
        for (const c of cambios) {
          const t = tarjetas.find(x => x.e.nodo === c.target);
          if (c.isIntersecting && !t.visto) { t.visto = true; fila.push(t); if (!turno) turno = setTimeout(sigue, 250); }
          else if (!c.isIntersecting && t.visto) { fila = fila.filter(x => x !== t); t.e.terminar(); }
        }
      }, { threshold: .55 });
      tarjetas.forEach(t => vigia.observe(t.e.nodo));
    }
    limpiar = () => { clearTimeout(turno); if (vigia) vigia.disconnect(); tarjetas.forEach(t => t.e.terminar()); };
    if (aPractica) { practica.scrollIntoView(); practica.firstChild.focus({ preventScroll: true }); } else ui.enfocarTitulo(contenedor);
  }

  // ---------- la práctica ----------
  function jugar(modo) {
    const cola = mezclar(ORDEN).map(id => ({ id, primera: true }));
    const total = cola.length, falladas = new Set();
    let buenas = 0, resueltas = 0;

    const avance = el('div', { class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': 0 }, el('i', {}, icono('delfin', '')));
    const lugar = el('div', { class: 'ancho cuerpo ronda ' + modo }), rueda = el('div', { class: 'rueda' }, lugar);
    pantalla(true, el('header', { class: 'franja' }, el('div', { class: 'ancho' }, redondo('Salir de la práctica', 'i-atras', salir), avance)), rueda);
    let actual, espera;
    limpiar = () => { if (espera) espera.parar(); if (actual) actual.forEach(e => e.terminar()); };
    pregunta();

    async function salir() {
      if (resueltas && !await ui.confirmar({ titulo: ['Do you want to leave?', '¿Quieres salir?'], texto: ['You will lose this practice.', 'Perderás esta práctica.'], si: ['Leave', 'Salir'], no: ['Keep going', 'Seguir'] })) return;
      if (lugar.isConnected) inicio(true);
    }

    /** Los distractores nunca son ciertos en el dibujo que se pregunta. */
    function otras(id) {
      const cierta = (dibujo, p) => ESCENAS[dibujo].tambien.includes(p);
      const sirven = mezclar(ORDEN.filter(o => o !== id && !(modo === 'mirar' ? cierta(id, o) : cierta(o, id))));
      // Una frase con "the boxes" necesita al menos otra escena de varias cajas; si no, el plural daría la respuesta.
      if (modo === 'escuchar' && plural(id)) sirven.sort((a, b) => plural(b) - plural(a));
      return sirven.slice(0, POR_PREGUNTA - 1);
    }

    function pregunta() {
      const q = cola[0], opciones = mezclar([q.id, ...otras(q.id)]);
      const respuesta = el('div', { class: 'respuesta' });
      const botones = new Map();
      let respondida = false;
      clearTimeout(reloj); audio.callar();
      limpiar(); pausar();

      const marcar = (nodo, bien) => { nodo.classList.add(bien ? 'bien' : 'mal'); nodo.append(el('span', { class: 'sello' }, icono(bien ? 'i-si' : 'i-no'))); };
      /** Mientras no estén todos los dibujos, el aviso ocupa el lugar de `nodo` y no se puede responder: así nadie falla por la señal. */
      function alTenerDibujos(nodo, empezar) {
        espera = ui.esperarImagenes(actual.flatMap(e => e.imagenes), () => {
          const enfocado = espera.nodo.contains(document.activeElement);
          espera.nodo.replaceWith(nodo);
          botones.forEach(b => { b.disabled = false; });
          if (enfocado) ui.enfocarTitulo(contenedor);
          empezar();
        });
        botones.forEach(b => { b.disabled = true; });
        return espera.nodo;
      }
      function responder(elegida) {
        if (respondida) return;
        respondida = true;
        pausar();
        lugar.classList.add('respondida');
        audio.desbloquear(); audio.callar();
        const bien = elegida === q.id;
        botones.forEach((b, id) => {
          b.setAttribute('aria-disabled', 'true');
          if (id === q.id) marcar(b, true); else if (id === elegida) marcar(b, false); else b.classList.add('apagada');
          // El nombre va antes de desplazar la página: si no, empuja "Next" fuera de la pantalla.
          if (modo === 'escuchar' && (id === q.id || id === elegida)) b.after(el('b', { lang: 'en' }, prep(id)));
        });
        cola.shift();
        if (bien) {
          resueltas++; if (q.primera) buenas++;
          audio.acierto();
          avance.setAttribute('aria-valuenow', resueltas);
          avance.firstChild.style.width = `${resueltas / total * 100}%`;
        } else {
          falladas.add(q.id);
          cola.splice(Math.min(3, cola.length), 0, { id: q.id, primera: false }); // vuelve un poco después
        }
        const sigue = el('button', { class: 'btn fuerte', type: 'button', on: () => (cola.length ? pregunta() : resultado()) }, bi('Next', 'Siguiente'), icono('i-sigue'));
        respuesta.replaceChildren(
          el('p', { class: 'veredicto ' + (bien ? 'bien' : 'mal') }, icono(bien ? 'i-si' : 'i-no'), bien ? bi('Correct!', '¡Correcto!') : bi('Not yet. Look:', 'Todavía no. Mira:')),
          el('p', {}, el('span', { class: 'bi' }, el('span', { lang: 'en' }, resaltada(q.id)), el('small', { lang: 'es' }, frase[q.id].es))),
          !bien && el('p', {}, bi(...ESCENAS[q.id].pista)),
          sigue);
        anunciar(`${bien ? 'Correcto' : 'Todavía no'}. ${frase[q.id].es}`);
        reloj = setTimeout(() => audio.decir(frase[q.id]), bien ? 420 : 120);
        sigue.focus({ preventScroll: true });
        if (modo === 'escuchar') actual.find(e => e.id === q.id).mover();
        respuesta.scrollIntoView({ block: 'nearest', behavior: ui.menosMovimiento() ? 'auto' : 'smooth' });
      }

      if (modo === 'mirar') {
        const e = escena(q.id);
        actual = [e];
        opciones.forEach(id => botones.set(id, el('button', { class: 'opcion', type: 'button', lang: 'en', 'data-prep': id, on: () => responder(id) }, prep(id))));
        const dibujo = el('button', { class: 'carta-escena grande', type: 'button', 'aria-label': `${e.nodo.getAttribute('aria-label')} Ver otra vez la animación.`, on: () => e.mover() }, e.nodo);
        lugar.replaceChildren(
          el('h1', { tabindex: '-1' }, bi(frase.where.en, frase.where.es)),
          alTenerDibujos(dibujo, () => e.mover()),
          el('p', { class: 'frase', lang: 'en' }, resaltada(q.id, el('span', { class: 'hueco' }, el('span', { class: 'sr', lang: 'es' }, 'espacio en blanco')))),
          el('div', { class: 'opciones' }, [...botones.values()]), respuesta);
      } else {
        actual = opciones.map(id => escena(id));
        opciones.forEach((id, i) => botones.set(id, el('button', { class: 'carta-escena', type: 'button', 'data-prep': id, 'aria-label': `Dibujo ${i + 1}. ${ESCENAS[id].describe}`, on: () => responder(id) }, actual[i].nodo)));
        lugar.replaceChildren(
          el('h1', { tabindex: '-1' }, bi('Tap the correct picture', 'Toca el dibujo correcto')),
          el('div', { class: 'dictado' }, redondo('Oír la frase otra vez', 'i-oir', () => oir(frase[q.id]), 'oir'), el('p', { class: 'frase', lang: 'en' }, frase[q.id].en)),
          alTenerDibujos(el('div', { class: 'cuadros' }, opciones.map(id => el('div', {}, botones.get(id)))), () => audio.decir(frase[q.id])), respuesta);
      }
      lugar.classList.remove('respondida');
      ui.enfocarTitulo(contenedor);
      rueda.scrollTop = 0;
    }

    function resultado() {
      pausar();
      const n = buenas >= total - 1 ? 3 : buenas >= total * .65 ? 2 : 1;
      progreso.registrarPartida({ estrellas: n });
      pantalla(false,
        el('header', { class: 'franja' }, el('div', { class: 'ancho' }, redondo('Volver a la lección', 'i-atras', () => inicio(true)),
          el('h1', { tabindex: '-1' }, n === 3 ? bi('Excellent!', '¡Excelente!') : n === 2 ? bi('Very good!', '¡Muy bien!') : bi('Good work!', '¡Buen trabajo!')))),
        el('div', { class: 'ancho cuerpo resultado' },
          el('div', { class: 'puntaje' }, ui.estrellas(n), el('p', {}, bi(`${buenas} of ${total} correct the first time`, `${buenas} de ${total} bien a la primera`))),
          falladas.size > 0 && el('section', {}, el('h2', {}, bi('Look at these again', 'Mira estas otra vez')),
            el('ul', { class: 'escenas' }, ORDEN.filter(id => falladas.has(id)).map(id => {
              const e = escena(id);
              return el('li', {}, el('button', { class: 'carta-escena', type: 'button', 'aria-label': `Ver otra vez y oír: ${prep(id)}. ${ESCENAS[id].describe}`, on: () => { oir(frase[id]); e.mover(); } }, e.nodo, el('span', { class: 'parlante' }, icono('i-oir'))),
                el('p', {}, el('span', { class: 'bi' }, el('span', { lang: 'en' }, resaltada(id)), el('small', { lang: 'es' }, frase[id].es))));
            }))),
          el('div', { class: 'acciones' },
            el('button', { class: 'btn fuerte', type: 'button', on: () => { audio.desbloquear(); jugar(modo === 'mirar' ? 'escuchar' : 'mirar'); } }, modo === 'mirar' ? bi('Try "Listen and choose"', 'Prueba "Escucha y elige"') : bi('Try "Look and choose"', 'Prueba "Mira y elige"')),
            el('button', { class: 'btn', type: 'button', on: () => { audio.desbloquear(); jugar(modo); } }, bi('Practice again', 'Practicar otra vez')),
            el('button', { class: 'btn', type: 'button', on: () => inicio() }, bi('Back to the lesson', 'Volver a la lección')))));
      ui.enfocarTitulo(contenedor);
      anunciar(`Terminaste. ${n} de 3 estrellas. ${buenas} de ${total} bien a la primera.`);
    }
  }

  inicio();
  return function desmontar() { limpiar(); clearTimeout(reloj); audio.callar(); };
}
