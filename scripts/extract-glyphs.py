#!/usr/bin/env python3
"""Pack images/hieroglyphs/A.png through Z.png into js/glyphs.js."""
import base64
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'images' / 'hieroglyphs'
OUT = ROOT / 'js' / 'glyphs.js'
LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'


def paeth(left, up, upper_left):
    estimate = left + up - upper_left
    dl = abs(estimate - left)
    du = abs(estimate - up)
    dul = abs(estimate - upper_left)
    if dl <= du and dl <= dul:
        return left
    if du <= dul:
        return up
    return upper_left


def read_rgba(path):
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise SystemExit(path.name + ' is not a png')
    i = 8
    width = height = 0
    idat = b''
    while i < len(data):
        length = struct.unpack('>I', data[i:i + 4])[0]
        kind = data[i + 4:i + 8]
        chunk = data[i + 8:i + 8 + length]
        if kind == b'IHDR':
            width, height, bit, color, _comp, _filt, inter = struct.unpack('>IIBBBBB', chunk)
            if bit != 8 or color != 6 or inter != 0:
                raise SystemExit(path.name + ' must be 8-bit RGBA without interlacing')
        elif kind == b'IDAT':
            idat += chunk
        elif kind == b'IEND':
            break
        i += 12 + length
    raw = zlib.decompress(idat)
    stride = width * 4
    prev = bytearray(stride)
    pixels = bytearray()
    pos = 0
    for _y in range(height):
        filt = raw[pos]
        pos += 1
        line = bytearray(raw[pos:pos + stride])
        pos += stride
        for x in range(stride):
            left = line[x - 4] if x >= 4 else 0
            up = prev[x]
            upper_left = prev[x - 4] if x >= 4 else 0
            if filt == 1:
                line[x] = (line[x] + left) & 255
            elif filt == 2:
                line[x] = (line[x] + up) & 255
            elif filt == 3:
                line[x] = (line[x] + ((left + up) // 2)) & 255
            elif filt == 4:
                line[x] = (line[x] + paeth(left, up, upper_left)) & 255
            elif filt != 0:
                raise SystemExit(path.name + ' uses an unknown filter')
        prev = line
        pixels += line
    return width, height, pixels


def png_rgba(width, height, pixels):
    raw = b''
    stride = width * 4
    for y in range(height):
        raw += b'\x00' + bytes(pixels[y * stride:(y + 1) * stride])
    compressed = zlib.compress(raw, 9)

    def chunk(tag, payload):
        return struct.pack('>I', len(payload)) + tag + payload + struct.pack('>I', zlib.crc32(tag + payload) & 0xffffffff)

    header = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')


def trim(width, height, pixels):
    min_x, min_y, max_x, max_y = width, height, -1, -1
    for y in range(height):
        for x in range(width):
            if pixels[(y * width + x) * 4 + 3] <= 8:
                continue
            if x < min_x:
                min_x = x
            if y < min_y:
                min_y = y
            if x > max_x:
                max_x = x
            if y > max_y:
                max_y = y
    if max_x < min_x:
        raise SystemExit('empty glyph')
    pad = 2
    x0 = max(0, min_x - pad)
    y0 = max(0, min_y - pad)
    x1 = min(width, max_x + pad + 1)
    y1 = min(height, max_y + pad + 1)
    out_w, out_h = x1 - x0, y1 - y0
    trimmed = bytearray(out_w * out_h * 4)
    rgb = bytearray(out_w * out_h * 3)
    mask = bytearray(out_w * out_h)
    for y in range(out_h):
        for x in range(out_w):
            src = ((y0 + y) * width + (x0 + x)) * 4
            red, green, blue, alpha = pixels[src:src + 4]
            at = (y * out_w + x) * 4
            trimmed[at:at + 4] = bytes((red, green, blue, alpha))
            rgb[(y * out_w + x) * 3:(y * out_w + x) * 3 + 3] = bytes((red, green, blue))
            mask[y * out_w + x] = alpha
    return out_w, out_h, trimmed, rgb, mask


def glyph(letter):
    width, height, pixels = read_rgba(SRC / (letter + '.png'))
    out_w, out_h, trimmed, rgb, mask = trim(width, height, pixels)
    return {
        'w': out_w,
        'h': out_h,
        'png': base64.b64encode(png_rgba(out_w, out_h, trimmed)).decode('ascii'),
        'rgb': base64.b64encode(zlib.compress(bytes(rgb), 9)).decode('ascii'),
        'mask': base64.b64encode(zlib.compress(bytes(mask), 9)).decode('ascii')
    }


def main():
    parts = [
        '/* Pictures from images/hieroglyphs/A.png through Z.png. Regenerate with python3 scripts/extract-glyphs.py */',
        '(function (root, factory) {',
        '  var api = factory();',
        "  if (typeof module === 'object' && module.exports) module.exports = api;",
        '  root.CampGlyphs = api;',
        "}(typeof window !== 'undefined' ? window : global, function () {",
        '  return {'
    ]
    for index, letter in enumerate(LETTERS):
        item = glyph(letter)
        comma = ',' if index < 25 else ''
        parts.append(
            "    %s: { w: %d, h: %d, png: '%s', rgb: '%s', mask: '%s' }%s"
            % (letter, item['w'], item['h'], item['png'], item['rgb'], item['mask'], comma)
        )
    parts.append('  };')
    parts.append('}));')
    parts.append('')
    OUT.write_text('\n'.join(parts), encoding='utf-8')
    print('wrote', OUT.name, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
