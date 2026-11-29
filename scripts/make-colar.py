#!/usr/bin/env python3
"""Pack colouring drawings into black ink on white, for the page and the PDF.

images/necklace.png and images/court-of-lions.png may be light strokes on a clear ground.
Those strokes become black. A drawing that is already black on white is packed
as it is. Regenerate with: python3 scripts/make-colar.py
"""
import base64
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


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
        raise SystemExit('not a png: ' + path.name)
    i = 8
    width = height = color = 0
    idat = b''
    while i < len(data):
        length = struct.unpack('>I', data[i:i + 4])[0]
        kind = data[i + 4:i + 8]
        chunk = data[i + 8:i + 8 + length]
        if kind == b'IHDR':
            width, height, bit, color, _comp, _filt, inter = struct.unpack('>IIBBBBB', chunk)
            if bit != 8 or color not in (0, 2, 4, 6) or inter != 0:
                raise SystemExit('unexpected png: ' + path.name)
        elif kind == b'IDAT':
            idat += chunk
        elif kind == b'IEND':
            break
        i += 12 + length
    channels = {0: 1, 2: 3, 4: 2, 6: 4}[color]
    raw = zlib.decompress(idat)
    stride = width * channels
    prev = bytearray(stride)
    pixels = bytearray()
    pos = 0
    for _y in range(height):
        filt = raw[pos]
        pos += 1
        line = bytearray(raw[pos:pos + stride])
        pos += stride
        for x in range(stride):
            left = line[x - channels] if x >= channels else 0
            up = prev[x]
            upper_left = prev[x - channels] if x >= channels else 0
            if filt == 1:
                line[x] = (line[x] + left) & 255
            elif filt == 2:
                line[x] = (line[x] + up) & 255
            elif filt == 3:
                line[x] = (line[x] + ((left + up) // 2)) & 255
            elif filt == 4:
                line[x] = (line[x] + paeth(left, up, upper_left)) & 255
            elif filt != 0:
                raise SystemExit('unknown filter')
        prev = line
        pixels += line
    rgba = bytearray(width * height * 4)
    for i in range(width * height):
        src = i * channels
        if channels == 1:
            rgba[i * 4:i * 4 + 3] = pixels[src:src + 1] * 3
            rgba[i * 4 + 3] = 255
        elif channels == 2:
            rgba[i * 4:i * 4 + 3] = pixels[src:src + 1] * 3
            rgba[i * 4 + 3] = pixels[src + 1]
        elif channels == 3:
            rgba[i * 4:i * 4 + 3] = pixels[src:src + 3]
            rgba[i * 4 + 3] = 255
        else:
            rgba[i * 4:i * 4 + 4] = pixels[src:src + 4]
    return width, height, rgba


def luminance(rgba, index):
    red = rgba[index]
    green = rgba[index + 1]
    blue = rgba[index + 2]
    return (red * 30 + green * 59 + blue * 11) // 100


def light_strokes(width, height, rgba):
    transparent = opaque = 0
    total = width * height
    for i in range(total):
        if rgba[i * 4 + 3] < 16:
            transparent += 1
        else:
            opaque += 1
    return transparent > total * 0.4 and opaque > 0


def ink_mask(width, height, rgba, strokes):
    ink = bytearray(width * height)
    for i in range(width * height):
        alpha = rgba[i * 4 + 3]
        lum = luminance(rgba, i * 4)
        if strokes:
            # Keep stroke cores. Gray anti-alias is not ink, or 1-bit PDF lines fatten.
            light = alpha > 160 and lum > 140
            dark = alpha > 128 and lum < 80
            on = light or dark
        else:
            on = alpha > 128 and lum < 128
        if on:
            ink[i] = 1
    return ink


def crop(width, height, ink, pad):
    min_x, min_y, max_x, max_y = width, height, -1, -1
    for y in range(height):
        row = y * width
        for x in range(width):
            if not ink[row + x]:
                continue
            if x < min_x:
                min_x = x
            if y < min_y:
                min_y = y
            if x > max_x:
                max_x = x
            if y > max_y:
                max_y = y
    if max_x < 0:
        raise SystemExit('no ink')
    min_x = max(0, min_x - pad)
    min_y = max(0, min_y - pad)
    max_x = min(width - 1, max_x + pad)
    max_y = min(height - 1, max_y + pad)
    cropped_w = max_x - min_x + 1
    cropped_h = max_y - min_y + 1
    cropped = bytearray(cropped_w * cropped_h)
    for y in range(cropped_h):
        src = (min_y + y) * width + min_x
        dst = y * cropped_w
        cropped[dst:dst + cropped_w] = ink[src:src + cropped_w]
    return cropped_w, cropped_h, cropped


def png_gray(width, height, gray):
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        raw += gray[y * width:(y + 1) * width]
    compressed = zlib.compress(bytes(raw), 9)

    def chunk(tag, payload):
        return struct.pack('>I', len(payload)) + tag + payload + struct.pack('>I', zlib.crc32(tag + payload) & 0xffffffff)

    header = struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')


def pack_bits(width, height, ink):
    stride = (width + 7) // 8
    raw = bytearray(height * stride)
    for y in range(height):
        for x in range(width):
            if not ink[y * width + x]:
                raw[y * stride + (x // 8)] |= 1 << (7 - (x % 8))
    return zlib.compress(bytes(raw), 9)


def write_module(path, global_name, comment, width, height, bits):
    path.write_text(
        "\n".join([
            '/* ' + comment + ' Regenerate with python3 scripts/make-colar.py */',
            '(function (root, factory) {',
            '  var api = factory();',
            "  if (typeof module === 'object' && module.exports) module.exports = api;",
            '  root.' + global_name + ' = api;',
            "}(typeof window !== 'undefined' ? window : global, function () {",
            '  return { w: %d, h: %d, bits: \'%s\' };' % (width, height, bits),
            '}));',
            ''
        ]),
        encoding='utf-8'
    )


def pack_one(png_name, js_name, global_name, comment):
    png_path = ROOT / png_name
    width, height, rgba = read_rgba(png_path)
    strokes = light_strokes(width, height, rgba)
    ink = ink_mask(width, height, rgba, strokes)
    width, height, ink = crop(width, height, ink, 16)
    gray = bytearray(0 if bit else 255 for bit in ink)
    png_path.write_bytes(png_gray(width, height, gray))
    bits = base64.b64encode(pack_bits(width, height, ink)).decode('ascii')
    js_path = ROOT / 'js' / js_name
    write_module(js_path, global_name, comment, width, height, bits)
    print(png_name, width, height, 'strokes' if strokes else 'ink', png_path.stat().st_size, js_path.stat().st_size)


def main():
    pack_one(
        'images/necklace.png',
        'colar.js',
        'CampColar',
        'Colouring lines for the necklace.'
    )
    pack_one(
        'images/court-of-lions.png',
        'lions.js',
        'CampLions',
        'Colouring lines for the Court of the Lions.'
    )
    pack_one(
        'images/Baal_direito.png',
        'baal.js',
        'CampBaal',
        'Colouring lines for the Baal figure.'
    )
    pack_one(
        'images/court_of_lions_detail.png',
        'lions-detail.js',
        'CampFountain',
        'Colouring lines for the fountain lions.'
    )


if __name__ == '__main__':
    main()
