// Las oraciones de la lección. Después de cambiarlas: node lecciones/to-be/oraciones.js   (escribe frases.json)
// En la práctica, cada palabra separada por un espacio es una ficha. Cada oración tiene un solo orden correcto.
// `corta`: la misma oración como se dice al hablar.

const lista = (forma, filas) => filas.map(([en, es, corta]) => ({ forma, en, es, corta }));

export const ORACIONES = [
  ...lista('afirmar', [
    ['I am a student.', 'Soy estudiante.', "I'm a student."],
    ['I am from Colombia.', 'Soy de Colombia.', "I'm from Colombia."],
    ['You are very kind.', 'Eres muy amable.', "You're very kind."],
    ['He is a surveyor.', 'Él es topógrafo.', "He's a surveyor."],
    ['She is an engineer.', 'Ella es ingeniera.', "She's an engineer."],
    ['The road is closed.', 'La vía está cerrada.'],
    ['The tractor is new.', 'El tractor es nuevo.'],
    ['The map is on the table.', 'El mapa está en la mesa.'],
    ['We are in the classroom.', 'Estamos en el salón.', "We're in the classroom."],
    ['The cows are in the pasture.', 'Las vacas están en el potrero.'],
    ['The boots are dirty.', 'Las botas están sucias.'],
    ['They are farmers.', 'Ellos son agricultores.', "They're farmers."],
  ]),
  ...lista('negar', [
    ['I am not from here.', 'No soy de aquí.', "I'm not from here."],
    ['I am not hungry.', 'No tengo hambre.', "I'm not hungry."],
    ['You are not in the photo.', 'No estás en la foto.', "You aren't in the photo."],
    ['He is not a driver.', 'Él no es conductor.', "He isn't a driver."],
    ['She is not at home.', 'Ella no está en casa.', "She isn't at home."],
    ['The bridge is not safe.', 'El puente no es seguro.', "The bridge isn't safe."],
    ['The gate is not open.', 'El portón no está abierto.', "The gate isn't open."],
    ['The milk is not cold.', 'La leche no está fría.', "The milk isn't cold."],
    ['We are not in the office.', 'No estamos en la oficina.', "We aren't in the office."],
    ['The plants are not dry.', 'Las plantas no están secas.', "The plants aren't dry."],
    ['The gloves are not clean.', 'Los guantes no están limpios.', "The gloves aren't clean."],
    ['They are not customers.', 'Ellos no son clientes.', "They aren't customers."],
  ]),
  ...lista('preguntar', [
    ['Am I on the list?', '¿Estoy en la lista?'],
    ['Are you a student?', '¿Eres estudiante?'],
    ['Are you hungry?', '¿Tienes hambre?'],
    ['Is he a farmer?', '¿Él es agricultor?'],
    ['Is she from Colombia?', '¿Ella es de Colombia?'],
    ['Is the store open?', '¿La tienda está abierta?'],
    ['Is the water clean?', '¿El agua está limpia?'],
    ['Is the drone ready?', '¿El dron está listo?'],
    ['Are we in the right place?', '¿Estamos en el lugar correcto?'],
    ['Are the workers here?', '¿Los trabajadores están aquí?'],
    ['Are the tools in the truck?', '¿Las herramientas están en el camión?'],
    ['Are they engineers?', '¿Ellos son ingenieros?'],
  ]),
];

/** Frases que solo salen en la explicación. */
export const EJEMPLOS = [
  ["I'm a student.", 'Soy estudiante.'],
  ["She isn't at home.", 'Ella no está en casa.'],
  ['I am twenty years old.', 'Tengo veinte años.'],
  ['It is hot today.', 'Hoy hace calor.'],
  ['Yes, I am.', 'Sí.'],
  ["No, I'm not.", 'No.'],
  ['Yes, she is.', 'Sí.'],
  ["No, she isn't.", 'No.'],
].map(([en, es]) => ({ en, es }));

const FORMAS = ['am', 'is', 'are'];

/** Las fichas de una oración, en su orden, y la que sobra: otra forma de to be, para que también haya que elegirla. */
export function fichasDe({ en }) {
  const orden = en.slice(0, -1).split(' ').map((p, i) => (i || p === 'I' ? p : p.toLowerCase()));
  const verbo = orden.find(p => FORMAS.includes(p));
  return { orden, final: en.at(-1), verbo, sobra: verbo === 'is' ? 'are' : 'is' };
}

/** Quién manda en la oración: "the cows", "she". Con eso se explica por qué va am, is o are. */
export function sujetoDe({ en, forma }) {
  const { orden, verbo } = fichasDe({ en }), i = orden.indexOf(verbo);
  if (forma !== 'preguntar') return orden.slice(0, i).join(' ');
  return orden[1] === 'the' ? orden.slice(1, 3).join(' ') : orden[1];
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('to-be/oraciones.js')) {
  import('node:fs').then(({ writeFileSync }) => {
    const slug = en => en.toLowerCase().replaceAll("'", '').replace(/[^a-z]+/g, '-').replace(/-$/, '');
    const filas = [...ORACIONES, ...EJEMPLOS].map(({ en, es }) => '    ' + JSON.stringify({ slug: slug(en), en, es }));
    writeFileSync(new URL('./frases.json', import.meta.url), `{\n  "words": [\n${filas.join(',\n')}\n  ]\n}\n`);
  });
}
