#!/usr/bin/env python3
"""Pack images/RomanNumerals.png into js/roman.js as a baseline JPEG on white."""
import base64
import struct
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'images' / 'RomanNumerals.png'
JS = ROOT / 'js' / 'roman.js'


def baseline_jpeg(image):
    out = BytesIO()
    image.save(out, 'JPEG', quality=82, optimize=True, progressive=False)
    return out.getvalue()


def size_of(data):
    i = 2
    while i < len(data) - 8:
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            height, width = struct.unpack('>HH', data[i + 5:i + 9])
            if marker != 0xC0:
                raise SystemExit('roman jpeg must be baseline')
            return width, height
        if marker in (0xD8, 0xD9, 0x01) or 0xD0 <= marker <= 0xD7:
            i += 2
            continue
        seglen = struct.unpack('>H', data[i + 2:i + 4])[0]
        i += 2 + seglen
    raise SystemExit('roman jpeg has no size')


def main():
    image = Image.open(SRC).convert('RGBA')
    flat = Image.new('RGB', image.size, (255, 255, 255))
    flat.paste(image, mask=image.getchannel('A'))
    data = baseline_jpeg(flat)
    width, height = size_of(data)
    bits = base64.b64encode(data).decode('ascii')
    JS.write_text(
        "\n".join([
            '/* Roman numerals chart. Regenerate with python3 scripts/pack-roman.py */',
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.CampRoman = api;',
            "}(typeof window !== 'undefined' ? window : global, function () {",
            "  return { w: %d, h: %d, jpg: '%s' };" % (width, height, bits),
            '}));',
            ''
        ]),
        encoding='utf-8'
    )
    print('wrote', JS.name, width, height, JS.stat().st_size)


if __name__ == '__main__':
    main()
