"""Crea contenido/temas/<tema>/portada.jpg, la foto pequeña de la portada.
Uso: python3 herramientas/portadas.py [tema ...]   (sin temas: todos). Necesita Pillow.
Úsalo al crear un tema, al cambiar su "portada" o al cambiar esa foto.
Guarda dentro de la imagen la huella de la foto original, para que validar note si quedó vieja."""
import hashlib, io, json, sys
from pathlib import Path
from PIL import Image

TEMAS = Path(__file__).resolve().parent.parent / 'contenido' / 'temas'
for nombre in sys.argv[1:] or sorted(p.name for p in TEMAS.iterdir() if p.is_dir()):
    carpeta = TEMAS / nombre
    slug = json.loads((carpeta / 'tema.json').read_text(encoding='utf-8'))['portada']
    datos = (carpeta / 'img' / f'{slug}.webp').read_bytes()
    foto = Image.open(io.BytesIO(datos)).convert('RGB').resize((280, 280), Image.LANCZOS)
    salida = carpeta / 'portada.jpg'
    foto.save(salida, quality=68, optimize=True, progressive=True,
              comment=b'origen:' + hashlib.sha256(datos).hexdigest().encode())
    print(f'{salida.relative_to(TEMAS.parent.parent)}: {salida.stat().st_size // 1024} KB')
