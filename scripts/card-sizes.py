"""Verifica las copias existentes y actualiza solo el índice de tamaños de las tarjetas."""
import argparse
import json
from pathlib import Path
import subprocess
from PIL import Image, ImageChops, ImageStat

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
marker = '// Imágenes de tarjetas, generadas por scripts/card-sizes.py'
source = dist / 'collections.js'
catalog = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e',
     "import {works} from './dist/content.js'; console.log(JSON.stringify(works.map(w=>[w.reference.toLowerCase(),w.thumb])))"],
    cwd=root, encoding='utf8'))
records = {}
for ref, name in catalog:
    full = dist / 'assets' / (name + '.webp')
    with Image.open(full) as image:
        width, height = image.size
        sample = image.convert('RGBA').resize((64, 64))
    options = []
    for subdir in ['archivo', 'movil/foto']:
        candidate = dist / 'entradas/ligera' / subdir / (ref + '.webp')
        size = 0
        if candidate.exists() and candidate.stat().st_size < full.stat().st_size:
            with Image.open(candidate) as small:
                if small.width < width and abs(small.width * height / (small.height * width) - 1) < .005:
                    diff = ImageChops.difference(sample, small.convert('RGBA').resize((64, 64)))
                    if max(ImageStat.Stat(diff).mean) < 2 and max(ImageStat.Stat(diff).rms) < 4:
                        size = small.width
        options.append(size)
    if any(options):
        records[name] = [ref, width, height, *options]
before = source.read_text(encoding='utf8')
after = before.split(marker)[0].rstrip() + '\n\n' + marker + '\nexport const cardSizes = {\n'
for key, data in sorted(records.items()):
    after += f'  {json.dumps(key)}: {json.dumps(data)},\n'
after += '};\n'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true')
if parser.parse_args().check:
    if before != after:
        raise SystemExit('Índice de tamaños desactualizado')
else:
    source.write_text(after, encoding='utf8', newline='\n')
print(f'{len(records)} de {len(catalog)} portadas con versiones del mismo encuadre. {sum(bool(v[-1]) for v in records.values())} de tamaño intermedio.')
