#!/usr/bin/env python3
"""Pack images/LauraExploradora2D.png into images/laura.png and js/laura.js."""
import base64
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'images' / 'LauraExploradora2D.png'
PNG = ROOT / 'images' / 'laura.png'
JS = ROOT / 'js' / 'laura.js'
LONG = 640


def main():
    image = Image.open(SRC).convert('RGBA')
    mask = image.getchannel('A')
    box = mask.point(lambda pixel: 255 if pixel > 8 else 0).getbbox()
    if not box:
        raise SystemExit('Laura has no pixels')
    pad = 8
    crop = (
        max(0, box[0] - pad),
        max(0, box[1] - pad),
        min(image.width, box[2] + pad),
        min(image.height, box[3] + pad)
    )
    image = image.crop(crop)
    scale = LONG / float(max(image.size))
    if scale < 1:
        image = image.resize(
            (max(1, int(round(image.width * scale))), max(1, int(round(image.height * scale)))),
            Image.Resampling.LANCZOS
        )
    image.save(PNG, 'PNG', optimize=True)
    raw = image.tobytes()
    width, height = image.size
    rgb = bytearray(width * height * 3)
    alpha = bytearray(width * height)
    for index in range(width * height):
        src = index * 4
        rgb[index * 3:index * 3 + 3] = raw[src:src + 3]
        alpha[index] = raw[src + 3]
    rgb_b64 = base64.b64encode(zlib.compress(bytes(rgb), 9)).decode('ascii')
    mask_b64 = base64.b64encode(zlib.compress(bytes(alpha), 9)).decode('ascii')
    JS.write_text(
        '\n'.join([
            '/* Corner portrait. Regenerate with python3 scripts/pack-laura.py */',
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.CampLaura = api;',
            "}(typeof window !== 'undefined' ? window : global, function () {",
            "  return { w: %d, h: %d, rgb: '%s', mask: '%s' };" % (width, height, rgb_b64, mask_b64),
            '}));',
            ''
        ]),
        encoding='utf-8'
    )
    print('wrote', PNG.name, JS.name, width, height, JS.stat().st_size)


if __name__ == '__main__':
    main()
