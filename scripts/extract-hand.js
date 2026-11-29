/* Dev-only: turn Patrick Hand into a Latin-1 outline subset for screen SVG and PDF. */
var fs = require('fs');
var path = require('path');

var buf = fs.readFileSync(path.join(__dirname, '..', 'fonts', 'PatrickHand-Regular.ttf'));

function u16(o) { return buf.readUInt16BE(o); }
function i16(o) { return buf.readInt16BE(o); }
function u32(o) { return buf.readUInt32BE(o); }
function i8(o) { return buf.readInt8(o); }
function u8(o) { return buf.readUInt8(o); }

var numTables = u16(4);
var tables = {};
for (var i = 0; i < numTables; i++) {
  var off = 12 + i * 16;
  var tag = buf.toString('latin1', off, off + 4);
  tables[tag] = { offset: u32(off + 8), length: u32(off + 12) };
}

var head = tables.head.offset;
var unitsPerEm = u16(head + 18);
var locaShort = i16(head + 50) === 0;
var hhea = tables.hhea.offset;
var ascent = i16(hhea + 4);
var descent = i16(hhea + 6);
var numHMetrics = u16(hhea + 34);
var numGlyphs = u16(tables.maxp.offset + 4);

function glyphOffset(index) {
  var loca = tables.loca.offset;
  if (locaShort) return tables.glyf.offset + u16(loca + index * 2) * 2;
  return tables.glyf.offset + u32(loca + index * 4);
}

function advanceOf(index) {
  var hmtx = tables.hmtx.offset;
  if (index < numHMetrics) return u16(hmtx + index * 4);
  return u16(hmtx + (numHMetrics - 1) * 4);
}

function cmapFormat4() {
  var c = tables.cmap.offset;
  var n = u16(c + 2);
  var chosen = null;
  for (var i = 0; i < n; i++) {
    var plat = u16(c + 4 + i * 8);
    var enc = u16(c + 6 + i * 8);
    var rel = u32(c + 8 + i * 8);
    if ((plat === 3 && enc === 1) || plat === 0) chosen = c + rel;
  }
  if (chosen == null || u16(chosen) !== 4) throw new Error('no cmap format 4');
  var segCount = u16(chosen + 6) / 2;
  var endCount = chosen + 14;
  var startCount = endCount + segCount * 2 + 2;
  var idDelta = startCount + segCount * 2;
  var idRangeOffset = idDelta + segCount * 2;
  var glyphIdArray = idRangeOffset + segCount * 2;
  return function (code) {
    for (var s = 0; s < segCount; s++) {
      var end = u16(endCount + s * 2);
      var start = u16(startCount + s * 2);
      if (code < start || code > end) continue;
      var range = u16(idRangeOffset + s * 2);
      var delta = i16(idDelta + s * 2);
      if (range === 0) return (code + delta) & 0xffff;
      var g = u16(glyphIdArray + (range / 2 + (code - start) + s) * 2 - segCount * 2);
      if (g === 0) return 0;
      return (g + delta) & 0xffff;
    }
    return 0;
  };
}

var glyphId = cmapFormat4();

function parseSimple(offset, numberOfContours) {
  var p = offset + 10;
  var endPts = [];
  for (var i = 0; i < numberOfContours; i++) {
    endPts.push(u16(p));
    p += 2;
  }
  var instr = u16(p);
  p += 2 + instr;
  var nPoints = endPts[endPts.length - 1] + 1;
  var flags = [];
  while (flags.length < nPoints) {
    var f = u8(p);
    p += 1;
    flags.push(f);
    if (f & 8) {
      var rep = u8(p);
      p += 1;
      for (var r = 0; r < rep; r++) flags.push(f);
    }
  }
  var xs = [];
  var x = 0;
  for (i = 0; i < nPoints; i++) {
    f = flags[i];
    if (f & 2) {
      var dx = u8(p);
      p += 1;
      x += (f & 16) ? dx : -dx;
    } else if (!(f & 16)) {
      x += i16(p);
      p += 2;
    }
    xs.push(x);
  }
  var ys = [];
  var y = 0;
  for (i = 0; i < nPoints; i++) {
    f = flags[i];
    if (f & 4) {
      var dy = u8(p);
      p += 1;
      y += (f & 32) ? dy : -dy;
    } else if (!(f & 32)) {
      y += i16(p);
      p += 2;
    }
    ys.push(y);
  }
  var points = [];
  for (i = 0; i < nPoints; i++) {
    points.push({ x: xs[i], y: ys[i], on: (flags[i] & 1) !== 0 });
  }
  return contourPath(points, endPts);
}

function parseGlyph(index, depth) {
  if (depth > 8) return '';
  var start = glyphOffset(index);
  var end = glyphOffset(index + 1);
  if (end <= start) return '';
  var contours = i16(start);
  if (contours >= 0) return parseSimple(start, contours);
  var p = start + 10;
  var parts = [];
  var more = true;
  while (more) {
    var flags = u16(p);
    p += 2;
    var component = u16(p);
    p += 2;
    var arg1;
    var arg2;
    if (flags & 1) {
      arg1 = i16(p); p += 2;
      arg2 = i16(p); p += 2;
    } else {
      arg1 = i8(p); p += 1;
      arg2 = i8(p); p += 1;
    }
    var a = 1, b = 0, c = 0, d = 1, e = 0, f = 0;
    if (flags & 8) {
      a = d = i16(p) / 16384; p += 2;
    } else if (flags & 64) {
      a = i16(p) / 16384; p += 2;
      d = i16(p) / 16384; p += 2;
    } else if (flags & 128) {
      a = i16(p) / 16384; p += 2;
      b = i16(p) / 16384; p += 2;
      c = i16(p) / 16384; p += 2;
      d = i16(p) / 16384; p += 2;
    }
    if (flags & 2) {
      e = arg1;
      f = arg2;
    }
    var sub = parseGlyph(component, depth + 1);
    parts.push(transformPath(sub, a, b, c, d, e, f));
    more = (flags & 32) !== 0;
  }
  return parts.join('');
}

function transformPath(d, a, b, c, e, f, g) {
  if (!d) return '';
  return d.replace(/[MLQZ]|-?\d+(?:\.\d+)?/g, function (tok) {
    return tok;
  }).split(/(?=[MLQZ])/).map(function (cmd) {
    if (!cmd || cmd === 'Z') return cmd;
    var op = cmd[0];
    var nums = cmd.slice(1).trim().split(/[\s,]+/).map(Number);
    var out = [];
    for (var i = 0; i < nums.length; i += 2) {
      var x = nums[i];
      var y = nums[i + 1];
      out.push(round(a * x + c * y + f), round(b * x + e * y + g));
    }
    return op + out.join(' ');
  }).join('');
}

function contourPath(points, endPts) {
  var d = '';
  var start = 0;
  for (var c = 0; c < endPts.length; c++) {
    var contour = points.slice(start, endPts[c] + 1);
    start = endPts[c] + 1;
    if (!contour.length) continue;
    if (!contour[0].on) {
      if (contour[contour.length - 1].on) contour.unshift(contour.pop());
      else {
        var last = contour[contour.length - 1];
        contour.unshift({
          x: (contour[0].x + last.x) / 2,
          y: (contour[0].y + last.y) / 2,
          on: true
        });
      }
    }
    d += 'M' + round(contour[0].x) + ' ' + round(contour[0].y);
    var i = 1;
    while (i < contour.length) {
      var curr = contour[i];
      var next = contour[i + 1];
      if (curr.on) {
        d += 'L' + round(curr.x) + ' ' + round(curr.y);
        i += 1;
      } else if (next && next.on) {
        d += 'Q' + round(curr.x) + ' ' + round(curr.y) + ' ' + round(next.x) + ' ' + round(next.y);
        i += 2;
      } else if (next) {
        d += 'Q' + round(curr.x) + ' ' + round(curr.y) + ' ' + round((curr.x + next.x) / 2) + ' ' + round((curr.y + next.y) / 2);
        i += 1;
      } else {
        d += 'Q' + round(curr.x) + ' ' + round(curr.y) + ' ' + round(contour[0].x) + ' ' + round(contour[0].y);
        i += 1;
      }
    }
    d += 'Z';
  }
  return d;
}

function round(n) {
  return Math.round(n * 10) / 10;
}

var glyphs = {};
for (var code = 32; code < 256; code++) {
  if (code >= 127 && code < 160) continue;
  var id = glyphId(code);
  var ch = String.fromCharCode(code);
  glyphs[ch] = { w: advanceOf(id), d: id ? parseGlyph(id, 0) : '' };
}

var body = '/* Patrick Hand Latin-1 outlines. Generated by scripts/extract-hand.js. SIL OFL. */\n';
body += '(function (root, factory) {\n';
body += '  var api = factory();\n';
body += "  if (typeof module === 'object' && module.exports) module.exports = api;\n";
body += '  root.CampHand = api;\n';
body += "}(typeof window !== 'undefined' ? window : global, function () {\n";
body += '  return ' + JSON.stringify({
  unitsPerEm: unitsPerEm,
  ascent: ascent,
  descent: descent,
  glyphs: glyphs
}) + ';\n}));\n';

fs.writeFileSync(path.join(__dirname, '..', 'js', 'hand.js'), body);
var sample = glyphs.A;
console.log('units', unitsPerEm, 'ascent', ascent, 'A width', sample && sample.w, 'A path', sample && sample.d.slice(0, 80));
console.log('ccedil', glyphs['ç'] && glyphs['ç'].d.length, 'atilde', glyphs['ã'] && glyphs['ã'].d.length);
console.log('bytes', body.length);
