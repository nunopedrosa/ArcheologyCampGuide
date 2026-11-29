/* Draw the trench-mark icon. No runtime dependency. */
var fs = require('fs');
var zlib = require('zlib');
var path = require('path');

function png(size, draw) {
  var raw = Buffer.alloc((size * 4 + 1) * size);
  function set(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    var i = y * (size * 4 + 1) + 1 + x * 4;
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
  }
  var y;
  for (y = 0; y < size; y++) raw[y * (size * 4 + 1)] = 0;
  draw(set, size);
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  function chunk(type, data) {
    var len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    var body = Buffer.concat([Buffer.from(type), data]);
    var crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body), 0);
    return Buffer.concat([len, body, crc]);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function icon(size) {
  return png(size, function (set, s) {
    var y;
    var x;
    for (y = 0; y < s; y++) {
      for (x = 0; x < s; x++) set(x, y, 26, 74, 120, 255);
    }
    var cx = s / 2;
    var base = s * 0.78;
    var apex = s * 0.28;
    var half = s * 0.30;
    for (y = Math.floor(apex); y <= base; y++) {
      var t = (y - apex) / (base - apex);
      var left = Math.floor(cx - half * t);
      var right = Math.ceil(cx + half * t);
      for (x = left; x <= right; x++) set(x, y, 141, 59, 36, 255);
    }
    var doorW = Math.max(2, Math.floor(s * 0.06));
    var doorH = Math.floor(s * 0.12);
    for (y = Math.floor(base - doorH); y <= base; y++) {
      for (x = Math.floor(cx - doorW); x <= Math.floor(cx + doorW); x++) set(x, y, 36, 24, 15, 255);
    }
    var sunX = Math.floor(s * 0.72);
    var sunY = Math.floor(s * 0.30);
    var sunR = s * 0.07;
    for (y = sunY - sunR; y <= sunY + sunR; y++) {
      for (x = sunX - sunR; x <= sunX + sunR; x++) {
        if ((x - sunX) * (x - sunX) + (y - sunY) * (y - sunY) <= sunR * sunR) set(x, y, 226, 184, 74, 255);
      }
    }
    var mx = Math.floor(s * 0.22);
    var my = Math.floor(s * 0.24);
    var arm = Math.floor(s * 0.045);
    var thick = Math.max(1, Math.floor(s * 0.012));
    for (x = mx - arm; x <= mx + arm; x++) {
      for (y = my - thick; y <= my + thick; y++) set(x, y, 244, 231, 200, 255);
    }
    for (y = my - arm; y <= my + arm; y++) {
      for (x = mx - thick; x <= mx + thick; x++) set(x, y, 244, 231, 200, 255);
    }
  });
}

var dir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'icon-192.png'), icon(192));
fs.writeFileSync(path.join(dir, 'icon-512.png'), icon(512));
fs.writeFileSync(path.join(dir, 'icon-180.png'), icon(180));
console.log('icons ok');
