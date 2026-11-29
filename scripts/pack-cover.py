#!/usr/bin/env python3
"""Pack images/cover.jpg into js/cover.js as a baseline JPEG."""
import base64
import struct
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'images' / 'cover.jpg'
JS = ROOT / 'js' / 'cover.js'


def baseline_jpeg(path):
    data = path.read_bytes()
    if b'\xff\xc2' not in data[:80]:
        return data
    image = Image.open(path).convert('RGB')
    out = BytesIO()
    image.save(out, 'JPEG', quality=82, optimize=True, progressive=False)
    packed = out.getvalue()
    path.write_bytes(packed)
    return packed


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
                raise SystemExit('cover jpeg must be baseline')
            return width, height
        if marker in (0xD8, 0xD9, 0x01) or 0xD0 <= marker <= 0xD7:
            i += 2
            continue
        seglen = struct.unpack('>H', data[i + 2:i + 4])[0]
        i += 2 + seglen
    raise SystemExit('cover jpeg has no size')


def main():
    data = baseline_jpeg(SRC)
    width, height = size_of(data)
    bits = base64.b64encode(data).decode('ascii')
    JS.write_text(
        "\n".join([
            '/* Cover picture. Regenerate with python3 scripts/pack-cover.py */',
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.CampCover = api;',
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
