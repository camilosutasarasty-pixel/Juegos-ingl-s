# Formatos de la plataforma

Esto es lo que todos los agentes respetan. Si algo debe cambiar, lo cambia el `arquitecto` aquí primero.

## 1. Carpetas y dueños

```
index.html                 única página                                programador-plataforma
comun/                     lo que comparten todos los juegos
  rutas.js                 lee los enlaces (ya hecho)                  arquitecto
  app.js                   arranque, portada, pantallas, créditos      programador-plataforma
  carga.js  audio.js  progreso.js  ui.js                               programador-plataforma
  estilo.css  dibujos.js  letras/                                      disenador
juegos/
  indice.json              generado, no editar a mano
  <juego>/ficha.json       qué es y qué necesita                       programador-juegos
  <juego>/juego.js  juego.css                                          programador-juegos
  <juego>/portada.svg      dibujo para la portada                      disenador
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
- Comandos: `npm run generar` (después de cambiar un tema o una ficha), `npm run validar`, `npm run probar`.
- Agregar un tema = una carpeta en `contenido/temas/`. Agregar un juego = una carpeta en `juegos/`. Luego `generar` y `validar`. Nada más se toca.

## 2. Tema

`tema.json`:

```json
{
  "id": "ganaderia",
  "nombre": "Sistemas Ganaderos",
  "nombreEn": "Livestock Systems",
  "grupo": "programa",
  "programa": "Gestión de Sistemas Ganaderos Sostenibles",
  "programaEn": "Sustainable Livestock Systems Management",
  "ficha": "3499045",
  "words": [ {"slug": "cow", "en": "cow", "es": "vaca"} ]
}
```

- `grupo`: `"general"` o `"programa"`. Solo los de programa llevan `programa`, `programaEn` y `ficha` (texto de 7 números). Varios temas pueden ser del mismo programa: repiten los mismos textos en `programa` y `programaEn`.
- `nombreEn` y `programaEn`: el nombre en inglés natural de EE. UU. Son obligatorios (`validar` lo revisa) y `generar` los copia al índice. `programa` en español sigue siendo lo que identifica al programa.
- La meta es 20 palabras; el mínimo es 12. Dentro del tema no se repiten `slug`, `en` ni `es`. `en` en minúsculas (salvo siglas, como `GPS`) e inglés de EE. UU.; `es` natural en Colombia.
- Acciones: verbos en infinitivo sin "to" (`eat`, no `to eat` ni `eating`), y el español también en infinitivo (`comer`). Lo pidió el instructor.

`creditos.json`, un crédito por palabra:

```json
{ "cow": {"author": "…", "url": "https://…", "title": "…", "license": "CC BY 2.0", "src": "…"} }
```

- Licencias permitidas: `CC BY x.x`, `CC BY-SA x.x`, `CC0`, `Dominio público`. No NC ni ND. `title` puede estar vacío; `src` es el código de la foto en su fuente y es opcional.

Archivos: foto cuadrada 480×480 en WebP, calidad cercana a 76, máximo 80 KB. Audio MP3, máximo 40 KB (los actuales: Kokoro, voz `af_bella`, inglés de EE. UU., licencia Apache 2.0; "gps" se grabó como letras). `portada.svg`: dibujo de 640×280, máximo 12 KB, sin texto, imágenes ni filtros; cómo hacerlo está en `ESTILO.md`.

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
| `audio.decir(palabra, {alSonar, alFallar})` | dice una palabra del tema |
| `audio.callar()`, `audio.acierto()` | detener; dos notas de acierto |
| `progreso.estrellas()` | 0 a 3, de este juego y tema |
| `progreso.porRepasar()` | `slug[]` del tema, sin importar el juego |
| `progreso.segunTurno(palabras)` | las mismas, en el orden en que conviene practicarlas; un juego que no use todas toma las primeras |
| `progreso.registrarPartida({estrellas, dificil, falladas, aciertos})` | guarda el resultado; `dificil: true` si se jugó en difícil |
| `progreso.soloEscuchar()`, `progreso.ponerSoloEscuchar(si)` | la preferencia del aprendiz |
| `progreso.dificultad()`, `progreso.ponerDificultad(d)` | `'sin-reloj'`, `'normal'` o `'dificil'`; todo juego con reloj la respeta |
| `progreso.ganoDificil()` | si este juego y tema ya se ganaron en difícil |
| `ir.inicio()` | portada |
| `ir.juego()` | temas de este juego |
| `ui` | todo lo que exporta `ui.js` |

## 4. Módulos de `comun/`

### `rutas.js` (hecho)
- `NOMBRE_VALIDO: RegExp`
- `nombreRuta(juegoId?, temaId?) → string` sin `#`
- `leerRuta(hash, juegos: string[], temas: string[]) → {tipo:'inicio'|'creditos'|'desconocida'} | {tipo:'juego', juego} | {tipo:'partida', juego, tema}`
- `rutasRepetidas(juegos, temas) → string[]` (para `validar`)

### `carga.js`
```
type Palabra  = { slug, en, es, foto: url, audio: url }
type Tema     = { id, nombre, nombreEn, grupo, programa?, programaEn?, ficha?, words: Palabra[] }
type TemaIndice = { id, nombre, nombreEn, grupo, programa?, programaEn?, palabras: number, fotos: number, audios: number }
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
- `cargarIndices() → Promise<{temas: TemaIndice[], juegos: Ficha[]}>`; falla si no hay conexión.
- `cargarTema(id) → Promise<Tema>`; lee solo `tema.json` y agrega `foto` y `audio` como rutas relativas a la página.
- `prepararRecursos(tema, orden: Palabra[]) → Recursos`; `app.js` le da todas las palabras al azar y luego según `progreso.segunTurno`. Empieza a cargar las fotos y audios de ese tema y de ninguno más, en una fila de 3 palabras a la vez (foto y audio juntos). Cada archivo se espera 15 s; si no llega, cuenta como fallado. Guarda el resultado mientras la página esté abierta.
- Un juego muestra solo palabras con `lista(p)`: así nunca queda un recuadro vacío. No espera a que llegue todo el tema.
- `cargarCreditos() → Promise<{tema: TemaIndice, slug, foto: url, author, url, title, license}[]>`; solo al abrir los créditos.
- `rutaPortada(temaId) → url`
- `sirve(ficha: Ficha, tema: TemaIndice) → boolean`

### `audio.js` (un solo elemento `Audio` para todo el sitio)
- `desbloquear() → void`
- `decir(palabra, {fuente?: url, alSonar?: () => void, alFallar?: (tipo) => void}) → void`; corta lo que suene. `alSonar` llega cuando la palabra empieza a oírse. `tipo`: `'bloqueado'` (el navegador pide un toque) o `'sin-voz'` (no hubo manera). Si el MP3 falla usa la voz del celular solo si es de EE. UU.
- `callar() → void`
- `acierto() → void`; no suena encima de una palabra.

### `progreso.js`
Clave de `localStorage`: `juegos-ingles-v1`.
```json
{ "programa": null, "soloEscuchar": false, "dificultad": "normal",
  "estrellas": {"palabra-y-foto-ganaderia": 2}, "ganoDificil": {"palabra-y-foto-ganaderia": true}, "porRepasar": {"ganaderia": ["cow"]},
  "practicadas": {"ganaderia": ["bull", "cow"]} }
```
Si no existe, está dañada o el navegador no deja guardar, se usan estos valores vacíos y la página sigue; cada dato se revisa por separado. Un dato nuevo que pueda faltar (como `dificultad`, `ganoDificil` o `practicadas`) no cambia la clave. Los datos viejos tenían `sinReloj`: si falta `dificultad` y `sinReloj` es `true`, vale `'sin-reloj'`; al guardar de nuevo, ese dato viejo desaparece. Si el formato cambia, la clave pasa a `v2` y se copian los datos.

- `programa() → string|null`, `ponerPrograma(p: string|null)`; vale `"general"` o el texto `programa` de un tema. Si ese programa ya no existe, la portada lo trata como `null`.
- `soloEscuchar() → boolean`, `ponerSoloEscuchar(si: boolean)`
- `DIFICULTADES`: `['sin-reloj', 'normal', 'dificil']`
- `dificultad() → string`, `ponerDificultad(d: string)`
- `ganoDificil(juegoId, temaId) → boolean`
- `estrellas(juegoId, temaId) → 0|1|2|3`
- `porRepasar(temaId) → string[]`, la más reciente primero
- `segunTurno(temaId, palabras) → lista nueva`; primero las por repasar, luego las que nunca han salido y al final las practicadas, desde la que hace más tiempo no sale. Las que empatan quedan como venían. Así un tema de 20 se recorre completo en dos partidas de 12, y no hay nada que reiniciar cuando ya salieron todas.
- `registrarPartida(juegoId, temaId, {estrellas?: number, dificil?: boolean, falladas?: string[], aciertos?: string[]})`; una vez, al terminar (gane o pierda). Conserva el mejor número de estrellas. Con `dificil` y al menos una estrella, recuerda que se ganó en difícil. Suma `falladas` a las por repasar y quita `aciertos`, que son las acertadas al primer intento. Si una palabra viene en las dos listas, cuenta como fallada. Unas y otras pasan al final de `practicadas` (`slug` por tema, la más antigua primero, sin importar el juego). Un repaso no envía `estrellas`.
- `progresoDe(juegoId, temaId) → contexto.progreso`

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

### `dibujos.js`
- `DIBUJOS: string`: un `<svg>` oculto con los símbolos. `app.js` lo inserta al comienzo de `body`. Símbolos: `i-casa i-oir i-vida i-estrella i-si i-no i-atras i-sigue delfin` y los motivos `venado mano gente sol pez zigzag pared`.
- `PORTADA: string`: el `<svg>` del paisaje de la portada.

## 5. Enlaces

| Enlace | Abre |
|---|---|
| (sin nada) | portada |
| `#palabra-y-foto` | temas del juego |
| `#palabra-y-foto-ganaderia` | juego con ese tema |
| `#creditos` | créditos |

- Solo letras, números y guiones. Se compara con los nombres que existen, en `leerRuta`; no se parte por guiones. `validar` rechaza carpetas que produzcan un enlace con dos significados (por eso ningún juego se llama `creditos`).
- Enlace desconocido, o tema que no sirve para el juego: portada con un aviso corto.
- Ningún elemento de la página lleva un `id` igual a un enlace, y no se usa `<a href="#algo">` para saltar dentro de la página: cambiaría de pantalla. Un botón "Saltar al contenido" mueve el foco con código.
- Al cambiar de enlace, `app.js` llama a `desmontar()`, a `audio.callar()`, retira el `juego.css` anterior y luego monta lo nuevo. Si llega tarde la carga de una pantalla que ya no es la actual, se descarta.

## 6. Estilos

- `comun/estilo.css` define variables, etiquetas básicas y estas clases, que cualquier juego puede usar: `.ancho .pantalla .fija .franja .cuerpo .btn .btn.fuerte .redondo .redondo.oir .enlace .ico .sr .marco .sinfoto .estrellas .insignia .bi .eleccion .interruptor .rio .repaso .acciones`, y `dialog`. También las clases de la portada y los créditos.
- Variables: `--tinta --noche --hondo --rio --cielo --blanco --espuma --niebla --sol --acierto --error --titulo --texto`. Qué significa cada una está en `ESTILO.md`; ningún juego escribe colores propios.
- Los tamaños de letra van en `rem`, no en `px`: con la letra al doble nada se corta ni se monta. Lo que lleva texto usa altura mínima, no fija.
- `juego.css`: todos los selectores empiezan por `.juego-<id>` y los `@keyframes` por `<id>-`. Solo está cargado mientras se juega. No cambia las clases comunes fuera del juego.
- `app.js` carga `juego.css` antes de llamar a `montar`.
- `<main id="pantalla">` es el único `main`; dentro va el `contenedor` de cada juego, con altura completa.

## 7. Qué se descarga y cuándo

1. Portada: página, `comun/`, los dos `indice.json` (anunciados en `index.html` para que lleguen pronto), y las `portada.svg` que se ven (`loading="lazy"`).
2. Al abrir un juego: `juego.js`, `juego.css`, y el `tema.json`, las fotos y los audios de ese tema, 3 palabras a la vez. Primero van las de la próxima partida. Se puede jugar desde que hay 4 listas; el resto sigue llegando y sirve también para las fotos equivocadas.
3. Al abrir créditos: los `creditos.json` y sus fotos, con `loading="lazy"`.
