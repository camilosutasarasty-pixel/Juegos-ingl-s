---
name: nuevo-tema
description: Agrega un tema de vocabulario o de verbos (palabras, fotos, créditos y audio) que aparece solo en todos los juegos. Úsala cuando pidan un tema nuevo, más palabras en un tema o cambiar la foto o el audio de una palabra.
---

# Agregar un tema

Lee antes `CLAUDE.md` y las secciones 1 y 2 de `docs/FORMATOS.md`. No se toca `juegos/` ni `comun/`. Tú coordinas: repartes, revisas y unes.

## 0. Qué hace falta saber
- Sobre qué es, si es general o de un programa, y si es de vocabulario o de verbos (`tipo`: `"vocabulario"` o `"verbos"`). Con eso sale solo en su página: Vocabulary, Verbs o la del programa.
- Un tema de verbos se llama `verbos-<area>`; los verbos van en infinitivo, sin "to" (`plow`, `arar`), y cada imagen muestra a alguien haciendo la acción.
- El nombre del tema va en español (`nombre`) y en inglés de EE. UU. (`nombreEn`); el del programa, en `programa` y `programaEn`. El inglés lo pones tú y lo comprueba `revisor-ingles`.
- Un tema general de vocabulario puede ir dentro de una categoría que ya existe (`Comida`, `La casa`) o de una nueva: `categoria`, `categoriaEn` y `orden`, en `docs/FORMATOS.md`, sección 2.
- Si es de un programa que ya está, copia `programa`, `programaEn` y `ficha` de otro tema suyo. Si es nuevo, pide al dueño el nombre exacto y la ficha. No los inventes.
- Lo demás lo decides tú. Trabaja en una rama nueva creada desde `main`.

## 1. Pasos y agentes

| Orden | Agente | Qué hace |
|---|---|---|
| 1 | `vocabulario-*` del área (sin uno propio, `vocabulario-general`) | `contenido/temas/<tema>/tema.json` con 20 palabras (mínimo 12) y 4 o 5 de reserva en su informe |
| 2 | `revisor-ingles` | Revisa ortografía, inglés de EE. UU. (también `nombreEn` y `programaEn`) y traducción de Colombia, antes de buscar fotos |
| 3 | `fotos`, `audio` y `disenador`, a la vez | `img/` y `creditos.json`; `audio/`; `portada.svg` |
| 4 | `revisor-ingles`, `privacidad` y `probador`, a la vez | Que cada foto muestre su palabra y no otra; licencias y datos; una partida completa del tema |

- Si no aparece una foto clara, se cambia la palabra por una de reserva, y `revisor-ingles` y `audio` la repiten.
- Quien construyó algo no lo aprueba. No llames a los demás agentes.
- Si el dueño va a pedir más temas de un programa nuevo, crea `.claude/agents/vocabulario-<area>.md` copiando uno parecido.

## 2. Archivos
```
contenido/temas/<tema>/
  tema.json            formato en docs/FORMATOS.md
  img/<slug>.webp      480×480, calidad 76, máximo 80 KB
  creditos.json        un crédito por palabra
  audio/<slug>.mp3     máximo 40 KB
  portada.svg          dibujo 640×280, máximo 12 KB (docs/ESTILO.md, "Portada de un tema")
```
`<tema>` y `<slug>`: minúsculas sin tilde, números y guiones. No agregues otros archivos: `validar` los rechaza.

## 3. Fotos
- Licencia: CC BY, CC BY-SA, CC0, dominio público o Unsplash (la gratuita, nunca Unsplash+). Nunca NC ni ND, ni imágenes de buscadores o de otras aplicaciones.
- Una sola cosa evidente, clara a 150 px. Dentro del tema, ninguna foto sirve para dos palabras.
- Personas adultas y anónimas. Sin logo del SENA, marcas dominantes ni textos que delaten la respuesta.
- Si no hay una foto libre que muestre bien la palabra (pasa mucho con los verbos), se puede hacer con Canva AI, si está conectado: sin personas reales, marcas, logos ni letras, y con el crédito de imagen generada de `docs/FORMATOS.md`, sección 2. Nunca se presenta como foto de alguien.
- Mira cada foto con tus propios ojos antes y después de recortarla. La etiqueta del banco se equivoca.

Ya recortada en cuadro, se guarda con Pillow desde la foto original, no desde otra ya comprimida: `foto.convert('RGB').resize((480, 480), Image.LANCZOS).save(ruta, 'WEBP', quality=76, method=6)`.

**Primero, Unsplash:** son las que prefiere el dueño, por su calidad. Busca en `https://unsplash.com/s/photos/<palabra>`, salta las de Unsplash+ y baja la elegida de `images.unsplash.com/photo-…?w=1000&q=80&fm=jpg` (si la red lo bloquea, pide permiso para ese dominio). Crédito: `url` es `https://unsplash.com/photos/<código>`, `src` el código y `license` es `Unsplash`. No uses su "dataset": sus términos no permiten publicar las fotos.

**Si no aparece, Open Images.** Funciona aunque la red esté restringida, y trae autor y licencia (CC BY 2.0).
1. Clases: `https://storage.googleapis.com/openimages/v7/oidv7-class-descriptions.csv` (código y nombre).
2. Qué fotos tienen esa clase: `https://storage.googleapis.com/openimages/v7/oidv7-val-annotations-human-imagelabels.csv` y la misma con `test` en lugar de `val`. Confianza 1 = está en la foto.
3. Datos de cada foto: `https://storage.googleapis.com/openimages/2018_04/validation/validation-images-with-rotation.csv` y `.../2018_04/test/test-images-with-rotation.csv`.
4. Foto: `https://s3.amazonaws.com/open-images-dataset/<validation|test|train>/<ImageID>.jpg`.

Empieza por `validation` y `test`. Los de `train` pesan mucho: léelos por partes (`curl … | grep`), sin guardarlos. Descarga todo fuera del repositorio.

Del paso 3 al crédito: `Author` → `author`, `OriginalLandingURL` → `url`, `Title` → `title`, `ImageID` → `src`, `License` → `license` (`licenses/by/2.0` es `CC BY 2.0`).

## 4. Comandos
```
python3 herramientas/audio.py <tema>      # genera solo los audios que falten
npm run generar
npm run validar
npm run probar                            # la primera vez: npm ci
```
Para rehacer un audio, borra su MP3 y vuelve a ejecutar `audio.py`. Las siglas se leen por letras. Si una voz no se pudo comprobar oyéndola, dilo.

**Cambio pequeño** (una foto, una palabra o un audio): solo el agente que lo hace, un revisor y estos comandos. Si una palabra cambia de `slug`, cambia también su foto, su audio y su crédito.

## 5. Está listo cuando
- [ ] `validar` y `probar` terminan sin errores.
- [ ] Alguien distinto de quien las eligió miró todas las fotos y ninguna se confunde.
- [ ] El tema sale en su página (Vocabulary, Verbs o la del programa) y su enlace `#<juego>-<tema>` abre en cada juego compatible.
- [ ] `git status` muestra solo la carpeta del tema y `contenido/indice.json`, `version.json` y `comun/version.js` (y `docs/GUIA.md`, con el tema nuevo en su tabla de enlaces).

## 6. Entregar
Abre un pull request hacia `main`. No lo apruebes tú. Escribe al dueño, sin términos técnicos: las palabras con su traducción, el enlace que tendrá el tema, qué quedó dudoso, el enlace del pull request y los botones que debe tocar (**Merge pull request** y **Confirm merge**). La página se actualiza unos minutos después.
