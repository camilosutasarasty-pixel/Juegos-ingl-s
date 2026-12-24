---
name: nuevo-juego
description: Agrega un juego nuevo a la plataforma en su propia carpeta, sin tocar los demás, y que funcione con todos los temas compatibles. Úsala cuando pidan un juego nuevo (memoria, dictado, ordenar la frase, verdadero o falso, diálogos).
---

# Agregar un juego

Lee antes `CLAUDE.md`, `docs/FORMATOS.md` (sobre todo las secciones 3 a 6), `docs/ESTILO.md` y `docs/pedagogia/siguientes-juegos.md`. Tú coordinas: repartes, revisas y unes.

## 0. Antes de empezar
- Pregunta al dueño solo lo que cambie lo que verán los aprendices. Si no dijo qué juego, recomienda el siguiente de `siguientes-juegos.md`.
- Mira si el juego funciona con lo que ya hay por palabra (inglés, español, foto y audio) o necesita contenido nuevo, como frases.
- Elige `<id>`: minúsculas sin tilde, números y guiones. No puede ser el nombre de una página (`PAGINAS` en `comun/rutas.js`) ni de una lección. No se cambia después: rompería los enlaces compartidos.
- Trabaja en una rama nueva creada desde `main`.

## 1. Pasos y agentes

| Orden | Agente | Qué hace |
|---|---|---|
| 1 | `pedagogo` | `docs/pedagogia/<id>.md`: objetivo, nivel, rondas, errores, repaso y estrellas |
| 2 | `arquitecto`, solo si hace falta contenido o un formato nuevo | Dato opcional en `docs/FORMATOS.md`, `generar.mjs` y `validar.mjs` |
| 3 | `vocabulario-*` y luego `revisor-ingles` y `audio`, solo si hay contenido nuevo | Los datos que falten en cada tema |
| 4 | `programador-juegos` y `disenador`, a la vez | `ficha.json`, `juego.js` y `juego.css`; `portada.svg` |
| 5 | `probador` | Cómo se juega en `PARTIDAS` (`pruebas/ayuda.mjs`), sus pruebas en `pruebas/` y partidas completas |
| 6 | `accesibilidad`, `rendimiento`, `revisor-ingles` (textos) y `privacidad`, a la vez | Revisan y reportan |
| 7 | `programador-juegos`, y otra vez quien encontró la falla | Corrige y se vuelve a revisar |
| 8 | `documentador` | Actualiza `docs/GUIA.md` |

Quien construyó algo no lo aprueba. Si el juego necesita algo nuevo en `comun/`, lo hace `programador-plataforma` y se comprueba que los demás juegos sigan igual.

## 2. Archivos
```
juegos/<id>/
  ficha.json     nombre y descripción en español e inglés (nombreEn, descripcionEn), qué necesita y modos
  juego.js       exporta montar(contenedor, contexto) y devuelve desmontar
  juego.css      todo empieza por .juego-<id>; los @keyframes, por <id>-
  portada.svg    640×360, menos de 15 KB, sin texto
docs/pedagogia/<id>.md
pruebas/ayuda.mjs   agrega en PARTIDAS cómo se juega una partida completa
```
Usa `juegos/palabra-y-foto/` como ejemplo, sin copiar su mecánica ni importar sus archivos.

Lo que más se olvida:
- Lo de `comun/` llega por `contexto`. El juego no usa `localStorage`, no cambia `location` y no toca nada fuera de `contenedor`.
- `audio.desbloquear()` va dentro del toque que inicia la partida: sin eso el iPhone no suena.
- `desmontar` detiene relojes y todo lo que escucha en `document` o `window`.
- Ningún texto ni regla depende de un tema ni de cuántas palabras tenga: la meta es 20 y el mínimo es 12. Si una partida usa menos, toma las primeras de `progreso.segunTurno(recursos.orden)`, adelanta su descarga con `recursos.adelantar` y no digas que se terminó el tema.
- Solo se usan palabras con `recursos.lista(p)`; el juego sigue aunque falle una foto o un audio.
- Todo texto visible se escribe con `ui.bi(inglés, español)`; `aria-label` y `anunciar`, solo en español. No muestres la traducción si con eso das la respuesta.
- Si hay reloj, respeta `progreso.dificultad()`: sin reloj, normal o difícil, con las piezas `.eleccion` y `ui.insigniaDificil()`. Que cuente solo el tiempo para pensar. Al ganar en difícil, envía `dificil: true` en `registrarPartida`. Las letras van en `rem`.
- `registrarPartida` se llama una sola vez, al terminar.

Cuando haya dos juegos, la portada agrega una sección con los juegos y cada uno muestra sus temas en `#<id>`. Las tarjetas de tema de las demás páginas siguen abriendo Palabra y foto. `comun/app.js` ya lo hace; con el segundo juego, compruébalo y revisa las pruebas y la guía que supongan uno solo.

## 3. Comandos
```
npm run generar
npm run validar
npm run probar      # la primera vez: npm ci
```
Si hay que grabar palabras: `python3 herramientas/audio.py <tema>`, que genera las que falten. Si el juego necesita fotos nuevas, sigue la sección de fotos de `.claude/skills/nuevo-tema/SKILL.md`.

## 4. Está listo cuando
- [ ] `validar` y `probar` terminan sin errores, con pruebas del juego nuevo y las anteriores.
- [ ] Se jugó completo a 360 px de ancho: ganar, perder, salir a la mitad, botón Atrás, enlace directo y sin conexión.
- [ ] Funciona con todos los temas compatibles, no solo con uno.
- [ ] `PARTIDAS` en `pruebas/ayuda.mjs` tiene el juego nuevo: sin eso falla una prueba por cada tema.
- [ ] Cada texto está en inglés con su traducción debajo, y sus pantallas están en `pruebas/idiomas.spec.mjs`.
- [ ] Se puede jugar con teclado y con lector de pantalla.
- [ ] No cambió ningún archivo de otro juego.
- [ ] Los revisores aprobaron después de las correcciones.

## 5. Entregar
Abre un pull request hacia `main`. No lo apruebes tú. Escribe al dueño, sin términos técnicos: cómo se juega, para qué nivel sirve, el enlace que tendrá, qué no se pudo comprobar (por ejemplo, el sonido en un iPhone real), el enlace del pull request y los botones que debe tocar (**Merge pull request** y **Confirm merge**). La página se actualiza unos minutos después. Termina con el juego que recomiendas después.
