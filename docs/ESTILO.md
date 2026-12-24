# Estilo

Río turquesa, sabana amarilla, fucsia de acento, pinturas rupestres y delfín rosado. Las fotos mandan: los dibujos van al fondo. Una sola paleta clara, sin modo oscuro.

## Colores (variables de `comun/estilo.css`)
`--rio` #0b7672 fondo · `--hondo` #075653 sombras y rieles · `--tinta` #06302f texto sobre claro · `--sol` #ffcd38 franjas y acierto · `--flor` #d3185f la acción principal y el error · `--blanco` tarjetas.
Texto blanco solo sobre rio, hondo, tinta o flor. Texto tinta sobre blanco o sol. Nunca flor ni blanco como texto sobre sol. El error nunca se marca solo con color: lleva icono y palabra.

## Letras
`--titulo` Grandstander, siempre 800: títulos, botones y la palabra en inglés. `--texto` Atkinson Hyperlegible 400 y 700: lo demás, 17px. Mínimo 13px. En el CSS se escriben en `rem` (16px = 1rem) para que crezcan con la letra del celular. Sin mayúsculas sostenidas, sin espaciado entre letras, sin emojis: se usa `icono()`.
En `index.html`: `<link rel="preload" href="comun/letras/grandstander-800.woff2" as="font" type="font/woff2" crossorigin>` y lo mismo con `atkinson-400.woff2`; `<meta name="theme-color" content="#ffcd38">`.

## Base de la página
`<body>`: `DIBUJOS`, luego `<svg class="roca" aria-hidden="true"><rect width="100%" height="100%" fill="url(#pared)"/></svg>`, `<button class="saltar" type="button">Saltar al contenido</button>` y `<main id="pantalla">`. Dentro de `main` va un solo hijo de altura completa.
`icono('i-casa')` da `<svg class="ico" aria-hidden="true"><use href="#i-casa"/></svg>`. El delfín necesita `viewBox="0 0 128 84"` y `class="delfin"`.

## Piezas para todos los juegos
- Pantalla con desplazamiento: `<section class="pantalla"><header class="franja"><div class="ancho"><button class="redondo" type="button" aria-label="Volver">ICO</button><h1 tabindex="-1">Título</h1></div></header><div class="ancho cuerpo">…</div></section>`
- Pantalla que cabe justa, sin desplazamiento: `<section class="pantalla fija">` con la misma franja; lo que crece lleva `flex:1;min-height:0` en `juego.css`.
- Botones (`<button>` o `<a>`): `<button class="btn fuerte" type="button">Jugar</button>` una sola vez por pantalla; los demás `class="btn"`. Admiten un `ICO` antes o después del texto.
- Redondos: `class="redondo"` navegar, `class="redondo oir"` con `i-oir` para el sonido. Siempre con `aria-label`.
- Enlace suelto: `<a class="enlace" href="#creditos">Créditos</a>` (también `<button class="enlace">`).
- Varios botones juntos: `<div class="acciones"><button class="btn fuerte">…</button><button class="btn">…</button></div>`
- Foto cuadrada: `<div class="marco"><img alt=""></div>`; si falla, `<span class="sinfoto">vaca</span>` en lugar de la `img`. El tamaño lo da el juego.
- Estrellas: `<span class="estrellas" role="img" aria-label="2 de 3 estrellas">` con tres `i-estrella`: ganada `class="ico si"`, vacía `class="ico"`.
- Interruptor: `<label class="interruptor"><span><b>Solo escuchar</b>Explicación.</span><input type="checkbox" role="switch"></label>`
- Avance (río con delfín): `<div class="rio" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="12" aria-valuenow="3"><i style="width:25%"><svg viewBox="0 0 128 84" aria-hidden="true"><use href="#delfin"/></svg></i></div>`. Riel claro sobre franja; fuera de ella es oscuro.
- Lista de palabras: `<ul class="repaso"><li><div class="marco"><img alt=""></div><span class="t"><strong lang="en">cow</strong>vaca</span><button class="redondo oir" aria-label="Oír cow" type="button">ICO</button></li></ul>`
- Diálogo: `<dialog aria-labelledby="…"><h2>¿Quieres salir?</h2><p>…</p><button class="btn fuerte">Seguir jugando</button><button class="btn">Salir</button></dialog>`
- Solo para lector de pantalla: `class="sr"`.

## Portada
Orden: paisaje, nota (si hay), programa, temas o juegos, créditos. Mientras haya un solo juego, no hay sección de juegos: todos los temas van en la portada y enlazan directo a `#juego-tema`. Con varios juegos, la portada muestra los juegos y los temas quedan en la pantalla de cada uno (misma lista `.temas`).
Los temas van en grupos, cada uno con su `h2`: "Tu programa", "Vocabulario general" y "Otros programas" ("Programas de formación" si no se ha elegido programa o se eligió vocabulario general). Un grupo vacío no se muestra.
- Paisaje: `<div class="portada"><header class="poster">PORTADA<div class="ancho"><h1 tabindex="-1">Palabras en inglés</h1><p>Mira, escucha y aprende.</p></div></header><div class="ancho">secciones</div></div>`
- Cada sección: `<section class="grupo"><h2>Vocabulario general</h2>…</section>`
- Elegir programa: `<section class="grupo"><h2>¿Qué estudias?</h2><ul class="programas"><li><button type="button" aria-pressed="false"><img src="…/portada.jpg" alt="" width="52" height="52"><span>Gestión de la Producción Agrícola</span>ICO i-si</button></li>…</ul></section>`. Seis opciones, "Vocabulario general" al final. La elegida lleva `aria-pressed="true"` (se pone amarilla y aparece el chulo; el icono va siempre en el HTML).
- Programa ya elegido: `<section class="grupo"><div class="miprograma"><img src="…/portada.jpg" alt="" width="52" height="52"><p>Estudias<b>Gestión de la Producción Agrícola</b></p><button class="enlace" type="button" aria-label="Cambiar de programa">Cambiar</button></div></section>`
- Juego (solo si hay varios, con `h2` "Juegos"): `<ul class="juegos"><li><a class="carta" href="#palabra-y-foto"><img src="juegos/palabra-y-foto/portada.svg" alt="" width="640" height="360"><span class="pie"><b>Palabra y foto</b><span>Descripción.</span></span></a></li></ul>`
- Tema: `<ul class="temas"><li><a class="tema" href="#palabra-y-foto-casa"><span class="foto"><img src="…/portada.jpg" alt="" loading="lazy" width="280" height="280"></span><span class="pie"><b>Objetos de la casa</b>ESTRELLAS</span></a><button class="enlace" type="button" aria-label="Copiar enlace de Objetos de la casa">Copiar enlace</button></li>…</ul>`. Al copiar, el botón dice "Enlace copiado" un momento. La cuadrícula se acomoda sola con cualquier número de temas.
- Nota (enlace desconocido): `<div class="nota" role="status"><p>Ese enlace no existe. Elige uno de la lista.</p><button class="redondo" type="button" aria-label="Cerrar aviso">ICO i-no</button></div>`, entre el paisaje y la primera sección, dentro de `.ancho`.
- Cargando: `<div class="estado" role="status"><svg class="delfin nada" …/><h2>Cargando los juegos</h2></div>`. Sin conexión: `<div class="estado" role="alert"><svg class="delfin" …/><h1 tabindex="-1">No se pudo cargar</h1><p>Revisa tus datos o el wifi y vuelve a intentar.</p><button class="btn fuerte" type="button">Intentar de nuevo</button><a class="enlace" href="#">Volver al inicio</a></div>` (el enlace no sale en la portada). Van en `main`.

## Créditos
Pantalla normal con franja y `.cuerpo`, título "Créditos". Por tema: `<section><h2>Mercadeo</h2><ul class="fuentes"><li><img src="…" alt="" loading="lazy" width="60" height="60"><div><b lang="en">cow</b><a href="…" target="_blank" rel="noopener">Título de la foto</a><span>Foto de Autor. Licencia: <a href="…" target="_blank" rel="noopener">CC BY 2.0</a></span></div></li></ul></section>`. Sin título, el enlace dice "Ver la foto". Antes de la lista, una sección "Fotos" avisa que se recortaron y se redujeron. Al final, "Voces y letras" da la fuente y la licencia del audio y de las letras.

## Reglas para cada juego
Debe caber en 360px de ancho. Todo lo que se toca mide 44px o más y se ve al enfocarlo con el teclado. Las animaciones son cortas y no llevan información: `prefers-reduced-motion` las apaga para todo el sitio.

## Portada de un juego nuevo
`juegos/<id>/portada.svg`, `viewBox="0 0 640 360"`, menos de 15 KB, con los colores de arriba. Sin texto (un `.svg` cargado como imagen no usa las letras del sitio): las palabras se dibujan como líneas gruesas. Muestra la acción del juego con dos o tres piezas grandes que se entiendan a 320px de ancho. Fondo turquesa con una franja amarilla y uno o dos motivos rupestres en `#0a6965`. Lo elegido lleva borde amarillo y sello con chulo; el fucsia va en una sola pieza.
