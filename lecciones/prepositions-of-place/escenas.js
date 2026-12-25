// Las 12 escenas y el motor que las mueve.
// Medidas en un escenario de 320 x 240: x = centro, b = línea del piso de la pieza, w = ancho.
// El HTML y el CSS dibujan siempre el FINAL; la animación solo cuenta cómo se llega. Así, sin movimiento, la escena ya está completa.

const ANCHO = 320, ALTO = 240;
const PROPORCION = { 'caja-fondo': .75, 'caja-frente': .75, 'caja-cerrada': .75, globos: 1, cuerda: 2.25 };
const POSE = { sentado: 320 / 230, camina: 230 / 259, recostado: 300 / 132 }; // alto / ancho

const cerrada = (x, b, w, mas) => ({ img: 'caja-cerrada', x, b, w, ...mas });

/* Cada escena:
   atras, delante: cajas detrás y delante del chigüiro. capi: su pose final.
   pasos: el recorrido, desde (dx, dy, zoom) hasta (0, 0, 1). También valen las cajas que se mueven (cae, sube, golpe).
   uso: qué significa la preposición, en pocas palabras; va en su tarjeta.
   tambien: otras preposiciones que TAMBIÉN serían ciertas en ese dibujo; en la práctica nunca se ofrecen como error.
   describe: lo que se ve, para el lector de pantalla. Nunca dice la preposición. */
export const ESCENAS = {
  in: {
    uso: ['Inside something.', 'Dentro de algo.'],
    atras: [{ img: 'caja-fondo', x: 170, b: 206, w: 144 }], delante: [{ img: 'caja-frente', x: 170, b: 206, w: 144 }],
    capi: { x: 170, b: 180, w: 78 },
    desde: { dx: -132, dy: 26 }, pasos: [{ camina: 1, dx: -108, dy: 26, ms: 420 }, { espera: 180 }, { salta: 74, dx: 0, dy: 0, ms: 720 }, { golpe: 'todo' }],
    tambien: [],
    pista: ['It is inside. You see only its head.', 'Está adentro. Solo se le ve la cabeza.'],
    describe: 'Una caja abierta. Su borde tapa el cuerpo del chigüiro y solo asoma la cabeza.',
  },
  on: {
    uso: ['On top, touching it.', 'Encima, tocándolo.'],
    atras: [cerrada(170, 214, 144)], capi: { x: 170, b: 122, w: 76, sombra: 'tapa' },
    desde: { dx: -128, dy: 88 }, pasos: [{ camina: 1, dx: -108, dy: 88, ms: 420 }, { espera: 180 }, { salta: 30, dx: 0, dy: 0, ms: 720 }, { golpe: 'todo' }],
    tambien: ['above'],
    pista: ['It touches the top of the box.', 'Toca la parte de arriba de la caja.'],
    describe: 'El chigüiro toca la tapa de la caja con las patas.',
  },
  under: {
    uso: ['Lower, and very near.', 'Más abajo, y muy cerca.'],
    capi: { x: 160, b: 216, w: 84 }, delante: [cerrada(158, 117, 122, { cae: -150, giro: -3 })],
    desde: { dx: -170, dy: 0 }, pasos: [{ camina: 4, dx: 0, dy: 0, ms: 1100 }, { espera: 420 }, { cae: 1 }],
    tambien: ['below'],
    pista: ['The box is right over its head.', 'Tiene la caja justo sobre la cabeza.'],
    describe: 'El chigüiro pisa el suelo y la caja le roza la cabeza.',
  },
  'next-to': {
    uso: ['At the side, very near.', 'Al lado, muy cerca.'],
    atras: [cerrada(98, 212, 132)], capi: { x: 242, b: 212, w: 80 },
    desde: { dx: 130, dy: 0 }, pasos: [{ camina: 3, dx: 0, dy: 0, ms: 1100 }, { golpe: 'capi' }],
    tambien: [],
    pista: ['It is at the side. It does not touch the box.', 'Está a un lado. No toca la caja.'],
    describe: 'El chigüiro y la caja pisan el mismo suelo, con un espacio pequeño que los separa.',
  },
  behind: {
    uso: ['Near the back of something.', 'Por detrás de algo.'],
    capi: { x: 216, b: 178, w: 82, giro: 7 }, delante: [cerrada(150, 212, 150)],
    desde: { dx: 150, dy: 0 }, pasos: [{ camina: 4, dx: -62, dy: 16, ms: 1300 }, { espera: 350 }, { desliza: 1, dx: 0, dy: 0, ms: 500 }],
    tambien: ['next-to', 'against'],
    pista: ['The box covers part of its body.', 'La caja le tapa una parte del cuerpo.'],
    describe: 'La caja le tapa al chigüiro una parte del cuerpo.',
  },
  'in-front-of': {
    uso: ['Near the front of something.', 'Por delante de algo.'],
    atras: [cerrada(160, 176, 178)], capi: { x: 160, b: 232, w: 96 },
    desde: { dx: 200, dy: -46, zoom: .62 }, pasos: [{ camina: 3, dx: 92, dy: -18, zoom: .8, ms: 900 }, { salta: 26, dx: 0, dy: 0, ms: 600 }, { golpe: 'capi' }],
    tambien: ['next-to', 'below', 'against'],
    pista: ['It is closer to you. It covers part of the box.', 'Está más cerca de ti. Tapa una parte de la caja.'],
    describe: 'El chigüiro tapa una parte de la caja.',
  },
  against: {
    uso: ['At the side, touching it.', 'A un lado, tocándolo.'],
    atras: [cerrada(106, 214, 164, { empuja: 1 })], capi: { x: 214, b: 216, w: 64, pose: 'recostado', giro: -9 },
    desde: { dx: 140, dy: 0 }, pasos: [{ camina: 3, dx: 18, dy: 0, ms: 1000 }, { recuesta: 1, dx: 0, dy: 0, ms: 420 }],
    tambien: ['next-to'],
    pista: ['It touches the side and leans on it.', 'Toca el lado de la caja y se recuesta en ella.'],
    describe: 'El chigüiro está inclinado y toca con el cuerpo un costado de la caja.',
  },
  between: {
    uso: ['In the middle of two things.', 'En medio de dos cosas.'],
    atras: [cerrada(57, 212, 100), cerrada(263, 212, 100)], capi: { x: 160, b: 214, w: 78 },
    desde: { dx: -200, dy: 0 }, pasos: [{ salta: 128, dx: 0, dy: 0, ms: 1050 }, { golpe: 'todo' }],
    tambien: ['next-to'],
    pista: ['Two boxes: one on each side.', 'Dos cajas: una a cada lado.'],
    describe: 'Hay dos cajas y un chigüiro: una caja a su izquierda y otra a su derecha.',
  },
  above: {
    uso: ['Higher, not touching it.', 'Más arriba, sin tocarlo.'],
    atras: [cerrada(170, 227, 98)], capi: { x: 170, b: 121, w: 44, globos: true, },
    desde: { dx: -118, dy: 104 }, pasos: [{ espera: 250 }, { flota: 1, dx: 0, dy: 0, ms: 1900 }, { mece: 1 }],
    tambien: ['far-from'],
    pista: ['It is higher than the box. It does not touch it.', 'Está más alto que la caja. No la toca.'],
    describe: 'El chigüiro cuelga de unos globos y no toca la caja, que está en el suelo.',
  },
  below: {
    uso: ['Lower, with space.', 'Más abajo, con espacio.'],
    atras: [cerrada(160, 102, 94, { cuerda: true, sube: 86 })], capi: { x: 160, b: 226, w: 59 },
    desde: { dx: -200, dy: 0 }, pasos: [{ espera: 900 }, { camina: 4, dx: 0, dy: 0, ms: 1200 }, { golpe: 'capi' }],
    tambien: ['under', 'far-from'],
    pista: ['It is lower than the box. There is space between them.', 'Está más abajo que la caja. Hay espacio entre los dos.'],
    describe: 'La caja cuelga de una cuerda y no toca al chigüiro, que pisa el suelo.',
  },
  'far-from': {
    uso: ['Not near. There is a lot of space.', 'No está cerca: hay mucho espacio.'],
    atras: [cerrada(40, 166, 58)], capi: { x: 276, b: 224, w: 62, espejo: true }, huellas: true,
    desde: { dx: -196, dy: -52, zoom: .62 }, pasos: [{ espera: 250 }, { camina: 7, dx: 0, dy: 0, ms: 2100 }, { golpe: 'capi' }],
    tambien: ['in-front-of', 'below'],
    pista: ['There is a long way between them.', 'Hay mucha distancia entre los dos.'],
    describe: 'Una fila larga de huellas separa al chigüiro de la caja.',
  },
  among: {
    uso: ['In the middle of many things.', 'En medio de muchas cosas.'],
    atras: [cerrada(84, 148, 88), cerrada(236, 148, 88)], capi: { x: 160, b: 194, w: 80 }, delante: [cerrada(87, 231, 112), cerrada(233, 231, 112)],
    desde: { dx: 0, dy: -230 }, pasos: [{ espera: 200 }, { cae: 1, dx: 0, dy: 0, ms: 560 }, { golpe: 'todo' }],
    tambien: ['between', 'next-to', 'against', 'behind', 'in-front-of'],
    pista: ['There are many boxes all around it.', 'Hay varias cajas a su alrededor.'],
    describe: 'Cuatro cajas rodean al chigüiro.',
  },
};
export const ORDEN = Object.keys(ESCENAS);

const pct = (n, total) => +(n / total * 100).toFixed(3) + '%';
const mover = (dx, dy) => `translate(${pct(dx, ANCHO)},${pct(dy, ALTO)})`;

/** Arma una escena. Devuelve { nodo, mover(), terminar() }: el nodo muestra el final; mover() repite la animación. */
export function crearEscena(id, { el, base, direccion, menosMovimiento, lento = false }) {
  const e = ESCENAS[id], c = e.capi, vivas = [];
  const imagen = (nombre, clase) => el('img', { src: direccion(`${base}img/${nombre}`), alt: '', class: clase, draggable: 'false', loading: lento && 'lazy', decoding: 'async' });
  const en = (n, x, b, w) => { n.style.left = pct(x - w / 2, ANCHO); n.style.bottom = pct(ALTO - b, ALTO); n.style.width = pct(w, ANCHO); return n; };
  const capa = (clase, ...hijos) => el('span', { class: 'capa ' + clase }, hijos);
  const sombra = (x, b, w) => en(el('i', { class: 'sombra' }), x, b + w * .055, w);

  const cajas = [];
  const caja = p => {
    const dentro = en(el('span', { class: 'pieza' }, p.cuerda && imagen('cuerda.svg', 'cuerda'), imagen(p.img + '.svg')), p.x, p.b, p.w);
    if (p.giro) dentro.style.transform = `rotate(${p.giro}deg)`;
    const nodo = capa('', dentro);
    cajas.push({ ...p, nodo, dentro });
    return nodo;
  };
  const enElPiso = p => p.img !== 'caja-frente' && !p.cuerda && p.cae == null;

  const pose = c.pose || 'sentado', altoFinal = c.w * POSE[pose], anchoCamina = altoFinal * (pose === 'recostado' ? .78 : .84) / POSE.camina;
  const final = imagen(pose + '.webp', 'final'), camina = imagen('camina.webp', 'camina');
  camina.style.width = pct(anchoCamina, c.w);
  camina.style.left = pct((c.w - anchoCamina) / 2, c.w);
  const cuerpo = en(el('span', { class: 'cuerpo-capi' }, c.globos && imagen('globos.svg', 'globos'), final, camina), c.x, c.b, c.w);
  const postura = `rotate(${c.giro || 0}deg)`;
  cuerpo.style.transform = postura;
  if (c.espejo) final.style.transform = 'scaleX(-1)';
  const alza = capa('', cuerpo), viaje = capa('', alza);
  alza.style.transformOrigin = `${pct(c.x, ANCHO)} ${pct(c.b, ALTO)}`;
  const suelo = e.desde.zoom ? 0 : Math.max(0, e.desde.dy); // en la caja se llega de un salto: la sombra se queda en el piso
  const bajo = capa('', sombra(c.x, c.b, c.w * (pose === 'recostado' ? 1 : 1.12))), piso = c.globos ? null : capa('', bajo);
  bajo.style.transformOrigin = alza.style.transformOrigin;
  bajo.style.transform = mover(0, suelo);
  const enTapa = c.sombra === 'tapa' && capa('', sombra(c.x, c.b, c.w));

  const nodo = el('span', { class: 'escena', 'data-escena': id, role: 'img', 'aria-label': e.describe },
    [...(e.atras || []), ...(e.delante || [])].filter(enElPiso).map(p => capa('', sombra(p.x, p.b, p.w * 1.1))),
    [...(e.atras || []), ...(e.delante || [])].filter(p => p.cuerda).map(p => capa('', sombra(p.x, 222, p.w * .9))),
    e.huellas && Array.from({ length: 8 }, (_, i) => en(el('i', { class: 'huella' }), 84 + i * 21, 174 + i * 6 + (i % 2 ? 5 : 0), 8 + i * .8)),
    piso, (e.atras || []).map(caja),
    enTapa,
    viaje, (e.delante || []).map(caja));

  const animar = (n, cuadros, total) => {
    const a = n.animate(cuadros.map(({ t, ...k }) => ({ ...k, offset: Math.min(1, t / total) })), { duration: total, fill: 'backwards' });
    vivas.push(a);
    return a;
  };

  function terminar() { vivas.splice(0).forEach(a => a.cancel()); }

  /** `enPausa`: deja la escena quieta en su comienzo; devuelve cómo soltarla. */
  function moverse(enPausa = false) {
    terminar();
    if (menosMovimiento() || !nodo.animate) return () => {};
    // Se juntan los cuadros de cada pista y al final se convierten en animaciones, todas con la misma duración.
    let t = 0, x = e.desde.dx, y = e.desde.dy, z = e.desde.zoom || 1;
    const px = [{ t, x }], py = [{ t, y, z }], pc = [], pw = [{ t, o: 0, s: 1 }], pcajas = cajas.map(() => []);
    const golpe = quien => {
      if (quien !== 'cajas') pc.push({ t, sx: 1.16, sy: .8, r: c.giro || 0 }, { t: t + 130, sx: .95, sy: 1.07, r: c.giro || 0 }, { t: t + 270, sx: 1, sy: 1, r: c.giro || 0 });
      if (quien !== 'capi') pcajas.forEach((l, i) => l.push({ t, y: 0, sx: 1, sy: 1 }, { t: t + 90, y: 0, sx: 1.04, sy: .92 }, { t: t + 210, y: 0, sx: .985, sy: 1.03 }, { t: t + 330, y: 0, sx: 1, sy: 1 }));
    };
    cajas.forEach((p, i) => {
      if (p.cae != null) pcajas[i].push({ t: 0, y: p.cae });
      if (p.sube) pcajas[i].push({ t: 0, y: p.sube }, { t: 150, y: p.sube, curva: 'ease-in-out' }, { t: 1100, y: 0 });
    });
    for (const s of e.pasos) {
      const x2 = s.dx ?? x, y2 = s.dy ?? y, z2 = s.zoom || (s.dx === 0 ? 1 : z), ms = s.ms || 0;
      if (s.espera) { t += s.espera; px.push({ t, x }); py.push({ t, y, z }); continue; }
      if (s.golpe) { golpe(s.golpe); continue; }
      if (s.camina) {
        const mira = x2 < x ? -1 : 1, n = s.camina;
        pw.push({ t, o: 1, s: mira });
        for (let i = 0; i < n; i++) {
          const a = i / n, m = (i + .5) / n, f = (i + 1) / n;
          py.push({ t: t + ms * a, y: y + (y2 - y) * a, z: z + (z2 - z) * a, curva: 'ease-out' }, { t: t + ms * m, y: y + (y2 - y) * m - 9, z: z + (z2 - z) * m, curva: 'ease-in' });
          pc.push({ t: t + ms * a, sx: 1, sy: 1, r: 4 * mira }, { t: t + ms * m, sx: 1, sy: 1, r: -4 * mira });
          if (i === n - 1) { py.push({ t: t + ms * f, y: y2, z: z2 }); pc.push({ t: t + ms, sx: 1, sy: 1, r: 0 }); }
        }
        pw.push({ t: t + ms, o: 0, s: mira });
      } else if (s.salta) {
        pc.push({ t: Math.max(0, t - 120), sx: 1, sy: 1, r: 0 }, { t, sx: 1.12, sy: .84, r: 0 }, { t: t + 110, sx: .92, sy: 1.1, r: 0 }, { t: t + ms * .55, sx: 1, sy: 1, r: 8 }, { t: t + ms - 1, sx: .96, sy: 1.05, r: 0 });
        const alto = Math.min(y, y2) - s.salta;
        py.push({ t, y, z, curva: 'cubic-bezier(.2,.7,.5,1)' }, { t: t + ms * .5, y: alto, z: (z + z2) / 2, curva: 'cubic-bezier(.5,0,.85,.4)' });
      } else if (s.desliza) {
        pc.push({ t, sx: 1, sy: 1, r: 0, curva: 'cubic-bezier(.3,1.5,.6,1)' }, { t: t + ms, sx: 1, sy: 1, r: c.giro || 0 });
        px.push({ t, x, curva: 'cubic-bezier(.3,1.4,.6,1)' }); py.push({ t, y, z, curva: 'ease-out' });
      } else if (s.recuesta) {
        pc.push({ t, sx: 1, sy: 1, r: 9, curva: 'ease-in' }, { t: t + ms, sx: 1, sy: 1, r: c.giro - 2 }, { t: t + ms + 160, sx: 1, sy: 1, r: c.giro + 1.5 }, { t: t + ms + 320, sx: 1, sy: 1, r: c.giro });
        px.push({ t, x, curva: 'ease-in' });
        cajas.forEach((p, i) => pcajas[i].push({ t: t + ms - 30, y: 0, r: 0 }, { t: t + ms + 90, y: 0, r: -2.5 }, { t: t + ms + 300, y: 0, r: 0 }));
      } else if (s.flota) {
        pc.push({ t, sx: 1, sy: 1, r: 0 }, { t: t + ms * .4, sx: 1, sy: 1, r: 10 }, { t: t + ms, sx: 1, sy: 1, r: -4 });
        px.push({ t, x, curva: 'ease-in-out' }); py.push({ t, y, z, curva: 'cubic-bezier(.3,.1,.4,1)' });
      } else if (s.mece) {
        [[-5, -4], [4, 4], [-3, -2], [0, 0]].forEach(([dy, r], i) => { const q = t + 420 * (i + 1); py.push({ t: q, y: dy, z: 1, curva: 'ease-in-out' }); pc.push({ t: q, sx: 1, sy: 1, r, curva: 'ease-in-out' }); });
        t += 1680; continue;
      } else if (s.cae && s.ms) {
        py.push({ t, y, z, curva: 'cubic-bezier(.5,0,.9,.5)' });
      } else if (s.cae) { // cae la caja sobre la cabeza
        cajas.forEach((p, i) => pcajas[i].push({ t, y: p.cae, curva: 'cubic-bezier(.5,0,.9,.5)' }, { t: t + 380, y: 0 }, { t: t + 480, y: 12, r: p.giro }, { t: t + 640, y: -3, r: 3 }, { t: t + 800, y: 0, r: p.giro }));
        t += 380;
        pc.push({ t, sx: 1, sy: 1, r: 0 }, { t: t + 100, sx: 1.08, sy: .89, r: 0 }, { t: t + 260, sx: .98, sy: 1.03, r: 0 }, { t: t + 420, sx: 1, sy: 1, r: 0 });
        t += 420; continue;
      }
      if (s.camina || s.salta) px.push({ t, x });
      t += ms; x = x2; y = y2; z = z2;
      px.push({ t, x }); py.push({ t, y, z });
    }
    const total = Math.max(t, ...[px, py, pc, pw, ...pcajas].map(l => (l.length ? l[l.length - 1].t : 0))) + 40;
    // Toda pista empieza en 0 y acaba en el final; así ninguna salta.
    const completa = (l, fin) => { l.sort((a, b) => a.t - b.t); return [{ ...l[0], t: 0 }, ...l, { ...fin, t: total }]; };
    const curva = k => k.curva || 'linear';
    animar(viaje, completa(px, { x: 0 }).map(k => ({ t: k.t, transform: mover(k.x, 0), easing: curva(k) })), total);
    if (piso) animar(piso, completa(px, { x: 0 }).map(k => ({ t: k.t, transform: mover(k.x, 0), easing: curva(k) })), total);
    if (piso) animar(bajo, completa(py, { y: 0, z: 1 }).map(k => (e.desde.zoom // si viene de más lejos, la sombra baja con él
      ? { t: k.t, transform: `${mover(0, k.y)} scale(${k.z.toFixed(3)})` }
      : { t: k.t, transform: `${mover(0, suelo)} scale(${Math.max(.35, 1 - Math.abs(k.y - suelo) / 260).toFixed(3)})` })), total);
    if (enTapa) animar(enTapa, [{ t: 0, opacity: 0 }, { t: t - 200, opacity: 0 }, { t, opacity: 1 }, { t: total, opacity: 1 }], total);
    animar(alza, completa(py, { y: 0, z: 1 }).map(k => ({ t: k.t, transform: `${mover(0, k.y)} scale(${k.z.toFixed(3)})`, easing: curva(k) })), total);
    if (pc.length) animar(cuerpo, completa(pc, { sx: 1, sy: 1, r: c.giro || 0 }).map(k => ({ t: k.t, transform: `rotate(${k.r || 0}deg) scale(${k.sx},${k.sy})`, easing: curva(k) })), total);
    if (pw.length > 1) {
      const k = pw[1], fin = pw[pw.length - 1];
      animar(camina, [{ t: 0, opacity: k.t > 0 ? 0 : 1, transform: `scaleX(${k.s})` }, { t: k.t, opacity: k.t > 0 ? 0 : 1, transform: `scaleX(${k.s})` }, { t: k.t, opacity: 1, transform: `scaleX(${k.s})` }, { t: fin.t, opacity: 1, transform: `scaleX(${k.s})` }, { t: fin.t, opacity: 0, transform: `scaleX(${k.s})` }, { t: total, opacity: 0, transform: `scaleX(${k.s})` }], total);
      animar(final, [{ t: 0, opacity: k.t > 0 ? 1 : 0 }, { t: k.t, opacity: k.t > 0 ? 1 : 0 }, { t: k.t, opacity: 0 }, { t: fin.t, opacity: 0 }, { t: fin.t, opacity: 1 }, { t: total, opacity: 1 }], total);
    }
    cajas.forEach((p, i) => {
      if (!pcajas[i].length) return;
      const l = completa(pcajas[i], { y: 0, r: p.giro || 0 });
      animar(p.nodo, l.map(k => ({ t: k.t, transform: mover(0, k.y || 0), easing: curva(k) })), total);
      animar(p.dentro, l.map(k => ({ t: k.t, transform: `rotate(${k.r ?? (p.giro || 0)}deg) scale(${k.sx || 1},${k.sy || 1})` })), total);
    });
    if (e.huellas) nodo.querySelectorAll('.huella').forEach((h, i) => { const q = 480 + i * 235; animar(h, [{ t: 0, opacity: 0 }, { t: q, opacity: 0 }, { t: q + 90, opacity: 1 }, { t: total, opacity: 1 }], total); });
    if (enPausa) vivas.forEach(a => a.pause());
    const estas = [...vivas];
    return () => estas.forEach(a => { if (a.playState === 'paused') a.play(); });
  }
  return { id, nodo, imagenes: [...nodo.querySelectorAll('img')], mover: moverse, terminar };
}
