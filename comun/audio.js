// Un solo elemento de audio para todo el sitio: en iPhone solo suena el que se activó con un toque.

const audio = new Audio();
const SILENCIO = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
const sintesis = window.speechSynthesis;
let turno = 0, sonando = false, guardia, ctx, desbloqueado = false;
if (sintesis) sintesis.getVoices(); // pide la lista desde ya
audio.addEventListener('ended', () => { sonando = false; });

export function callar() {
  turno++; sonando = false; clearTimeout(guardia); audio.pause();
  if (sintesis && (sintesis.speaking || sintesis.pending)) sintesis.cancel();
}

/** Se llama dentro de un toque: deja el sonido habilitado para después. */
export function desbloquear() {
  if (!desbloqueado) {
    audio.src = SILENCIO;
    const p = audio.play();
    if (p) p.then(() => { desbloqueado = true; }).catch(() => {});
  }
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { /* sin notas de acierto */ }
}

/** lento: la misma grabación, más despacio y sin cambiar el tono. alSonar() = la palabra empezó a sonar; alFallar('bloqueado') = el navegador pide un toque; alFallar('sin-voz') = no hubo manera de oírla. */
export function decir(palabra, { fuente = palabra.audio, lento = false, alSonar, alFallar } = {}) {
  callar();
  const yo = turno;
  const mal = tipo => { if (yo === turno) { callar(); if (alFallar) alFallar(tipo); } };
  const respaldo = () => { if (yo === turno) { clearTimeout(guardia); audio.pause(); hablar(palabra, yo, mal, alSonar, lento); } };
  sonando = true;
  audio.onplaying = () => { if (yo === turno) { clearTimeout(guardia); desbloqueado = true; if (alSonar) alSonar(); } };
  audio.src = fuente;
  audio.playbackRate = lento ? .7 : 1; // después de src: al cambiarlo vuelve a la normal
  guardia = setTimeout(respaldo, 4000);
  const p = audio.play();
  if (p) p.catch(e => {
    if (yo !== turno) return;
    if (e.name === 'NotAllowedError') mal('bloqueado'); else respaldo();
  });
}

// Respaldo: la voz del celular, solo si es de EE. UU. Mejor callar que sonar con otro acento.
function hablar(palabra, yo, mal, alSonar, lento) {
  const us = sintesis ? sintesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang)) : [];
  if (!us.length) return mal('sin-voz');
  const u = new SpeechSynthesisUtterance(palabra.en);
  u.lang = 'en-US'; u.rate = lento ? .6 : .9;
  u.voice = us.find(v => /samantha|google us|aria|jenny/i.test(v.name)) || us[0];
  u.onstart = () => { if (yo === turno) { clearTimeout(guardia); if (alSonar) alSonar(); } };
  u.onend = () => { if (yo === turno) sonando = false; };
  u.onerror = () => mal('sin-voz');
  guardia = setTimeout(() => mal('sin-voz'), 3000);
  sintesis.speak(u);
}

/** Dos notas cortas; si la palabra todavía suena, no se tapan. */
export function acierto() {
  if (!ctx || ctx.state !== 'running' || sonando) return;
  [[660, 0], [990, .09]].forEach(([f, d]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d;
    o.frequency.value = f; o.type = 'triangle';
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.13, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + .18);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2);
  });
}
