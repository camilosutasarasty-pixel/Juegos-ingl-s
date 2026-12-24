// Palabra y foto: se ve y se oye una palabra en inglés y se toca su foto.
// Reglas: docs/pedagogia/palabra-y-foto.md. Contrato: docs/FORMATOS.md, sección 3.

const RONDAS = 12;
const VIDAS = 3;
const SEGUNDOS = {normal: 120, soloEscuchar: 150};
const PAUSA_ACIERTO = 1100, PAUSA_FINAL = 1900;
const ELOGIOS = ['¡Muy bien!', '¡Eso es!', '¡Correcto!', '¡Así se hace!'];

const cuantasFotos = ronda => ronda < 3 ? 2 : ronda < 7 ? 4 : 6;
const cuantasParecidas = ronda => ronda < 3 ? 0 : ronda < 7 ? 1 : 3;

// Parecidas: empiezan por la misma letra o comparten una palabra completa.
export function sonParecidas(a, b) {
  const x = a.en.toLowerCase(), y = b.en.toLowerCase(), partes = y.split(/[\s-]+/);
  return x[0] === y[0] || x.split(/[\s-]+/).some(parte => partes.includes(parte));
}

// Las fotos equivocadas de una ronda. Si faltan de un grupo, se completa con el otro.
export function elegirOtras(palabra, palabras, cantidad, maxParecidas, mezclar) {
  const resto = mezclar(palabras.filter(x => x.slug !== palabra.slug));
  const si = resto.filter(x => sonParecidas(palabra, x)), no = resto.filter(x => !sonParecidas(palabra, x));
  const parecidas = si.splice(0, Math.min(maxParecidas, cantidad));
  return [...parecidas, ...no, ...si].slice(0, cantidad);
}

// Si el tema tiene más palabras que rondas, entran primero las pendientes de repaso.
export function elegirPalabras(palabras, pendientes, mezclar) {
  const van = mezclar(palabras.filter(w => pendientes.includes(w.slug)));
  const resto = mezclar(palabras.filter(w => !pendientes.includes(w.slug)));
  return mezclar([...van, ...resto].slice(0, RONDAS));
}

export function montar(contenedor, {tema, recursos, audio, progreso, ir, ui}) {
  const {el, icono, mezclar, anunciar} = ui;
  const palabras = tema.words;
  const pendientes = () => {
    const s = progreso.porRepasar();
    return palabras.filter(w => s.includes(w.slug));
  };
  const boton = (clase, texto, on) => el('button', {class: clase, type: 'button', on}, texto);
  const redondo = (dibujo, nombre, on, clase = 'redondo') =>
    el('button', {class: clase, type: 'button', 'aria-label': nombre, on}, icono(dibujo));

  /* ---------- pantallas ---------- */
  let cierre = null;   // corta todo lo que escucha la pantalla actual
  let limpiezas = [];  // relojes y observadores de la pantalla actual

  function dejarPantalla() {
    if (cierre) cierre.abort();
    for (const f of limpiezas) f();
    limpiezas = [];
    audio.callar();
  }
  function mostrar(clase, ...hijos) {
    dejarPantalla();
    cierre = new AbortController();
    contenedor.replaceChildren(el('div', {class: 'pantalla ' + clase}, ...hijos));
    ui.enfocarTitulo(contenedor);
  }
  const escuchar = (donde, tipo, f, mas) => donde.addEventListener(tipo, f, {...mas, signal: cierre.signal});
  const alTeclear = f => escuchar(document, 'keydown', e => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) f(e);
  });

  /* ---------- inicio del tema ---------- */
  function verTema() {
    const porRepasar = pendientes().length;
    const solo = el('input', {type: 'checkbox', role: 'switch'});
    solo.checked = progreso.soloEscuchar();
    mostrar('pf-tema',
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', 'Volver a los temas', () => ir.juego()),
        el('h1', {tabindex: '-1'}, tema.nombre))),
      el('div', {class: 'ancho cuerpo'},
        el('div', {class: 'pf-mosaico', 'aria-hidden': 'true'}, ...palabras.slice(0, 8).map(w => {
          const img = el('img', {alt: '', src: w.foto});
          img.addEventListener('error', () => img.remove());
          return el('span', {}, img);
        })),
        el('div', {class: 'pf-opciones'},
          boton('btn', 'Aprender', verAprender),
          boton('btn fuerte', 'Jugar', () => jugar()),
          ...(porRepasar ? [boton('btn pf-ancha', 'Repasar ' + porRepasar + (porRepasar === 1 ? ' palabra' : ' palabras'), () => jugar(pendientes()))] : [])),
        el('label', {class: 'interruptor'},
          el('span', {}, el('b', {}, 'Solo escuchar'), 'En el juego oyes la palabra, pero no la ves escrita. Tienes 2 minutos y medio.'),
          solo)));
    escuchar(solo, 'change', () => progreso.ponerSoloEscuchar(solo.checked));
  }

  /* ---------- aprender ---------- */
  function verAprender() {
    const n = palabras.length;
    let pos = 0, ajuste;
    const cuenta = el('span', {class: 'pf-cuenta'});
    const marcos = palabras.map(() => el('div', {class: 'marco'}));
    const altavoces = palabras.map(() => redondo('i-oir', 'Oír la palabra', () => oir(), 'redondo oir'));
    const carril = el('ul', {class: 'pf-carril', 'aria-label': 'Tarjetas de palabras', tabindex: '-1'},
      ...palabras.map((w, i) => el('li', {'aria-label': (i + 1) + ' de ' + n},
        el('div', {class: 'pf-tarjeta'}, marcos[i],
          el('div', {class: 'pf-dicho'}, altavoces[i],
            el('p', {}, el('strong', {lang: 'en'}, w.en), el('em', {}, w.es)))))),
      el('li', {}, el('div', {class: 'pf-tarjeta pf-fin'}, icono('delfin', 'delfin'),
        el('div', {}, el('h2', {}, '¿Ya te las sabes?'), el('p', {}, 'Pon a prueba tu oído y tu memoria.')),
        boton('btn fuerte', 'Jugar', () => jugar()))));
    const ant = el('button', {class: 'btn', type: 'button', on: () => mover(-1)}, icono('i-atras'), 'Anterior');
    const sig = el('button', {class: 'btn', type: 'button', on: () => mover(1)}, 'Siguiente', icono('i-sigue'));

    mostrar('fija pf-aprender',
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', 'Volver al tema', verTema), el('h1', {tabindex: '-1'}, tema.nombre), cuenta)),
      carril,
      el('div', {class: 'ancho pf-mando'}, ant, sig));

    const enmarcar = i => {
      const f = recursos.foto(palabras[i], palabras[i].es);
      if (!marcos[i].contains(f)) marcos[i].replaceChildren(f);
    };
    palabras.forEach((w, i) => enmarcar(i));
    const {signal} = cierre;
    if (!recursos.completo()) recursos.listo().then(() => { if (!signal.aborted) palabras.forEach((w, i) => enmarcar(i)); });

    function oir() {
      if (pos === n) return audio.callar();
      const b = altavoces[pos];
      b.classList.remove('pf-llama');
      audio.decir(palabras[pos], {alFallar: tipo => {
        if (signal.aborted) return;
        if (tipo === 'bloqueado') b.classList.add('pf-llama');
        else anunciar('No se pudo oír el audio.');
      }});
    }
    function marcar(i) {
      pos = i;
      [...carril.children].forEach((li, k) => { li.inert = k !== i; });
      cuenta.textContent = i < n ? (i + 1) + ' de ' + n : '';
      ant.disabled = i === 0;
      sig.disabled = i === n;
    }
    function mover(d) {
      const i = Math.max(0, Math.min(n, pos + d));
      if (i === pos) return;
      marcar(i);
      oir(); // dentro del toque
      carril.scrollTo({left: i * carril.clientWidth, behavior: ui.menosMovimiento() ? 'auto' : 'smooth'});
      if (document.activeElement === document.body) carril.focus({preventScroll: true});
    }
    escuchar(carril, 'scroll', () => {
      clearTimeout(ajuste);
      ajuste = setTimeout(() => {
        const i = Math.round(carril.scrollLeft / carril.clientWidth);
        if (i !== pos && carril.children[i]) { marcar(i); oir(); }
      }, 110);
    }, {passive: true});
    limpiezas.push(() => clearTimeout(ajuste));
    escuchar(window, 'resize', () => { carril.scrollLeft = pos * carril.clientWidth; });
    escuchar(document, 'visibilitychange', () => { if (document.hidden) audio.callar(); });
    alTeclear(e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      mover(e.key === 'ArrowRight' ? 1 : -1);
    });
    carril.scrollLeft = 0;
    marcar(0);
    oir();
  }

  /* ---------- jugar y repasar ---------- */
  // Con `lista` es un repaso: sin reloj ni corazones, y cada palabra vuelve
  // hasta que se acierta al primer intento.
  function jugar(lista) {
    audio.desbloquear();
    const repaso = !!lista, solo = progreso.soloEscuchar();
    const cola = repaso ? mezclar(lista) : elegirPalabras(palabras, progreso.porRepasar(), mezclar);
    const total = cola.length, tiempoTotal = (solo ? SEGUNDOS.soloEscuchar : SEGUNDOS.normal) * 1000;
    const falladas = [], aciertos = [];
    let hechas = 0;             // rondas pasadas; en el repaso, palabras ya acertadas
    let vidas = VIDAS, quedan = tiempoTotal;
    let palabra = null, fallos = 0, desde = 0;
    let empezo = false, quieta = true, enDialogo = false, acabo = false;
    let corre = false, antes = null, avisado = false;
    let temporizador, pendiente = null;

    const reloj = el('span', {class: 'pf-reloj', role: 'timer', 'aria-label': 'Tiempo restante'});
    const corazones = el('span', {class: 'pf-vidas', role: 'img'});
    const relleno = el('i', {}, icono('delfin', 'delfin'));
    const avance = el('div', {class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': '0', 'aria-valuemax': total}, relleno);
    const rellenoCarga = el('i', {}), textoCarga = el('p', {role: 'status'});
    const carga = el('div', {class: 'pf-carga'}, el('h2', {}, 'Preparando las fotos'),
      el('div', {class: 'rio', 'aria-hidden': 'true'}, rellenoCarga), textoCarga);
    const repetir = redondo('i-oir', 'Oír la palabra otra vez', oirOtraVez, 'redondo oir');
    const escrita = el('span', {class: 'pf-palabra'});
    const aviso = el('p', {class: 'pf-aviso', 'aria-hidden': 'true'});
    const fotos = el('div', {class: 'pf-fotos', role: 'group', 'aria-label': 'Fotos para elegir', tabindex: '-1'});
    const jugada = el('div', {class: 'pf-jugada', hidden: ''}, el('div', {class: 'pf-pildora'}, repetir, escrita), aviso, fotos);

    mostrar('fija pf-jugar' + (repaso ? ' pf-repasando' : ''),
      el('h1', {class: 'sr', tabindex: '-1'}, (repaso ? 'Repasar: ' : 'Jugar: ') + tema.nombre),
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', repaso ? 'Salir del repaso' : 'Salir del juego', salir),
        ...(repaso ? [el('b', {class: 'pf-modo'}, 'Repaso'), avance] : [reloj, avance, corazones]))),
      carga, jugada);

    const {signal} = cierre;
    const enPausa = () => document.hidden || enDialogo;
    const mirador = new ResizeObserver(acomodar);
    mirador.observe(fotos);
    const pulso = repaso ? 0 : setInterval(tic, 200);
    limpiezas.push(() => { acabo = true; clearInterval(pulso); clearTimeout(temporizador); mirador.disconnect(); });
    escuchar(document, 'visibilitychange', () => {
      if (document.hidden) { tic(); antes = null; audio.callar(); } else reanudar();
    });
    alTeclear(e => {
      if (!empezo || enDialogo || e.repeat) return;
      if (/^[1-6]$/.test(e.key) && fotos.children[e.key - 1]) fotos.children[e.key - 1].click();
      else if (e.key.toLowerCase() === 'r') repetir.click();
    });

    pintarMarcador();
    if (recursos.completo()) empezar(); // sigue dentro del toque
    else {
      const progresa = () => {
        if (acabo) return;
        rellenoCarga.style.width = recursos.hechas() / recursos.total * 100 + '%';
        textoCarga.textContent = recursos.hechas() + ' de ' + recursos.total;
      };
      const lista = recursos.listo(progresa);
      progresa();
      lista.then(() => { if (!acabo) empezar(); });
    }

    function empezar() {
      empezo = true;
      carga.hidden = true;
      jugada.hidden = false;
      if (enPausa()) pendiente = ronda; else ronda();
    }

    function ronda() {
      palabra = cola.shift();
      fallos = 0;
      const n = repaso ? 4 : cuantasFotos(hechas);
      const otras = elegirOtras(palabra, palabras, n - 1, repaso ? 1 : cuantasParecidas(hechas), mezclar);
      const conFoco = fotos.contains(document.activeElement);
      escribir(!solo);
      avisar('', 'Toca la foto correcta');
      fotos.replaceChildren(...mezclar([palabra, ...otras]).map((w, k) => {
        const nombre = 'Foto ' + (k + 1);
        const b = el('button', {class: 'pf-op', type: 'button', on: () => elegir(w, b)}, recursos.foto(w, nombre),
          el('span', {class: 'pf-n', 'aria-hidden': 'true'}, String(k + 1)));
        b.nombre = recursos.hayFoto(w) ? nombre : nombre + ': ' + w.es;
        b.slug = w.slug;
        b.setAttribute('aria-label', b.nombre);
        return b;
      }));
      acomodar();
      if (conFoco) fotos.focus({preventScroll: true});
      quieta = false;
      desde = performance.now();
      pintarMarcador();
      correr(true);
      sonar();
    }

    // Filas y columnas para que las fotos queden lo más grandes posible.
    function acomodar() {
      const n = fotos.children.length, W = fotos.clientWidth, H = fotos.clientHeight, g = 12;
      if (!n || !W || !H) return;
      let mejor = [0, 1];
      for (let c = 1; c <= n; c++) if (n % c === 0) {
        const f = n / c, lado = Math.min((W - g * (c - 1)) / c, (H - g * (f - 1)) / f, 400);
        if (lado > mejor[0]) mejor = [lado, c];
      }
      fotos.style.setProperty('--l', Math.floor(mejor[0]) + 'px');
      fotos.style.setProperty('--c', mejor[1]);
    }

    function pintarMarcador() {
      relleno.style.width = hechas / total * 100 + '%';
      avance.setAttribute('aria-valuenow', hechas);
      if (repaso) return;
      const s = Math.ceil(quedan / 1000);
      reloj.textContent = ui.tiempo(s);
      reloj.classList.toggle('pf-poco', s <= 10);
      if (corazones.dataset.n === String(vidas)) return;
      corazones.dataset.n = vidas;
      corazones.setAttribute('aria-label', vidas + ' de ' + VIDAS + ' corazones');
      corazones.replaceChildren(...[1, 2, 3].map(i => icono('i-vida', 'ico' + (i <= vidas ? '' : ' pf-gastada'))));
    }
    function escribir(visible) {
      escrita.textContent = visible ? palabra.en : 'Escucha la palabra';
      escrita.lang = visible ? 'en' : 'es';
      escrita.className = 'pf-palabra' + (!visible ? ' pf-oculta' : palabra.en.length > 11 ? ' pf-larga' : '');
    }
    function avisar(clase, ...partes) {
      aviso.className = 'pf-aviso' + (clase ? ' pf-' + clase : '');
      aviso.replaceChildren(...(clase ? [icono(clase === 'bien' ? 'i-si' : 'i-no')] : []), el('span', {}, ...partes));
    }
    function sellar(b, bien) {
      b.classList.remove('pf-marcada');
      b.classList.add(bien ? 'pf-si' : 'pf-no');
      b.setAttribute('aria-disabled', 'true');
      b.setAttribute('aria-label', b.nombre + (bien ? ', correcta' : ', no es'));
      b.append(icono(bien ? 'i-si' : 'i-no', 'pf-sello'));
    }

    function sonar() {
      const w = palabra;
      repetir.classList.remove('pf-llama');
      audio.decir(w, {alFallar: tipo => {
        if (acabo || palabra !== w || quieta) return;
        if (tipo === 'bloqueado') {
          repetir.classList.add('pf-llama');
          if (!fallos) avisar('', 'Toca el altavoz para oír');
        } else {
          escribir(true); // no se bloquea al aprendiz
          if (!fallos) avisar('', 'No se pudo oír. Guíate por la palabra.');
          anunciar('No se pudo oír el audio. La palabra está escrita.');
        }
      }});
    }
    function oirOtraVez() {
      if (quieta) return;
      if (!fallos) avisar('', 'Toca la foto correcta');
      sonar();
    }

    function elegir(w, b) {
      // el margen inicial evita que un toque doble responda la ronda siguiente
      if (quieta || enDialogo || b.getAttribute('aria-disabled') || performance.now() - desde < 250) return;
      repetir.classList.remove('pf-llama');
      if (w.slug === palabra.slug) acertar(b); else fallar(w, b);
    }

    function acertar(b) {
      quieta = true;
      correr(false);
      sellar(b, true);
      escribir(true);
      audio.acierto();
      const es = 'Es “' + palabra.es + '”.';
      const elogio = fallos > 1 ? '' : ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)] + ' ';
      avisar('bien', elogio + es);
      anunciar(elogio + es);
      if (!fallos) aciertos.push(palabra);
      if (!repaso || !fallos) hechas++;
      else cola.splice(Math.min(2, cola.length), 0, palabra); // vuelve después de otras dos
      pintarMarcador();
      luego(PAUSA_ACIERTO, () => cola.length ? ronda() : terminar('gana'));
    }

    function fallar(w, b) {
      fallos++;
      if (fallos === 1) {
        if (!falladas.includes(palabra)) falladas.push(palabra);
        if (!repaso) vidas--;
      }
      sellar(b, false);
      pintarMarcador();
      const era = ['Esa es “', el('span', {lang: 'en'}, w.en), '” (' + w.es + '). '];
      const eraLeido = 'Esa es ' + w.en + ', ' + w.es + '. ';
      const buena = [...fotos.children].find(o => o.slug === palabra.slug);
      if (!repaso && !vidas) {
        quieta = true;
        correr(false);
        escribir(true);
        sellar(buena, true);
        avisar('mal', ...era, 'Era la marcada.');
        anunciar(eraLeido + 'La correcta era la ' + buena.nombre.toLowerCase() + '. Se acabaron los corazones.');
        luego(PAUSA_FINAL, () => terminar('vidas'));
      } else if (fallos === 1) {
        avisar('mal', ...era, 'Escucha otra vez.');
        anunciar(eraLeido + (repaso ? '' : vidas > 1 ? 'Te quedan ' + vidas + ' corazones. ' : 'Te queda 1 corazón. ') + 'Escucha otra vez.');
      } else {
        // segundo fallo: se señala la correcta y hay que tocarla para seguir
        escribir(true);
        for (const o of fotos.children) if (o !== buena) { o.setAttribute('aria-disabled', 'true'); o.classList.add('pf-aparte'); }
        buena.classList.add('pf-marcada');
        buena.setAttribute('aria-label', buena.nombre + ', es la correcta, tócala');
        buena.append(el('span', {class: 'pf-tocala', 'aria-hidden': 'true'}, 'Tócala'));
        avisar('mal', ...era, 'Toca la marcada.');
        anunciar(eraLeido + 'La correcta es la ' + buena.nombre.toLowerCase() + '. Tócala para seguir.');
      }
      sonar();
    }

    // Pausa corta que espera si la pestaña está oculta o el aviso de salida está abierto
    function luego(ms, f) {
      temporizador = setTimeout(() => { if (enPausa()) pendiente = f; else f(); }, ms);
    }
    function correr(si) { tic(); corre = si; antes = null; }
    function tic() {
      if (repaso || !corre || acabo) return;
      if (enPausa()) { antes = null; return; }
      const t = performance.now();
      if (antes != null) quedan = Math.max(0, quedan - (t - antes));
      antes = t;
      pintarMarcador();
      if (quedan <= 10000 && !avisado) { avisado = true; anunciar('Quedan 10 segundos.'); }
      if (quedan > 0) return;
      corre = false;
      if (!falladas.includes(palabra)) falladas.push(palabra);
      terminar('tiempo');
    }
    function reanudar() {
      if (acabo || enPausa() || !empezo) return;
      antes = null;
      if (pendiente) { const f = pendiente; pendiente = null; f(); }
      else if (!quieta) sonar();
    }

    async function salir() {
      if (enDialogo) return;
      if (!empezo) return verTema();
      tic();
      if (acabo) return; // el tiempo se acabó justo ahora
      enDialogo = true;
      audio.callar();
      const si = await ui.confirmar({
        titulo: '¿Quieres salir?',
        texto: repaso ? 'Si sales, este repaso no se guarda.' : 'El reloj está en pausa. Si sales, pierdes esta partida.',
        si: 'Salir', no: repaso ? 'Seguir repasando' : 'Seguir jugando'
      });
      enDialogo = false;
      if (signal.aborted) return;
      if (si) verTema(); else reanudar();
    }

    function terminar(como) {
      if (acabo) return;
      acabo = true;
      quieta = true;
      const slugs = l => l.map(w => w.slug);
      const premio = como === 'gana' ? VIDAS - falladas.length : 0;
      // En el repaso toda palabra termina con un acierto al primer intento: ya no queda pendiente.
      progreso.registrarPartida(repaso ? {aciertos: slugs(aciertos)}
        : {estrellas: premio, falladas: slugs(falladas), aciertos: slugs(aciertos)});
      verResultado({como, repaso, solo, premio, total, falladas, aciertos: aciertos.length, segundos: Math.round((tiempoTotal - quedan) / 1000)});
    }
  }

  /* ---------- resultado ---------- */
  function verResultado({como, repaso, solo, premio, total, falladas, aciertos, segundos}) {
    const gana = como === 'gana', n = falladas.length, conLista = n > 0;
    const plural = c => c + (c === 1 ? ' palabra' : ' palabras');
    const titulo = como === 'vidas' ? 'Se acabaron los corazones' : como === 'tiempo' ? 'Se acabó el tiempo'
      : repaso ? '¡Repaso terminado!' : ['¡Lo lograste!', '¡Muy bien!', '¡Sin un solo error!'][premio - 1];
    const duro = segundos < 60 ? segundos + (segundos === 1 ? ' segundo.' : ' segundos.') : ui.tiempo(segundos) + ' minutos.';
    const resumen = repaso ? (total === 1 ? 'Esa palabra ya salió' : 'Esas ' + total + ' palabras ya salieron') + ' de tu lista de repaso.'
      : gana ? 'Terminaste las ' + plural(total) + ' en ' + duro
      : 'Acertaste ' + aciertos + ' de ' + plural(total) + ' al primer intento.';
    const invitar = gana && !conLista && !repaso && !solo;

    mostrar('pf-resultado' + (conLista ? '' : ' pf-limpio'),
      el('header', {class: 'pf-podio'}, el('div', {class: 'ancho'},
        el('div', {}, ...(gana && !repaso ? [ui.estrellas(premio)] : []), ...(gana && !repaso && n ? [] : [icono('delfin', 'delfin')])),
        el('h1', {tabindex: '-1'}, titulo),
        el('p', {}, resumen),
        ...(invitar ? [el('p', {}, '¿Y si pruebas sin ver la palabra escrita?')] : []))),
      el('div', {class: 'ancho cuerpo'},
        el('div', {class: 'acciones'},
          ...(conLista && !repaso ? [boton('btn fuerte', 'Repasar', () => jugar(falladas))] : []),
          boton(conLista && !repaso ? 'btn' : 'btn fuerte', repaso ? 'Jugar' : 'Jugar otra vez', () => jugar()),
          ...(invitar ? [boton('btn', 'Probar Solo escuchar', () => { progreso.ponerSoloEscuchar(true); jugar(); })] : []),
          boton('btn', 'Otro tema', () => ir.juego())),
        ...(conLista ? [el('section', {}, el('h2', {}, repaso ? 'Las que más te costaron' : 'Palabras para repasar'),
          el('ul', {class: 'repaso'}, ...falladas.map(w => el('li', {},
            el('span', {class: 'marco'}, recursos.foto(w, '')),
            el('span', {class: 't'}, el('strong', {lang: 'en'}, w.en), w.es),
            redondo('i-oir', 'Oír “' + w.es + '” en inglés', () => audio.decir(w), 'redondo oir')))))] : []),
        el('p', {}, boton('enlace', 'Volver a este tema', verTema))));
    escuchar(document, 'visibilitychange', () => { if (document.hidden) audio.callar(); });
  }

  verTema();
  return function desmontar() {
    dejarPantalla();
    contenedor.replaceChildren();
  };
}
