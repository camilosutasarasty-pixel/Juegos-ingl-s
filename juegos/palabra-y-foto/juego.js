// Palabra y foto: se ve y se oye una palabra en inglés y se toca su foto.
// Reglas: docs/pedagogia/palabra-y-foto.md. Contrato: docs/FORMATOS.md, sección 3.

const RONDAS = 12;
const VIDAS = 3;
const SEGUNDOS = {normal: 120, soloEscuchar: 150};
const PAUSA_ACIERTO = 1100, PAUSA_FINAL = 2600;
const MINIMO = 4, ESPERA_INICIO = 20000; // palabras listas para empezar, y cuánto se esperan
const PAUSA_VOZ = 1200;     // tras un fallo, la palabra espera a que el lector de pantalla diga el aviso
const TOQUES_PERDIDOS = 600; // al terminar, para que un toque a una foto no caiga en un botón del resultado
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
  // Atajos: solo sin teclas combinadas y con el foco en el juego o en ninguna parte.
  const alTeclear = f => escuchar(document, 'keydown', e => {
    const foco = document.activeElement;
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (!foco || foco === document.body || contenedor.contains(foco))) f(e);
  });
  // Llama a f cada vez que llega o falla algo, mientras siga esta pantalla.
  function alLlegar(f) {
    const quitar = recursos.alLlegar(f);
    limpiezas.push(quitar);
    return quitar;
  }

  /* ---------- inicio del tema ---------- */
  function verTema() {
    const porRepasar = pendientes().length;
    const interruptor = (nombre, texto, si, poner) => {
      const caja = el('input', {type: 'checkbox', role: 'switch'});
      caja.checked = si;
      caja.addEventListener('change', () => poner(caja.checked));
      return el('label', {class: 'interruptor'}, el('span', {}, el('b', {}, nombre), texto), caja);
    };
    const cuadros = recursos.orden.slice(0, 8).map(w => [w, el('span')]);
    const llenar = () => cuadros.forEach(([w, c]) => { if (!c.firstChild && recursos.hayFoto(w)) c.append(recursos.foto(w, '')); });
    mostrar('pf-tema',
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', 'Volver a los temas', () => ir.juego()),
        el('h1', {tabindex: '-1'}, tema.nombre))),
      el('div', {class: 'ancho cuerpo'},
        el('div', {class: 'pf-mosaico', 'aria-hidden': 'true'}, ...cuadros.map(([, c]) => c)),
        el('div', {class: 'pf-opciones'},
          boton('btn', 'Aprender', verAprender),
          boton('btn fuerte', 'Jugar', () => jugar()),
          ...(porRepasar ? [boton('btn pf-ancha', 'Repasar ' + porRepasar + (porRepasar === 1 ? ' palabra' : ' palabras'), () => jugar(pendientes()))] : [])),
        interruptor('Solo escuchar', 'En el juego oyes la palabra, pero no la ves escrita. Si hay reloj, tienes 30 segundos más.',
          progreso.soloEscuchar(), progreso.ponerSoloEscuchar),
        interruptor('Sin reloj', 'Juegas sin límite de tiempo. Los corazones y las estrellas siguen igual.',
          progreso.sinReloj(), progreso.ponerSinReloj)));
    llenar();
    alLlegar(llenar);
  }

  /* ---------- aprender ---------- */
  function verAprender() {
    const n = palabras.length;
    let pos = 0, ajuste;
    const cuenta = el('span', {class: 'pf-cuenta'});
    const marcos = palabras.map(() => el('div', {class: 'marco'}));
    const altavoces = palabras.map(() => redondo('i-oir', 'Oír la palabra', () => oir(), 'redondo oir'));
    const carril = el('ul', {class: 'pf-carril', 'aria-label': 'Tarjetas de palabras', tabindex: '-1'},
      ...palabras.map((w, i) => el('li', {'aria-label': (i + 1) + ' de ' + n, tabindex: '-1'},
        el('div', {class: 'pf-tarjeta'}, marcos[i],
          el('div', {class: 'pf-dicho'}, altavoces[i],
            el('p', {}, el('strong', {lang: 'en'}, w.en), el('em', {}, w.es)))))),
      el('li', {tabindex: '-1'}, el('div', {class: 'pf-tarjeta pf-fin'}, icono('delfin', 'delfin'),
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
      if (!marcos[i].contains(f) && (recursos.hayFoto(palabras[i]) || !marcos[i].firstChild)) marcos[i].replaceChildren(f);
    };
    const enmarcarTodas = () => palabras.forEach((w, i) => enmarcar(i));
    enmarcarTodas();
    alLlegar(enmarcarTodas); // una foto que falló puede llegar en otro intento
    recursos.pedir();
    const {signal} = cierre;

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
      const li = carril.children[i], foco = document.activeElement;
      li.inert = false;
      li.scrollTop = 0;
      // El foco no se pierde: pasa a la tarjeta nueva antes de apagar lo que lo tenía.
      if (carril.contains(foco) && foco !== carril && !li.contains(foco)) (altavoces.includes(foco) && altavoces[i] || li).focus({preventScroll: true});
      if ((foco === ant && i === 0) || (foco === sig && i === n)) li.focus({preventScroll: true});
      [...carril.children].forEach((otra, k) => { otra.inert = k !== i; });
      recursos.adelantar(palabras.slice(i, i + 3));
      cuenta.textContent = i < n ? (i + 1) + ' de ' + n : '';
      ant.disabled = i === 0;
      sig.disabled = i === n;
    }
    function pasar(i) {
      marcar(i);
      anunciar(i < n ? palabras[i].es + '. ' + (i + 1) + ' de ' + n : '¿Ya te las sabes?');
      oir();
    }
    function mover(d) {
      const i = Math.max(0, Math.min(n, pos + d));
      if (i === pos) return;
      pasar(i); // dentro del toque
      carril.scrollTo({left: i * carril.clientWidth, behavior: ui.menosMovimiento() ? 'auto' : 'smooth'});
      if (document.activeElement === document.body) carril.focus({preventScroll: true});
    }
    escuchar(carril, 'scroll', () => {
      clearTimeout(ajuste);
      ajuste = setTimeout(() => {
        const i = Math.round(carril.scrollLeft / carril.clientWidth);
        if (i !== pos && carril.children[i]) pasar(i);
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
  // Las palabras salen a medida que llegan. Con `lista` es un repaso: sin reloj ni corazones, y cada palabra vuelve
  // hasta que se acierta al primer intento.
  function jugar(lista, desdeCero = false) {
    audio.desbloquear();
    const repaso = !!lista, solo = progreso.soloEscuchar(), conReloj = !repaso && !progreso.sinReloj();
    const cola = repaso ? mezclar(lista) : elegirPalabras(palabras, progreso.porRepasar(), mezclar);
    const total = cola.length, tiempoTotal = (solo ? SEGUNDOS.soloEscuchar : SEGUNDOS.normal) * 1000;
    const falladas = [], aciertos = [];
    let hechas = 0;             // rondas pasadas; en el repaso, palabras ya acertadas
    let vidas = VIDAS, quedan = tiempoTotal;
    let palabra = null, fallos = 0, desde = 0;
    let empezo = false, quieta = true, enDialogo = false, acabo = false;
    let corre = false, antes = null, avisado = false;
    let temporizador, porDecir, pendiente = null;

    const reloj = el('span', {class: 'pf-reloj', role: 'timer', 'aria-label': 'Tiempo restante'});
    const corazones = el('span', {class: 'pf-vidas', role: 'img'});
    const relleno = el('i', {}, icono('delfin', 'delfin'));
    const avance = el('div', {class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': '0', 'aria-valuemax': total}, relleno);
    const rellenoCarga = el('i', {}), textoCarga = el('p', {});
    const carga = el('div', {class: 'pf-carga'}, el('h2', {role: 'status'}, 'Preparando las fotos'),
      el('div', {class: 'rio', 'aria-hidden': 'true'}, rellenoCarga), textoCarga);
    const repetir = redondo('i-oir', 'Oír la palabra otra vez', oirOtraVez, 'redondo oir');
    const escrita = el('span', {class: 'pf-palabra'});
    const aviso = el('p', {class: 'pf-aviso', 'aria-hidden': 'true'});
    const fotos = el('div', {class: 'pf-fotos', role: 'group', 'aria-label': 'Fotos para elegir', tabindex: '-1'});
    const jugada = el('div', {class: 'pf-jugada', hidden: ''}, el('div', {class: 'pf-pildora'}, repetir, escrita), aviso, fotos);

    mostrar('fija pf-jugar' + (conReloj ? '' : ' pf-sinreloj'),
      el('h1', {class: 'sr', tabindex: '-1'}, (repaso ? 'Repasar: ' : 'Jugar: ') + tema.nombre),
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', repaso ? 'Salir del repaso' : 'Salir del juego', salir),
        ...(repaso ? [el('b', {class: 'pf-modo'}, 'Repaso'), avance] : [...(conReloj ? [reloj] : []), avance, corazones]))),
      carga, jugada);

    const {signal} = cierre;
    const enPausa = () => document.hidden || enDialogo;
    const mirador = new ResizeObserver(acomodar);
    mirador.observe(fotos);
    const pulso = conReloj ? setInterval(tic, 200) : 0;
    limpiezas.push(() => { acabo = true; clearInterval(pulso); clearTimeout(temporizador); clearTimeout(porDecir); mirador.disconnect(); });
    escuchar(document, 'visibilitychange', () => {
      if (document.hidden) { tic(); antes = null; clearTimeout(porDecir); audio.callar(); } else reanudar();
    });
    alTeclear(e => {
      if (!empezo || enDialogo || e.repeat) return;
      if (/^[1-6]$/.test(e.key) && fotos.children[e.key - 1]) fotos.children[e.key - 1].click();
      else if (e.key.toLowerCase() === 'r') repetir.click();
    });

    pintarMarcador();
    const listas = () => palabras.filter(recursos.lista).length;
    const llegaron = () => palabras.filter(recursos.hayFoto).length;
    const sePuede = () => listas() >= Math.min(MINIMO, palabras.length) && llegaron() >= 2 && cola.some(recursos.lista);
    if (desdeCero || (listas() === palabras.length && llegaron() < 2)) recursos.reintentar(cola); else recursos.pedir(cola);
    if (sePuede()) empezar(); // sigue dentro del toque
    else {
      const revisar = () => {
        if (sePuede()) { dejar(); empezar(); }
        else if (listas() === palabras.length) { dejar(); sinConexion(); }
        else {
          const n = Math.min(listas(), MINIMO);
          rellenoCarga.style.width = n / MINIMO * 100 + '%';
          textoCarga.textContent = n + ' de ' + MINIMO;
        }
      };
      const quitar = alLlegar(revisar);
      const limite = setTimeout(() => { if (llegaron() < 2) { dejar(); sinConexion(); } }, ESPERA_INICIO);
      const dejar = () => { quitar(); clearTimeout(limite); };
      limpiezas.push(dejar);
      revisar();
    }

    // Sin al menos dos fotos no hay partida: se avisa en vez de dejar recuadros vacíos.
    function sinConexion() {
      carga.replaceChildren(icono('delfin', 'delfin'), el('h2', {}, 'No hay conexión'),
        el('p', {role: 'alert'}, 'Las fotos no llegaron. Revisa tus datos o el wifi.'),
        boton('btn fuerte', 'Intentar de nuevo', () => jugar(lista, true)));
    }

    function empezar() {
      empezo = true;
      carga.hidden = true;
      jugada.hidden = false;
      if (enPausa()) pendiente = ronda; else ronda();
    }

    function ronda() {
      const n = repaso ? 4 : cuantasFotos(hechas);
      if (!alcanza(n)) return esperar(n);
      const van = palabras.filter(recursos.lista);
      [palabra] = cola.splice(cola.findIndex(recursos.lista), 1);
      fallos = 0;
      const otras = elegirOtras(palabra, van, n - 1, repaso ? 1 : cuantasParecidas(hechas), mezclar);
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

    function alcanza(n) { return cola.some(recursos.lista) && listas() >= Math.min(n, palabras.length); }
    // Faltan fotos para la ronda: el reloj sigue quieto hasta que lleguen o fallen.
    function esperar(n) {
      const texto = 'Cargando más fotos.' + (conReloj ? ' El reloj está en pausa.' : '');
      const conFoco = fotos.contains(document.activeElement);
      escrita.textContent = 'Un momento';
      escrita.lang = 'es';
      escrita.className = 'pf-palabra pf-oculta';
      avisar('', texto);
      fotos.replaceChildren();
      if (conFoco) fotos.focus({preventScroll: true});
      anunciar(texto);
      const quitar = alLlegar(() => {
        if (!alcanza(n)) return;
        quitar();
        if (enPausa()) pendiente = ronda; else ronda();
      });
    }

    // Filas y columnas para que las fotos queden lo más grandes posible.
    // Si no caben de 96 px (celular acostado, letra muy grande), quedan de casi 100 y la pantalla se desplaza.
    function acomodar() {
      const arriba = jugada.scrollTop;
      fotos.style.minHeight = '';
      const n = fotos.children.length, W = fotos.clientWidth, H = fotos.clientHeight, g = 12;
      if (!n || !W) return;
      let mejor = [0, 1];
      for (let c = 1; c <= n; c++) if (n % c === 0) {
        const f = n / c, lado = Math.min((W - g * (c - 1)) / c, (H - g * (f - 1)) / f, 400);
        if (lado > mejor[0]) mejor = [lado, c];
      }
      if (mejor[0] < 96) {
        let c = n;
        const ancho = c => (W - 16 - g * (c - 1)) / c; // 16: la barra de desplazamiento del computador
        while (c > 1 && (n % c || ancho(c) < 96)) c--;
        mejor = [Math.min(100, ancho(c)), c];
        fotos.style.minHeight = n / c * 100 + g * (n / c - 1) + 'px';
        jugada.scrollTop = arriba;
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
      clearTimeout(porDecir);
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
      clearTimeout(porDecir);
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
      const eraLeido = 'Esa es ' + w.es + '. '; // corto y sin inglés: la voz en español lo leería mal
      const buena = [...fotos.children].find(o => o.slug === palabra.slug);
      if (!repaso && !vidas) {
        quieta = true;
        correr(false);
        escribir(true);
        sellar(buena, true);
        avisar('mal', ...era, 'Era la marcada.');
        anunciar(eraLeido + 'Era la ' + buena.nombre.toLowerCase() + '.');
        luego(PAUSA_FINAL, () => terminar('vidas'));
      } else if (fallos === 1) {
        avisar('mal', ...era, 'Escucha otra vez.');
        anunciar(eraLeido + (repaso ? '' : vidas > 1 ? 'Quedan ' + vidas + ' corazones.' : 'Queda 1 corazón.'));
      } else {
        // segundo fallo: se señala la correcta y hay que tocarla para seguir
        escribir(true);
        for (const o of fotos.children) if (o !== buena) { o.setAttribute('aria-disabled', 'true'); o.classList.add('pf-aparte'); }
        buena.classList.add('pf-marcada');
        buena.setAttribute('aria-label', buena.nombre + ', es la correcta, tócala');
        buena.append(el('span', {class: 'pf-tocala', 'aria-hidden': 'true'}, 'Tócala'));
        avisar('mal', ...era, 'Toca la marcada.');
        anunciar(eraLeido + 'Toca la ' + buena.nombre.toLowerCase() + '.');
      }
      if (acabo) return;
      // La palabra espera un poco para no tapar el aviso del lector de pantalla. Se puede tocar una foto o el altavoz mientras tanto.
      audio.callar();
      clearTimeout(porDecir);
      porDecir = setTimeout(() => { if (!enPausa()) sonar(); }, PAUSA_VOZ);
    }

    // Pausa corta que espera si la pestaña está oculta o el aviso de salida está abierto
    function luego(ms, f) {
      temporizador = setTimeout(() => { if (enPausa()) pendiente = f; else f(); }, ms);
    }
    function correr(si) { tic(); corre = si; antes = null; }
    function tic() {
      if (!conReloj || !corre || acabo) return;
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
      clearTimeout(porDecir);
      audio.callar();
      const si = await ui.confirmar({
        titulo: '¿Quieres salir?',
        texto: repaso ? 'Si sales, este repaso no se guarda.' : (conReloj ? 'El reloj está en pausa. ' : '') + 'Si sales, pierdes esta partida.',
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
      verResultado({como, repaso, solo, premio, total, falladas, aciertos: aciertos.length, segundos: conReloj ? Math.round((tiempoTotal - quedan) / 1000) : null});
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
      : gana ? 'Terminaste las ' + plural(total) + (segundos == null ? '.' : ' en ' + duro)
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
    const llego = performance.now();
    escuchar(contenedor, 'click', e => {
      if (performance.now() - llego < TOQUES_PERDIDOS) { e.stopPropagation(); e.preventDefault(); }
    }, {capture: true});
  }

  verTema();
  return function desmontar() {
    dejarPantalla();
    contenedor.replaceChildren();
  };
}
