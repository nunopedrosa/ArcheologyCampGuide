/* Children's hieroglyph alphabet, one picture per letter, and ITU Morse. Not a scholarly transcription. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampCodes = api;
}(typeof window !== 'undefined' ? window : global, function () {
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var SIGNS = {};
  var i;
  for (i = 0; i < LETTERS.length; i++) SIGNS[LETTERS.charAt(i)] = 1;

  var MORSE = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
    K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
    U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.',
    '(': '-.--.', ')': '-.--.-', '-': '-....-', "'": '.----.', '"': '.-..-.'
  };

  var MARKS = { '.': 1, ',': 1, '?': 1, '!': 1, "'": 1, '"': 1, '-': 1, '/': 1, '(': 1, ')': 1 };

  function encode(text, kind) {
    var src = String(text == null ? '' : text);
    var parts = [];
    var warnings = [];
    var n;
    for (n = 0; n < src.length; n++) {
      var ch = src.charAt(n);
      if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src.charAt(n + 1) === '\n') n += 1;
        parts.push({ t: 'break' });
        continue;
      }
      if (ch === ' ' || ch === '\t') {
        parts.push({ t: 'space' });
        continue;
      }
      var key = ch.toUpperCase();
      if (kind === 'hieroglyphs') {
        if (SIGNS[key]) parts.push({ t: 'glyph', ch: ch, letter: key });
        else if (MARKS[ch]) parts.push({ t: 'mark', ch: ch, letter: ch });
        else {
          parts.push({ t: 'box', ch: ch });
          warnings.push({ index: n, ch: ch });
        }
      } else if (kind === 'morse') {
        var pattern = MORSE[key] || MORSE[ch];
        if (pattern) parts.push({ t: 'morse', ch: ch, letter: MORSE[key] ? key : ch, code: pattern });
        else {
          parts.push({ t: 'box', ch: ch });
          warnings.push({ index: n, ch: ch });
        }
      } else {
        parts.push({ t: 'char', ch: ch });
      }
    }
    return { parts: parts, warnings: warnings };
  }

  function reading(text, kind) {
    var coded = encode(text, kind);
    var out = '';
    coded.parts.forEach(function (part) {
      if (part.t === 'space') out += ' ';
      else if (part.t === 'break') out += '\n';
      else if (part.t === 'box') out += '\u25a1';
      else if (part.t === 'char' || part.t === 'mark') out += part.ch;
      else out += part.letter;
    });
    return { text: out, warnings: coded.warnings, parts: coded.parts };
  }

  function warningChars(warnings) {
    var seen = [];
    warnings.forEach(function (w) {
      if (seen.indexOf(w.ch) === -1) seen.push(w.ch);
    });
    return seen;
  }

  return {
    SIGNS: SIGNS,
    MORSE: MORSE,
    encode: encode,
    reading: reading,
    warningChars: warningChars,
    BOX: '\u25a1'
  };
}));
