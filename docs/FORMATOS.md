# Formatos de la plataforma

Esto es lo que todos los agentes respetan. Si algo debe cambiar, lo cambia el `arquitecto` aquí primero.

## 1. Carpetas y dueños

```
index.html                 única página                                programador-plataforma
comun/                     lo que comparten todos los juegos
  rutas.js                 lee los enlaces (ya hecho)                  arquitecto
  app.js                   arranque, menú, páginas, créditos           programador-plataforma
  carga.js  audio.js  progreso.js  ui.js                               programador-plataforma
  estilo.css  dibujos.js  letras/                                      disenador
juegos/
  indice.json              generado, no editar a mano
  <juego>/ficha.json       qué es y qué necesita                       programador-juegos
  <juego>/juego.js  juego.css                                          programador-juegos
  <juego>/portada.svg      dibujo para la portada                      disenador
lecciones/
  indice.json              generado, no editar a mano
  <leccion>/ficha.json frases.json leccion.js leccion.css img/ audio/ portada.svg   (sección 8)
contenido/
  indice.json              generado, no editar a mano
  temas/<tema>/tema.json                                               vocabulario-*
  temas/<tema>/creditos.json  img/<slug>.webp                          fotos
  temas/<tema>/portada.svg dibujo de la tarjeta del tema               disenador
  temas/<tema>/audio/<slug>.mp3                                        audio
herramientas/              generar.mjs, validar.mjs, audio.py          arquitecto
pruebas/                   *.spec.mjs de Playwright                    probador
```

- Módulos ES sin compilar ni librerías. Todas las rutas son relativas. El sitio no pide nada a otros dominios (las letras van en `comun/letras/`, no en Google Fonts).
- Carpetas, `id` y `slug`: minúsculas sin tilde, números y guiones simples (`rice-field`).
- Comandos: `npm run generar` (después de cualquier cambio), `npm run validar`, `npm run probar`.
- Agregar un tema = una carpeta en `contenido/temas/`. Agregar un juego = una carpeta en `juegos/`. Agregar una lección = una carpeta en `lecciones/`. Luego `generar` y `validar`. Nada más se toca.

## 2. Tema

`tema.json`:

```json
{
  "id": "ganaderia",
  "nombre": "Sistemas Ganaderos",
  "nombreEn": "Livestock Systems",
  "tipo": "vocabulario",
  "grupo": "programa",
  "programa": "Gestión de Sistemas Ganaderos Sostenibles",
  "programaEn": "Sustainable Livestock Systems Management",
  "ficha": "3499045",
  "words": [ {"slug": "cow", "en": "cow", "es": "vaca"} ]
}
```

- `tipo`: `"vocabulario"` o `"verbos"`. Es obligatorio. Con `grupo` decide en qué página sale: los generales, en `#vocabulary` o `#verbs`; los de programa, en la parte Vocabulary o Verbs de su página.
- `grupo`: `"general"` o `"programa"`. Solo los de programa llevan `programa`, `programaEn` y `ficha` (texto de 7 números). Varios temas pueden ser del mismo programa: repiten los mismos textos en `programa` y `programaEn`.
- `categoria` y `categoriaEn` (opcionales, solo en vocabulario general): juntan temas bajo un mismo título, como `Comida` / `Food`. Todos los temas de una categoría repiten los mismos textos. `orden` (número entero) dice en qué lugar sale el tema dentro de ella. Los temas sin categoría salen al final, en «More topics».
- `nombreEn` y `programaEn`: el nombre en inglés natural de EE. UU. Son obligatorios (`validar` lo revisa) y `generar` los copia al índice. `programa` en español sigue siendo lo que identifica al programa.
- La meta es 20 palabras; el mínimo es 12. Dentro del tema no se repiten `slug`, `en` ni `es`. `en` en minúsculas (salvo siglas, como `GPS`) e inglés de EE. UU.; `es` natural en Colombia.
- Verbos: en infinitivo sin "to" (`eat`, no `to eat` ni `eating`), y el español también en infinitivo (`comer`). Lo pidió el instructor.

`creditos.json`, un crédito por palabra:

```json
{ "cow": {"author": "…", "url": "https://…", "title": "…", "license": "CC BY 2.0", "src": "…"} }
```

- Licencias permitidas: `CC BY x.x`, `CC BY-SA x.x`, `CC0`, `Dominio público`, `Unsplash` (la licencia gratuita de [Unsplash](https://unsplash.com/license); nunca las de Unsplash+, que son de pago). No NC ni ND. `title` puede estar vacío; `src` es el código de la foto en su fuente y es opcional.
- Imagen hecha con inteligencia artificial en Canva: `{"author": "Canva AI", "url": "https://www.canva.com/ai-image-generator/", "title": "", "license": "Canva AI"}`. Los créditos dicen que es generada y no una foto real; nunca se le atribuye a una persona.

Archivos: foto cuadrada de 480×480 exactos en WebP, calidad cercana a 76, máximo 80 KB. Audio MP3, máximo 40 KB (los actuales: Kokoro, voz `af_bella`, inglés de EE. UU., licencia Apache 2.0; "gps" se grabó como letras). `portada.svg`: dibujo de 640×280, máximo 12 KB, sin texto, imágenes ni filtros; cómo hacerlo está en `ESTILO.md`.

## 3. Juego

`ficha.json`:

```json
{
  "id": "palabra-y-foto",
  "nombre": "Palabra y foto",
  "nombreEn": "Word & Photo",
  "descripcion": "…",
  "descripcionEn": "…",
  "necesita": { "palabras": 12, "foto": true, "audio": true },
  "modos": [ {"id": "jugar", "nombre": "Jugar"} ]
}
```

- `necesita.palabras` es lo que el juego usa en una partida, no el tamaño del tema: los temas pueden tener más.
- Un tema sirve para un juego si tiene al menos `necesita.palabras` palabras y, si se piden, esa cantidad de fotos y de audios.
- `nombreEn` y `descripcionEn` son obligatorios: inglés sencillo de EE. UU.
- `modos` es informativo. El juego muestra y maneja sus propios modos.
- Un juego futuro que necesite otro contenido (frases, diálogos) agrega un dato opcional a `tema.json` y a `necesita`. Ese cambio lo hace el arquitecto aquí, en `generar` y en `validar`; los juegos existentes no cambian.

Un juego nuevo también agrega en `PARTIDAS`, dentro de `pruebas/ayuda.mjs`, cómo se juega una partida completa sin fallar. Sin eso, `npm run probar` falla: esa función se usa con todos los temas compatibles.

### Lo que exporta `juego.js`

```js
export function montar(contenedor, contexto) { /* … */ return function desmontar() {}; }
```

- `montar` es síncrona y dibuja de una vez su primera pantalla dentro de `contenedor`, que llega vacío y con la clase `juego-<id>`. Todas las pantallas del juego (inicio del tema, aprender, jugar, resultado) van ahí.
- No toca nada fuera de `contenedor`, no cambia `location` y no usa `localStorage`.
- `desmontar` detiene relojes y observadores, y quita lo que se escuchaba en `document` o `window`. Puede llegar en cualquier momento (botón Atrás del celular). Una partida a medias no se guarda.
- El juego importa solo de sus propios archivos. Lo de `comun/` le llega por `contexto`.
- Cada pantalla tiene un `<h1 tabindex="-1">` y, al mostrarse, el juego llama a `contexto.ui.enfocarTitulo(contenedor)`.
- Ningún texto ni regla puede depender de un tema en particular.

### `contexto`

| Dato | Qué es |
|---|---|
| `ficha` | la `ficha.json` del juego |
| `tema` | `Tema` (ver `carga.js`) |
| `recursos` | `Recursos` del tema; las fotos y audios ya empezaron a cargar, de a pocos |
| `audio.desbloquear()` | llamarla dentro del toque que inicia la partida |
| `audio.decir(palabra, {lento, alSonar, alFallar})` | dice una palabra del tema; con `lento: true`, más despacio |
| `audio.callar()`, `audio.acierto()` | detener; dos notas de acierto |
| `progreso.estrellas()` | 0 a 3, de este juego y tema |
| `progreso.porRepasar()` | `slug[]` del tema, sin importar el juego |
| `progreso.segunTurno(palabras)` | las mismas, en el orden en que conviene practicarlas; un juego que no use todas toma las primeras |
| `progreso.registrarPartida({estrellas, dificil, falladas, aciertos})` | guarda el resultado; `dificil: true` si se jugó en difícil |
| `progreso.soloEscuchar()`, `progreso.ponerSoloEscuchar(si)` | la preferencia del aprendiz |
| `progreso.dificultad()`, `progreso.ponerDificultad(d)` | `'sin-reloj'`, `'normal'` o `'dificil'`; todo juego con reloj la respeta |
| `progreso.ganoDificil()` | si este juego y tema ya se ganaron en difícil |
| `ir.inicio()` | portada |
| `ir.juego()` | la página donde está el tema (`#vocabulary`, `#verbs` o la de su programa). En los juegos que no son el principal, los temas de ese juego |
| `ui` | todo lo que exporta `ui.js` |

## 4. Módulos de `comun/`

### `rutas.js` (hecho)
- `NOMBRE_VALIDO: RegExp`
- `PAGINAS: string[]`: `vocabulary`, `verbs`, `grammar`, `program`, `creditos`
- `nombreRuta(juegoId?, temaId?) → string` sin `#`; `rutaPrograma(temaId) → 'program-<tema>'`
- `leerRuta(hash, {juegos, temas, programas, lecciones}) → {tipo:'inicio'|'desconocida'} | {tipo:'pagina', pagina} | {tipo:'programa', tema} | {tipo:'leccion', leccion} | {tipo:'juego', juego} | {tipo:'partida', juego, tema}`. Las cuatro son listas de `id`; `programas` son los temas de grupo `programa`.
- `rutasRepetidas({juegos, temas, programas, lecciones}) → string[]` (para `validar`)

### `carga.js`
```
type Palabra  = { slug, en, es, foto: url, audio: url }
type Tema     = { id, nombre, nombreEn, tipo, grupo, programa?, programaEn?, ficha?, words: Palabra[] }
type TemaIndice = { id, nombre, nombreEn, tipo, grupo, programa?, programaEn?, palabras: number, fotos: number, audios: number }
type Recursos = {
  total: number,
  orden: Palabra[],                    // el orden inicial de descarga, distinto en cada visita
  lista(p: Palabra): boolean,          // su foto y su audio ya llegaron o ya fallaron
  hayFoto(p: Palabra): boolean,        // la foto llegó bien
  alLlegar(f: () => void): () => void, // llama a f cada vez que algo llega o falla; devuelve cómo dejar de escuchar
  pedir(primero?: Palabra[]): void,    // vuelve a pedir lo que falló, sin quitar lo que ya está listo
  adelantar(palabras: Palabra[]): void,   // las pone de primeras en la fila, en ese orden
  reintentar(primero?: Palabra[]): void,  // para "Intentar de nuevo": corta lo que no avanza y empieza otra vez
  foto(p: Palabra, alt: string): HTMLElement, // siempre la misma <img>; si falló, <span class="sinfoto"> con p.es
  sonido(p: Palabra): string           // dirección en memoria o, si no ha llegado, p.audio
}
```
- `cargarIndices() → Promise<{temas: TemaIndice[], juegos: Ficha[], lecciones: FichaLeccion[]}>`; falla si no hay conexión.
- `cargarTema(id) → Promise<Tema>`; lee solo `tema.json` y agrega `foto` y `audio` como rutas relativas a la página.
- `prepararRecursos(tema, orden: Palabra[]) → Recursos`; `app.js` le da todas las palabras al azar y luego según `progreso.segunTurno`. Empieza a cargar las fotos y audios de ese tema y de ninguno más, en una fila de 3 palabras a la vez (foto y audio juntos). Cada archivo se espera 15 s; si no llega, cuenta como fallado. Guarda el resultado mientras la página esté abierta.
- Un juego muestra solo palabras con `lista(p)`: así nunca queda un recuadro vacío. No espera a que llegue todo el tema.
- `cargarCreditos() → Promise<{tema: TemaIndice, slug, foto: url, author, url, title, license}[]>`; solo al abrir los créditos.
- `cargarFrases(leccionId) → Promise<{slug, en, es, audio: url}[]>`; no descarga los audios.
- `rutaPortada(temaId) → url`, `carpetaLeccion(id) → 'lecciones/<id>/'`
- `sirve(ficha: Ficha, tema: TemaIndice) → boolean`

### `audio.js` (un solo elemento `Audio` para todo el sitio)
- `desbloquear() → void`
- `decir(palabra, {fuente?: url, lento?: boolean, alSonar?: () => void, alFallar?: (tipo) => void}) → void`; corta lo que suene. `alSonar` llega cuando la palabra empieza a oírse. `tipo`: `'bloqueado'` (el navegador pide un toque) o `'sin-voz'` (no hubo manera). Si el MP3 falla usa la voz del celular solo si es de EE. UU.
- `callar() → void`
- `acierto() → void`; no suena encima de una palabra.

### `progreso.js`
Clave de `localStorage`: `juegos-ingles-v1`.
```json
{ "programa": null, "soloEscuchar": false, "dificultad": "normal",
  "estrellas": {"palabra-y-foto-ganaderia": 2, "there-be": 3}, "ganoDificil": {"palabra-y-foto-ganaderia": true}, "porRepasar": {"ganaderia": ["cow"]},
  "practicadas": {"ganaderia": ["bull", "cow"]} }
```
Si no existe, está dañada o el navegador no deja guardar, se usan estos valores vacíos y la página sigue; cada dato se revisa por separado. Un dato nuevo que pueda faltar (como `dificultad`, `ganoDificil` o `practicadas`) no cambia la clave. Los datos viejos tenían `sinReloj`: si falta `dificultad` y `sinReloj` es `true`, vale `'sin-reloj'`; al guardar de nuevo, ese dato viejo desaparece. Si el formato cambia, la clave pasa a `v2` y se copian los datos.

- `programa() → string|null`, `ponerPrograma(p: string|null)`; vale el texto `programa` de un tema. Si ese programa no existe, el sitio lo trata como `null` (también `"general"`, que guardaba una versión anterior).
- `soloEscuchar() → boolean`, `ponerSoloEscuchar(si: boolean)`
- `DIFICULTADES`: `['sin-reloj', 'normal', 'dificil']`
- `dificultad() → string`, `ponerDificultad(d: string)`
- `ganoDificil(juegoId, temaId) → boolean`
- `estrellas(juegoId, temaId) → 0|1|2|3`
- `porRepasar(temaId) → string[]`, la más reciente primero
- `segunTurno(temaId, palabras) → lista nueva`; primero las por repasar, luego las que nunca han salido y al final las practicadas, desde la que hace más tiempo no sale. Las que empatan quedan como venían. Así un tema de 20 se recorre completo en dos partidas de 12, y no hay nada que reiniciar cuando ya salieron todas.
- `registrarPartida(juegoId, temaId, {estrellas?: number, dificil?: boolean, falladas?: string[], aciertos?: string[]})`; una vez, al terminar (gane o pierda). Conserva el mejor número de estrellas. Con `dificil` y al menos una estrella, recuerda que se ganó en difícil. Suma `falladas` a las por repasar y quita `aciertos`, que son las acertadas al primer intento. Si una palabra viene en las dos listas, cuenta como fallada. Unas y otras pasan al final de `practicadas` (`slug` por tema, la más antigua primero, sin importar el juego). Un repaso no envía `estrellas`.
- `progresoDe(juegoId, temaId) → contexto.progreso`
- `progresoDeLeccion(id) → {estrellas(), registrarPartida({estrellas})}`; se guarda en `estrellas` con el `id` de la lección, y conserva el mejor número

Quien lea `porRepasar` ignora los `slug` que ya no estén en el tema; `segunTurno` ya lo hace.

### `ui.js`
- `el(etiqueta, atributos, ...hijos) → HTMLElement`; el texto entra siempre como texto, nunca como HTML. `on` es la función del clic.
- `bi(en, es, {soloEs}) → HTMLElement`; todo texto de la interfaz: el inglés y, debajo y más pequeño, el español. `en` y `es` son un texto o una lista con textos y nodos. `soloEs: true` en lo que lleva `role` `status` o `alert`: el lector de pantalla lee solo el español. Si falta un idioma, queda un error en la consola y las pruebas fallan. La página es `lang="es"` y `bi` marca cada parte.
- `icono(id, clase = 'ico') → SVGElement`; `id` de `dibujos.js`
- `estrellas(n) → HTMLElement` con texto para lector de pantalla
- `insigniaDificil() → HTMLElement`; "Hard / Difícil", junto a las estrellas
- `mezclar(lista) → lista nueva`
- `tiempo(segundos) → '1:05'`
- `anunciar(texto)`; lo lee el lector de pantalla. Corto y en español, igual que los `aria-label`
- `enfocarTitulo(contenedor)`; enfoca su `h1` visible y sube la página
- `confirmar({titulo, texto, si, no}) → Promise<boolean>`; los cuatro son pares `[inglés, español]`; `si` y `no` son los textos de los botones. Cerrar con Escape o quitar la pantalla = `false`.
- `menosMovimiento() → boolean`
- `esperarImagenes(imagenes, alLlegar, ms = 15000) → {nodo, parar}`; para no preguntar por una imagen que no ha llegado. Recibe `<img>` recién creadas con `src: direccion(url)`, sin `loading="lazy"`. `nodo` se pone en su lugar: dice que está cargando y, si falla o tarda, ofrece "Try again / Intentar de nuevo". Al llegar todas llama a `alLlegar`, que quita `nodo`, muestra las imágenes y activa las opciones. Llama a `parar()` si cambia la pantalla.
- `direccion(url) → string`; la dirección que sirvió, si la imagen se tuvo que pedir otra vez
- `sinDobleToque(lugar) → pausar`; después de `pausar()`, `lugar` no recibe toques por 0,3 s. Llámala al responder y al cambiar de pregunta.

### `dibujos.js`
- `DIBUJOS: string`: un `<svg>` oculto con los símbolos. `app.js` lo inserta antes de `<main>`. Símbolos: `i-casa i-oir i-vida i-estrella i-si i-no i-atras i-sigue delfin` y los motivos `venado mano gente sol pez zigzag pared`.
- `PORTADA: string`: el `<svg>` del paisaje de la portada.

## 5. Enlaces

| Enlace | Abre |
|---|---|
| (sin nada) | portada |
| `#vocabulary` | temas generales de vocabulario |
| `#verbs` | temas generales de verbos |
| `#grammar` | lecciones |
| `#program` | elegir o cambiar de programa |
| `#program-ganaderia` | página de un programa: su vocabulario y sus verbos |
| `#there-be` | una lección |
| `#palabra-y-foto-ganaderia` | juego con ese tema |
| `#palabra-y-foto` | todos los temas del juego. Los que no son el principal se enlazan desde la portada, las secciones y los programas |
| `#creditos` | créditos |

- `#program-<tema>` usa el `id` del tema de vocabulario del programa. Con el de otro tema del mismo programa abre la misma página.
- Quien abre la página de un programa sin haber elegido uno, lo deja elegido. Si ya tenía otro, no cambia hasta que toca "This is my program".
- Las tarjetas de tema abren siempre Palabra y foto (`JUEGO_PRINCIPAL` en `app.js`); si no le sirve al tema, el primer juego que pueda usarlo. Un tema que no sirve para ningún juego no sale.
- Solo letras, números y guiones. Se compara con los nombres que existen, en `leerRuta`; no se parte por guiones. `validar` rechaza carpetas que produzcan un enlace con dos significados (por eso ningún juego ni lección se llama como una página, y ninguna lección como un juego con su tema).
- Enlace desconocido, o tema que no sirve para el juego: portada con un aviso corto.
- Ningún elemento de la página lleva un `id` igual a un enlace, y no se usa `<a href="#algo">` para saltar dentro de la página: cambiaría de pantalla. Un botón "Saltar al contenido" mueve el foco con código.
- Al cambiar de enlace, `app.js` llama a `desmontar()`, a `audio.callar()`, retira el `juego.css` o `leccion.css` anterior y luego monta lo nuevo. Si llega tarde la carga de una pantalla que ya no es la actual, se descarta.

## 6. Estilos

- `comun/estilo.css` define variables, etiquetas básicas y estas clases, que cualquier juego puede usar: `.ancho .pantalla .fija .franja .cuerpo .btn .btn.fuerte .redondo .redondo.oir .enlace .ico .sr .marco .sinfoto .estrellas .insignia .bi .eleccion .interruptor .rio .repaso .acciones`, y `dialog`. También las clases del menú, las páginas, la portada y los créditos.
- Variables: `--tinta --noche --hondo --rio --cielo --blanco --espuma --niebla --sol --acierto --error --titulo --texto`. Qué significa cada una está en `ESTILO.md`; ningún juego escribe colores propios.
- Los tamaños de letra van en `rem`, no en `px`: con la letra al doble nada se corta ni se monta. Lo que lleva texto usa altura mínima, no fija.
- `juego.css`: todos los selectores empiezan por `.juego-<id>` y los `@keyframes` por `<id>-`. Solo está cargado mientras se juega. No cambia las clases comunes fuera del juego.
- `app.js` carga `juego.css` antes de llamar a `montar`.
- `<main id="pantalla">` es el único `main`; dentro va el `contenedor` de cada juego o lección. El menú (`.sitio`) va antes y el pie (`.pie-sitio`) después. Mientras haya una `.pantalla.fija`, menú y pie se ocultan y esa pantalla ocupa toda la altura: es lo que usa una ronda.

## 7. Qué se descarga y cuándo

0. Siempre: `version.json` (3 KB, sin guardar en el navegador). `generar` lo escribe junto con `comun/version.js`; la versión cambia cuando cambia cualquier archivo de la página, salvo fotos y audios. Si el celular tiene otra, `comun/actualizar.js` vuelve a pedir los archivos (solo bajan los que cambiaron) y recarga una vez en el mismo enlace, nunca en medio de una ronda. Por eso hay que correr `npm run generar` después de cualquier cambio, también de código; `validar` avisa si se olvidó. Una foto o un audio cambiados con el mismo nombre pueden tardar unos 10 minutos en verse.
1. Portada: página, `comun/`, los tres `indice.json` (anunciados en `index.html` para que lleguen pronto), y las `portada.svg` que se ven (`loading="lazy"`).
2. Al abrir un juego: `juego.js`, `juego.css`, y el `tema.json`, las fotos y los audios de ese tema, 3 palabras a la vez. Primero van las de la próxima partida. Se puede jugar desde que hay 4 listas; el resto sigue llegando y sirve también para las fotos equivocadas.
3. Al abrir una lección: su `leccion.js`, `leccion.css` y `frases.json`; sus imágenes con `loading="lazy"` y cada audio al tocarlo.
4. Al abrir créditos: los `creditos.json` y sus fotos, con `loading="lazy"`.

## 8. Lección

Una página de gramática en `lecciones/<id>/`: explicación, ejemplos y práctica. Se desplaza como cualquier página web y no lleva reloj. Sale sola en `#grammar`.

| Archivo | Qué es |
|---|---|
| `ficha.json` | `{id, nombre, nombreEn, descripcion, descripcionEn, seccion: "grammar"}`; todos obligatorios |
| `frases.json` | `{"words": [{slug, en, es}]}`: todas las frases que se oyen. Sin repetir `slug` ni `en` |
| `audio/<slug>.mp3` | una por frase, máximo 80 KB; las crea `python3 herramientas/audio.py <id>` |
| `leccion.js` | exporta `montar`; puede importar otros `.js` de su carpeta |
| `leccion.css` | selectores que empiezan por `.leccion-<id>` y `@keyframes` por `<id>-` |
| `img/` | `.webp` de máximo 80 KB y 1000 píxeles de ancho, o `.svg`. Solo dibujos propios o imágenes de Canva AI: así lo dicen los créditos |
| `portada.svg` | igual que la de un tema: 640×280, máximo 12 KB |

Toda la carpeta, sin contar los audios, pesa máximo 700 KB. `validar` revisa todo esto y rechaza archivos de más.

`export function montar(contenedor, contexto)` cumple las mismas reglas que un juego (sección 3): dibuja de una vez su primera pantalla, no toca nada fuera de `contenedor`, no usa `localStorage` ni `location`, y devuelve `desmontar`. Llama a `ui.enfocarTitulo(contenedor)` al mostrarse. `contenedor` llega vacío y con la clase `leccion-<id>`.

| `contexto` | Qué es |
|---|---|
| `ficha` | la de la lección |
| `base` | `'lecciones/<id>/'`, para armar la dirección de sus imágenes |
| `frases` | `{slug, en, es, audio: url}[]` |
| `audio` | `desbloquear()`, `decir(frase, {lento, alSonar, alFallar})`, `callar()`, `acierto()` |
| `progreso` | `estrellas()` y `registrarPartida({estrellas})`, de 0 a 3 |
| `ir` | `inicio()` y `seccion()` (la página `#grammar`) |
| `ui` | todo lo que exporta `ui.js` |

En la página, `<section class="pantalla">` con `.franja` y `.cuerpo` (ver `ESTILO.md`). No uses `.pantalla.fija`: oculta el menú. Con `prefers-reduced-motion`, una animación muestra directamente cómo termina.

### Agregar una lección
1. Crea la carpeta con los archivos de la tabla. Usa `there-be` como ejemplo, sin importar sus archivos.
2. Pide a `revisor-ingles` que revise frases y traducciones, y después graba: `python3 herramientas/audio.py <id>`.
3. `npm run generar`, `npm run validar` y `npm run probar`. La lección ya sale en `#grammar` y tiene una prueba básica; agrega en `pruebas/` una que complete su práctica.
4. Agrega su enlace a la tabla de `docs/GUIA.md`.
