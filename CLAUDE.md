# Word Splash! Plataforma de juegos de inglés

Página estática de juegos para aprendices del SENA en San José del Guaviare (adultos y jóvenes, A1 a B1, casi todos en celular y con mala señal). El encargo completo está en docs/ENCARGO.md.

## Con quién hablas
El dueño es instructor de inglés y no programa. Háblale en español, sin términos técnicos, y decide tú lo técnico.

## Reglas que no cambian
- Interfaz en inglés sencillo (A1-A2) y, debajo y pequeña, su traducción al español (de tú): así aprenden sin darse cuenta. Se escribe siempre con `bi(inglés, español)` de `comun/ui.js`. Lo que solo oye el lector de pantalla (`aria-label`, `anunciar`) va en español.
- Durante una ronda no se muestra la traducción de la palabra pedida: sería dar la respuesta.
- Inglés ESTADOUNIDENSE, marcado con lang="en". Audio estadounidense, nunca británico.
- Página estática, sin servidor, sin cuentas, sin servicios de pago, sin compilación. Rutas relativas (GitHub Pages en /Juegos-ingl-s/).
- El contenido vive aparte de los juegos. Agregar un tema no toca ningún juego; agregar un juego no toca los demás.
- Repositorio público: nada de nombres, documentos, notas ni correos de aprendices, ni claves.
- Fotos solo con licencia libre y con crédito visible. Sin logo del SENA.
- El primer sonido sale al tocar un botón (iPhone). Un solo elemento de audio reutilizado.
- Quien construye algo no es quien lo aprueba.

## Estructura
- `index.html` y `comun/`: la página y lo que comparten los juegos (portada, enlaces, carga, audio, progreso, estilo).
- `juegos/<juego>/`: un juego por carpeta. `contenido/temas/<tema>/`: palabras, fotos, créditos y audio.
- `juegos/indice.json` y `contenido/indice.json`: los escribe `generar`; no se editan a mano.
- `herramientas/`: comandos. `pruebas/`: pruebas automáticas. `.claude/agents/`: el equipo.

## Comandos
- `npm run generar`: después de cambiar un tema o una ficha de juego.
- `npm run validar`: revisa contenido, licencias y datos personales. Siempre antes de entregar.
- `npm run probar`: juega en un navegador (la primera vez, `npm ci`).
- `python3 herramientas/portadas.py <tema>`: foto de portada. `python3 herramientas/audio.py <tema>`: audios que falten.

## Decisiones
- Sin compilación ni librerías: la página se publica tal como está y dura años sin mantenimiento.
- Enlaces con `#`: GitHub Pages no necesita configurarse y se comparten por WhatsApp.
- Índices generados: agregar una carpeta basta para que aparezca el tema o el juego.
- Cada juego recibe todo por `contexto`: así ninguno depende de otro ni de un tema.
- Solo se descargan los medios del tema abierto: los aprendices tienen pocos datos.
- Progreso solo en el celular: sin cuentas no se guardan datos de nadie.
- Las falladas se comparten entre juegos: se repasa la palabra, no el juego.
- Audio grabado con Kokoro: suena igual en todos los celulares y la licencia permite publicarlo.
- Letras dentro del sitio: no se pide nada a otros dominios.
- Con un solo juego, los temas van en la portada: un toque menos. Con varios, en la pantalla de cada juego.
- Los cambios llegan por pull request: el dueño aprueba antes de que los vean los aprendices.

## Dónde leer más
- `docs/FORMATOS.md`: formatos y contrato de los juegos. Manda sobre los demás.
- `docs/ESTILO.md`: diseño. `docs/pedagogia/`: reglas de cada juego y cuál sigue.
- `docs/GUIA.md`: guía del instructor. Actualízala si cambia lo que ve quien enseña.
- Para agregar un tema o un juego usa `.claude/skills/nuevo-tema` o `.claude/skills/nuevo-juego`.
