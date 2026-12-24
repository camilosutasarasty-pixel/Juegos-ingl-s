// Arma las oraciones de there be a partir de las cosas de una escena. No sabe nada de ninguna escena.
// Después de cambiar escenas.js: node lecciones/there-be/oraciones.js   (escribe frases.json)

const NUMEROS = { 2: ['two', 'dos'], 3: ['three', 'tres'], 4: ['four', 'cuatro'], 5: ['five', 'cinco'], 6: ['six', 'seis'] };
const mayuscula = t => t[0].toUpperCase() + t.slice(1);

export const RESPUESTAS = [
  { en: 'Yes, there is.', es: 'Sí, sí hay.' }, { en: "No, there isn't.", es: 'No, no hay.' },
  { en: 'Yes, there are.', es: 'Sí, sí hay.' }, { en: "No, there aren't.", es: 'No, no hay.' },
];

/** forma: 'afirmar' | 'negar' | 'preguntar'. Devuelve {forma, cosa, hay, plural, inicio, resto, en, es}: `inicio` es lo que se elige. */
export function oracion(cosa, hay, forma, conNumero = true) {
  const plural = cosa.tipo === 'plural', uno = cosa.tipo === 'singular', n = NUMEROS[conNumero && cosa.cuantos];
  const inicio = forma === 'preguntar' ? (plural ? 'Are there' : 'Is there')
    : `There ${plural ? 'are' : 'is'}${forma === 'negar' ? "n't" : ''}`;
  const cual = uno ? cosa.en : `${forma !== 'afirmar' ? 'any' : plural && n ? n[0] : 'some'} ${cosa.en}`;
  const resto = cual + (forma === 'preguntar' ? '?' : '.');
  const es = forma === 'preguntar' ? `¿Hay ${cosa.es}?`
    : forma === 'negar' ? `No hay ${cosa.es.replace(/^un /, 'ningún ').replace(/^una /, 'ninguna ')}.`
    : `Hay ${plural && n ? n[1] + ' ' : ''}${cosa.es}.`;
  return { forma, cosa, hay, plural, inicio, cual, resto, en: `${inicio} ${resto}`, es: mayuscula(es) };
}

export const respuestaCorta = o => RESPUESTAS[(o.plural ? 2 : 0) + (o.hay ? 0 : 1)];

/** Todas las oraciones ciertas de una escena, por forma. */
export function oracionesDe(escena) {
  const todas = [];
  for (const c of escena.hay) {
    todas.push(oracion(c, true, 'afirmar'));
    if (c.cuantos) todas.push(oracion(c, true, 'afirmar', false));
    todas.push(oracion(c, true, 'preguntar'));
  }
  for (const c of escena.noHay) todas.push(oracion(c, false, 'negar'), oracion(c, false, 'preguntar'));
  return todas;
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('there-be/oraciones.js')) {
  Promise.all([import('node:fs'), import('./escenas.js')]).then(([{ writeFileSync }, { default: escenas }]) => {
    const frases = new Map();
    for (const { en, es } of [...RESPUESTAS, ...escenas.flatMap(oracionesDe)])
      if (!frases.has(en)) frases.set(en, { slug: en.toLowerCase().replace(/'/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), en, es });
    writeFileSync(new URL('frases.json', import.meta.url), `{\n  "words": [\n${[...frases.values()].map(f => '    ' + JSON.stringify(f)).join(',\n')}\n  ]\n}\n`);
    console.log(`${frases.size} frases en frases.json`);
  });
}
