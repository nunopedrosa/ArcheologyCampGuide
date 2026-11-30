/* Booklet document: page templates, seeds, and edits. */
(function (root, factory) {
  var Maze = root.CampMaze || require('./maze');
  var api = factory(Maze);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampModel = api;
}(typeof window !== 'undefined' ? window : global, function (Maze) {
  var LIMITS = { pages: 48, chars: 500, rows: 20, maze: 21 };
  var TYPES = ['cover', 'hieroglyphs', 'roman', 'mayan', 'morse', 'message', 'maze', 'fieldNotes', 'tasks', 'checklist', 'finds', 'coloring', 'baal', 'fountain', 'lions', 'rules', 'back'];
  var PAPERS = [
    { id: 'white', fill: '#ffffff' },
    { id: 'sand', fill: '#f4e7c8' },
    { id: 'sky', fill: '#e7f1f8' }
  ];
  var ENCODINGS = ['plain', 'hieroglyphs', 'morse'];
  var seq = 0;

  function nid(prefix) {
    seq += 1;
    return prefix + seq.toString(36) + Math.floor(Math.random() * 46656).toString(36);
  }

  function field(seed, encoding) {
    return { seed: seed || null, text: null, encoding: encoding || 'plain' };
  }

  function knownPaper(id) {
    var i;
    for (i = 0; i < PAPERS.length; i++) if (PAPERS[i].id === id) return true;
    return false;
  }

  function paperFill(id) {
    var i;
    for (i = 0; i < PAPERS.length; i++) if (PAPERS[i].id === id) return PAPERS[i].fill;
    return PAPERS[0].fill;
  }

  function blankField() {
    return { seed: null, text: '', encoding: 'plain' };
  }

  function textOf(item, t) {
    if (!item) return '';
    if (item.text == null) {
      if (item.seed && t) return String(t(item.seed));
      return '';
    }
    return String(item.text);
  }

  function setText(item, value) {
    var next = String(value == null ? '' : value);
    if (next.length > LIMITS.chars) next = next.slice(0, LIMITS.chars);
    item.text = next;
    return next.length === String(value == null ? '' : value).length;
  }

  function setEncoding(item, encoding) {
    if (ENCODINGS.indexOf(encoding) === -1) return false;
    item.encoding = encoding;
    return true;
  }

  function countVariant(pages, type, variant) {
    var n = 0;
    pages.forEach(function (page) {
      if (page.type === type && page.variant === variant) n += 1;
    });
    return n;
  }

  function nextVariant(pages, type) {
    if (type === 'morse') {
      return countVariant(pages, type, 'letters') <= countVariant(pages, type, 'digits') ? 'letters' : 'digits';
    }
    return null;
  }

  function kitRow(seed) {
    return { id: nid('r'), item: field(seed, 'plain') };
  }

  function noteRow(item) {
    return { id: nid('r'), note: item };
  }

  function ruleRow(item) {
    return { id: nid('r'), rule: item };
  }

  function findsRow() {
    return { id: nid('r'), object: blankField(), place: blankField() };
  }

  function makePage(type, variant, mazeSeed) {
    var page = { id: nid('p'), type: type, fields: {}, rows: [] };
    if (type === 'cover') {
      page.fields.title = field('seed.cover.title');
      page.fields.dateLine = field('seed.cover.date');
      page.fields.tagline = field('seed.cover.tagline');
    } else if (type === 'hieroglyphs') {
      page.fields.title = field('seed.glyph.title');
      page.fields.sample = field('seed.glyph.sample.am');
    } else if (type === 'roman') {
      page.fields.title = field('seed.roman.title');
      page.fields.sample = field('seed.roman.sample');
    } else if (type === 'mayan') {
      page.fields.title = field('seed.mayan.title');
      page.fields.sample = field('seed.mayan.sample');
    } else if (type === 'back') {
      page.fields.thanks = field('back.thanks');
    } else if (type === 'morse') {
      page.variant = variant === 'digits' ? 'digits' : 'letters';
      page.fields.title = field(page.variant === 'digits' ? 'seed.morse.title.digits' : 'seed.morse.title.letters');
      page.fields.sample = field(page.variant === 'digits' ? 'seed.morse.sample.digits' : 'seed.morse.sample.letters');
    } else if (type === 'message') {
      page.fields.title = field('seed.message.title');
      page.fields.hint = field('seed.message.hint');
      page.fields.body = field('seed.message.body', 'hieroglyphs');
    } else if (type === 'maze') {
      page.fields.title = field('seed.maze.title');
      page.mazeSize = 'small';
      page.maze = Maze.generate(mazeSeed >>> 0, Maze.sizeOf('small').cols, Maze.sizeOf('small').rows);
    } else if (type === 'fieldNotes') {
      page.fields.title = field('seed.notes.title');
      page.rows.push(noteRow(field('seed.notes.1')));
      page.rows.push(noteRow(field('seed.notes.2')));
      page.rows.push(noteRow(field('seed.notes.3')));
    } else if (type === 'tasks') {
      page.fields.title = field('seed.tasks.title');
      var task;
      for (task = 1; task <= 8; task++) page.rows.push(kitRow('seed.tasks.' + task));
    } else if (type === 'checklist') {
      page.fields.title = field('seed.kit.title');
      var k;
      for (k = 1; k <= 8; k++) page.rows.push(kitRow('seed.kit.' + k));
    } else if (type === 'finds') {
      page.fields.title = field('seed.finds.title');
      page.rows.push(findsRow(), findsRow(), findsRow());
    } else if (type === 'coloring') {
      page.fields.title = field('seed.coloring.title');
    } else if (type === 'baal') {
      page.fields.title = field('seed.baal.title');
    } else if (type === 'fountain') {
      page.fields.title = field('seed.fountain.title');
    } else if (type === 'lions') {
      page.fields.title = field('seed.lions.title');
    } else if (type === 'rules') {
      page.fields.title = field('seed.rules.title');
      page.rows.push(ruleRow(field('seed.rules.1')));
      page.rows.push(ruleRow(field('seed.rules.2')));
      page.rows.push(ruleRow(field('seed.rules.3')));
      page.rows.push(ruleRow(field('seed.rules.4')));
    }
    return page;
  }

  function starter() {
    var pages = [
      makePage('cover'),
      makePage('rules'),
      makePage('tasks'),
      makePage('checklist'),
      makePage('message'),
      makePage('maze', null, 1001),
      makePage('maze', null, 2002),
      makePage('fieldNotes'),
      makePage('finds'),
      makePage('coloring'),
      makePage('baal'),
      makePage('fountain'),
      makePage('hieroglyphs'),
      makePage('roman'),
      makePage('mayan'),
      makePage('back')
    ];
    pages[6].fields.title = field('seed.maze.title2');
    return { revision: 1, paper: 'white', coloringKept: true, lionsKept: true, pages: pages };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function addPage(booklet, type) {
    if (TYPES.indexOf(type) === -1) return { ok: false, error: 'type' };
    if (booklet.pages.length >= LIMITS.pages) return { ok: false, error: 'limit.pages' };
    var page = makePage(type, nextVariant(booklet.pages, type), (Date.now() ^ (booklet.pages.length * 997)) >>> 0);
    booklet.pages.push(page);
    return { ok: true, page: page };
  }

  function movePage(booklet, index, dir) {
    var next = index + dir;
    if (index < 0 || next < 0 || index >= booklet.pages.length || next >= booklet.pages.length) return { ok: false };
    var page = booklet.pages[index];
    booklet.pages.splice(index, 1);
    booklet.pages.splice(next, 0, page);
    return { ok: true };
  }

  function deletePage(booklet, index) {
    if (index < 0 || index >= booklet.pages.length) return { ok: false };
    booklet.pages.splice(index, 1);
    return { ok: true };
  }

  function duplicatePage(booklet, index) {
    if (booklet.pages.length >= LIMITS.pages) return { ok: false, error: 'limit.pages' };
    if (index < 0 || index >= booklet.pages.length) return { ok: false };
    var copy = clone(booklet.pages[index]);
    copy.id = nid('p');
    if (copy.rows) {
      copy.rows.forEach(function (row) { row.id = nid('r'); });
    }
    booklet.pages.splice(index + 1, 0, copy);
    return { ok: true, page: copy };
  }

  function mazeSizeOf(page) {
    if (page && Maze.knownSize(page.mazeSize)) return page.mazeSize;
    if (page && page.maze && page.maze.cols === 27 && page.maze.rows === 30) return 'huge';
    if (page && page.maze && page.maze.cols === 18 && page.maze.rows === 20) return 'large';
    return 'small';
  }

  function setMazeSize(page, sizeId) {
    if (!page || page.type !== 'maze' || !Maze.knownSize(sizeId)) return false;
    var dims = Maze.sizeOf(sizeId);
    var seed = page.maze && page.maze.seed != null ? page.maze.seed >>> 0 : 1001;
    page.mazeSize = sizeId;
    page.maze = Maze.generate(seed, dims.cols, dims.rows);
    return true;
  }

  function reseedMaze(page) {
    if (!page || page.type !== 'maze') return { ok: false };
    var dims = Maze.sizeOf(mazeSizeOf(page));
    page.mazeSize = mazeSizeOf(page);
    page.maze = Maze.generate((Date.now() ^ Math.floor(Math.random() * 100000)) >>> 0, dims.cols, dims.rows);
    return { ok: true };
  }

  function reseedMazes(booklet) {
    if (!booklet || !booklet.pages) return { ok: false, count: 0 };
    var count = 0;
    booklet.pages.forEach(function (page, index) {
      if (!page || page.type !== 'maze') return;
      var size = mazeSizeOf(page);
      var dims = Maze.sizeOf(size);
      page.mazeSize = size;
      page.maze = Maze.generate((Date.now() ^ Math.floor(Math.random() * 100000) ^ (index * 997)) >>> 0, dims.cols, dims.rows);
      count += 1;
    });
    return { ok: count > 0, count: count };
  }

  function addRow(page) {
    if (!page || (page.type !== 'checklist' && page.type !== 'tasks' && page.type !== 'finds' && page.type !== 'fieldNotes' && page.type !== 'rules')) return { ok: false };
    if (!page.rows) page.rows = [];
    if (page.rows.length >= LIMITS.rows) return { ok: false, error: 'limit.rows' };
    var row;
    if (page.type === 'finds') row = findsRow();
    else if (page.type === 'fieldNotes') row = noteRow(blankField());
    else if (page.type === 'rules') row = ruleRow(blankField());
    else row = { id: nid('r'), item: blankField() };
    page.rows.push(row);
    return { ok: true, row: row };
  }

  function deleteRow(page, rowId) {
    var index = -1;
    var i;
    for (i = 0; i < page.rows.length; i++) if (page.rows[i].id === rowId) index = i;
    if (index < 0) return { ok: false };
    page.rows.splice(index, 1);
    return { ok: true };
  }

  function fieldList(page) {
    var list = [];
    function push(key, item, label) {
      if (item) list.push({ key: key, item: item, label: label });
    }
    if (page.type === 'cover') {
      push('title', page.fields.title, 'label.title');
      push('dateLine', page.fields.dateLine, 'label.date');
      push('tagline', page.fields.tagline, 'label.tagline');
    } else if (page.type === 'hieroglyphs' || page.type === 'roman' || page.type === 'mayan' || page.type === 'morse') {
      push('title', page.fields.title, 'label.title');
      push('sample', page.fields.sample, 'label.sample');
    } else if (page.type === 'message') {
      push('title', page.fields.title, 'label.title');
      push('hint', page.fields.hint, 'label.hint');
      push('body', page.fields.body, 'label.message');
    } else if (page.type === 'maze' || page.type === 'coloring' || page.type === 'baal' || page.type === 'fountain' || page.type === 'lions') {
      push('title', page.fields.title, 'label.title');
    } else if (page.type === 'fieldNotes') {
      push('title', page.fields.title, 'label.title');
      (page.rows || []).forEach(function (row, index) {
        push('row:' + row.id + ':note', row.note, 'label.note');
        list[list.length - 1].rowId = row.id;
        list[list.length - 1].index = index;
      });
    } else if (page.type === 'rules') {
      push('title', page.fields.title, 'label.title');
      (page.rows || []).forEach(function (row, index) {
        push('row:' + row.id + ':rule', row.rule, 'label.rule');
        list[list.length - 1].rowId = row.id;
        list[list.length - 1].index = index;
      });
    } else if (page.type === 'checklist' || page.type === 'tasks') {
      push('title', page.fields.title, 'label.title');
      page.rows.forEach(function (row, index) {
        push('row:' + row.id + ':item', row.item, 'label.line');
        list[list.length - 1].rowId = row.id;
        list[list.length - 1].index = index;
      });
    } else if (page.type === 'back') {
      push('thanks', page.fields.thanks, 'label.message');
    } else if (page.type === 'finds') {
      push('title', page.fields.title, 'label.title');
      page.rows.forEach(function (row, index) {
        push('row:' + row.id + ':object', row.object, 'col.object');
        list[list.length - 1].rowId = row.id;
        list[list.length - 1].index = index;
        push('row:' + row.id + ':place', row.place, 'col.place');
        list[list.length - 1].rowId = row.id;
        list[list.length - 1].index = index;
      });
    }
    return list;
  }

  function findField(page, key) {
    var parts = String(key).split(':');
    if (parts[0] !== 'row') return page.fields[key] || null;
    var i;
    for (i = 0; i < page.rows.length; i++) {
      if (page.rows[i].id === parts[1]) return page.rows[i][parts[2]] || null;
    }
    return null;
  }

  function ensureColoring(booklet) {
    if (!booklet || !booklet.pages) return false;
    var i;
    var has = false;
    for (i = 0; i < booklet.pages.length; i++) {
      if (booklet.pages[i].type === 'coloring') has = true;
    }
    if (has) {
      if (booklet.coloringKept) return false;
      booklet.coloringKept = true;
      return true;
    }
    if (booklet.coloringKept) return false;
    var page = makePage('coloring');
    var at = booklet.pages.length;
    for (i = 0; i < booklet.pages.length; i++) {
      if (booklet.pages[i].type === 'rules') {
        at = i;
        break;
      }
    }
    booklet.pages.splice(at, 0, page);
    booklet.coloringKept = true;
    if (booklet.revision) booklet.revision += 1;
    return true;
  }

  function ensureLions(booklet) {
    if (!booklet || !booklet.pages) return false;
    var i;
    var has = false;
    for (i = 0; i < booklet.pages.length; i++) {
      if (booklet.pages[i].type === 'lions') has = true;
    }
    if (has) {
      if (booklet.lionsKept) return false;
      booklet.lionsKept = true;
      return true;
    }
    if (booklet.lionsKept) return false;
    var page = makePage('lions');
    var at = booklet.pages.length;
    for (i = 0; i < booklet.pages.length; i++) {
      if (booklet.pages[i].type === 'rules') {
        at = i;
        break;
      }
    }
    booklet.pages.splice(at, 0, page);
    booklet.lionsKept = true;
    if (booklet.revision) booklet.revision += 1;
    return true;
  }

  function ensureItemRows(booklet) {
    if (!booklet || !booklet.pages) return false;
    var changed = false;
    booklet.pages.forEach(function (page) {
      if (!page || (page.type !== 'fieldNotes' && page.type !== 'rules')) return;
      if (!page.rows) {
        page.rows = [];
        changed = true;
      }
      var keys = page.type === 'fieldNotes' ? ['n1', 'n2', 'n3'] : ['r1', 'r2', 'r3', 'r4'];
      var fixed = [];
      var i;
      if (!page.fields) page.fields = {};
      for (i = 0; i < keys.length; i++) {
        if (!page.fields[keys[i]]) continue;
        fixed.push(page.fields[keys[i]]);
        delete page.fields[keys[i]];
        changed = true;
      }
      if (fixed.length && !page.rows.length) {
        fixed.forEach(function (item) {
          page.rows.push(page.type === 'fieldNotes' ? noteRow(item) : ruleRow(item));
        });
      }
    });
    if (changed && booklet.revision) booklet.revision += 1;
    return changed;
  }

  function ensureBackThanks(booklet) {
    if (!booklet || !booklet.pages) return false;
    var changed = false;
    var i;
    for (i = 0; i < booklet.pages.length; i++) {
      var page = booklet.pages[i];
      if (!page || page.type !== 'back') continue;
      if (!page.fields) page.fields = {};
      if (!page.fields.thanks) {
        page.fields.thanks = field('back.thanks');
        changed = true;
      }
    }
    if (changed && booklet.revision) booklet.revision += 1;
    return changed;
  }

  function singleGlyphChart(booklet) {
    if (!booklet || !Array.isArray(booklet.pages)) return false;
    var changed = false;
    var seen = false;
    var pages = [];
    booklet.pages.forEach(function (page) {
      if (!page || page.type !== 'hieroglyphs') {
        pages.push(page);
        return;
      }
      var fields = page.fields || {};
      var title = fields.title;
      var sample = fields.sample;
      var untouched = page.variant === 'nz' && title && title.text == null && sample && sample.text == null;
      if (seen && untouched) {
        changed = true;
        return;
      }
      seen = true;
      if (page.variant) {
        delete page.variant;
        changed = true;
      }
      pages.push(page);
    });
    if (changed) {
      booklet.pages = pages;
      if (booklet.revision) booklet.revision += 1;
    }
    return changed;
  }

  function seedKeys(booklet) {
    var keys = [];
    function walk(item) {
      if (item && item.seed && keys.indexOf(item.seed) === -1) keys.push(item.seed);
    }
    booklet.pages.forEach(function (page) {
      Object.keys(page.fields || {}).forEach(function (key) { walk(page.fields[key]); });
      (page.rows || []).forEach(function (row) {
        Object.keys(row).forEach(function (key) { if (key !== 'id') walk(row[key]); });
      });
    });
    return keys;
  }

  return {
    LIMITS: LIMITS,
    TYPES: TYPES,
    ENCODINGS: ENCODINGS,
    PAPERS: PAPERS,
    knownPaper: knownPaper,
    paperFill: paperFill,
    textOf: textOf,
    setText: setText,
    setEncoding: setEncoding,
    makePage: makePage,
    starter: starter,
    ensureColoring: ensureColoring,
    ensureLions: ensureLions,
    ensureItemRows: ensureItemRows,
    ensureBackThanks: ensureBackThanks,
    singleGlyphChart: singleGlyphChart,
    clone: clone,
    addPage: addPage,
    movePage: movePage,
    deletePage: deletePage,
    duplicatePage: duplicatePage,
    mazeSizeOf: mazeSizeOf,
    setMazeSize: setMazeSize,
    reseedMaze: reseedMaze,
    reseedMazes: reseedMazes,
    addRow: addRow,
    deleteRow: deleteRow,
    fieldList: fieldList,
    findField: findField,
    seedKeys: seedKeys,
    nextVariant: nextVariant
  };
}));
