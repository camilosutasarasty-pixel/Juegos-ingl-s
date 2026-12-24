# Prompt para Claude Code: plataforma de juegos de inglés

Quiero que construyas una página web de juegos para que mis aprendices practiquen inglés, y que quede preparada para que yo le siga agregando juegos y temas durante años. Trabaja con un equipo de agentes especializados, descrito más abajo. Te autorizo a usarlos.

Soy instructor de inglés del SENA en San José del Guaviare, Colombia. No sé programar. Háblame en español, sin términos técnicos, y toma tú las decisiones técnicas. Pregúntame solo lo que cambie lo que verán mis aprendices.

## Punto de partida

En este repositorio está `muestra-juego-vocabulario.zip`. Si falta, dímelo antes de empezar. Contiene un primer juego que ya funciona:

- `index.html`: el juego completo (inicio, aprender, jugar, resultado, créditos).
- `data/`: 8 temas con 12 palabras cada uno.
- `img/` y `audio/`: 96 fotos y 96 audios en inglés estadounidense.
- `words.js` y `credits.js`: lo que lee la página, generado desde `data/` y `credits/`.

Úsalo como base: conserva la mecánica, el contenido y el estilo visual (río, sabana, arte rupestre y delfín rosado del Guaviare). Reorganiza el código como haga falta. Al terminar de extraerlo, quita el zip.

## Quiénes juegan

- Adultos y jóvenes de programas tecnólogos, nivel de entrada A1 y meta de salida B1.
- Casi todos usan el celular, a veces uno sencillo y con mala señal. La página debe cargar rápido y gastar pocos datos.
- Las clases inician el 1 de febrero de 2027.

| Ficha | Programa | Tema del juego |
|---|---|---|
| 3499045 | Gestión de Sistemas Ganaderos Sostenibles | ganaderia |
| 3423418 | Gestión de la Producción Agrícola | agricola |
| 3424272 | Desarrollo de Procesos de Mercadeo | mercadeo |
| 3638852 | Construcción de Infraestructura Vial | vial |
| 3555802 | Levantamientos Topográficos y Georreferenciación | topografia |

Además hay vocabulario general para todos: acciones diarias, comida y bebida, y objetos de la casa.

## Qué debe tener la plataforma

1. **Portada** con todos los juegos. El aprendiz elige su programa o "Vocabulario general", y la página recuerda esa elección en su celular.
2. **Contenido separado de los juegos.** Un solo banco de palabras por tema (inglés, español, foto, audio) que todos los juegos usan. Si agrego un tema, aparece en todos los juegos compatibles. Si agrego un juego, funciona con todos los temas.
3. **Cada juego en su propia carpeta**, con una ficha corta: nombre, descripción, imagen y qué contenido necesita. Agregar un juego no debe obligar a tocar los demás.
4. **Progreso en el celular del aprendiz** (estrellas y palabras por repasar), sin cuentas ni contraseñas.
5. **Un enlace directo** por juego y tema, para compartirlo por WhatsApp o Classroom.

### Primer juego: palabra y foto

- Se ve y se oye una palabra en inglés, y el aprendiz toca la foto correcta.
- 12 rondas: primero 2 fotos, luego 4, luego 6. Hay reloj, barra de avance y 3 corazones.
- Modo "Aprender" antes de jugar: foto, palabra, traducción y audio.
- Modo "Solo escuchar": la palabra no se muestra escrita.
- Al final: estrellas y las palabras falladas para repasar.

### Juegos siguientes (no los construyas todavía)

Prepara la estructura pensando en ellos: memoria de parejas, escribir lo que se oye, ordenar la frase, verdadero o falso con foto, y diálogos cortos del trabajo de cada programa. Cuando termines el primero, recomiéndame cuál sigue.

## Equipo de agentes

Crea cada uno como archivo en `.claude/agents/`, con instrucciones propias, para que sirvan también en los próximos juegos. Tú eres el coordinador: repartes el trabajo, revisas y unes todo.

| Agente | Tarea |
|---|---|
| `arquitecto` | Define la estructura de carpetas y el formato común de temas y juegos. Trabaja primero y solo. |
| `pedagogo` | Define objetivo, nivel y progresión de cada juego. Cuida que se aprenda, no solo que se adivine. |
| `vocabulario-general` | Elige y mantiene las palabras de uso diario, nivel A1 a B1. |
| `vocabulario-ganaderia` | Palabras reales del trabajo en sistemas ganaderos. |
| `vocabulario-agricola` | Palabras reales de la producción agrícola. |
| `vocabulario-mercadeo` | Palabras reales de mercadeo y ventas. |
| `vocabulario-vial` | Palabras reales de construcción de vías. |
| `vocabulario-topografia` | Palabras reales de topografía y georreferenciación. |
| `revisor-ingles` | Verifica ortografía, inglés estadounidense y traducción natural en Colombia. |
| `fotos` | Consigue fotos con licencia libre, claras a tamaño de celular, y registra autor, enlace y licencia. |
| `audio` | Genera un audio por palabra con voz estadounidense, nunca británica, y volumen parejo. |
| `disenador` | Mantiene un estilo visual único: colores, letras, botones, ilustraciones y animaciones. |
| `programador-plataforma` | Construye la portada, la navegación, el progreso y los enlaces directos. |
| `programador-juegos` | Construye cada juego sobre el formato común. |
| `accesibilidad` | Revisa contraste, tamaño de letra, uso con teclado y con lector de pantalla. |
| `rendimiento` | Revisa el peso de la página y la carga con señal lenta. |
| `probador` | Juega partidas completas como un aprendiz: gana, pierde, se queda sin tiempo y pierde la conexión. |
| `privacidad` | Verifica que no haya datos de aprendices, claves ni material sin licencia. |
| `documentador` | Escribe la guía para mí, en español sencillo. |

Reglas del equipo:

- Trabajan al mismo tiempo solo quienes no tocan los mismos archivos. El orden es: arquitecto y pedagogo; luego contenido, diseño y programación; luego revisores.
- Quien construye algo no es quien lo aprueba.
- Llama solo a los agentes que la tarea necesita. Para agregar un tema no hacen falta los 19.

## Reglas de contenido

- Cada foto muestra una sola cosa evidente. Dentro de un tema, ninguna foto puede servir para dos palabras.
- Solo fotos con licencia que permita usarlas, con sus créditos visibles en la página. No uses imágenes sacadas de otras aplicaciones.
- Prefiere personas adultas y anónimas. No uses el logo del SENA.
- No inventes datos de fichas, resultados de aprendizaje ni fechas.
- El repositorio es público: nunca incluyas nombres, documentos, notas ni correos de aprendices.

Fotos de la muestra que conviene mejorar si encuentras algo más claro: potrero, vaca y ternero (se parecen), túnel (es peatonal), arado (es antiguo), GPS (es de carro) y valla publicitaria (está en japonés).

## Técnica y publicación

- Página estática, sin servidor ni base de datos y sin servicios de pago. Que funcione en GitHub Pages desde la rama principal, con rutas relativas porque la dirección incluye el nombre del repositorio.
- Usa las herramientas más simples que cumplan lo anterior.
- El audio debe funcionar en iPhone y Android: el primer sonido sale al tocar un botón.
- Incluye pruebas automáticas que revisen que cada palabra tenga foto, audio y crédito, y que una partida se pueda completar.
- Guarda en `CLAUDE.md` estas reglas, la estructura y las decisiones, para que las próximas sesiones sigan igual.
- Crea dos instrucciones reutilizables: una para agregar un tema y otra para agregar un juego, cada una con sus pasos y los agentes que participan.

## Cómo entregar

1. Muéstrame primero un plan corto y lo que voy a ver al final. Luego sigue sin esperar, salvo que algo dependa de mí.
2. Construye la plataforma con el primer juego y los 8 temas.
3. Haz que el probador y los revisores la aprueben. Corrige lo que encuentren.
4. Abre el pull request y dime, paso a paso, qué botones tocar para aprobarlo y activar GitHub Pages.
5. Cierra con un resumen de qué quedó listo, qué no se pudo comprobar (por ejemplo, el sonido en un iPhone real) y cómo pedirte un juego o un tema nuevo.

El trabajo está terminado cuando un aprendiz puede abrir el enlace en su celular, elegir su programa, aprender 12 palabras, jugar una partida completa con sonido y ver sus estrellas, y cuando agregar un tema no exige cambiar el código de ningún juego.
