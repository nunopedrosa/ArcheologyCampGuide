/* A6 page scenes shared by the preview and the PDF. */
(function (root, factory) {
  var Codes = root.CampCodes || require('./codes');
  var Hand = root.CampHand || require('./hand');
  var Glyphs = root.CampGlyphs || require('./glyphs');
  var Model = root.CampModel || require('./model');
  var Colar = root.CampColar || require('./colar');
  var Lions = root.CampLions || require('./lions');
  var Baal = root.CampBaal || require('./baal');
  var Fountain = root.CampFountain || require('./lions-detail');
  var Roman = root.CampRoman || require('./roman');
  var Cover = root.CampCover || require('./cover');
  var Laura = root.CampLaura || require('./laura');
  var Mayan = root.CampMayan || require('./mayan');
  var Sign = root.CampSign || require('./sign');
  var api = factory(Codes, Hand, Glyphs, Model, Colar, Lions, Baal, Fountain, Roman, Cover, Laura, Mayan, Sign);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampLayout = api;
}(typeof window !== 'undefined' ? window : global, function (Codes, Hand, Glyphs, Model, Colar, Lions, Baal, Fountain, Roman, Cover, Laura, Mayan, Sign) {
  var INK = '#24180f';
  var CLAY = '#8d3b24';
  var LAPIS = '#1a4a78';
  var LIME = '#efe2c6';
  var SUN = '#e2b84a';
  var LEMON = '#fff15c';
  var W = 105;
  var H = 148;

  var HELV = {
    ' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 191,
    '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
    '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556, '8': 556, '9': 556,
    ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556,
    A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
    a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500
  };

  function scene() {
    return { w: W, h: H, items: [], issues: [] };
  }

  function helvWidth(text, size, bold) {
    var scale = size / 1000 * (bold ? 1.08 : 1);
    var w = 0;
    var i;
    for (i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var adv = HELV[ch];
      if (adv == null) adv = 640;
      w += adv * scale;
    }
    return w;
  }

  function handWidth(text, size) {
    var scale = size / Hand.unitsPerEm;
    var w = 0;
    var i;
    for (i = 0; i < text.length; i++) {
      var g = Hand.glyphs[text.charAt(i)];
      w += ((g && g.w) || 520) * scale;
    }
    return w;
  }

  function measure(text, size, font, bold) {
    return font === 'hand' ? handWidth(text, size) : helvWidth(text, size, bold);
  }

  function wrapText(text, width, size, font, bold) {
    var blocks = String(text || '').split('\n');
    var lines = [];
    var overflow = false;
    blocks.forEach(function (block) {
      var words = block.length ? block.split(' ') : [''];
      var line = '';
      words.forEach(function (word) {
        if (word && measure(word, size, font, bold) > width + 0.15) overflow = true;
        var trial = line ? line + ' ' + word : word;
        if (line && measure(trial, size, font, bold) > width) {
          lines.push(line);
          line = word;
        } else line = trial;
      });
      lines.push(line);
    });
    return { lines: lines, overflow: overflow };
  }

  function prose(sc, text, slot) {
    var font = slot.font || 'hand';
    var bold = !!slot.bold;
    var leading = slot.leading || 1.28;
    var wrapped = wrapText(text, slot.w, slot.size, font, bold);
    var used = wrapped.lines.length * slot.size * leading;
    var overflow = wrapped.overflow || used > slot.h + 0.25;
    wrapped.lines.forEach(function (line, i) {
      var y = slot.y + slot.size * 0.82 + i * slot.size * leading;
      if (y > slot.y + slot.h + 0.4) return;
      var x = slot.x;
      if (slot.align === 'center') x = slot.x + Math.max(0, (slot.w - measure(line, slot.size, font, bold)) / 2);
      if (font === 'hand') sc.items.push({ op: 'hand', x: x, y: y, size: slot.size, text: line, fill: slot.fill || INK });
      else sc.items.push({ op: 'text', x: x, y: y, size: slot.size, text: line, fill: slot.fill || INK, bold: bold });
    });
    return overflow;
  }

  function glyphWordWidth(word, sign, gap) {
    if (!word.length) return 0;
    var w = 0;
    word.forEach(function (part, i) {
      if (i) w += gap;
      w += part.t === 'mark' ? sign * 0.45 : sign;
    });
    return w;
  }

  function morseUnits(part) {
    if (part.t === 'box') return 4;
    var code = part.code || '';
    var u = 0;
    var i;
    for (i = 0; i < code.length; i++) {
      u += code.charAt(i) === '-' ? 3 : 1;
      if (i < code.length - 1) u += 1;
    }
    return u;
  }

  function morseWordUnits(word) {
    var u = 0;
    word.forEach(function (part, i) {
      if (i) u += 3;
      u += morseUnits(part);
    });
    return u;
  }

  function splitWords(parts) {
    var lines = [];
    var line = [];
    var word = [];
    function flushWord() {
      if (word.length) line.push(word);
      word = [];
    }
    function flushLine() {
      flushWord();
      lines.push(line);
      line = [];
    }
    parts.forEach(function (part) {
      if (part.t === 'break') flushLine();
      else if (part.t === 'space') flushWord();
      else word.push(part);
    });
    flushLine();
    return lines;
  }

  function layoutCode(text, kind, slot) {
    var coded = Codes.encode(text, kind);
    var sourceLines = splitWords(coded.parts);
    var visual = [];
    var overflow = false;
    var sign = slot.sign || 6.2;
    var gap = slot.gap || 1;
    var unit = slot.unit || 0.78;
    sourceLines.forEach(function (words) {
      var row = [];
      var used = 0;
      words.forEach(function (word) {
        var width = kind === 'hieroglyphs' ? glyphWordWidth(word, sign, gap) : morseWordUnits(word) * unit;
        var space = kind === 'hieroglyphs' ? sign * 0.7 : 4 * unit;
        if (width > slot.w + 0.2) overflow = true;
        if (row.length && used + space + width > slot.w) {
          visual.push(row);
          row = [word];
          used = width;
        } else {
          if (row.length) used += space;
          row.push(word);
          used += width;
        }
      });
      visual.push(row);
    });
    var step = kind === 'hieroglyphs' ? sign + 1.8 : Math.max(4.2, unit * 6);
    if (visual.length * step > slot.h + 0.3) overflow = true;
    return { rows: visual, overflow: overflow, warnings: coded.warnings, step: step, sign: sign, gap: gap, unit: unit };
  }

  function drawCode(sc, laid, slot, kind) {
    laid.rows.forEach(function (row, ri) {
      var x = slot.x;
      var y = slot.y + ri * laid.step;
      if (y > slot.y + slot.h) return;
      row.forEach(function (word, wi) {
        if (wi) x += kind === 'hieroglyphs' ? laid.sign * 0.7 : 4 * laid.unit;
        word.forEach(function (part, pi) {
          if (kind === 'hieroglyphs') {
            if (pi) x += laid.gap;
            if (part.t === 'box') {
              sc.items.push({ op: 'rect', x: x, y: y, w: laid.sign, h: laid.sign, fill: 'none', stroke: INK, sw: 0.3 });
              x += laid.sign;
            } else if (part.t === 'mark') {
              sc.items.push({ op: 'hand', x: x, y: y + laid.sign * 0.8, size: laid.sign * 0.7, text: part.ch, fill: INK });
              x += laid.sign * 0.45;
            } else {
              var pic = Glyphs[part.letter];
              var dw = laid.sign;
              var dh = laid.sign;
              if (pic && pic.w && pic.h) {
                if (pic.w >= pic.h) dh = laid.sign * pic.h / pic.w;
                else dw = laid.sign * pic.w / pic.h;
              }
              sc.items.push({
                op: 'image',
                name: part.letter,
                x: x + (laid.sign - dw) / 2,
                y: y + (laid.sign - dh) / 2,
                w: dw,
                h: dh
              });
              x += laid.sign;
            }
          } else {
            if (pi) x += 3 * laid.unit;
            if (part.t === 'box') {
              sc.items.push({ op: 'rect', x: x, y: y, w: 3 * laid.unit, h: 3 * laid.unit, fill: 'none', stroke: INK, sw: 0.25 });
              x += 4 * laid.unit;
            } else {
              var mid = y + laid.unit * 1.4;
              var code = part.code;
              var i;
              for (i = 0; i < code.length; i++) {
                if (code.charAt(i) === '.') {
                  sc.items.push({ op: 'circle', cx: x + laid.unit * 0.45, cy: mid, r: laid.unit * 0.42, fill: INK });
                  x += laid.unit;
                } else {
                  sc.items.push({ op: 'rect', x: x, y: mid - laid.unit * 0.32, w: laid.unit * 3, h: laid.unit * 0.64, fill: INK });
                  x += laid.unit * 3;
                }
                if (i < code.length - 1) x += laid.unit;
              }
            }
          }
        });
      });
    });
  }

  function paintField(sc, field, slot, ctx, key) {
    var text = Model.textOf(field, ctx.t);
    var encoding = field.encoding || 'plain';
    var printCode = encoding !== 'plain';
    if (printCode) {
      var laid = layoutCode(text, encoding, slot);
      if (laid.overflow) sc.issues.push({ field: key, kind: 'overflow' });
      if (laid.warnings.length) sc.issues.push({ field: key, kind: 'code', chars: Codes.warningChars(laid.warnings) });
      if (!(ctx.showWords && !ctx.forPrint)) {
        drawCode(sc, laid, slot, encoding);
        return;
      }
    }
    if (prose(sc, text, slot) && !printCode) sc.issues.push({ field: key, kind: 'overflow' });
  }

  function toRoman(value) {
    var table = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    var out = '';
    var i;
    for (i = 0; i < table.length; i++) {
      while (value >= table[i][0]) {
        out += table[i][1];
        value -= table[i][0];
      }
    }
    return out;
  }

  function romanNumeral(text) {
    var raw = '';
    var warnings = [];
    var i;
    for (i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === ' ' || ch === '\n') continue;
      if (ch >= '0' && ch <= '9') raw += ch;
      else warnings.push({ ch: ch });
    }
    if (warnings.length || !raw) return { numeral: '', warnings: warnings };
    var n = parseInt(raw, 10);
    if (!(n >= 1 && n <= 3999)) {
      warnings.push({ ch: raw });
      return { numeral: '', warnings: warnings };
    }
    return { numeral: toRoman(n), warnings: [] };
  }

  function paintRomanSample(sc, field, wordSlot, codeSlot, ctx) {
    var text = Model.textOf(field, ctx.t);
    if (prose(sc, text, wordSlot)) sc.issues.push({ field: 'sample', kind: 'overflow' });
    var roman = romanNumeral(text);
    if (roman.warnings.length) sc.issues.push({ field: 'sample', kind: 'code', chars: Codes.warningChars(roman.warnings) });
    if (roman.numeral && prose(sc, roman.numeral, codeSlot)) sc.issues.push({ field: 'sample', kind: 'overflow' });
  }

  function paintSample(sc, field, wordSlot, codeSlot, kind, ctx) {
    var text = Model.textOf(field, ctx.t);
    if (prose(sc, text, wordSlot)) sc.issues.push({ field: 'sample', kind: 'overflow' });
    var laid = layoutCode(text, kind, codeSlot);
    if (laid.overflow) sc.issues.push({ field: 'sample', kind: 'overflow' });
    if (laid.warnings.length) sc.issues.push({ field: 'sample', kind: 'code', chars: Codes.warningChars(laid.warnings) });
    drawCode(sc, laid, codeSlot, kind);
  }

  function frame(sc, index, fill, bare) {
    sc.items.push({ op: 'rect', x: 0, y: 0, w: W, h: H, fill: fill });
    if (bare) return;
    if (index != null) {
      var label = String(index + 1);
      sc.items.push({ op: 'hand', x: (W - handWidth(label, 2.5)) / 2, y: 145.2, size: 2.5, text: label, fill: CLAY });
    }
  }

  function lineMiddle(slot) {
    return slot.y + slot.size * 0.58;
  }

  function cornerBox() {
    var max = 16;
    var iw = max * Laura.w / Laura.h;
    var ih = max;
    if (iw > max) {
      iw = max;
      ih = max * Laura.h / Laura.w;
    }
    return { op: 'image', name: 'laura', x: W - 2.2 - iw, y: 2.2, w: iw, h: ih };
  }

  function coverPicture(sc, page, ctx) {
    var ih = H;
    var iw = ih * Cover.w / Cover.h;
    if (iw > W) {
      iw = W;
      ih = iw * Cover.h / Cover.w;
    }
    var x = (W - iw) / 2;
    var y = (H - ih) / 2;
    sc.items.push({ op: 'image', name: 'cover', x: x, y: y, w: iw, h: ih });
    var left = x + iw * 0.1;
    var wide = iw * 0.8;
    var top = y + ih * 0.075;
    paintField(sc, page.fields.title, { x: left, y: top, w: wide, h: 8, size: 5.4, bold: true, align: 'center' }, ctx, 'title');
    paintField(sc, page.fields.dateLine, { x: left, y: top + 8.4, w: wide, h: 5, size: 3.2, align: 'center' }, ctx, 'dateLine');
    paintField(sc, page.fields.tagline, { x: left, y: top + 13.6, w: wide, h: 11, size: 2.9, align: 'center' }, ctx, 'tagline');
  }

  function glyphChart(sc, page, ctx) {
    var left = 8;
    var wide = 89;
    var top = 20;
    sc.items.push({ op: 'image', name: 'sheet', x: left, y: top, w: wide, h: wide });
    var y = top + wide + 1.5;
    prose(sc, ctx.t('label.sample'), { x: left, y: y, w: wide, h: 4.2, size: 2.4, fill: CLAY });
    paintSample(sc, page.fields.sample,
      { x: left, y: y + 4, w: wide, h: 5.6, size: 3.5, bold: true },
      { x: left, y: y + 9.6, w: wide, h: 12, sign: 9.2, gap: 0.55 },
      'hieroglyphs', ctx);
  }

  function romanChart(sc, page, ctx) {
    var left = 8;
    var wide = 89;
    var top = 20;
    var sampleH = 16;
    var maxH = 142 - top - sampleH;
    var iw = wide;
    var ih = iw * Roman.h / Roman.w;
    if (ih > maxH) {
      ih = maxH;
      iw = ih * Roman.w / Roman.h;
    }
    sc.items.push({ op: 'image', name: 'roman', x: (W - iw) / 2, y: top, w: iw, h: ih });
    var y = top + ih + 1.2;
    prose(sc, ctx.t('label.sample'), { x: left, y: y, w: wide, h: 4, size: 2.4, fill: CLAY });
    paintRomanSample(sc, page.fields.sample,
      { x: left, y: y + 4, w: 28, h: 5.5, size: 3.6, bold: true },
      { x: left + 30, y: y + 4, w: wide - 30, h: 5.5, size: 3.6, bold: true },
      ctx);
  }

  function mayanNumber(text) {
    var raw = '';
    var warnings = [];
    var i;
    for (i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === ' ' || ch === '\n') continue;
      if (ch >= '0' && ch <= '9') raw += ch;
      else warnings.push({ ch: ch });
    }
    if (warnings.length || raw === '') return { n: null, warnings: warnings };
    var n = parseInt(raw, 10);
    if (!(n >= 0 && n <= 19)) {
      warnings.push({ ch: raw });
      return { n: null, warnings: warnings };
    }
    return { n: n, warnings: [] };
  }

  function mayanGlyph(sc, n, x, y) {
    var dotR = 0.85;
    var gap = 0.32;
    var barW = 8.4;
    var barH = 1.2;
    var sw = 0.28;
    if (n === 0) {
      var shell = 'M -18 0 C -18 -11 -8 -13 0 -13 C 8 -13 18 -11 18 0 C 18 11 8 13 0 13 C -8 13 -18 11 -18 0 Z M -10 0 C -10 -3.4 -4 -4.2 0 -4.2 C 4 -4.2 10 -3.4 10 0 C 10 3.4 4 4.2 0 4.2 C -4 4.2 -10 3.4 -10 0 Z';
      sc.items.push({ op: 'path', x: x + barW / 2, y: y + 2.2, scale: 0.16, d: shell, fill: INK, evenodd: true });
      return;
    }
    var dots = n % 5;
    var bars = Math.floor(n / 5);
    var cy = y;
    var i;
    if (dots) {
      var dotD = dotR * 2;
      var rowW = dots * dotD + (dots - 1) * gap;
      var cx = x + (barW - rowW) / 2 + dotR;
      for (i = 0; i < dots; i++) {
        sc.items.push({ op: 'circle', cx: cx, cy: cy + dotR, r: dotR, fill: 'none', stroke: INK, sw: sw });
        cx += dotD + gap;
      }
      cy += dotD;
    }
    if (dots && bars) cy += 0.15;
    for (i = 0; i < bars; i++) {
      sc.items.push({ op: 'rect', x: x, y: cy, w: barW, h: barH, fill: 'none', stroke: INK, sw: sw });
      cy += barH + gap;
    }
  }

  function mayanChart(sc, page, ctx) {
    var left = 8;
    var wide = 89;
    var top = 20;
    var sampleH = 24;
    var maxH = 142 - top - sampleH;
    var iw = wide;
    var ih = iw * Mayan.h / Mayan.w;
    if (ih > maxH) {
      ih = maxH;
      iw = ih * Mayan.w / Mayan.h;
    }
    sc.items.push({ op: 'image', name: 'mayan', x: (W - iw) / 2, y: top, w: iw, h: ih });
    var y = top + ih + 1.2;
    prose(sc, ctx.t('label.sample'), { x: left, y: y, w: wide, h: 4, size: 2.4, fill: CLAY });
    var text = Model.textOf(page.fields.sample, ctx.t);
    if (prose(sc, text, { x: left, y: y + 4.2, w: 22, h: 6, size: 3.6, bold: true })) {
      sc.issues.push({ field: 'sample', kind: 'overflow' });
    }
    var parsed = mayanNumber(text);
    if (parsed.warnings.length) sc.issues.push({ field: 'sample', kind: 'code', chars: Codes.warningChars(parsed.warnings) });
    if (parsed.n != null) mayanGlyph(sc, parsed.n, left + 26, y + 4.6);
  }

  function paintThanks(sc, text, box) {
    var size = 6.8;
    var leading = 1.08;
    var fit = null;
    var pad = 0.6;
    while (size >= 2) {
      var wrapped = wrapText(text, box.w - pad, size, 'hand', false);
      var used = wrapped.lines.length * size * leading;
      if (!wrapped.overflow && used <= box.h - 1) {
        fit = { size: size, leading: leading, used: used };
        break;
      }
      size = Math.round((size - 0.15) * 100) / 100;
    }
    if (!fit) {
      sc.issues.push({ field: 'thanks', kind: 'overflow' });
      return;
    }
    prose(sc, text, {
      x: box.x + pad / 2,
      y: box.y + (box.h - fit.used) / 2,
      w: box.w - pad,
      h: fit.used + 0.4,
      size: fit.size,
      align: 'center',
      leading: fit.leading,
      fill: LEMON
    });
  }

  function backCover(sc, page, ctx) {
    var portraitW = W / 2;
    var portraitH = portraitW * Laura.h / Laura.w;
    var portraitY = 5;
    sc.items.push({ op: 'image', name: 'laura', x: (W - portraitW) / 2, y: portraitY, w: portraitW, h: portraitH });
    var top = portraitY + portraitH + 1;
    var maxH = 143 - top;
    var sw = 96;
    var sh = sw * Sign.h / Sign.w;
    if (sh > maxH) {
      sh = maxH;
      sw = sh * Sign.w / Sign.h;
    }
    var sx = (W - sw) / 2;
    sc.items.push({ op: 'image', name: 'sign', x: sx, y: top, w: sw, h: sh });
    var board = Sign.board;
    var box = {
      x: sx + board.x * sw,
      y: top + board.y * sh,
      w: board.w * sw,
      h: board.h * sh
    };
    var thanks = page.fields && page.fields.thanks;
    var encoding = thanks && thanks.encoding;
    if (encoding === 'hieroglyphs' || encoding === 'morse') {
      paintField(sc, thanks, { x: box.x, y: box.y, w: box.w, h: box.h, sign: 4.2, gap: 0.4, unit: 0.55 }, ctx, 'thanks');
    } else {
      paintThanks(sc, thanks ? Model.textOf(thanks, ctx.t) : ctx.t('back.thanks'), box);
    }
  }

  function morseBeside(sc, ch, x, baseline, size, unit, width) {
    sc.items.push({ op: 'hand', x: x, y: baseline, size: size, text: ch, fill: LAPIS });
    var mid = baseline - size * 0.33;
    var slot = { x: x + 8, y: mid - unit * 1.4, w: width, h: size + 2, unit: unit };
    drawCode(sc, layoutCode(ch, 'morse', slot), slot, 'morse');
  }

  function chartRows(sc, chars, x, y, rowH) {
    var i;
    var size = 4.2;
    for (i = 0; i < chars.length; i++) {
      var baseline = y + i * rowH + rowH / 2 + size * 0.36;
      morseBeside(sc, chars.charAt(i), x, baseline, size, 0.72, 36);
    }
  }

  function morseMarks(sc, chars, x, y, width) {
    var n = chars.length;
    var col = width / n;
    var size = 4.4;
    var unit = 0.62;
    var i;
    for (i = 0; i < n; i++) {
      var ch = chars.charAt(i);
      var origin = x + i * col;
      var markW = handWidth(ch, size);
      var codeW = morseUnits({ code: Codes.MORSE[ch] }) * unit;
      sc.items.push({ op: 'hand', x: origin + (col - markW) / 2, y: y + size, size: size, text: ch, fill: LAPIS });
      var mid = y + size + 3.4;
      var slot = { x: origin + (col - codeW) / 2, y: mid - unit * 1.4, w: codeW + 1, h: 6, unit: unit };
      drawCode(sc, layoutCode(ch, 'morse', slot), slot, 'morse');
    }
  }

  function mazeArt(sc, maze, x, y, width) {
    if (!maze) return;
    var cell = width / maze.cols;
    var r;
    var c;
    for (r = 0; r < maze.rows; r++) {
      for (c = 0; c < maze.cols; c++) {
        if (!maze.mask[r][c]) continue;
        sc.items.push({ op: 'rect', x: x + c * cell, y: y + r * cell, w: cell, h: cell, fill: LIME });
      }
    }
    for (r = 0; r <= maze.rows; r++) {
      for (c = 0; c < maze.cols; c++) {
        if (!maze.h[r][c]) continue;
        var touch = (r < maze.rows && maze.mask[r][c]) || (r > 0 && maze.mask[r - 1][c]);
        if (!touch) continue;
        if (maze.entrance && r === maze.entrance.r + 1 && c === maze.entrance.c) continue;
        sc.items.push({ op: 'rect', x: x + c * cell, y: y + r * cell - 0.32, w: cell, h: 0.64, fill: INK });
      }
    }
    for (r = 0; r < maze.rows; r++) {
      for (c = 0; c <= maze.cols; c++) {
        if (!maze.v[r][c]) continue;
        var touchV = (c < maze.cols && maze.mask[r][c]) || (c > 0 && maze.mask[r][c - 1]);
        if (!touchV) continue;
        sc.items.push({ op: 'rect', x: x + c * cell - 0.32, y: y + r * cell, w: 0.64, h: cell, fill: INK });
      }
    }
    if (maze.entrance) mazeArrow(sc, x + (maze.entrance.c + 0.5) * cell, y + maze.rows * cell, cell);
    if (maze.goal) mazeChest(sc, x + (maze.goal.c + 0.5) * cell, y + (maze.goal.r + 0.5) * cell, cell);
  }

  function mazeArrow(sc, cx, bottom, cell) {
    var headW = Math.min(cell * 0.7, 5.4);
    var shaftW = Math.max(headW * 0.32, 0.85);
    var headH = Math.max(headW * 0.64, 2.3);
    var tip = -0.4;
    var base = tip + headH;
    var tail = base + 3.6;
    var hw = headW / 2;
    var sw = shaftW / 2;
    var d = 'M 0 ' + n(tip) +
      ' L ' + n(hw) + ' ' + n(base) +
      ' L ' + n(sw) + ' ' + n(base) +
      ' L ' + n(sw) + ' ' + n(tail) +
      ' L ' + n(-sw) + ' ' + n(tail) +
      ' L ' + n(-sw) + ' ' + n(base) +
      ' L ' + n(-hw) + ' ' + n(base) +
      ' Z';
    sc.items.push({ op: 'path', x: cx, y: bottom, scale: 1, d: d, fill: CLAY });
  }

  function mazeChest(sc, cx, cy, cell) {
    var w = cell * 0.64;
    var h = w * 0.78;
    var lid = h * 0.38;
    var seam = -h / 2 + lid;
    var sw = Math.max(0.14, cell * 0.03);
    sc.items.push({
      op: 'rect',
      x: cx - w / 2,
      y: cy + seam,
      w: w,
      h: h - lid,
      fill: SUN,
      stroke: CLAY,
      sw: sw
    });
    var d = 'M ' + n(-w / 2) + ' ' + n(seam) +
      ' Q 0 ' + n(seam - lid * 2) + ' ' + n(w / 2) + ' ' + n(seam) +
      ' Z';
    sc.items.push({ op: 'path', x: cx, y: cy, scale: 1, d: d, fill: SUN, stroke: CLAY, sw: sw });
    var band = Math.max(0.16, h * 0.11);
    sc.items.push({ op: 'rect', x: cx - w / 2, y: cy + seam - band / 2, w: w, h: band, fill: CLAY });
    var lock = Math.max(0.28, w * 0.2);
    sc.items.push({
      op: 'rect',
      x: cx - lock / 2,
      y: cy + seam + (h - lid) * 0.28,
      w: lock,
      h: lock * 1.05,
      fill: INK
    });
  }

  function placePicture(sc, name, natW, natH, turn) {
    var maxW = 90;
    var maxH = 122;
    var boxW = turn === 90 ? natH : natW;
    var boxH = turn === 90 ? natW : natH;
    var iw = maxW;
    var ih = iw * boxH / boxW;
    if (ih > maxH) {
      ih = maxH;
      iw = ih * boxW / boxH;
    }
    sc.items.push({
      op: 'image',
      name: name,
      x: (W - iw) / 2,
      y: 20,
      w: iw,
      h: ih,
      turn: turn
    });
  }

  function pageScene(page, ctx) {
    var sc = scene();
    var t = ctx.t;
    var fill = Model.paperFill(ctx && ctx.paper);
    sc.paper = fill;
    frame(sc, ctx.index, fill, page.type === 'cover' || page.type === 'back');
    var left = 8;
    var wide = 89;
    if (page.type === 'cover') {
      coverPicture(sc, page, ctx);
    } else if (page.type === 'hieroglyphs') {
      paintField(sc, page.fields.title, { x: left, y: 11, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      glyphChart(sc, page, ctx);
    } else if (page.type === 'roman') {
      paintField(sc, page.fields.title, { x: left, y: 11, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      romanChart(sc, page, ctx);
    } else if (page.type === 'mayan') {
      paintField(sc, page.fields.title, { x: left, y: 11, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      mayanChart(sc, page, ctx);
    } else if (page.type === 'back') {
      backCover(sc, page, ctx);
    } else if (page.type === 'morse' && page.variant !== 'digits') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 8, size: 4.6, bold: true }, ctx, 'title');
      prose(sc, t('chart.morse'), { x: left, y: 23, w: wide, h: 8, size: 2.5 });
      chartRows(sc, 'ABCDEFGHIJKLM', left, 32, 6.4);
      chartRows(sc, 'NOPQRSTUVWXYZ', 56, 32, 6.4);
      prose(sc, t('label.sample'), { x: left, y: 116, w: 24, h: 5, size: 2.4, fill: CLAY });
      paintSample(sc, page.fields.sample,
        { x: 32, y: 114, w: 60, h: 6, size: 3.2, bold: true },
        { x: left, y: 122, w: wide, h: 16, unit: 0.7 },
        'morse', ctx);
    } else if (page.type === 'morse') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 8, size: 4.6, bold: true }, ctx, 'title');
      prose(sc, t('chart.morse'), { x: left, y: 23, w: wide, h: 8, size: 2.5 });
      chartRows(sc, '01234', left, 34, 10);
      chartRows(sc, '56789', 56, 34, 10);
      morseMarks(sc, '.,?!', left, 88, wide);
      prose(sc, t('label.sample'), { x: left, y: 114, w: 30, h: 6, size: 2.6, fill: CLAY });
      paintSample(sc, page.fields.sample,
        { x: 40, y: 112, w: 56, h: 7, size: 4, bold: true },
        { x: left, y: 122, w: wide, h: 16, unit: 0.9 },
        'morse', ctx);
    } else if (page.type === 'message') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.8, bold: true }, ctx, 'title');
      paintField(sc, page.fields.hint, { x: left, y: 25, w: wide, h: 10, size: 3 }, ctx, 'hint');
      paintField(sc, page.fields.body, { x: left, y: 38, w: wide, h: 98, sign: 6.6, gap: 1, unit: 0.85 }, ctx, 'body');
    } else if (page.type === 'maze') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.4, bold: true }, ctx, 'title');
      mazeArt(sc, page.maze, 10, 28, 85);
    } else if (page.type === 'coloring') {
      paintField(sc, page.fields.title, { x: left, y: 10, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      placePicture(sc, 'colar', Colar.w, Colar.h, 0);
    } else if (page.type === 'baal') {
      paintField(sc, page.fields.title, { x: left, y: 10, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      placePicture(sc, 'baal', Baal.w, Baal.h, 0);
    } else if (page.type === 'fountain') {
      paintField(sc, page.fields.title, { x: left, y: 10, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      placePicture(sc, 'fountain', Fountain.w, Fountain.h, 0);
    } else if (page.type === 'lions') {
      paintField(sc, page.fields.title, { x: left, y: 10, w: 78, h: 8, size: 4.4, bold: true }, ctx, 'title');
      placePicture(sc, 'lions', Lions.w, Lions.h, 90);
    } else if (page.type === 'fieldNotes') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.6, bold: true, font: 'hand' }, ctx, 'title');
      var noteTop = 26;
      var noteStep = 8;
      var noteH = 5;
      var notes = page.rows || [];
      notes.forEach(function (row, i) {
        var y = noteTop + i * noteStep;
        paintField(sc, row.note, { x: left, y: y, w: wide, h: noteH, size: 3.5, font: 'hand', leading: 1.35 }, ctx, 'row:' + row.id + ':note');
        sc.items.push({ op: 'rect', x: left, y: y + 4.2, w: wide, h: 0.25, fill: CLAY });
      });
      var notesEnd = notes.length ? noteTop + (notes.length - 1) * noteStep + noteH : noteTop;
      if (notesEnd > 142) sc.issues.push({ field: 'rows', kind: 'overflow' });
      var lineY = noteTop + notes.length * noteStep + 4.2;
      while (lineY <= 134) {
        sc.items.push({ op: 'rect', x: left, y: lineY, w: wide, h: 0.25, fill: CLAY });
        lineY += noteStep;
      }
    } else if (page.type === 'tasks' || page.type === 'checklist') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.6, bold: true }, ctx, 'title');
      var rowH = 12;
      page.rows.forEach(function (row, i) {
        var y = 28 + i * rowH;
        var slot = { x: left + 7, y: y - 1, w: wide - 7, h: rowH - 1, size: 3.5 };
        var box = 4.2;
        var mid = lineMiddle(slot);
        sc.items.push({ op: 'rect', x: left, y: mid - box / 2, w: box, h: box, fill: 'none', stroke: INK, sw: 0.35 });
        paintField(sc, row.item, slot, ctx, 'row:' + row.id + ':item');
      });
      if (28 + page.rows.length * rowH > 142) sc.issues.push({ field: 'rows', kind: 'overflow' });
    } else if (page.type === 'finds') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.6, bold: true }, ctx, 'title');
      prose(sc, t('col.object'), { x: left, y: 25, w: 32, h: 6, size: 2.5, fill: CLAY });
      prose(sc, t('col.place'), { x: 42, y: 25, w: 28, h: 6, size: 2.5, fill: CLAY });
      prose(sc, t('col.sketch'), { x: 72, y: 25, w: 24, h: 6, size: 2.5, fill: CLAY });
      page.rows.forEach(function (row, i) {
        var y = 33 + i * 28;
        paintField(sc, row.object, { x: left, y: y, w: 32, h: 22, size: 3.1 }, ctx, 'row:' + row.id + ':object');
        paintField(sc, row.place, { x: 42, y: y, w: 28, h: 22, size: 3.1 }, ctx, 'row:' + row.id + ':place');
        sc.items.push({ op: 'rect', x: 74, y: y, w: 22, h: 22, fill: 'none', stroke: CLAY, sw: 0.3 });
      });
      if (33 + page.rows.length * 28 > 142) sc.issues.push({ field: 'rows', kind: 'overflow' });
    } else if (page.type === 'rules') {
      paintField(sc, page.fields.title, { x: left, y: 12, w: 78, h: 9, size: 4.6, bold: true }, ctx, 'title');
      var rules = page.rows || [];
      rules.forEach(function (row, i) {
        var slot = { x: left + 5, y: 26 + i * 26, w: wide - 5, h: 22, size: 3.3 };
        sc.items.push({ op: 'circle', cx: left + 1.4, cy: lineMiddle(slot), r: 1.3, fill: CLAY });
        paintField(sc, row.rule, slot, ctx, 'row:' + row.id + ':rule');
      });
      if (26 + rules.length * 26 > 142) sc.issues.push({ field: 'rows', kind: 'overflow' });
    }
    if (ctx && ctx.corner) {
      var mark = cornerBox();
      sc.cornerItem = mark;
      if (page.type !== 'cover' && page.type !== 'back') sc.items.push(mark);
    }
    return sc;
  }

  function bookletScenes(booklet, ctx) {
    return booklet.pages.map(function (page, index) {
      var next = {};
      Object.keys(ctx).forEach(function (key) { next[key] = ctx[key]; });
      next.index = index;
      next.paper = booklet.paper;
      next.forPrint = true;
      next.showWords = false;
      return pageScene(page, next);
    });
  }

  function svg(sc) {
    var parts = ['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + sc.w + ' ' + sc.h + '">'];
    sc.items.forEach(function (item) { parts.push(svgItem(item)); });
    parts.push('</svg>');
    return parts.join('');
  }

  function paintAttr(item) {
    var fill = item.fill && item.fill !== 'none' ? item.fill : 'none';
    var out = 'fill="' + fill + '"';
    if (item.evenodd) out += ' fill-rule="evenodd"';
    if (item.stroke && item.stroke !== 'none') out += ' stroke="' + item.stroke + '" stroke-width="' + (item.sw || 0.3) + '"';
    return out;
  }

  function svgItem(item) {
    if (item.op === 'rect') {
      return '<rect x="' + n(item.x) + '" y="' + n(item.y) + '" width="' + n(item.w) + '" height="' + n(item.h) + '" ' + paintAttr(item) + '/>';
    }
    if (item.op === 'circle') {
      return '<circle cx="' + n(item.cx) + '" cy="' + n(item.cy) + '" r="' + n(item.r) + '" ' + paintAttr(item) + '/>';
    }
    if (item.op === 'path') {
      var scale = item.scale || 1;
      return '<path transform="translate(' + n(item.x || 0) + ' ' + n(item.y || 0) + ') scale(' + n(scale) + ')" d="' + item.d + '" ' + paintAttr(item) + '/>';
    }
    if (item.op === 'image') {
      var files = {
        sheet: 'images/hieroglyph-chart.png',
        colar: 'images/necklace.png',
        lions: 'images/court-of-lions.png',
        cover: 'images/cover.png',
        baal: 'images/Baal_direito.png',
        fountain: 'images/court_of_lions_detail.png',
        roman: 'images/RomanNumerals.png',
        mayan: 'images/mayan_numerals.png',
        sign: 'images/Belzoni_sign.png',
        laura: 'images/laura.png'
      };
      var href = files[item.name] || (Glyphs[item.name] ? 'data:image/png;base64,' + Glyphs[item.name].png : '');
      if (!href) return '';
      if (item.turn === 90) {
        return '<image transform="translate(' + n(item.x + item.w) + ' ' + n(item.y) + ') rotate(90)" x="0" y="0" width="' + n(item.h) + '" height="' + n(item.w) + '" href="' + href + '" xlink:href="' + href + '"/>';
      }
      return '<image x="' + n(item.x) + '" y="' + n(item.y) + '" width="' + n(item.w) + '" height="' + n(item.h) + '" href="' + href + '" xlink:href="' + href + '"/>';
    }
    if (item.op === 'text') {
      var weight = item.bold ? ' font-weight="700"' : '';
      return '<text x="' + n(item.x) + '" y="' + n(item.y) + '" font-family="Helvetica, Arial, sans-serif" font-size="' + n(item.size) + '"' + weight + ' fill="' + (item.fill || INK) + '">' + esc(item.text) + '</text>';
    }
    if (item.op === 'hand') return handSvg(item);
    return '';
  }

  function handSvg(item) {
    var scale = item.size / Hand.unitsPerEm;
    var x = item.x;
    var out = '';
    var i;
    for (i = 0; i < item.text.length; i++) {
      var g = Hand.glyphs[item.text.charAt(i)];
      if (g && g.d) {
        out += '<path transform="translate(' + n(x) + ' ' + n(item.y) + ') scale(' + fine(scale) + ' ' + fine(-scale) + ')" d="' + g.d + '" fill="' + (item.fill || INK) + '"/>';
      }
      x += ((g && g.w) || 520) * scale;
    }
    return out;
  }

  function esc(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function n(value) {
    return (Math.round(value * 100) / 100).toString();
  }

  function fine(value) {
    return (Math.round(value * 10000) / 10000).toString();
  }

  return {
    W: W,
    H: H,
    pageScene: pageScene,
    bookletScenes: bookletScenes,
    svg: svg,
    helvWidth: helvWidth
  };
}));
