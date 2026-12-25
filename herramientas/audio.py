#!/usr/bin/env python3
"""Crea los audios que le faltan a un tema o a una lección, con voz de Estados Unidos.

Uso (desde la carpeta del proyecto):
    python3 herramientas/audio.py <tema>        por ejemplo: python3 herramientas/audio.py casa
    python3 herramientas/audio.py <leccion>     por ejemplo: python3 herramientas/audio.py there-be

Lee contenido/temas/<tema>/tema.json o lecciones/<leccion>/frases.json y crea audio/<slug>.mp3 para cada palabra o frase que no
lo tenga. Nunca cambia un audio que ya existe: para rehacer uno, bórralo y vuelve a
ejecutar. No necesita cuentas ni claves; solo usa internet la primera vez.

Requisitos (una sola vez):
    1. Python 3.12 o más nuevo.
    2. ffmpeg:  sudo apt install ffmpeg   (en Mac: brew install ffmpeg)
    3. Librerías:  pip install "sherpa-onnx<1.13" numpy
       (la versión 1.13 de sherpa-onnx no se ha probado con este modelo)

La primera vez descarga el modelo de voz Kokoro (unos 300 MB) en
~/.cache/juegos-ingles/, fuera del proyecto. Se puede elegir otra carpeta con la
variable JUEGOS_INGLES_CACHE.

Después de crear audios hay que ESCUCHARLOS: la voz se puede equivocar con siglas o con
palabras que se escriben igual y suenan distinto. Si una suena mal, agrégala a DECIR.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
TEMAS = RAIZ / "contenido" / "temas"
LECCIONES = RAIZ / "lecciones"
CACHE = Path(os.environ.get("JUEGOS_INGLES_CACHE") or Path.home() / ".cache" / "juegos-ingles")
MODELO = "kokoro-en-v0_19"
URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{MODELO}.tar.bz2"

VOZ = 1             # af_bella: mujer, Estados Unidos. Todos los audios usan la misma.
VELOCIDAD = 0.8     # despacio: con 0.9 algunas palabras no se entendían
VELOCIDAD_FRASE = 0.78  # las frases de las lecciones van más despacio: con 0.9 algunas no se entendían
VOLUMEN = -17.6     # LUFS, igual al promedio de los audios que ya existen
PICO = -2.0         # dB, para que nunca se sature

# Palabras que no se pueden leer tal como están escritas: slug -> texto que lee la voz.
DECIR = {
    "feed": "Feed?",  # con punto sonaba como "fade"
    "gps": "G P S",
    "draw-a-map": "Draw uh map",  # la "a" casi no se oía
    # Con punto, un programa que escribe lo que oye las confundía con otra palabra.
    "beans": "Beans!",
    "crib": "Crib!",
    "kiwi": "Kiwi!",
    "peas": "Peas?",
    "salt": "Salt!",
}

# Palabras que a la velocidad normal cambian de sonido: "peach" parecía "page".
OTRA_VELOCIDAD = {"peach": 0.9, "peas": 0.9}

# Palabras que solas salen confusas: se dicen dentro de una frase corta y se guarda solo
# la última palabra. slug -> (frase, velocidad, segundos que se
# quitan al comienzo si se cuela la palabra anterior; opcional). Sirve si la última palabra empieza con
# un sonido cortante (k, p, t...), que deja un silencio pequeño antes.
# "key" sola sonaba casi como la letra K.
EN_FRASE = {
    "herd": ("Look at the herd.", 0.8),
    "weed": ("Pull it, weed.", 0.8),  # sola sonaba como "wade"
    "pig": ("Look at the pig.", 0.8),
    "key": ("Car key.", 0.8),
    "eat": ("I like to eat.", 0.8),
    "beet": ("Look at it, beet.", 0.8),
    "kettle": ("Look at it, kettle.", 0.8),
    "rake": ("Look at it, rake.", 0.8),
    "read": ("I like to read.", 0.8, 0.15),  # 0.15 s: quita el "to"
}


def salir(mensaje):
    sys.exit(f"No se pudo: {mensaje}")


def leer_palabras(nombre):
    """Las palabras de un tema o las frases de una lección, y su carpeta."""
    archivos = {p.parent.name: p for p in [*LECCIONES.glob("*/frases.json"), *TEMAS.glob("*/tema.json")]}
    if nombre not in archivos:
        salir(f'no existe "{nombre}". Disponibles: {", ".join(sorted(archivos))}.')
    archivo = archivos[nombre]
    try:
        palabras = json.loads(archivo.read_text(encoding="utf-8"))["words"]
        for p in palabras:
            if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", p["slug"]) or not p["en"].strip():
                salir(f'revisa "{p["slug"]}" en {archivo.name} (corre: npm run validar).')
    except (ValueError, KeyError, TypeError, AttributeError) as e:
        salir(f"{archivo.name} de {nombre} está mal escrito ({e}). Corre: npm run validar")
    return palabras, archivo.parent


def preparar_modelo():
    destino = CACHE / MODELO
    if destino.is_dir():
        return destino
    CACHE.mkdir(parents=True, exist_ok=True)
    print("Descargando el modelo de voz (unos 300 MB, solo esta vez)...", flush=True)
    # Todo se hace en una carpeta temporal: si se corta, no queda un modelo a medias.
    with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
        paquete = Path(tmp) / "modelo.tar.bz2"
        try:
            with urllib.request.urlopen(URL, timeout=60) as r, open(paquete, "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
            print("Descomprimiendo...", flush=True)
            with tarfile.open(paquete) as t:
                t.extractall(tmp, filter="data")
        except (OSError, EOFError, tarfile.TarError) as e:
            salir(f"falló la descarga del modelo ({e}). Revisa el internet y vuelve a intentar.")
        os.replace(Path(tmp) / MODELO, destino)
    return destino


def cargar_voz():
    if not shutil.which("ffmpeg"):
        salir("falta ffmpeg. Instálalo con: sudo apt install ffmpeg")
    try:
        import numpy  # noqa: F401
        import sherpa_onnx as so
    except ImportError:
        salir('faltan librerías. Instálalas con: pip install "sherpa-onnx<1.13" numpy')
    m = preparar_modelo()
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
        kokoro=so.OfflineTtsKokoroModelConfig(
            model=str(m / "model.onnx"), voices=str(m / "voices.bin"),
            tokens=str(m / "tokens.txt"), data_dir=str(m / "espeak-ng-data")),
        num_threads=os.cpu_count() or 2)))


def ultima_palabra(x, hz):
    """Corta en el último silencio corto que hay antes de la palabra final."""
    import numpy as np
    paso = hz // 200  # 5 ms
    nivel = np.array([np.sqrt(np.mean(x[i:i + paso] ** 2)) for i in range(0, len(x) - paso, paso)])
    nivel = nivel[:np.where(nivel > 0.02 * nivel.max())[0][-1]]
    callado, corte, inicio = nivel < 0.06 * nivel.max(), None, None
    for i, c in enumerate(callado):
        if c and inicio is None:
            inicio = i
        elif not c and inicio is not None:
            if inicio > 0 and i - inicio >= 4 and i < len(callado) - 20:
                corte = i
            inicio = None
    return None if corte is None else x[(corte - 2) * paso:]


def ffmpeg(args, datos=None):
    r = subprocess.run(["ffmpeg", "-y", "-hide_banner", *args], input=datos, capture_output=True)
    if r.returncode:
        salir("ffmpeg dio un error: " + r.stderr.decode(errors="replace").strip()[-300:])
    return r


def crear(voz, palabra, destino, normal=VELOCIDAD):
    import numpy as np
    slug = palabra["slug"]
    if slug in EN_FRASE:
        texto, velocidad, *quitar = EN_FRASE[slug]
    else:
        texto, velocidad = DECIR.get(slug, palabra["en"].strip()), OTRA_VELOCIDAD.get(slug, normal)
        texto = texto[0].upper() + texto[1:] + ("" if texto[-1] in ".?!" else ".")
    a = voz.generate(texto, sid=VOZ, speed=velocidad)
    x = np.array(a.samples, dtype="float32")
    if not x.size or not x.any():
        salir(f'la voz no produjo sonido para "{palabra["en"]}".')
    if slug in EN_FRASE:
        x = ultima_palabra(x, a.sample_rate)
        if x is None:
            salir(f'no se pudo separar "{palabra["en"]}" de la frase. Cambia la frase en EN_FRASE.')
        if quitar:
            x = x[int(quitar[0] * a.sample_rate):].copy()
            n = int(0.015 * a.sample_rate)
            x[:n] *= np.linspace(0, 1, n)

    # Quita el silencio de los extremos, mide el volumen y lo lleva al nivel de los demás.
    fuerte = np.where(np.abs(x) > 0.004 * np.abs(x).max())[0]
    x = x[fuerte[0]:fuerte[-1] + 1]
    entrada = ["-f", "f32le", "-ar", str(a.sample_rate), "-ac", "1", "-i", "-"]
    datos = x.tobytes()
    limite = f"alimiter=limit={PICO}dB:level=false:attack=1:release=50"
    ganancia = 0.0
    for _ in range(4):  # el limitador baja un poco el volumen: se corrige midiendo otra vez
        filtro = f"volume={ganancia:.2f}dB,aresample=44100,{limite}"
        medida = ffmpeg([*entrada, "-af", filtro + ",apad=pad_dur=3,ebur128", "-f", "null", "-"], datos)
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", medida.stderr.decode(errors="replace"))[-1])
        if abs(VOLUMEN - lufs) < 0.2:
            break
        ganancia += VOLUMEN - lufs
    destino.parent.mkdir(exist_ok=True)
    # Se escribe con otro nombre y se cambia al final, para no dejar un audio a medias.
    parcial = destino.with_suffix(".parcial")
    try:
        ffmpeg([*entrada, "-af", f"volume={ganancia:.2f}dB,aresample=44100,{limite},apad=pad_dur=0.2",
                "-ac", "1", "-b:a", "64k", "-f", "mp3", str(parcial)], datos)
        os.replace(parcial, destino)
    finally:
        parcial.unlink(missing_ok=True)


def main():
    if len(sys.argv) != 2 or sys.argv[1].startswith("-"):
        sys.exit("Uso: python3 herramientas/audio.py <tema o leccion>    (por ejemplo: casa)")
    tema = sys.argv[1]
    palabras, carpeta = leer_palabras(tema)
    faltan = [(p, carpeta / "audio" / f'{p["slug"]}.mp3') for p in palabras]
    faltan = [(p, d) for p, d in faltan if not d.exists()]
    if not faltan:
        print(f'"{tema}" ya tiene sus {len(palabras)} audios. No hay nada que crear.')
        return
    print(f'Faltan {len(faltan)} de {len(palabras)} audios en "{tema}".')
    voz = cargar_voz()
    for p, destino in faltan:
        crear(voz, p, destino, VELOCIDAD_FRASE if carpeta.parent == LECCIONES else VELOCIDAD)
        print(f'  listo: {p["en"]} -> {destino.relative_to(RAIZ)}', flush=True)
    print("Terminado. Escucha los audios nuevos y luego corre: npm run generar && npm run validar")


if __name__ == "__main__":
    main()
