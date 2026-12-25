// La página se pone al día sola. El navegador guarda los archivos unos minutos (y a veces más):
// sin esto, después de publicar un cambio se sigue viendo la versión anterior.
import { VERSION } from './version.js';

const CLAVE = 'juegos-ingles-version'; // la última versión que este celular ya tiene completa
const CADA = 5 * 60000;
let ultima = 0, revisando = null, recargando = false;

const enRonda = () => !!document.querySelector('.pantalla.fija');

async function revisar() {
  try {
    const r = await fetch('version.json', { cache: 'no-store' });
    if (!r.ok) return false;
    const { version, archivos } = await r.json();
    const guardada = localStorage.getItem(CLAVE);
    ultima = Date.now();
    if (guardada === version) return false;
    if (!guardada && VERSION === version) { localStorage.setItem(CLAVE, version); return false; }
    if (enRonda()) { ultima = 0; return false; } // no se interrumpe una partida: se revisa en la siguiente pantalla
    // "no-cache" pregunta por cada archivo y solo descarga los que cambiaron
    const llegaron = await Promise.all(archivos.map(a => fetch(a === 'index.html' ? location.pathname : a, { cache: 'no-cache' })
      .then(async x => { await x.arrayBuffer(); return x.ok; })));
    if (!llegaron.every(Boolean)) return false;
    if (enRonda()) { ultima = 0; return false; }
    localStorage.setItem(CLAVE, version); // antes de recargar: como mucho se recarga una vez por versión
    recargando = true;
    location.reload();
    return true;
  } catch { return false; } // sin señal, o el navegador no deja guardar: se sigue con lo que hay
}

/** Si hay una versión nueva, la descarga y recarga la página en el mismo enlace. Devuelve si va a recargar. */
export function actualizar({ yaMismo = false } = {}) {
  if (recargando) return Promise.resolve(true); // la página ya se va: que nadie cambie el enlace
  if (!yaMismo && Date.now() - ultima < CADA) return Promise.resolve(false);
  revisando = revisando || revisar().finally(() => { revisando = null; });
  return revisando;
}
