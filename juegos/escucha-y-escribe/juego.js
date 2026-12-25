// Escucha y escribe: se oye una palabra en inglés y se arma tocando sus letras.
// Reglas: docs/pedagogia/escucha-y-escribe.md. Contrato: docs/FORMATOS.md, sección 3.

const RONDAS = 8;
const VIDAS = 3;
const SEGUNDOS = {normal: 120, dificil: 60}; // en "sin-reloj" no hay límite
const POCO = {normal: 20, dificil: 10};      // desde cuántos segundos avisa el reloj; en difícil, además, late
const DE_MAS = 2;                            // letras que sobran en difícil
const NIVELES = [
  {id: 'sin-reloj', nombre: ['No timer', 'Sin reloj'], explica: ['Take your time.', 'Juega a tu ritmo.']},
  {id: 'normal', nombre: ['Normal', 'Normal'], explica: ['You have 2 minutes.', 'Tienes 2 minutos.']},
  {id: 'dificil', nombre: ['Hard', 'Difícil'], explica: [`You have 1 minute, and there are ${DE_MAS} extra letters.`, `Tienes 1 minuto y sobran ${DE_MAS} letras.`]}
];
const ESPERA_VOZ = 400;       // al empezar una ronda, lo máximo que el reloj espera a que suene la palabra
const MIRAR_ERROR = 1100;     // cuánto se ven las letras equivocadas antes de volver a su sitio
const PAUSA_ACIERTO = 1500, PAUSA_FINAL = 3000;
const MINIMO = 3, ESPERA_INICIO = 20000; // palabras listas para empezar, y cuánto se esperan
const TOQUES_PERDIDOS = 600;  // al terminar, para que un toque a una letra no caiga en un botón del resultado
const ELOGIOS = [['Great job!', '¡Muy bien!'], ['That’s it!', '¡Eso es!'], ['Correct!', '¡Correcto!'], ['Way to go!', '¡Así se hace!']];
const ORDEN = ['Tap the letters in order.', 'Toca las letras en orden.'];

const plural = (c, una, varias) => c + ' ' + (c === 1 ? una : varias);

// Lo que se arma: la palabra completa o, si son varias ("take out the trash"), la más larga. Lo demás ya viene escrito.
export function loQueSeArma(en) {
  const partes = en.split(' ');
  const i = partes.reduce((mejor, p, k) => (p.length >= partes[mejor].length ? k : mejor), 0);
  return {antes: partes.slice(0, i).join(' '), arma: partes[i], despues: partes.slice(i + 1).join(' ')};
}

// Las letras revueltas; nunca quedan ya en orden. `demas`: cuántas sobran.
export function revolver(arma, demas, mezclar) {
  const suyas = [...arma], mayuscula = arma === arma.toUpperCase();
  const otras = mezclar([...'aeiourstnlcdhmpbgkw'].map(l => (mayuscula ? l.toUpperCase() : l)).filter(l => !suyas.includes(l))).slice(0, demas);
  const todas = [...suyas, ...otras];
  let letras = mezclar(todas);
  for (let i = 0; i < 20 && letras.join('').startsWith(arma); i++) letras = mezclar(todas);
  return letras;
}

export function montar(contenedor, {ficha, tema, recursos, audio, progreso, ir, ui}) {
  const {el, icono, bi, mezclar, anunciar} = ui;
  const palabras = tema.words;
  const pendientes = () => {
    const s = progreso.porRepasar();
    return palabras.filter(w => s.includes(w.slug));
  };
  let proxima = null; // las palabras de la próxima partida: se eligen antes de jugar para descargarlas primero
  const sortear = () => mezclar(progreso.segunTurno(recursos.orden).slice(0, RONDAS));
  const boton = (clase, en, es, on) => el('button', {class: clase, type: 'button', on}, bi(en, es));
  const redondo = (dibujo, nombre, on, clase = 'redondo') =>
    el('button', {class: clase, type: 'button', 'aria-label': nombre, on}, icono(dibujo));

  /* ---------- pantallas ---------- */
  let cierre = null;   // corta todo lo que escucha la pantalla actual
  let limpiezas = [];  // relojes de la pantalla actual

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
  function alLlegar(f) {
    const quitar = recursos.alLlegar(f);
    limpiezas.push(quitar);
    return quitar;
  }

  /* ---------- inicio del tema ---------- */
  function verTema() {
    const porRepasar = pendientes().length;
    const explica = el('p', {id: 'ee-explica'});
    const explicar = () => {
      const {explica: [en, es]} = NIVELES.find(n => n.id === progreso.dificultad());
      explica.replaceChildren(bi(en, es));
      return es;
    };
    const niveles = NIVELES.map(({id, nombre}) => {
      const caja = el('input', {type: 'radio', name: 'ee-nivel', value: id, checked: id === progreso.dificultad(), 'aria-describedby': 'ee-explica'});
      caja.addEventListener('change', () => { progreso.ponerDificultad(id); anunciar(explicar()); });
      return el('label', {}, caja, bi(...nombre));
    });
    explicar();
    proxima = sortear();
    recursos.adelantar(proxima);
    mostrar('ee-tema',
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', 'Volver a los temas', () => ir.juego()),
        el('h1', {tabindex: '-1'}, bi(tema.nombreEn, tema.nombre)))),
      el('div', {class: 'ancho cuerpo'},
        el('img', {class: 'ee-dibujo', src: `juegos/${ficha.id}/portada.svg`, alt: '', width: 640, height: 360}),
        el('p', {class: 'ee-como'}, bi('Listen to the word. Tap the letters to build it. You can listen as many times as you want.',
          'Escucha la palabra. Toca las letras para armarla. Puedes oírla todas las veces que quieras.')),
        el('fieldset', {class: 'eleccion'}, el('legend', {}, bi('Difficulty', 'Dificultad')), el('div', {}, niveles), explica),
        el('div', {class: 'acciones'},
          boton('btn fuerte', 'Play', 'Jugar', () => jugar()),
          porRepasar > 0 && boton('btn', 'Review ' + plural(porRepasar, 'word', 'words'), 'Repasar ' + plural(porRepasar, 'palabra', 'palabras'), () => jugar(pendientes())))));
  }

  /* ---------- jugar y repasar ---------- */
  // Las palabras salen a medida que llegan. Con `lista` es un repaso: sin reloj ni corazones, y cada palabra vuelve
  // hasta que se arma bien al primer intento.
  function jugar(lista, desdeCero = false) {
    audio.desbloquear();
    const repaso = !!lista, nivel = progreso.dificultad();
    const conReloj = !repaso && nivel in SEGUNDOS, dificil = conReloj && nivel === 'dificil';
    const cola = repaso ? mezclar(lista) : [...(proxima || sortear())];
    const total = cola.length, tiempoTotal = conReloj ? SEGUNDOS[nivel] * 1000 : 0;
    const falladas = [], aciertos = [];
    let hechas = 0;             // rondas pasadas; en el repaso, palabras ya acertadas
    let vidas = VIDAS, quedan = tiempoTotal;
    let palabra = null, arma = '', fallos = 0, copiando = false;
    let fichas = [], puestos = [];  // fichas: las letras para tocar; puestos: qué ficha va en cada espacio
    let fijas = 0;                  // un bit por cada espacio que ya quedó bien
    let empezo = false, quieta = true, enDialogo = false, acabo = false;
    let corre = false, antes = null, cuentaDesde = 0, avisado = false;
    let temporizador, pendiente = null;

    const reloj = el('span', {class: 'ee-reloj', role: 'timer', 'aria-label': 'Tiempo restante'});
    const corazones = el('span', {class: 'ee-vidas', role: 'img'});
    const relleno = el('i', {}, icono('delfin', 'delfin'));
    const avance = el('div', {class: 'rio', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': '0', 'aria-valuemax': total}, relleno);
    const rellenoCarga = el('i', {}), textoCarga = el('p', {});
    const carga = el('div', {class: 'ee-carga'}, el('h2', {role: 'status'}, bi('Getting the words ready', 'Preparando las palabras', {soloEs: true})),
      el('div', {class: 'rio', 'aria-hidden': 'true'}, rellenoCarga), textoCarga);
    const foto = el('div', {class: 'marco ee-foto'});
    const oir = redondo('i-oir', 'Oír la palabra otra vez', () => sonar(), 'redondo oir');
    const despacio = el('button', {class: 'btn ee-despacio', type: 'button', on: () => sonar(true)}, bi('Slow', 'Despacio'));
    const escrita = el('div', {class: 'ee-escrita', role: 'group', 'aria-label': 'La palabra que estás armando'});
    const aviso = el('p', {class: 'ee-aviso', 'aria-hidden': 'true'});
    const letras = el('div', {class: 'ee-letras', role: 'group', 'aria-label': 'Letras para elegir', tabindex: '-1'});
    const borrar = boton('btn ee-borrar', 'Undo', 'Deshacer', () => quitarUltima());
    const jugada = el('div', {class: 'ee-jugada', hidden: ''}, el('div', {class: 'ancho ee-mesa'},
      el('div', {class: 'ee-pista'}, foto, el('div', {class: 'ee-voz'}, oir, despacio)),
      el('div', {class: 'ee-armar'}, escrita, aviso, letras, borrar)));

    mostrar('fija ee-jugar',
      el('h1', {class: 'sr', tabindex: '-1'}, (repaso ? 'Repasar: ' : 'Jugar: ') + tema.nombre),
      el('header', {class: 'franja'}, el('div', {class: 'ancho'},
        redondo('i-atras', repaso ? 'Salir del repaso' : 'Salir del juego', salir),
        repaso ? [el('b', {class: 'ee-modo'}, bi('Review', 'Repaso')), avance] : [conReloj && reloj, avance, corazones])),
      carga, jugada);

    const {signal} = cierre;
    const enPausa = () => document.hidden || enDialogo;
    const pulso = conReloj ? setInterval(tic, 200) : 0;
    limpiezas.push(() => { acabo = true; clearInterval(pulso); clearTimeout(temporizador); });
    escuchar(document, 'visibilitychange', () => {
      if (document.hidden) { tic(); antes = null; audio.callar(); } else reanudar();
    });
    // En un computador se puede escribir con el teclado.
    escuchar(document, 'keydown', e => {
      const foco = document.activeElement;
      if (!empezo || quieta || enDialogo || e.ctrlKey || e.metaKey || e.altKey || e.repeat || (foco && foco !== document.body && !contenedor.contains(foco))) return;
      if (e.key === 'Backspace') { e.preventDefault(); return quitarUltima(); }
      const f = e.key.length === 1 && fichas.find(x => !puestos.includes(x) && x.letra.toLowerCase() === e.key.toLowerCase());
      if (f) poner(f);
    });

    pintarMarcador();
    const listas = () => palabras.filter(recursos.lista).length;
    const conSonido = () => palabras.some(w => /^blob:/.test(recursos.sonido(w)));
    const sePuede = () => listas() >= Math.min(MINIMO, palabras.length) && conSonido() && cola.some(recursos.lista);
    if (desdeCero || (listas() === palabras.length && !conSonido())) recursos.reintentar(cola); else recursos.pedir(cola);
    if (sePuede()) empezar(); // sigue dentro del toque
    else {
      const revisar = () => {
        if (sePuede()) { dejar(); empezar(); }
        else if (listas() === palabras.length) { dejar(); sinConexion(); }
        else {
          const n = Math.min(listas(), MINIMO);
          rellenoCarga.style.width = n / MINIMO * 100 + '%';
          textoCarga.textContent = n + ' / ' + MINIMO;
        }
      };
      const quitar = alLlegar(revisar);
      const limite = setTimeout(() => { if (!conSonido()) { dejar(); sinConexion(); } }, ESPERA_INICIO);
      const dejar = () => { quitar(); clearTimeout(limite); };
      limpiezas.push(dejar);
      revisar();
    }

    function sinConexion() {
      carga.replaceChildren(icono('delfin', 'delfin'), el('h2', {}, bi('No connection', 'No hay conexión')),
        el('p', {role: 'alert'}, bi('The words did not load. Check your data or Wi-Fi.', 'Las palabras no llegaron. Revisa tus datos o el wifi.', {soloEs: true})),
        boton('btn fuerte', 'Try again', 'Intentar de nuevo', () => jugar(lista, true)));
    }

    function empezar() {
      empezo = true;
      carga.hidden = true;
      jugada.hidden = false;
      if (enPausa()) pendiente = ronda; else ronda();
    }

    function ronda() {
      const k = cola.findIndex(recursos.lista);
      if (k < 0) return esperar();
      [palabra] = cola.splice(k, 1);
      const partes = loQueSeArma(palabra.en);
      arma = partes.arma;
      fallos = 0;
      copiando = false;
      fijas = 0;
      puestos = [...arma].map(() => null);
      const conFoco = jugada.contains(document.activeElement) && document.activeElement !== oir;
      fichas = revolver(arma, dificil ? DE_MAS : 0, mezclar).map(letra => {
        const f = {letra};
        f.boton = el('button', {class: 'ee-letra', type: 'button', lang: 'en', 'aria-label': 'Letra ' + letra, on: () => poner(f)}, letra);
        return f;
      });
      letras.replaceChildren(...fichas.map(f => f.boton));
      const espacios = el('span', {class: 'ee-espacios', style: `--n:${arma.length}`}, puestos.map((_, i) =>
        el('button', {class: 'ee-espacio', type: 'button', lang: 'en', on: () => { if (!quieta && !copiando) quitar(i); }})));
      escrita.replaceChildren(...[partes.antes && el('span', {class: 'ee-resto', lang: 'en'}, partes.antes), espacios,
        partes.despues && el('span', {class: 'ee-resto', lang: 'en'}, partes.despues)].filter(Boolean));
      foto.replaceChildren(recursos.foto(palabra, palabra.es));
      borrar.hidden = false;
      jugada.firstChild.scrollIntoView({block: 'start'});
      if (conFoco) letras.focus({preventScroll: true});
      avisar('', ...ORDEN);
      quieta = false;
      cuentaDesde = performance.now() + ESPERA_VOZ;
      pintarEspacios();
      pintarMarcador();
      correr(true);
      sonar();
    }

    // Ninguna de las que faltan ha llegado: el reloj sigue quieto hasta que llegue una.
    function esperar() {
      palabra = null;
      const texto = ['Loading more words.' + (conReloj ? ' The timer is paused.' : ''), 'Cargando más palabras.' + (conReloj ? ' El reloj está en pausa.' : '')];
      foto.replaceChildren();
      escrita.replaceChildren();
      letras.replaceChildren();
      borrar.hidden = true;
      avisar('', ...texto);
      anunciar(texto[1]);
      const dejar = alLlegar(() => {
        if (!cola.some(recursos.lista)) return;
        dejar();
        if (enPausa()) pendiente = ronda; else ronda();
      });
    }

    /* las letras */
    function fija(i) { return (fijas >> i & 1) === 1; }
    function espacio(i) { return escrita.querySelectorAll('.ee-espacio')[i]; }

    function pintarEspacios() {
      puestos.forEach((f, i) => {
        const b = espacio(i);
        b.textContent = f ? f.letra : '';
        b.className = 'ee-espacio' + (f ? ' ee-lleno' : '') + (fija(i) ? ' ee-si' : '');
        b.setAttribute('aria-label', f ? 'Letra ' + (i + 1) + ': ' + f.letra + (fija(i) ? ', correcta' : '. Toca para quitarla') : 'Espacio ' + (i + 1) + ' de ' + arma.length + ', vacío');
        if (!f || fija(i)) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      });
      for (const f of fichas) {
        const usada = puestos.includes(f);
        f.boton.classList.toggle('ee-usada', usada);
        if (usada) f.boton.setAttribute('aria-disabled', 'true'); else f.boton.removeAttribute('aria-disabled');
      }
      const nada = !puestos.some((f, i) => f && !fija(i));
      if (nada || copiando) borrar.setAttribute('aria-disabled', 'true'); else borrar.removeAttribute('aria-disabled');
    }
    function poner(f) {
      if (quieta || enDialogo || puestos.includes(f)) return;
      const i = puestos.indexOf(null);
      if (copiando && f.letra !== arma[i]) { // ya se ve la palabra: solo entra la letra que sigue
        f.boton.classList.remove('ee-no');
        void f.boton.offsetWidth; // para que tiemble otra vez
        f.boton.classList.add('ee-no');
        return anunciar('Esa no. Sigue la ' + arma[i] + '.');
      }
      puestos[i] = f;
      if (copiando) fijas |= 1 << i;
      pintarEspacios();
      if (puestos.includes(null)) return anunciar(f.letra + ', ' + puestos.filter(Boolean).length + ' de ' + arma.length);
      if (puestos.every((x, k) => x.letra === arma[k])) acertar(); else fallar();
    }
    function quitar(i) {
      if (quieta || !puestos[i] || fija(i)) return;
      puestos[i] = null;
      pintarEspacios();
    }
    function quitarUltima() {
      if (quieta || copiando) return;
      for (let i = puestos.length - 1; i >= 0; i--) if (puestos[i] && !fija(i)) return quitar(i);
    }

    function acertar() {
      quieta = true;
      correr(false);
      if (acabo) return; // el tiempo se cumplió justo antes de este toque
      fijas = (1 << arma.length) - 1;
      pintarEspacios();
      const [muyBien, elogio] = fallos > 1 ? ['', ''] : ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)].map(t => t + ' ');
      const es = 'Es “' + palabra.es + '”.';
      avisar('bien', `${muyBien}It’s “${palabra.en}”.`, elogio + es);
      anunciar(elogio + es);
      audio.callar();
      audio.acierto();
      if (!fallos) aciertos.push(palabra);
      if (!repaso || !fallos) hechas++;
      else cola.splice(Math.min(2, cola.length), 0, palabra); // vuelve después de otras dos
      pintarMarcador();
      luego(PAUSA_ACIERTO, () => cola.length ? ronda() : terminar('gana'));
    }

    function fallar() {
      quieta = true;
      correr(false);
      if (acabo) return;
      fallos++;
      if (fallos === 1) {
        if (!falladas.includes(palabra)) falladas.push(palabra);
        if (!repaso) vidas--;
      }
      const buenas = puestos.map((f, i) => f.letra === arma[i]);
      buenas.forEach((bien, i) => { if (bien) fijas |= 1 << i; });
      pintarEspacios();
      buenas.forEach((bien, i) => { if (!bien) espacio(i).classList.add('ee-mal'); });
      pintarMarcador();
      const cuantas = buenas.filter(Boolean).length;
      if (!repaso && !vidas) {
        avisar('mal', `The word is “${palabra.en}”.`, `Es “${palabra.es}”. Así se escribe.`);
        anunciar('Se acabaron los corazones. La palabra se escribe: ' + [...arma].join(', ') + '.');
        luego(MIRAR_ERROR, () => {
          puestos = [...arma].map(letra => ({letra}));
          fijas = (1 << arma.length) - 1;
          pintarEspacios();
          sonar();
          luego(PAUSA_FINAL, () => terminar('vidas'));
        });
        return;
      }
      if (fallos === 1) {
        avisar('mal', cuantas ? 'Not yet. The green letters are right.' : 'Not yet. Listen again.', cuantas ? 'Todavía no. Las letras verdes están bien.' : 'Todavía no. Escucha otra vez.');
        anunciar(`Todavía no. ${plural(cuantas, 'letra está', 'letras están')} en su sitio.` + (repaso ? '' : ' ' + (vidas > 1 ? 'Quedan ' + vidas + ' corazones.' : 'Queda 1 corazón.')));
      } else {
        copiando = true; // segundo fallo: se muestra la palabra y hay que copiarla para seguir
        avisar('mal', ['Copy it: ', el('b', {class: 'ee-copia'}, arma)], 'Cópiala letra por letra.');
        anunciar('Todavía no. Cópiala: ' + [...arma].join(', ') + '.');
      }
      luego(MIRAR_ERROR, () => {
        puestos = puestos.map((f, i) => (fija(i) ? f : null));
        quieta = false;
        pintarEspacios();
        cuentaDesde = performance.now() + ESPERA_VOZ;
        correr(true);
        sonar();
      });
    }

    /* marcador, avisos y voz */
    function pintarMarcador() {
      relleno.style.width = hechas / total * 100 + '%';
      avance.setAttribute('aria-valuenow', hechas);
      if (repaso) return;
      const s = Math.ceil(quedan / 1000);
      reloj.textContent = ui.tiempo(s);
      reloj.classList.toggle('ee-poco', conReloj && s <= POCO[nivel]);
      reloj.classList.toggle('ee-late', dificil && s <= POCO[nivel]);
      if (corazones.dataset.n === String(vidas)) return;
      corazones.dataset.n = vidas;
      corazones.setAttribute('aria-label', vidas + ' de ' + VIDAS + ' corazones');
      corazones.replaceChildren(...[1, 2, 3].map(i => icono('i-vida', 'ico' + (i <= vidas ? '' : ' ee-gastada'))));
    }
    function avisar(clase, en, es) {
      aviso.className = 'ee-aviso' + (clase ? ' ee-' + clase : '');
      aviso.replaceChildren(...(clase ? [icono(clase === 'bien' ? 'i-si' : 'i-no')] : []), bi(en, es));
    }
    function sonar(lento = false) {
      const w = palabra;
      if (!w) return;
      oir.classList.remove('ee-llama');
      // El reloj solo cuenta el tiempo para pensar: arranca cuando la palabra ya suena.
      const alSonar = () => { if (palabra === w) cuentaDesde = Math.min(cuentaDesde, performance.now()); };
      audio.decir(w, {lento, alSonar, alFallar: tipo => {
        if (acabo || palabra !== w || quieta) return;
        if (tipo === 'bloqueado') {
          oir.classList.add('ee-llama');
          if (!fallos) avisar('', 'Tap the speaker to listen.', 'Toca el altavoz para oír.');
        } else {
          if (!fallos) avisar('', 'No sound. Use the picture and the letters.', 'No se pudo oír. Guíate por la foto y las letras.');
          anunciar('No se pudo oír el audio. Significa: ' + w.es + '.');
        }
      }});
    }

    // Pausa corta que espera si la pestaña está oculta o el aviso de salida está abierto
    function luego(ms, f) {
      temporizador = setTimeout(() => { if (enPausa()) pendiente = f; else f(); }, ms);
    }
    function correr(si) { tic(); corre = si; antes = si ? performance.now() : null; }
    function tic() {
      if (!conReloj || !corre || acabo) return;
      if (enPausa()) { antes = null; return; }
      const t = performance.now();
      if (antes != null) quedan = Math.max(0, quedan - Math.max(0, t - Math.max(antes, cuentaDesde)));
      antes = t;
      pintarMarcador();
      if (quedan <= POCO[nivel] * 1000 && !avisado) { avisado = true; anunciar(`Quedan ${POCO[nivel]} segundos.`); }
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
      if (acabo) return; // el tiempo se acabó justo antes de este toque
      enDialogo = true;
      antes = null;
      audio.callar();
      const si = await ui.confirmar({
        titulo: ['Do you want to leave?', '¿Quieres salir?'],
        texto: repaso ? ['These words will stay on your review list.', 'Estas palabras quedan en tu lista de repaso.']
          : ['If you leave, you lose this game.', 'Si sales, pierdes esta partida.'],
        si: ['Leave', 'Salir'], no: repaso ? ['Keep reviewing', 'Seguir repasando'] : ['Keep playing', 'Seguir jugando']
      });
      enDialogo = false;
      if (signal.aborted) return;
      if (si) verTema(); else reanudar();
    }

    function terminar(como) {
      if (acabo) return;
      acabo = true;
      quieta = true;
      proxima = null; // la siguiente partida se elige con lo que se guarda aquí
      const slugs = l => l.map(w => w.slug);
      const premio = como === 'gana' ? VIDAS - falladas.length : 0;
      progreso.registrarPartida(repaso ? {aciertos: slugs(aciertos)}
        : {estrellas: premio, dificil, falladas: slugs(falladas), aciertos: slugs(aciertos)});
      verResultado({como, repaso, nivel, premio, total, falladas, aciertos: aciertos.length});
    }
  }

  /* ---------- resultado ---------- */
  function verResultado({como, repaso, nivel, premio, total, falladas, aciertos}) {
    const gana = como === 'gana', n = falladas.length, conLista = n > 0;
    const titulo = como === 'vidas' ? ['Out of hearts!', '¡Se acabaron los corazones!'] : como === 'tiempo' ? ['Time’s up!', '¡Se acabó el tiempo!']
      : repaso ? ['Review complete!', '¡Repaso terminado!']
      : [['You did it!', '¡Lo lograste!'], ['Great job!', '¡Muy bien!'], ['No mistakes!', '¡Sin un solo error!']][premio - 1];
    const resumen = repaso ? (total === 1 ? ['That word is off your review list.', 'Esa palabra ya salió de tu lista de repaso.']
        : [`Those ${total} words are off your review list.`, `Esas ${total} palabras ya salieron de tu lista de repaso.`])
      : [`You spelled ${aciertos} of ${total} words right on the first try.`, `Escribiste bien ${aciertos} de ${total} palabras al primer intento.`];
    const reto = gana && !conLista && !repaso && nivel === 'normal';

    mostrar('ee-resultado',
      el('header', {class: 'ee-podio'}, el('div', {class: 'ancho'},
        gana && !repaso ? ui.estrellas(premio) : icono('delfin', 'delfin'),
        gana && !repaso && nivel === 'dificil' && ui.insigniaDificil(),
        el('h1', {tabindex: '-1'}, bi(...titulo)),
        el('p', {}, bi(...resumen)))),
      el('div', {class: 'ancho cuerpo'},
        el('div', {class: 'acciones'},
          conLista && !repaso && boton('btn fuerte', 'Review', 'Repasar', () => jugar(falladas)),
          boton(conLista && !repaso ? 'btn' : 'btn fuerte', ...(repaso ? ['Play', 'Jugar'] : ['Play again', 'Jugar otra vez']), () => jugar()),
          reto && boton('btn', 'Try Hard mode', 'Probar Difícil', () => { progreso.ponerDificultad('dificil'); jugar(); }),
          boton('btn', 'Another topic', 'Otro tema', () => ir.juego())),
        conLista && el('section', {}, el('h2', {}, repaso ? bi('Your hardest words', 'Las que más te costaron') : bi('Words to review', 'Palabras para repasar')),
          el('ul', {class: 'repaso'}, falladas.map(w => el('li', {},
            el('span', {class: 'marco'}, recursos.foto(w, '')),
            el('span', {class: 't'}, el('strong', {lang: 'en'}, w.en), w.es),
            redondo('i-oir', 'Oír “' + w.es + '” en inglés', () => audio.decir(w), 'redondo oir'))))),
        el('p', {}, boton('enlace', 'Back to this topic', 'Volver a este tema', verTema))));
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
