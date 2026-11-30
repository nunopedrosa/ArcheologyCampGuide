#!/usr/bin/env python3
"""Pack images/cover.png into js/cover.js. The PNG is left as it is."""
import base64
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'images' / 'cover.png'
JS = ROOT / 'js' / 'cover.js'


def main():
    image = Image.open(SRC).convert('RGBA')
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
            '/* Cover picture. Regenerate with python3 scripts/pack-cover.py */',
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.CampCover = api;',
            "}(typeof window !== 'undefined' ? window : global, function () {",
            "  return { w: %d, h: %d, rgb: '%s', mask: '%s' };" % (width, height, rgb_b64, mask_b64),
            '}));',
            ''
        ]),
        encoding='utf-8'
    )
    print('wrote', JS.name, width, height, JS.stat().st_size)


if __name__ == '__main__':
    main()
