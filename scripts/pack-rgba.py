#!/usr/bin/env python3
"""Pack a transparent PNG into an rgb+mask JS module. The PNG is left as it is."""
import base64
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def pack(png_name, js_name, global_name, comment, long_side, extra):
    image = Image.open(ROOT / png_name).convert('RGBA')
    if long_side and max(image.size) > long_side:
        scale = long_side / float(max(image.size))
        image = image.resize(
            (max(1, int(round(image.width * scale))), max(1, int(round(image.height * scale)))),
            Image.Resampling.LANCZOS
        )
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
    fields = ["w: %d" % width, "h: %d" % height, "rgb: '%s'" % rgb_b64, "mask: '%s'" % mask_b64]
    if extra:
        fields.append(extra)
    js_path = ROOT / 'js' / js_name
    js_path.write_text(
        '\n'.join([
            '/* %s Regenerate with python3 scripts/pack-rgba.py */' % comment,
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.%s = api;' % global_name,
            "}(typeof window !== 'undefined' ? window : global, function () {",
            '  return { %s };' % ', '.join(fields),
            '}));',
            ''
        ]),
        encoding='utf-8'
    )
    print(js_name, width, height, js_path.stat().st_size)


def main():
    pack(
        'images/mayan_numerals.png',
        'mayan.js',
        'CampMayan',
        'Mayan numerals chart, 0 to 19.',
        0,
        ''
    )
    # The board is the blank writing area, as fractions of the sign picture.
    board = 'board: { x: 0.39, y: 0.07, w: 0.54, h: 0.26 }'
    pack(
        'images/Belzoni_sign.png',
        'sign.js',
        'CampSign',
        'Cleared sign held by the bird.',
        720,
        board
    )


if __name__ == '__main__':
    main()
