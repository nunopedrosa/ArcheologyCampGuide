/* Local PDF. A4 media box, vectors for codes and Patrick Hand prose. */
(function (root, factory) {
  var Impose = root.CampImpose || require('./impose');
  var Hand = root.CampHand || require('./hand');
  var Glyphs = root.CampGlyphs || require('./glyphs');
  var Chart = root.CampChart || require('./chart');
  var Colar = root.CampColar || require('./colar');
  var Lions = root.CampLions || require('./lions');
  var Baal = root.CampBaal || require('./baal');
  var Fountain = root.CampFountain || require('./lions-detail');
  var Roman = root.CampRoman || require('./roman');
  var Cover = root.CampCover || require('./cover');
  var Laura = root.CampLaura || require('./laura');
  var Mayan = root.CampMayan || require('./mayan');
  var Sign = root.CampSign || require('./sign');
  var api = factory(Impose, Hand, Glyphs, Chart, Colar, Lions, Baal, Fountain, Roman, Cover, Laura, Mayan, Sign);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampPdf = api;
}(typeof window !== 'undefined' ? window : global, function (Impose, Hand, Glyphs, Chart, Colar, Lions, Baal, Fountain, Roman, Cover, Laura, Mayan, Sign) {
  var MMPT = 72 / 25.4;

  var WINANSI = {
    '\u2014': '\u0097',
    '\u2013': '\u0096',
    '\u2018': '\u0091',
    '\u2019': '\u0092',
    '\u201c': '\u0093',
    '\u201d': '\u0094',
    '\u2022': '\u0095',
    '\u00a0': ' '
  };

  function blankA6(fill, corner) {
    var items = [{ op: 'rect', x: 0, y: 0, w: Impose.A6W, h: Impose.A6H, fill: fill || '#ffffff', stroke: '#24180f', sw: 0.3 }];
    if (corner) items.push(corner);
    return { w: Impose.A6W, h: Impose.A6H, items: items };
  }

  function shift(item, ox, oy) {
    var copy = {};
    var key;
    for (key in item) if (Object.prototype.hasOwnProperty.call(item, key)) copy[key] = item[key];
    if (typeof copy.x === 'number') copy.x += ox;
    if (typeof copy.y === 'number') copy.y += oy;
    if (typeof copy.cx === 'number') copy.cx += ox;
    if (typeof copy.cy === 'number') copy.cy += oy;
    return copy;
  }

  function impose(pageScenes) {
    var count = pageScenes.length;
    var paper = pageScenes[0] && pageScenes[0].paper ? pageScenes[0].paper : '#ffffff';
    var corner = null;
    pageScenes.forEach(function (scene) {
      if (scene.cornerItem) corner = scene.cornerItem;
    });
    var sides = Impose.sheets(count);
    return sides.map(function (side) {
      var sheet = {
        w: Impose.A4W,
        h: Impose.A4H,
        items: [{ op: 'rect', x: 0, y: 0, w: Impose.A4W, h: Impose.A4H, fill: '#ffffff' }]
      };
      sheet.items.push({ op: 'rect', x: 12, y: Impose.A6H + 0.35, w: Impose.A4W - 24, h: 0.18, fill: '#c4b089' });
      side.cells.forEach(function (num, index) {
        var origin = Impose.cellOrigin(index);
        var src = num >= 1 && num <= count ? pageScenes[num - 1] : blankA6(paper, corner);
        src.items.forEach(function (item) {
          sheet.items.push(shift(item, origin.x, origin.y));
        });
      });
      return sheet;
    });
  }

  function rgb(hex) {
    if (!hex || hex === 'none') return null;
    var h = String(hex).replace('#', '');
    if (h.length !== 6) return [0, 0, 0];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }

  function n(value) {
    return (Math.round(value * 1000) / 1000).toString();
  }

  function escapeText(str) {
    var out = '';
    var i;
    for (i = 0; i < String(str).length; i++) {
      var ch = String(str).charAt(i);
      var mapped = Object.prototype.hasOwnProperty.call(WINANSI, ch) ? WINANSI[ch] : ch;
      var j;
      for (j = 0; j < mapped.length; j++) {
        var c = mapped.charAt(j);
        var code = c.charCodeAt(0);
        if (code > 255) c = '?';
        if (c === '(' || c === ')' || c === '\\') out += '\\' + c;
        else out += c;
      }
    }
    return out;
  }

  function tokenize(d) {
    return String(d || '').match(/[MLQZHV]|-?\d*\.?\d+/gi) || [];
  }

  function writePath(item, out, scaleX, scaleY) {
    var toks = tokenize(item.d);
    var i = 0;
    var cmd = '';
    var cx = 0;
    var cy = 0;
    var sx = 0;
    var sy = 0;
    var started = false;
    function X(v) { return (item.x || 0) + v * scaleX; }
    function Y(v) { return (item.y || 0) + v * scaleY; }
    while (i < toks.length) {
      var tok = toks[i];
      if (/[MLQZ]/i.test(tok)) {
        cmd = tok;
        i += 1;
        if (cmd === 'Z' || cmd === 'z') {
          out.push('h');
          started = false;
        }
        continue;
      }
      if (cmd === 'M' || cmd === 'm') {
        var mx = parseFloat(tok);
        var my = parseFloat(toks[i + 1]);
        i += 2;
        if (cmd === 'm') { mx += cx; my += cy; }
        cx = mx; cy = my; sx = mx; sy = my;
        out.push(n(X(mx)) + ' ' + n(Y(my)) + ' m');
        started = true;
        cmd = cmd === 'm' ? 'l' : 'L';
        continue;
      }
      if (cmd === 'L' || cmd === 'l') {
        var lx = parseFloat(tok);
        var ly = parseFloat(toks[i + 1]);
        i += 2;
        if (cmd === 'l') { lx += cx; ly += cy; }
        cx = lx; cy = ly;
        out.push(n(X(lx)) + ' ' + n(Y(ly)) + ' l');
        continue;
      }
      if (cmd === 'H' || cmd === 'h') {
        var hx = parseFloat(tok);
        i += 1;
        if (cmd === 'h') hx += cx;
        cx = hx;
        out.push(n(X(cx)) + ' ' + n(Y(cy)) + ' l');
        continue;
      }
      if (cmd === 'V' || cmd === 'v') {
        var vy = parseFloat(tok);
        i += 1;
        if (cmd === 'v') vy += cy;
        cy = vy;
        out.push(n(X(cx)) + ' ' + n(Y(cy)) + ' l');
        continue;
      }
      if (cmd === 'Q' || cmd === 'q') {
        var qcx = parseFloat(tok);
        var qcy = parseFloat(toks[i + 1]);
        var qx = parseFloat(toks[i + 2]);
        var qy = parseFloat(toks[i + 3]);
        i += 4;
        if (cmd === 'q') { qcx += cx; qcy += cy; qx += cx; qy += cy; }
        var c1x = cx + (2 / 3) * (qcx - cx);
        var c1y = cy + (2 / 3) * (qcy - cy);
        var c2x = qx + (2 / 3) * (qcx - qx);
        var c2y = qy + (2 / 3) * (qcy - qy);
        out.push(n(X(c1x)) + ' ' + n(Y(c1y)) + ' ' + n(X(c2x)) + ' ' + n(Y(c2y)) + ' ' + n(X(qx)) + ' ' + n(Y(qy)) + ' c');
        cx = qx; cy = qy;
        continue;
      }
      i += 1;
    }
    if (started && item.fill && item.fill !== 'none') out.push('h');
  }

  function paint(item, out, close) {
    var fill = rgb(item.fill);
    var stroke = rgb(item.stroke);
    if (fill) out.push(fill.map(n).join(' ') + ' rg');
    if (stroke) out.push(stroke.map(n).join(' ') + ' RG');
    out.push(n(item.sw || 0.3) + ' w');
    if (close === 'fill') out.push(item.evenodd ? 'f*' : 'f');
    else if (close === 'both') out.push(item.evenodd ? 'B*' : 'B');
    else if (close === 'stroke') out.push('S');
  }

  function b64(data) {
    if (typeof atob === 'function') return atob(data);
    return Buffer.from(data, 'base64').toString('binary');
  }

  var imageNames = {};

  function emitItem(item, out) {
    if (item.op === 'rect') {
      out.push(n(item.x) + ' ' + n(item.y) + ' m');
      out.push(n(item.x + item.w) + ' ' + n(item.y) + ' l');
      out.push(n(item.x + item.w) + ' ' + n(item.y + item.h) + ' l');
      out.push(n(item.x) + ' ' + n(item.y + item.h) + ' l');
      out.push('h');
      if (rgb(item.fill) && rgb(item.stroke)) paint(item, out, 'both');
      else if (rgb(item.fill)) paint(item, out, 'fill');
      else paint(item, out, 'stroke');
      return;
    }
    if (item.op === 'circle') {
      var r = item.r;
      var k = 0.5523 * r;
      out.push(n(item.cx - r) + ' ' + n(item.cy) + ' m');
      out.push([item.cx - r, item.cy - k, item.cx - k, item.cy - r, item.cx, item.cy - r].map(n).join(' ') + ' c');
      out.push([item.cx + k, item.cy - r, item.cx + r, item.cy - k, item.cx + r, item.cy].map(n).join(' ') + ' c');
      out.push([item.cx + r, item.cy + k, item.cx + k, item.cy + r, item.cx, item.cy + r].map(n).join(' ') + ' c');
      out.push([item.cx - k, item.cy + r, item.cx - r, item.cy + k, item.cx - r, item.cy].map(n).join(' ') + ' c');
      if (rgb(item.fill) && rgb(item.stroke)) paint(item, out, 'both');
      else if (rgb(item.fill)) paint(item, out, 'fill');
      else paint(item, out, 'stroke');
      return;
    }
    if (item.op === 'path') {
      writePath(item, out, item.scale || 1, item.scale || 1);
      if (rgb(item.fill) && rgb(item.stroke)) paint(item, out, 'both');
      else if (rgb(item.fill)) paint(item, out, 'fill');
      else if (rgb(item.stroke)) paint(item, out, 'stroke');
      return;
    }
    if (item.op === 'image') {
      var pdfName = imageNames[item.name];
      if (!pdfName) return;
      out.push('q');
      if (item.turn === 90) out.push('0 ' + n(item.h) + ' ' + n(item.w) + ' 0 ' + n(item.x) + ' ' + n(item.y) + ' cm');
      else out.push(n(item.w) + ' 0 0 ' + n(-item.h) + ' ' + n(item.x) + ' ' + n(item.y + item.h) + ' cm');
      out.push('/' + pdfName + ' Do');
      out.push('Q');
      return;
    }
    if (item.op === 'text') {
      var col = rgb(item.fill) || [0, 0, 0];
      out.push('BT /' + (item.bold ? 'F2' : 'F1') + ' ' + n(item.size) + ' Tf ' + col.map(n).join(' ') + ' rg');
      out.push('1 0 0 -1 ' + n(item.x) + ' ' + n(item.y) + ' Tm (' + escapeText(item.text) + ') Tj ET');
      return;
    }
    if (item.op === 'hand') emitHand(item, out);
  }

  function emitHand(item, out) {
    var scale = item.size / Hand.unitsPerEm;
    var x = item.x;
    var i;
    for (i = 0; i < item.text.length; i++) {
      var g = Hand.glyphs[item.text.charAt(i)];
      if (g && g.d) {
        writePath({ op: 'path', d: g.d, x: x, y: item.y, fill: item.fill || '#24180f' }, out, scale, -scale);
        paint({ fill: item.fill || '#24180f' }, out, 'fill');
      }
      x += ((g && g.w) || 520) * scale;
    }
  }

  function pageContent(sheet) {
    var out = ['q', n(MMPT) + ' 0 0 ' + n(-MMPT) + ' 0 ' + n(Impose.A4H * MMPT) + ' cm'];
    sheet.items.forEach(function (item) { emitItem(item, out); });
    out.push('Q');
    return out.join('\n');
  }

  function byteLen(s) {
    return s.length;
  }

  function glyphObject(add, letter) {
    var glyph = Glyphs[letter];
    var mask = b64(glyph.mask);
    var rgb = b64(glyph.rgb);
    var maskId = add('<< /Type /XObject /Subtype /Image /Width ' + glyph.w + ' /Height ' + glyph.h +
      ' /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ' + mask.length +
      ' >>\nstream\n' + mask + '\nendstream');
    return add('<< /Type /XObject /Subtype /Image /Width ' + glyph.w + ' /Height ' + glyph.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /SMask ' + maskId +
      ' 0 R /Length ' + rgb.length + ' >>\nstream\n' + rgb + '\nendstream');
  }

  function bitObject(add, picture) {
    var bits = b64(picture.bits);
    return add('<< /Type /XObject /Subtype /Image /Width ' + picture.w + ' /Height ' + picture.h +
      ' /ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /FlateDecode /Length ' + bits.length +
      ' >>\nstream\n' + bits + '\nendstream');
  }

  function colarObject(add) {
    return bitObject(add, Colar);
  }

  function lionsObject(add) {
    return bitObject(add, Lions);
  }

  function baalObject(add) {
    return bitObject(add, Baal);
  }

  function fountainObject(add) {
    return bitObject(add, Fountain);
  }

  function rgbaObject(add, picture) {
    var mask = b64(picture.mask);
    var rgb = b64(picture.rgb);
    var maskId = add('<< /Type /XObject /Subtype /Image /Width ' + picture.w + ' /Height ' + picture.h +
      ' /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ' + mask.length +
      ' >>\nstream\n' + mask + '\nendstream');
    return add('<< /Type /XObject /Subtype /Image /Width ' + picture.w + ' /Height ' + picture.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /SMask ' + maskId +
      ' 0 R /Length ' + rgb.length + ' >>\nstream\n' + rgb + '\nendstream');
  }

  function lauraObject(add) {
    return rgbaObject(add, Laura);
  }

  function mayanObject(add) {
    return rgbaObject(add, Mayan);
  }

  function signObject(add) {
    return rgbaObject(add, Sign);
  }

  function romanObject(add) {
    var jpg = b64(Roman.jpg);
    return add('<< /Type /XObject /Subtype /Image /Width ' + Roman.w + ' /Height ' + Roman.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length +
      ' >>\nstream\n' + jpg + '\nendstream');
  }

  function picturePdf(name) {
    if (name === 'sheet') return { pdf: 'ImChart', make: sheetObject };
    if (name === 'cover') return { pdf: 'ImCover', make: coverObject };
    if (name === 'colar') return { pdf: 'ImColar', make: colarObject };
    if (name === 'lions') return { pdf: 'ImLions', make: lionsObject };
    if (name === 'baal') return { pdf: 'ImBaal', make: baalObject };
    if (name === 'fountain') return { pdf: 'ImFountain', make: fountainObject };
    if (name === 'roman') return { pdf: 'ImRoman', make: romanObject };
    if (name === 'mayan') return { pdf: 'ImMayan', make: mayanObject };
    if (name === 'sign') return { pdf: 'ImSign', make: signObject };
    if (name === 'laura') return { pdf: 'ImLaura', make: lauraObject };
    if (Glyphs[name]) return { pdf: 'Im' + name, make: function (add) { return glyphObject(add, name); } };
    return null;
  }

  function coverObject(add) {
    var jpg = b64(Cover.jpg);
    return add('<< /Type /XObject /Subtype /Image /Width ' + Cover.w + ' /Height ' + Cover.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length +
      ' >>\nstream\n' + jpg + '\nendstream');
  }

  function sheetObject(add) {
    var jpg = b64(Chart.jpg);
    return add('<< /Type /XObject /Subtype /Image /Width ' + Chart.w + ' /Height ' + Chart.h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length +
      ' >>\nstream\n' + jpg + '\nendstream');
  }

  function scenesToPdf(sheets, title) {
    var objects = [];
    function add(body) {
      objects.push(body);
      return objects.length;
    }
    imageNames = {};
    var xobjects = [];
    sheets.forEach(function (sheet) {
      sheet.items.forEach(function (item) {
        if (item.op !== 'image' || imageNames[item.name]) return;
        var spec = picturePdf(item.name);
        if (!spec) return;
        var pdfName = spec.pdf;
        var id = spec.make(add);
        if (!id) return;
        imageNames[item.name] = pdfName;
        xobjects.push('/' + pdfName + ' ' + id + ' 0 R');
      });
    });
    var xobjDict = xobjects.length ? ' /XObject << ' + xobjects.join(' ') + ' >>' : '';
    var fontReg = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    var fontBol = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var contents = sheets.map(function (sheet) {
      var stream = pageContent(sheet);
      return add('<< /Length ' + byteLen(stream) + ' >>\nstream\n' + stream + '\nendstream');
    });
    var kids = contents.map(function (id) {
      return add('<< /Type /Page /Parent 0 0 R /MediaBox [0 0 ' + n(Impose.A4W * MMPT) + ' ' + n(Impose.A4H * MMPT) + '] /Resources << /Font << /F1 ' + fontReg + ' 0 R /F2 ' + fontBol + ' 0 R >>' + xobjDict + ' >> /Contents ' + id + ' 0 R >>');
    });
    var pagesId = add('<< /Type /Pages /Kids [' + kids.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>');
    var kid;
    for (kid = 0; kid < kids.length; kid++) {
      objects[kids[kid] - 1] = objects[kids[kid] - 1].replace('/Parent 0 0 R', '/Parent ' + pagesId + ' 0 R');
    }
    var info = add('<< /Producer (Archaeology Camp Guide) /Title (' + escapeText(title || 'Archaeology Camp Guide') + ') >>');
    var cat = add('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    var pdf = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
    var offsets = [];
    var i;
    for (i = 0; i < objects.length; i++) {
      offsets.push(byteLen(pdf));
      pdf += (i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n';
    }
    var xrefAt = byteLen(pdf);
    pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (i = 0; i < offsets.length; i++) {
      var off = String(offsets[i]);
      while (off.length < 10) off = '0' + off;
      pdf += off + ' 00000 n \n';
    }
    pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + cat + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF\n';
    var bytes = new Uint8Array(pdf.length);
    for (i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    return bytes;
  }

  return {
    impose: impose,
    scenesToPdf: scenesToPdf,
    blankA6: blankA6
  };
}));
