var assert = require('assert');
var Catalog = require('../js/catalog');
var Codes = require('../js/codes');
var Maze = require('../js/maze');
var Model = require('../js/model');
var Impose = require('../js/impose');
var Layout = require('../js/layout');
var Pdf = require('../js/pdf');
var Backup = require('../js/backup');
var Hand = require('../js/hand');

function tFor(lang) {
  var pack = lang === 'pt' ? Catalog.pt : Catalog.en;
  return function (key) { return pack[key] || Catalog.en[key] || key; };
}

assert.strictEqual(Catalog.keys.length, Object.keys(Catalog.pt).length);
Catalog.keys.forEach(function (key) {
  assert.ok(Catalog.en[key], key);
  assert.ok(Catalog.pt[key], key);
});

var camp = Codes.reading('Camp 12', 'hieroglyphs');
assert.strictEqual(camp.text, 'CAMP \u25a1\u25a1');
assert.strictEqual(camp.warnings.length, 2);

var morse = Codes.reading('Camp 12', 'morse');
assert.strictEqual(morse.text, 'CAMP 12');
assert.strictEqual(morse.warnings.length, 0);
assert.strictEqual(Codes.reading('a  b', 'morse').text, 'A  B');

var accent = Codes.reading('maçã', 'hieroglyphs');
assert.ok(accent.warnings.some(function (w) { return w.ch === 'ç'; }));
assert.ok(accent.warnings.some(function (w) { return w.ch === 'ã'; }));
assert.ok(accent.text.indexOf('\u25a1') !== -1);
assert.strictEqual(Codes.reading('maçã', 'morse').warnings.length, 2);
assert.strictEqual(Codes.reading('The tomb door faces the morning sun.', 'hieroglyphs').warnings.length, 0);
assert.strictEqual(Codes.reading('A porta olha para o sol.', 'hieroglyphs').warnings.length, 0);

var mazeA = Maze.generate(1001);
var mazeB = Maze.generate(1001);
assert.deepStrictEqual(mazeA, mazeB);
assert.ok(Maze.reachable(mazeA));
assert.ok(Maze.valid(mazeA));
var mazeLarge = Maze.generate(1001, 18, 20);
var mazeHuge = Maze.generate(1001, 27, 30);
assert.ok(Maze.valid(mazeLarge));
assert.ok(Maze.valid(mazeHuge));
function mazeCells(maze) {
  var n = 0;
  maze.mask.forEach(function (row) {
    row.forEach(function (on) { if (on) n += 1; });
  });
  return n;
}
assert.ok(mazeCells(mazeLarge) >= mazeCells(mazeA) * 3.5);
var mazeScene = Layout.pageScene(Model.starter().pages[5], { t: tFor('en'), forPrint: true, index: 5, paper: 'white' });
assert.ok(mazeScene.items.some(function (item) { return item.op === 'rect' && item.fill === '#24180f'; }));
var starterMaze = Model.starter().pages[5].maze;
var mazeCell = 85 / starterMaze.cols;
var mazeBottom = 28 + starterMaze.rows * mazeCell;
var entranceX = 10 + (starterMaze.entrance.c + 0.5) * mazeCell;
var goalX = 10 + (starterMaze.goal.c + 0.5) * mazeCell;
var goalY = 28 + (starterMaze.goal.r + 0.5) * mazeCell;
assert.ok(mazeScene.items.some(function (item) {
  return item.op === 'path' && item.fill === '#8d3b24' && Math.abs(item.x - entranceX) < 0.05 && Math.abs(item.y - mazeBottom) < 0.05;
}));
assert.ok(mazeScene.items.some(function (item) {
  return item.op === 'path' && item.fill === '#e2b84a' && Math.abs(item.x - goalX) < 0.05 && Math.abs(item.y - goalY) < 0.05;
}));
assert.ok(!mazeScene.items.some(function (item) { return item.op === 'circle' && item.fill === '#e2b84a'; }));
assert.notDeepStrictEqual(Maze.generate(1001).h, Maze.generate(2002).h);

var book = Model.starter();
assert.strictEqual(book.pages.length, 16);
assert.strictEqual(book.paper, 'white');
assert.deepStrictEqual(book.pages.map(function (p) { return p.type; }), [
  'cover', 'rules', 'tasks', 'checklist', 'message', 'maze', 'maze', 'fieldNotes', 'finds', 'coloring', 'baal', 'fountain', 'hieroglyphs', 'roman', 'mayan', 'back'
]);
assert.ok(!book.pages.some(function (page) { return page.type === 'morse' || page.type === 'lions'; }));
function pageOf(source, type) {
  var found = null;
  source.pages.forEach(function (page) { if (page.type === type) found = page; });
  return found;
}
assert.ok(!pageOf(book, 'hieroglyphs').variant);
book.pages.forEach(function (page, index) {
  var scene = Layout.pageScene(page, { t: tFor('en'), forPrint: true, index: index, paper: 'white' });
  assert.ok(!scene.items.some(function (item) {
    return item.op === 'circle' && item.cx === 97 && item.cy === 8;
  }));
});
var oldBook = Model.clone(book);
oldBook.pages = oldBook.pages.filter(function (page) { return page.type !== 'coloring'; });
delete oldBook.coloringKept;
assert.strictEqual(Model.ensureColoring(oldBook), true);
assert.strictEqual(oldBook.pages.filter(function (page) { return page.type === 'coloring'; }).length, 1);
assert.strictEqual(oldBook.pages[oldBook.pages.map(function (page) { return page.type; }).indexOf('rules') - 1].type, 'coloring');
assert.strictEqual(Model.ensureColoring(oldBook), false);
var keptLions = Model.clone(book);
keptLions.pages = keptLions.pages.filter(function (page) { return page.type !== 'lions'; });
delete keptLions.lionsKept;
assert.strictEqual(Model.ensureLions(keptLions), true);
assert.strictEqual(keptLions.pages.filter(function (page) { return page.type === 'lions'; }).length, 1);
assert.strictEqual(keptLions.pages[keptLions.pages.map(function (page) { return page.type; }).indexOf('rules') - 1].type, 'lions');
assert.strictEqual(Model.ensureLions(keptLions), false);
var colorScene = Layout.pageScene(pageOf(book, 'coloring'), { t: tFor('en'), forPrint: true, index: 9, paper: 'white' });
assert.ok(colorScene.items.some(function (item) { return item.op === 'image' && item.name === 'colar'; }));
var baalScene = Layout.pageScene(pageOf(book, 'baal'), { t: tFor('en'), forPrint: true, index: 10, paper: 'white' });
assert.ok(baalScene.items.some(function (item) { return item.op === 'image' && item.name === 'baal' && item.h > item.w; }));
var zlib = require('zlib');
var Colar = require('../js/colar');
var Baal = require('../js/baal');
function bitInkShare(picture) {
  var raw = zlib.inflateSync(Buffer.from(picture.bits, 'base64'));
  var stride = Math.ceil(picture.w / 8);
  var ink = 0;
  var y;
  var x;
  for (y = 0; y < picture.h; y++) {
    for (x = 0; x < picture.w; x++) {
      if (((raw[y * stride + (x >> 3)] >> (7 - (x % 8))) & 1) === 0) ink += 1;
    }
  }
  return ink / (picture.w * picture.h);
}
assert.ok(bitInkShare(Colar) < 0.12);
assert.ok(bitInkShare(Baal) < 0.12, 'Baal PDF bits must drop gray anti-alias, not paint it as ink');
assert.ok(bitInkShare(Baal) > 0.02);
var fountainScene = Layout.pageScene(pageOf(book, 'fountain'), { t: tFor('en'), forPrint: true, index: 11, paper: 'white' });
assert.ok(fountainScene.items.some(function (item) { return item.op === 'image' && item.name === 'fountain'; }));
var romanScene = Layout.pageScene(pageOf(book, 'roman'), { t: tFor('en'), forPrint: true, index: 13, paper: 'white' });
assert.ok(romanScene.items.some(function (item) { return item.op === 'image' && item.name === 'roman'; }));
assert.ok(romanScene.items.some(function (item) { return (item.op === 'text' || item.op === 'hand') && item.text === 'XIV'; }));
assert.ok(!romanScene.issues.length);
var mayanScene = Layout.pageScene(pageOf(book, 'mayan'), { t: tFor('en'), forPrint: true, index: 14, paper: 'white' });
assert.ok(mayanScene.items.some(function (item) { return item.op === 'image' && item.name === 'mayan'; }));
var mayanDots = mayanScene.items.filter(function (item) { return item.op === 'circle' && item.r < 2; });
assert.strictEqual(mayanDots.length, 4);
mayanDots.forEach(function (item) {
  assert.ok(Math.abs(item.cy - mayanDots[0].cy) < 0.01);
});
var mayanXs = mayanDots.map(function (item) { return item.cx; }).sort(function (a, b) { return a - b; });
assert.ok(mayanXs[3] - mayanXs[0] > mayanDots[0].r * 4);
assert.strictEqual(mayanScene.items.filter(function (item) { return item.op === 'rect' && item.fill === 'none' && item.w > 4 && item.w < 20; }).length, 2);
assert.ok(!mayanScene.issues.length);
var zeroPage = Model.makePage('mayan');
Model.setText(zeroPage.fields.sample, '0');
var zeroScene = Layout.pageScene(zeroPage, { t: tFor('en'), forPrint: true, index: 0, paper: 'white' });
assert.ok(zeroScene.items.some(function (item) { return item.op === 'path'; }));
assert.ok(!zeroScene.issues.length);
function mayanIssue(sample) {
  var page = Model.makePage('mayan');
  Model.setText(page.fields.sample, sample);
  return Layout.pageScene(page, { t: tFor('en'), forPrint: true, index: 0, paper: 'white' }).issues.some(function (issue) {
    return issue.kind === 'code';
  });
}
assert.strictEqual(mayanIssue('20'), true);
assert.strictEqual(mayanIssue('14a'), true);
var lionScene = Layout.pageScene(Model.makePage('lions'), { t: tFor('en'), forPrint: true, index: 0, paper: 'white' });
var lionImage = null;
lionScene.items.forEach(function (item) {
  if (item.op === 'image' && item.name === 'lions') lionImage = item;
});
assert.ok(lionImage);
assert.strictEqual(lionImage.turn, 90);
assert.ok(lionImage.h > lionImage.w);
assert.ok(Layout.svg(lionScene).indexOf('rotate(90)') !== -1);
var digitScene = Layout.pageScene(Model.makePage('morse', 'digits'), { t: tFor('en'), forPrint: true, index: 0, paper: 'white' });
function morseHit(item) {
  if (item.op === 'circle') return { x: item.cx, y: item.cy };
  if (item.op === 'rect' && item.h < 2 && item.w > 1) return { x: item.x, y: item.y + item.h / 2 };
  return null;
}
'0123456789'.split('').forEach(function (ch) {
  var label = null;
  digitScene.items.forEach(function (item) {
    if ((item.op === 'text' || item.op === 'hand') && item.text === ch) label = item;
  });
  assert.ok(label, ch);
  var mid = label.y - label.size * 0.33;
  var aligned = digitScene.items.some(function (item) {
    var hit = morseHit(item);
    return hit && hit.x > label.x && hit.x < label.x + 24 && Math.abs(hit.y - mid) < 0.6;
  });
  assert.ok(aligned, ch);
});
'.,?!'.split('').forEach(function (ch) {
  var label = null;
  digitScene.items.forEach(function (item) {
    if ((item.op === 'text' || item.op === 'hand') && item.text === ch) label = item;
  });
  assert.ok(label, ch);
  var under = digitScene.items.some(function (item) {
    var hit = morseHit(item);
    return hit && hit.y > label.y && hit.y < label.y + 8 && Math.abs(hit.x - label.x) < 16;
  });
  assert.ok(under, ch);
});
assert.ok(Layout.svg(digitScene).indexOf('scale(0.0042') !== -1);
assert.strictEqual(book.pages[4].fields.body.encoding, 'hieroglyphs');
var twin = Model.clone(book);
var extra = Model.clone(pageOf(book, 'hieroglyphs'));
extra.id = 'old-nz';
extra.variant = 'nz';
extra.fields.sample.seed = 'seed.glyph.sample.nz';
var glyphAt = twin.pages.map(function (page) { return page.type; }).indexOf('hieroglyphs');
twin.pages.splice(glyphAt + 1, 0, extra);
assert.strictEqual(Model.singleGlyphChart(twin), true);
assert.strictEqual(twin.pages.filter(function (page) { return page.type === 'hieroglyphs'; }).length, 1);
assert.ok(!pageOf(twin, 'hieroglyphs').variant);
Model.seedKeys(book).forEach(function (key) {
  assert.ok(Catalog.en[key], key);
  assert.ok(Catalog.pt[key], key);
});

var title = book.pages[0].fields.title;
assert.strictEqual(Model.textOf(title, tFor('en')), 'Archaeology Camp');
assert.strictEqual(Model.textOf(title, tFor('pt')), 'Campo de Arqueologia');
Model.setText(title, 'My dig');
assert.strictEqual(Model.textOf(title, tFor('pt')), 'My dig');

assert.strictEqual(Impose.slots(8, 0).front.join(','), '8,1,6,3');
assert.strictEqual(Impose.slots(8, 0).back.join(','), '2,7,4,5');
assert.strictEqual(Impose.slots(16, 0).front.join(','), '16,1,14,3');
assert.strictEqual(Impose.slots(16, 0).back.join(','), '2,15,4,13');
assert.strictEqual(Impose.slots(16, 1).front.join(','), '12,5,10,7');
assert.strictEqual(Impose.slots(16, 1).back.join(','), '6,11,8,9');
assert.strictEqual(Impose.padCount(12), 16);
var seen = {};
Impose.sheets(16).forEach(function (side) {
  side.cells.forEach(function (num) { seen[num] = true; });
});
for (var n = 1; n <= 16; n++) assert.ok(seen[n], 'missing ' + n);

function issuesFor(lang) {
  var found = [];
  book.pages.forEach(function (page, index) {
    var sc = Layout.pageScene(page, { t: tFor(lang), showWords: false, forPrint: true, index: index });
    sc.issues.forEach(function (issue) {
      found.push(lang + ' ' + page.type + ' ' + issue.field + ' ' + issue.kind);
    });
  });
  return found;
}
var enIssues = issuesFor('en');
var ptIssues = issuesFor('pt');
assert.deepStrictEqual(enIssues, [], enIssues.join('; '));
assert.deepStrictEqual(ptIssues, [], ptIssues.join('; '));

var crowded = Model.clone(book.pages[4]);
Model.setText(crowded.fields.body, 'THIS MESSAGE IS FAR TOO LONG FOR A TINY PAGE BECAUSE EVERY WORD IS LONGWINDED AND THE SIGNS NEED ROOM THE TOMB THE SUN THE SAND THE WALL THE DOOR THE POT THE PEG THE HAT THE MAP THE DIG THE CAMP THE CREW THE SHADE THE STONE');
var crowdedScene = Layout.pageScene(crowded, { t: tFor('en'), forPrint: true, index: 4 });
assert.ok(crowdedScene.issues.some(function (issue) { return issue.kind === 'overflow' && issue.field === 'body'; }));

Model.setText(book.pages[4].fields.body, 'maçã');
var blocked = Layout.pageScene(book.pages[4], { t: tFor('en'), forPrint: true, index: 4 });
assert.ok(blocked.issues.some(function (issue) { return issue.kind === 'code'; }));
var shown = Layout.pageScene(book.pages[4], { t: tFor('en'), showWords: true, forPrint: false, index: 4 });
assert.ok(shown.items.some(function (item) { return item.op === 'hand' && item.text.indexOf('maçã') !== -1; }));
assert.ok(shown.issues.some(function (issue) { return issue.kind === 'code'; }));

var scenes = Layout.bookletScenes(Model.starter(), { t: tFor('en') });
assert.strictEqual(scenes[0].paper, '#ffffff');
assert.strictEqual(scenes[0].items[0].fill, '#ffffff');
var sandBook = Model.starter();
sandBook.paper = 'sand';
var sandSheets = Pdf.impose(Layout.bookletScenes(sandBook, { t: tFor('en') }));
var sandPages = 0;
sandSheets.forEach(function (sheet) {
  sheet.items.forEach(function (item) {
    if (item.op === 'rect' && item.w === 105 && item.h === 148) {
      sandPages += 1;
      assert.strictEqual(item.fill, '#f4e7c8');
    }
  });
});
assert.strictEqual(sandPages, 16);
var sheets = Pdf.impose(scenes);
scenes.forEach(function (scene) {
  var edge = scene.items[0];
  assert.strictEqual(edge.op, 'rect');
  assert.strictEqual(edge.w, 105);
  assert.strictEqual(edge.h, 148);
  assert.ok(!edge.stroke, 'page outline');
});
var shortBook = { paper: 'white', pages: [Model.makePage('rules')] };
var shortSheets = Pdf.impose(Layout.bookletScenes(shortBook, { t: tFor('en') }));
var barePages = 0;
shortSheets.forEach(function (sheet) {
  sheet.items.forEach(function (item) {
    if (item.op === 'rect' && item.w === 105 && item.h === 148) {
      barePages += 1;
      assert.ok(!item.stroke, 'blank outline');
    }
  });
});
assert.strictEqual(barePages, 8);
assert.strictEqual(sheets.length, 4);
assert.strictEqual(sheets[0].w, 210);
assert.strictEqual(sheets[0].h, 297);
var bytes = Pdf.scenesToPdf(sheets, 'Archaeology Camp Guide');
var pdf = Buffer.from(bytes).toString('latin1');
assert.ok(pdf.indexOf('%PDF-1.4') === 0);
assert.ok(pdf.indexOf('/ImColar') !== -1);
assert.ok(pdf.indexOf('/ImBaal') !== -1);
assert.ok(pdf.indexOf('/ImFountain') !== -1);
assert.ok(pdf.indexOf('/ImRoman') !== -1);
assert.ok(pdf.indexOf('/ImMayan') !== -1);
assert.ok(pdf.indexOf('/ImSign') !== -1);
assert.ok(pdf.indexOf('/ImLions') === -1);
var lionOnly = { paper: 'white', pages: [Model.makePage('lions')] };
var lionPdf = Buffer.from(Pdf.scenesToPdf(Pdf.impose(Layout.bookletScenes(lionOnly, { t: tFor('en') })), 'Lions')).toString('latin1');
assert.ok(lionPdf.indexOf('/ImLions') !== -1);
assert.ok(pdf.indexOf('/ImLaura') !== -1);

function headerRule(scene) {
  return scene.items.some(function (item) {
    return item.op === 'rect' && item.h <= 0.4 && item.w >= 80 && item.y < 26;
  });
}
['rules', 'tasks', 'checklist', 'message', 'finds', 'fieldNotes'].forEach(function (type) {
  var scene = Layout.pageScene(pageOf(book, type), { t: tFor('en'), forPrint: true, index: 1, paper: 'white' });
  assert.strictEqual(headerRule(scene), false, type);
});
assert.strictEqual(headerRule(Layout.pageScene(Model.makePage('morse', 'letters'), { t: tFor('en'), forPrint: true, index: 1, paper: 'white' })), false);

function lineHand(scene, start) {
  var found = null;
  scene.items.forEach(function (item) {
    if (!found && item.op === 'hand' && item.text.indexOf(start) === 0) found = item;
  });
  return found;
}
var rulesScene = Layout.pageScene(pageOf(book, 'rules'), { t: tFor('en'), forPrint: true, index: 1, paper: 'white' });
var bullet = null;
rulesScene.items.forEach(function (item) {
  if (!bullet && item.op === 'circle') bullet = item;
});
var ruleLine = lineHand(rulesScene, 'Look closely');
assert.ok(Math.abs(bullet.cy - (ruleLine.y - ruleLine.size * 0.24)) < 0.35);
var taskScene = Layout.pageScene(pageOf(book, 'tasks'), { t: tFor('en'), forPrint: true, index: 2, paper: 'white' });
var taskBox = null;
taskScene.items.forEach(function (item) {
  if (!taskBox && item.op === 'rect' && item.w === 4.2) taskBox = item;
});
var taskLine = lineHand(taskScene, 'Walk the marked');
assert.ok(Math.abs((taskBox.y + taskBox.h / 2) - (taskLine.y - taskLine.size * 0.24)) < 0.35);

var marked = Layout.bookletScenes(Model.starter(), { t: tFor('en'), corner: true });
assert.strictEqual(marked[0].items.some(function (item) { return item.name === 'laura'; }), false);
assert.strictEqual(marked[1].items.some(function (item) { return item.name === 'laura' && item.w < 20; }), true);
var backMarked = marked[marked.length - 1];
var wideLaura = null;
backMarked.items.forEach(function (item) {
  if (item.op === 'image' && item.name === 'laura') wideLaura = item;
});
assert.ok(wideLaura);
assert.ok(Math.abs(wideLaura.w - 52.5) < 0.2);
assert.ok(!backMarked.items.some(function (item) { return item.op === 'image' && item.name === 'laura' && item.w < 20; }));
assert.ok(!backMarked.items.some(function (item) { return item.op === 'hand' && item.text === '16'; }));
var smallLaura = 0;
Pdf.impose(marked).forEach(function (sheet) {
  sheet.items.forEach(function (item) {
    if (item.op === 'image' && item.name === 'laura' && item.w < 20) smallLaura += 1;
  });
});
assert.strictEqual(smallLaura, 14);
var Sign = require('../js/sign');
function thanksInside(lang, phrase) {
  var scene = Layout.pageScene(pageOf(book, 'back'), { t: tFor(lang), forPrint: true, index: 15, paper: 'white' });
  assert.ok(!scene.issues.length, lang);
  var sign = null;
  scene.items.forEach(function (item) {
    if (item.op === 'image' && item.name === 'sign') sign = item;
  });
  var board = {
    x: sign.x + Sign.board.x * sign.w,
    y: sign.y + Sign.board.y * sign.h,
    w: Sign.board.w * sign.w,
    h: Sign.board.h * sign.h
  };
  var hands = scene.items.filter(function (item) {
    return item.op === 'hand' && phrase.indexOf(item.text) !== -1;
  });
  assert.ok(hands.length, lang);
  hands.forEach(function (item) {
    assert.ok(item.x >= board.x - 0.2, lang);
    assert.ok(item.y >= board.y, lang);
    assert.ok(item.y <= board.y + board.h + 0.4, lang);
  });
}
thanksInside('en', 'Thank you for coming to my party!');
thanksInside('pt', 'Obrigada por terem vindo!');
var savedBack = Model.starter();
var oldBack = pageOf(savedBack, 'back');
delete oldBack.fields.thanks;
assert.strictEqual(Model.ensureBackThanks(savedBack), true);
assert.strictEqual(Model.textOf(oldBack.fields.thanks, tFor('pt')), 'Obrigada por terem vindo!');
assert.strictEqual(Model.fieldList(oldBack)[0].key, 'thanks');
assert.strictEqual(Model.ensureBackThanks(savedBack), false);
var markedPdf = Buffer.from(Pdf.scenesToPdf(Pdf.impose(marked), 'Laura')).toString('latin1');
assert.ok(markedPdf.indexOf('/ImLaura') !== -1);
assert.ok(markedPdf.indexOf('/SMask') !== -1);
var xobj = pdf.match(/\/XObject <<([^>]+)>>/);
assert.ok(xobj);
var imageRefs = {};
xobj[1].trim().split(' ').reduce(function (name, token) {
  if (name) {
    imageRefs[name] = token;
    return '';
  }
  return token.charAt(0) === '/' ? token : '';
}, '');
assert.ok(imageRefs['/ImChart']);
assert.ok(imageRefs['/ImS']);
assert.notStrictEqual(imageRefs['/ImChart'], imageRefs['/ImS']);
var chartObj = pdf.match(new RegExp(imageRefs['/ImChart'] + ' 0 obj\\n([\\s\\S]*?)\\nendobj'));
assert.ok(chartObj[1].indexOf('/DCTDecode') !== -1);
assert.ok(pdf.indexOf('/ImChart Do') !== -1);
assert.ok(imageRefs['/ImCover']);
assert.notStrictEqual(imageRefs['/ImCover'], imageRefs['/ImChart']);
var coverPdf = pdf.match(new RegExp(imageRefs['/ImCover'] + ' 0 obj\\n<<([^>]+)>>'));
assert.ok(coverPdf[1].indexOf('/FlateDecode') !== -1);
assert.ok(coverPdf[1].indexOf('/SMask') !== -1);
var coverScene = Layout.pageScene(Model.starter().pages[0], { t: tFor('en'), forPrint: true, index: 0, paper: 'white' });
var coverImage = null;
coverScene.items.forEach(function (item) {
  if (item.op === 'image' && item.name === 'cover') coverImage = item;
});
assert.ok(coverImage);
coverScene.items.forEach(function (item) {
  if (item.op === 'text' || item.op === 'hand') assert.ok(item.y < coverImage.y + coverImage.h / 4, item.text + ' ' + item.y);
});
assert.strictEqual(pdf.split('/Type /Page ').length - 1, 4);
assert.ok(pdf.indexOf('595.276') !== -1 || pdf.indexOf('595.275') !== -1);
assert.ok(pdf.indexOf('841.89') !== -1);

var packed = Backup.pack(Model.starter(), { language: 'pt', collapsed: { pages: true, editor: false } });
var checked = Backup.validate(packed);
assert.strictEqual(checked.ok, true);
assert.strictEqual(checked.preferences.language, 'pt');
assert.strictEqual(checked.preferences.corner, false);
var again = Backup.validate(JSON.parse(JSON.stringify(packed)));
assert.strictEqual(again.ok, true);
assert.deepStrictEqual(Backup.preferenceChanges({ language: 'en' }, checked.preferences)[0].to, 'pt');
var bad = Backup.validate({ app: 'other', schema: 1, booklet: { pages: [] } });
assert.strictEqual(bad.ok, false);
var broken = Backup.pack(Model.starter(), { language: 'en' });
broken.booklet.pages[6].maze.h[0][0] = 'nope';
assert.strictEqual(Backup.validate(broken).ok, false);
var oddPaper = Backup.pack(Model.starter(), { language: 'en' });
oddPaper.booklet.paper = 'ink';
assert.strictEqual(Backup.validate(oddPaper).ok, false);
var Glyphs = require('../js/glyphs');
assert.ok(Glyphs.A.w > 20 && Glyphs.A.h > 20);
assert.strictEqual(Glyphs.A.png.indexOf('iVBOR'), 0);
assert.ok(Glyphs.Z.mask.length > 10);

var moved = Model.starter();
var first = moved.pages[0].id;
Model.movePage(moved, 0, 1);
assert.strictEqual(moved.pages[1].id, first);
Model.deletePage(moved, 1);
assert.ok(moved.pages.every(function (page) { return page.id !== first; }));
var added = Model.addPage(moved, 'maze');
assert.strictEqual(added.ok, true);
assert.ok(Maze.valid(added.page.maze));
var copy = Model.duplicatePage(moved, moved.pages.length - 1);
assert.notStrictEqual(copy.page.id, added.page.id);
assert.deepStrictEqual(copy.page.maze, added.page.maze);

var notesPage = pageOf(book, 'fieldNotes');
var rulesPage = pageOf(book, 'rules');
assert.strictEqual(notesPage.rows.length, 3);
assert.strictEqual(rulesPage.rows.length, 4);
assert.ok(!notesPage.fields.n1);
assert.ok(!rulesPage.fields.r1);
var notesScene = Layout.pageScene(notesPage, { t: tFor('en'), forPrint: true, index: 7, paper: 'white' });
assert.ok(!notesScene.issues.length);
var noteRules = notesScene.items.filter(function (item) {
  return item.op === 'rect' && item.h === 0.25 && item.w >= 80;
}).map(function (item) { return item.y; });
assert.ok(Math.abs(noteRules[0] - 30.2) < 0.05);
assert.ok(noteRules.length > 3);
noteRules.forEach(function (y, i) {
  if (i) assert.ok(Math.abs(y - noteRules[i - 1] - 8) < 0.05);
});
var wrappedNote = Model.makePage('fieldNotes');
Model.setText(wrappedNote.rows[0].note, 'This note is deliberately long enough to wrap onto a second line of the field page.');
var wrappedScene = Layout.pageScene(wrappedNote, { t: tFor('en'), forPrint: true, index: 7, paper: 'white' });
assert.ok(wrappedScene.issues.some(function (issue) {
  return issue.kind === 'overflow' && issue.field.indexOf(':note') !== -1;
}));
var oldNotes = {
  id: 'old-notes',
  type: 'fieldNotes',
  fields: {
    title: { seed: 'seed.notes.title', text: null, encoding: 'plain' },
    n1: { seed: null, text: 'Cave', encoding: 'plain' },
    n2: { seed: null, text: 'Pot', encoding: 'plain' }
  },
  rows: []
};
var oldRules = {
  id: 'old-rules',
  type: 'rules',
  fields: {
    title: { seed: 'seed.rules.title', text: null, encoding: 'plain' },
    r1: { seed: null, text: 'Stay together', encoding: 'plain' }
  },
  rows: []
};
var savedLines = { revision: 4, pages: [oldNotes, oldRules] };
assert.strictEqual(Model.ensureItemRows(savedLines), true);
assert.strictEqual(savedLines.revision, 5);
assert.strictEqual(oldNotes.rows.length, 2);
assert.strictEqual(oldNotes.rows[0].note.text, 'Cave');
assert.strictEqual(oldRules.rows[0].rule.text, 'Stay together');
assert.ok(!oldNotes.fields.n1);
assert.ok(!oldRules.fields.r1);
assert.strictEqual(Model.ensureItemRows(savedLines), false);
var addedNote = Model.addRow(notesPage);
assert.strictEqual(addedNote.ok, true);
assert.strictEqual(notesPage.rows.length, 4);
var fullRules = Model.makePage('rules');
assert.strictEqual(Model.addRow(fullRules).ok, true);
var fiveRules = Layout.pageScene(fullRules, { t: tFor('en'), forPrint: true, index: 1, paper: 'white' });
assert.ok(fiveRules.issues.some(function (issue) { return issue.kind === 'overflow' && issue.field === 'rows'; }));
var fullNotes = Model.makePage('fieldNotes');
while (fullNotes.rows.length < 14) Model.addRow(fullNotes);
var fourteenNotes = Layout.pageScene(fullNotes, { t: tFor('en'), forPrint: true, index: 7, paper: 'white' });
assert.ok(!fourteenNotes.issues.some(function (issue) { return issue.field === 'rows'; }));
Model.addRow(fullNotes);
var fifteenNotes = Layout.pageScene(fullNotes, { t: tFor('en'), forPrint: true, index: 7, paper: 'white' });
assert.ok(fifteenNotes.issues.some(function (issue) { return issue.kind === 'overflow' && issue.field === 'rows'; }));
var capped = Model.makePage('fieldNotes');
while (capped.rows.length < Model.LIMITS.rows) Model.addRow(capped);
assert.strictEqual(Model.addRow(capped).ok, false);

var mazeBook = Model.starter();
var beforeMazes = mazeBook.pages.filter(function (page) { return page.type === 'maze'; });
assert.strictEqual(beforeMazes.length, 2);
var beforeWalls = beforeMazes.map(function (page) { return JSON.stringify(page.maze.h); });
var beforeSizes = beforeMazes.map(function (page) { return Model.mazeSizeOf(page); });
var beforeTitles = beforeMazes.map(function (page) { return page.fields.title.seed; });
Model.setMazeSize(beforeMazes[1], 'large');
var refreshed = Model.reseedMazes(mazeBook);
assert.strictEqual(refreshed.ok, true);
assert.strictEqual(refreshed.count, 2);
assert.strictEqual(Model.mazeSizeOf(beforeMazes[0]), beforeSizes[0]);
assert.strictEqual(Model.mazeSizeOf(beforeMazes[1]), 'large');
assert.strictEqual(beforeMazes[1].maze.cols, 18);
assert.strictEqual(beforeMazes[0].fields.title.seed, beforeTitles[0]);
assert.strictEqual(beforeMazes[1].fields.title.seed, beforeTitles[1]);
assert.notStrictEqual(JSON.stringify(beforeMazes[0].maze.h), beforeWalls[0]);
assert.ok(Maze.valid(beforeMazes[0].maze));
assert.ok(Maze.valid(beforeMazes[1].maze));
assert.strictEqual(Model.reseedMazes({ pages: [Model.makePage('cover')] }).ok, false);

assert.ok(Hand.glyphs.A.d.length > 10);
assert.ok(Hand.glyphs['ç'].w > 0);
assert.ok(Hand.glyphs['ã'].d.length > 10);

console.log('logic ok', scenes.length, 'pages', sheets.length, 'sheets', pdf.length, 'pdf bytes');
