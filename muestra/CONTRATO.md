# Juego de vocabulario: contrato compartido
Público: aprendices adultos (SENA, San José del Guaviare, Colombia), nivel A1-B1, casi todos en celular. Interfaz en español; vocabulario en inglés ESTADOUNIDENSE.
Mecánica (como la referencia del instructor): se ve y se oye una palabra en inglés; el aprendiz toca la foto correcta. Rondas con 2, luego 4, luego 6 fotos. Reloj, barra de avance, 3 corazones.
Todo vive en /root/juego (sitio estático, rutas relativas):
- index.html (HTML+CSS+JS, sin librerías ni compilación)
- words.js: `window.TEMAS=[{id,nombre,grupo:"general"|"programa",words:[{slug,en,es}]}]` (lo genera el integrador desde data/*.json)
- credits.js: `window.CREDITOS=[{img,author,url,title,license}]`
- img/<tema>/<slug>.jpg  foto cuadrada 480x480
- audio/<tema>/<slug>.mp3
- data/<tema>.json: {"id","nombre","grupo","words":[{"slug","en","es"}]}  12 palabras por tema
Temas generales: acciones (Acciones diarias, verbos en -ing), comida (Comida y bebida), casa (Objetos de la casa)
Temas de programa: ganaderia (Sistemas Ganaderos), agricola (Producción Agrícola), mercadeo (Mercadeo), vial (Infraestructura Vial), topografia (Topografía)
slug: minúsculas ASCII con guiones. en: minúsculas. es: traducción natural en Colombia.
