# Estilo

Río y cielo del Guaviare al amanecer: agua que se oscurece hacia abajo, franjas con borde de ola, sol cálido, pinturas rupestres y delfín rosado. En los juegos mandan las fotos; en los temas, un dibujo. Una sola paleta, sin modo oscuro.

## Colores (variables de `comun/estilo.css`)
Todos están en el primer bloque del archivo: para cambiar la paleta se edita solo ese bloque. Los dibujos que van dentro de la página (`comun/dibujos.js`) usan las mismas variables con `var()`. Los `.svg` sueltos y el icono y el `theme-color` de `index.html` no pueden: llevan el valor escrito.
- Los cinco azules que eligió el dueño: `--tinta` #022f40 agua más honda y texto sobre claro · `--noche` #183446 paneles, rieles y opciones sin elegir · `--hondo` #046e8f fondo de las pantallas · `--rio` #0090c1 altavoz y dibujos · `--cielo` #38aecc franjas, cielo y sombra de tarjetas.
- Claros: `--blanco` tarjetas · `--espuma` #eaf7fb · `--niebla` #bfe6f0.
- Con significado: `--sol` #ffb52e la acción principal, las estrellas y lo que hay que mirar (sombra `--sol-sombra`) · `--acierto` #6bdb6e verde, solo para lo correcto · `--error` #c8263f fallo, corazones y poco tiempo.
- Paisaje y delfín: `--alba --loma --loma-cerca --roca --roca-sombra --pintura --hoja --hoja-sombra --delfin --delfin-claro --delfin-sombra`. No se usan en botones ni textos.

Texto blanco sobre hondo, noche, tinta o error. Texto tinta sobre blanco, espuma, niebla, cielo, sol o acierto. Sobre rio, solo iconos y letra grande. Acierto y error nunca se marcan solo con color: llevan icono y palabra.

## Letras
`--titulo` Grandstander, siempre 800: títulos, botones y la palabra en inglés. `--texto` Atkinson Hyperlegible 400 y 700: lo demás, 17px. Mínimo 13px. En el CSS se escriben en `rem` (16px = 1rem) para que crezcan con la letra del celular. Sin mayúsculas sostenidas, sin espaciado entre letras, sin emojis: se usa `icono()`.
En `index.html`: `<link rel="preload" href="comun/letras/grandstander-800.woff2" as="font" type="font/woff2" crossorigin>` y lo mismo con `atkinson-400.woff2`; `<meta name="theme-color" content="#38aecc">`.

## Dos idiomas
Todo texto de la interfaz va en inglés sencillo (A1-A2, EE. UU.) con su tamaño normal y, debajo, la traducción pequeña: se aprende sin darse cuenta. Lo arma `bi('Play', 'Jugar')`, que da `<span class="bi"><span lang="en">Play</span><small lang="es">Jugar</small></span>`. En los ejemplos de abajo, `Play / Jugar` quiere decir eso.
- El español mide 13px o más, en Atkinson 400 y con el mismo color del inglés: se nota que es secundario por el tamaño, no por ser más pálido.
- Las líneas en español usan tú y son cortas. Los números no se traducen.
- Un texto corto y fijo es mejor que uno largo: en 360px de ancho, el aviso del juego debe caber en dos o tres renglones.
- `aria-label` y anuncios: solo en español.

## Base de la página
`<body>`, armado por `app.js`: `DIBUJOS`, luego `<svg class="roca" aria-hidden="true"><rect width="100%" height="100%" fill="url(#pared)"/></svg>`, `<button class="saltar" type="button">Skip to content / Saltar al contenido</button>`, menú, `<main id="pantalla">` y pie. Dentro de `main` va un solo hijo, que ocupa el alto que sobra.
`icono('i-casa')` da `<svg class="ico" aria-hidden="true"><use href="#i-casa"/></svg>`. El delfín necesita `viewBox="0 0 128 84"` y `class="delfin"`.

## Piezas para todos los juegos
- Pantalla con desplazamiento: `<section class="pantalla"><header class="franja"><div class="ancho"><button class="redondo" type="button" aria-label="Volver">ICO</button><h1 tabindex="-1">Title / Título</h1></div></header><div class="ancho cuerpo">…</div></section>`
- Pantalla que cabe justa, sin desplazamiento, para una ronda (oculta el menú y el pie): `<section class="pantalla fija">` con la misma franja; lo que crece lleva `flex:1;min-height:0` en `juego.css`.
- Botones (`<button>` o `<a>`): `<button class="btn fuerte" type="button">Play / Jugar</button>` una sola vez por pantalla; los demás `class="btn"`. Admiten un `ICO` antes o después del texto.
- Redondos: `class="redondo"` navegar, `class="redondo oir"` con `i-oir` para el sonido. Siempre con `aria-label`.
- Enlace suelto: `<a class="enlace" href="#creditos">Credits / Créditos</a>` (también `<button class="enlace">`).
- Varios botones juntos: `<div class="acciones"><button class="btn fuerte">…</button><button class="btn">…</button></div>`
- Foto cuadrada: `<div class="marco"><img alt=""></div>`; si falla, `<span class="sinfoto">vaca</span>` en lugar de la `img`. El tamaño lo da el juego.
- Estrellas: `<span class="estrellas" role="img" aria-label="2 de 3 estrellas">` con tres `i-estrella`: ganada `class="ico si"`, vacía `class="ico"`.
- Insignia: `ui.insigniaDificil()`, junto a las estrellas. En la tarjeta de un tema van juntas en `<span class="logros">`.
- Elegir una de tres: `<fieldset class="eleccion"><legend>Difficulty / Dificultad</legend><div><label><input type="radio" name="…">Normal / Normal</label>…</div><p>You have 1 minute. / Tienes 1 minuto.</p></fieldset>`. La elegida queda blanca.
- Interruptor: `<label class="interruptor"><span><b>Listen only / Solo escuchar</b>Explanation. / Explicación.</span><input type="checkbox" role="switch"></label>`
- Avance (río con delfín): `<div class="rio" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="12" aria-valuenow="3"><i style="width:25%"><svg viewBox="0 0 128 84" aria-hidden="true"><use href="#delfin"/></svg></i></div>`. Riel oscuro y relleno de sol.
- Lista de palabras: `<ul class="repaso"><li><div class="marco"><img alt=""></div><span class="t"><strong lang="en">cow</strong>vaca</span><button class="redondo oir" aria-label="Oír cow" type="button">ICO</button></li></ul>`
- Diálogo: `<dialog aria-labelledby="…"><h2>Do you want to leave? / ¿Quieres salir?</h2><p>…</p><button class="btn fuerte">Keep playing / Seguir jugando</button><button class="btn">Leave / Salir</button></dialog>`
- Solo para lector de pantalla: `class="sr"`.

## Menú y pie
En todas las páginas menos durante una ronda. No queda fijo al desplazarse: en el celular le quitaría espacio al contenido.
- Menú: `<header class="sitio"><div class="ancho"><a class="marca" href="#">DELFÍN Word Splash!</a><nav aria-label="Menú del sitio"><ul><li><a href="#verbs" aria-current="page">Verbs / Verbos</a></li>…</ul></nav></div></header>`. Cinco opciones siempre a la vista, sin botón que las esconda: Home, Vocabulary, Verbs, Grammar, My program. Fondo tinta; donde se está, blanca. Caben en un renglón desde 360px; si no caben, bajan a otro. La marca solo sale desde 900px.
- Pie: `<footer class="pie-sitio">` con el aviso de que no es una página oficial del SENA y el enlace a los créditos.

## Páginas
`<section class="pantalla">` con franja (solo el título, sin botón de volver: para eso está el menú) y `<div class="ancho pagina">`. Un juego o una lección sí llevan el botón de volver.
- Vocabulary, Verbs y Grammar: una línea que dice qué hay, las tarjetas `.temas` y, en las dos primeras, la entrada al programa elegido.
- Programa: el nombre del programa en la franja, y un `h2` Vocabulary y otro Verbs con sus tarjetas. Al final, cambiar de programa.
- Cada cosa tiene un solo lugar: un tema no sale repetido en dos páginas.

## Portada
Orden: menú, paisaje, nota (si hay), programa, entradas a las secciones, pie. No lista temas. Con varios juegos, agrega al final la sección "Games / Juegos".
- Paisaje: `<div class="portada"><header class="poster">PORTADA<div class="ancho"><h1 tabindex="-1" lang="en"><span class="sr">Word Splash!</span><span class="letras" aria-hidden="true">…</span></h1><p lang="es">¡Zambúllete en el inglés!</p></div></header><div class="ancho">secciones</div></div>`
- Título: cada letra es un `<i style="--n:0">` inclinado que cae como salpicado al abrir. El lector de pantalla lee el texto de `.sr` como una sola frase. El delfín salta al abrir y cada 12 segundos (`.salto`, `.gotas`), por debajo del texto. Solo se animan `transform` y `opacity`; con `prefers-reduced-motion` todo queda quieto y completo.
- Cada sección: `<section class="grupo"><h2>English for everyone / Inglés para todos</h2>…</section>`
- Elegir programa (en la portada si no hay uno elegido, y en `#program`): `<ul class="programas"><li><a href="#program-agricola" aria-current="true"><img src="…/portada.svg" alt="" width="60" height="60">Crop Production Management / Gestión de la Producción AgrícolaICO i-si</a></li>…</ul>`. El elegido lleva `aria-current` (se pone celeste con sombra de sol y aparece el chulo; el icono va siempre en el HTML).
- Entrada a una sección: `<ul class="juegos secciones"><li><a class="carta" href="#verbs"><img …><span class="pie"><b>Verbs / Verbos</b>Actions you do every day. / Acciones de todos los días.</span></a></li>…</ul>`. El dibujo es el de su primer tema. En el celular va a un lado del texto. La del programa elegido va sola en `<div class="juegos secciones">`, a todo el ancho.
- Juego (solo si hay varios, con `h2` "Games / Juegos"): `<ul class="juegos"><li><a class="carta" href="#palabra-y-foto"><img src="juegos/palabra-y-foto/portada.svg" alt="" width="640" height="360"><span class="pie"><b>Word & Photo / Palabra y foto</b>Description. / Descripción.</span></a></li></ul>`
- Tema: `<ul class="temas"><li><a class="tema" href="#palabra-y-foto-casa"><img src="…/portada.svg" alt="" loading="lazy" width="640" height="280"><b>Around the house / Objetos de la casa</b><span class="logros">ESTRELLAS INSIGNIA</span></a><button class="enlace" type="button" aria-label="Copiar enlace de Objetos de la casa">Copy link / Copiar enlace</button></li>…</ul>`. La tarjeta es el `li` y toda abre el tema; el botón de copiar va encima, abajo a la derecha (con letra grande, en su propio renglón). Al copiar, dice "Link copied / Enlace copiado" un momento. Las lecciones usan la misma tarjeta, con su descripción en `<span class="sobre">` debajo del nombre. Una columna en el celular, dos desde 600px y filas de tres desde 900px, con cualquier número de temas; un tema solo va con el dibujo al lado.
- Nota (enlace desconocido): `<div class="nota" role="status"><p>That link does not exist… / Ese enlace no existe. Elige uno de la lista.</p><button class="redondo" type="button" aria-label="Cerrar aviso">ICO i-no</button></div>`, entre el paisaje y la primera sección, dentro de `.ancho`.
- Cargando: `<div class="estado" role="status"><svg class="delfin nada" …/><h2>Loading the page / Cargando la página</h2></div>`. Sin conexión: `<div class="estado" role="alert"><svg class="delfin" …/><h1 tabindex="-1">We could not load this / No se pudo cargar</h1><p>Check your data or Wi-Fi… / Revisa tus datos o el wifi y vuelve a intentar.</p><button class="btn fuerte" type="button">Try again / Intentar de nuevo</button></div>`. Van en `main`.

## Créditos
Pantalla normal con franja y `.cuerpo`, título "Credits / Créditos". Por tema: `<section><h2>Marketing / Mercadeo</h2><ul class="fuentes"><li><img src="…" alt="" loading="lazy" width="60" height="60"><div><b lang="en">cow</b><a href="…" target="_blank" rel="noopener">Título de la foto</a>Photo by Autor. License: <a href="…" target="_blank" rel="noopener">CC BY 2.0</a> / Foto de Autor. Licencia: CC BY 2.0</div></li></ul></section>`. Sin título, el enlace dice "See the photo / Ver la foto". Las imágenes de Canva AI de un tema van juntas en `<div class="hechas">`: un párrafo que dice que se generaron con inteligencia artificial y no son fotos reales, y la lista de dibujos con su palabra; nunca "Photo by". Antes de la lista, una sección "Pictures / Imágenes" avisa que las fotos se recortaron y que otras se hicieron con inteligencia artificial. Al final, "Voice and fonts / Voz y letras" da la fuente y la licencia del audio y de las letras.

## Reglas para cada juego y lección
Debe caber en 360px de ancho. Todo lo que se toca mide 44px o más y se ve al enfocarlo con el teclado. Las animaciones son cortas y no llevan información: `prefers-reduced-motion` las apaga para todo el sitio.

## Portada de un juego nuevo
`juegos/<id>/portada.svg`, `viewBox="0 0 640 360"`, menos de 15 KB, con los colores de arriba. Sin texto (un `.svg` cargado como imagen no usa las letras del sitio): las palabras se dibujan como líneas gruesas. Muestra la acción del juego con dos o tres piezas grandes que se entiendan a 320px de ancho. Fondo hondo con una franja cielo de borde ondulado y uno o dos motivos rupestres en rio. Lo elegido lleva borde y sello verdes con chulo.

## Portada de un tema
`contenido/temas/<tema>/portada.svg`, `viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice"`, máximo 12 KB. Todas son de la misma familia que el paisaje de la portada; copia una parecida (`agricola` al aire libre, `casa` bajo techo) y cambia el protagonista.
- Un solo protagonista, grande (cerca de tres cuartos del alto) y reconocible sin leer nada. Va entre x 180 y x 460: el mismo archivo se ve recortado en cuadrado a 60px al elegir programa. A los lados, solo ambiente.
- Tres o cuatro capas: cielo (cielo, niebla y alba en degradado) con sol; lomas `#7ec7dc` y `#2ba2cb`; suelo medio; primer plano. Bajo techo: pared honda con luz, piso y mueble.
- La luz viene de la izquierda: cada forma lleva su color y, a la derecha o abajo, una sombra plana más oscura. Sin contornos, sin filtros.
- Colores: los azules, el sol como acento en el protagonista, y pocos naturales (hojas `#2f9e78` y `#17695f`, tierra `#efa67c` y `#c06f55`, madera `#8c5a3c`).
- Sin texto, marcas, logos ni imágenes incrustadas. Si lleva `id`, que termine en el nombre del tema.
- Míralo a 330px y a 60px de ancho antes de entregarlo.
