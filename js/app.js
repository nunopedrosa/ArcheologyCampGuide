/* Editor, code bench, settings, and booklet download. */
(function () {
  var Model = window.CampModel;
  var Maze = window.CampMaze;
  var Layout = window.CampLayout;
  var Pdf = window.CampPdf;
  var Backup = window.CampBackup;
  var Catalog = window.CampCatalog;
  var Impose = window.CampImpose;
  var VERSION = window.APP_VERSION || '1.3.10';
  var BOOKLET_KEY = 'acg.booklet.v1';
  var PREFS_KEY = 'acg.prefs.v1';

  var state = {
    booklet: null,
    prefs: null,
    lang: 'en',
    selectedId: null,
    showWords: false,
    focus: null,
    undo: [],
    saveFailed: false,
    fieldStamp: '',
    settings: false,
    bench: false,
    benchText: '',
    benchCode: 'hieroglyphs',
    confirm: null,
    importing: null,
    remote: false,
    update: 'idle',
    updateWanted: false,
    reg: null,
    installEvent: null,
    diagText: ''
  };

  function t(key) {
    var pack = state.lang === 'pt' ? Catalog.pt : Catalog.en;
    if (pack[key]) return pack[key];
    if (Catalog.en[key]) return Catalog.en[key];
    return key;
  }

  function fill(key, vars) {
    var text = t(key);
    Object.keys(vars || {}).forEach(function (name) {
      text = text.split('{' + name + '}').join(vars[name]);
    });
    return text;
  }

  function langName(code) {
    return code === 'pt' ? t('lang.name.pt') : t('lang.name.en');
  }

  function defaultPrefs() {
    return { language: null, collapsed: { pages: false, editor: false }, corner: false, lastExportAt: null, lastExportRevision: null };
  }

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function detectLang() {
    var list = navigator.languages || [navigator.language || 'en'];
    var i;
    for (i = 0; i < list.length; i++) {
      var tag = String(list[i] || '').toLowerCase();
      if (tag.indexOf('pt') === 0) return 'pt';
      if (tag.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  function load() {
    state.prefs = readJSON(PREFS_KEY) || defaultPrefs();
    if (!state.prefs.collapsed) state.prefs.collapsed = { pages: false, editor: false };
    state.lang = state.prefs.language === 'en' || state.prefs.language === 'pt' ? state.prefs.language : detectLang();
    var stored = readJSON(BOOKLET_KEY);
    var checked = stored && stored.pages ? Backup.validate({ app: Backup.APP, schema: Backup.SCHEMA, booklet: stored }) : null;
    state.booklet = checked && checked.ok ? stored : Model.starter();
    if (!state.booklet.revision) state.booklet.revision = 1;
    if (Model.singleGlyphChart(state.booklet) || Model.ensureItemRows(state.booklet) || Model.ensureColoring(state.booklet) || Model.ensureLions(state.booklet) || Model.ensureBackThanks(state.booklet)) saveBooklet();
    state.selectedId = state.booklet.pages[0] ? state.booklet.pages[0].id : null;
    if (!(checked && checked.ok)) saveBooklet();
  }

  function saveBooklet() {
    try {
      writeJSON(BOOKLET_KEY, state.booklet);
      state.saveFailed = false;
      say(t('storage.saved'));
      return true;
    } catch (err) {
      state.saveFailed = true;
      warn(t('storage.failed'));
      return false;
    }
  }

  function savePrefs() {
    try {
      writeJSON(PREFS_KEY, state.prefs);
      return true;
    } catch (err) {
      return false;
    }
  }

  function selected() {
    var i;
    for (i = 0; i < state.booklet.pages.length; i++) {
      if (state.booklet.pages[i].id === state.selectedId) return state.booklet.pages[i];
    }
    return null;
  }

  function snapshot() {
    state.undo.push(JSON.stringify(state.booklet));
    if (state.undo.length > 30) state.undo.shift();
  }

  function touch() {
    state.booklet.revision = (state.booklet.revision || 0) + 1;
  }

  function changed() {
    touch();
    state.fieldStamp = '';
    saveBooklet();
    render();
  }

  function icon(name) {
    var paths = {
      settings: '<path d="m9 3 .7-2h4.6l.7 2 2 1.2 2.1-.4 2.3 4-1.4 1.6v2.4l1.4 1.6-2.3 4-2.1-.4-2 1.2-.7 2H9.7l-.7-2-2-1.2-2.1.4-2.3-4L4 11.8V9.4L2.6 7.8l2.3-4 2.1.4Z" transform="translate(0 1)"/><circle cx="12" cy="12" r="3"/>',
      close: '<path d="m6 6 12 12M6 18 18 6"/>',
      expand: '<path d="m6 9 6 6 6-6"/>',
      collapse: '<path d="m6 15 6-6 6 6"/>',
      add: '<path d="M12 5v14M5 12h14"/>',
      previous: '<path d="m15 5-7 7 7 7"/>',
      next: '<path d="m9 5 7 7-7 7"/>',
      delete: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
      export: '<path d="M12 15V3M8 7l4-4 4 4M4 16v5h16v-5"/>',
      import: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
      check: '<path d="M20 7a9 9 0 1 0 1 9M20 2v5h-5"/><path d="m8 12 3 3 5-6"/>',
      update: '<path d="M20 7a9 9 0 1 0 1 9M20 2v5h-5M12 8v9m-4-4 4 4 4-4"/>',
      print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6ZM17 11h1"/>'
    };
    return '<svg class="pwa-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (paths[name] || '') + '</svg>';
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (key === 'text') node.textContent = value;
      else if (key.indexOf('on') === 0 && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else if (value === false || value == null) return;
      else node.setAttribute(key, value);
    });
    kids.forEach(function (kid) {
      if (kid == null || kid === false) return;
      node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    });
    return node;
  }

  function say(text) {
    var node = document.getElementById('status');
    if (node) node.textContent = text || '';
  }

  function warn(text) {
    var node = document.getElementById('error');
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
  }

  function pageLabel(page) {
    var name = t('type.' + page.type);
    if (page.variant) name += ' · ' + t('variant.' + page.variant);
    return name;
  }

  function issues() {
    var list = [];
    state.booklet.pages.forEach(function (page, index) {
      var sc = Layout.pageScene(page, { t: t, showWords: false, forPrint: true, index: index, paper: state.booklet.paper, corner: !!state.prefs.corner });
      sc.issues.forEach(function (issue) {
        var fieldName = t(fieldLabel(page, issue.field));
        var text = issue.kind === 'code'
          ? fill('issue.code', { page: String(index + 1), name: pageLabel(page), field: fieldName, chars: (issue.chars || []).join(' ') })
          : fill('issue.overflow', { page: String(index + 1), name: pageLabel(page), field: fieldName, chars: '' });
        list.push({ pageId: page.id, field: issue.field, text: text });
      });
    });
    return list;
  }

  function fieldLabel(page, key) {
    var list = Model.fieldList(page);
    var i;
    for (i = 0; i < list.length; i++) if (list[i].key === key) return list[i].label;
    if (key === 'rows') return 'label.line';
    return 'label.line';
  }

  function render() {
    document.documentElement.lang = state.lang === 'pt' ? 'pt-PT' : 'en';
    document.title = t('app.title');
    text('brand-title', t('app.title'));
    text('brand-tag', t('app.tagline'));
    labelButton('show-words', t('action.showWords'), t('aria.showWords'));
    document.getElementById('show-words').setAttribute('aria-pressed', state.showWords ? 'true' : 'false');
    labelButton('open-bench', t('action.bench'), t('aria.bench'));
    labelButton('make-pdf', t('action.pdf'), t('aria.pdf'), 'print');
    labelButton('new-mazes', t('action.newMazes'), t('aria.newMazes'));
    var mazeCount = 0;
    state.booklet.pages.forEach(function (page) { if (page.type === 'maze') mazeCount += 1; });
    document.getElementById('new-mazes').disabled = mazeCount === 0;
    labelButton('undo', t('action.undo'), t('aria.undo'));
    document.getElementById('undo').disabled = state.undo.length === 0;
    var settings = document.getElementById('open-settings');
    settings.setAttribute('aria-label', t('aria.settings'));
    settings.innerHTML = icon('settings');
    fillLang(document.getElementById('language'));
    fillLang(document.getElementById('settings-language'));
    renderPages();
    renderEditor();
    renderIssues();
    renderSettings();
    renderBench();
    renderConfirm();
    renderImport();
    renderRemote();
    var install = document.getElementById('install-app');
    install.hidden = !state.installEvent;
    install.textContent = t('action.install');
  }

  function text(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function labelButton(id, label, aria, glyph) {
    var node = document.getElementById(id);
    node.innerHTML = glyph ? icon(glyph) : '';
    node.appendChild(document.createTextNode(label));
    if (aria) node.setAttribute('aria-label', aria);
  }

  function fillLang(select) {
    if (!select) return;
    var value = state.lang;
    if (!select.options.length) {
      ['en', 'pt'].forEach(function (code) {
        var option = document.createElement('option');
        option.value = code;
        option.textContent = code === 'pt' ? '🇵🇹' : '🇬🇧';
        select.appendChild(option);
      });
    }
    select.value = value;
    select.setAttribute('aria-label', t('aria.language') + ', ' + langName(value));
  }

  function renderPages() {
    var card = document.getElementById('pages-card');
    var collapsed = !!state.prefs.collapsed.pages;
    card.innerHTML = '';
    var head = el('div', { class: 'card-head' },
      el('h2', { id: 'pages-title', text: t('card.pages') }),
      toggleButton('pages', collapsed)
    );
    card.appendChild(head);
    var body = el('div', { class: 'card-body', id: 'pages-body' });
    if (collapsed) body.hidden = true;
    var paperSelect = el('select', { id: 'page-paper', class: 'pwa-control', 'aria-label': t('paper.label'), onchange: onPaper });
    Model.PAPERS.forEach(function (item) {
      var option = document.createElement('option');
      option.value = item.id;
      option.textContent = t('paper.' + item.id);
      paperSelect.appendChild(option);
    });
    paperSelect.value = Model.knownPaper(state.booklet.paper) ? state.booklet.paper : 'white';
    body.appendChild(el('div', { class: 'paper-row' },
      el('label', { for: 'page-paper', text: t('paper.label') }),
      paperSelect
    ));
    body.appendChild(el('p', { class: 'helper', text: t('paper.help') }));
    var add = el('div', { class: 'add-row' });
    var select = el('select', { id: 'add-type', class: 'pwa-control', 'aria-label': t('aria.addPage') });
    Model.TYPES.forEach(function (type) {
      var option = document.createElement('option');
      option.value = type;
      option.textContent = t('type.' + type);
      select.appendChild(option);
    });
    var addBtn = el('button', { type: 'button', class: 'pwa-control pwa-control-primary', onclick: onAddPage }, iconNode('add'), t('action.addPage'));
    addBtn.disabled = state.booklet.pages.length >= Model.LIMITS.pages;
    add.appendChild(select);
    add.appendChild(addBtn);
    body.appendChild(add);
    if (state.booklet.pages.length >= Model.LIMITS.pages) body.appendChild(el('p', { class: 'helper', text: t('limit.pages') }));
    if (!state.booklet.pages.length) {
      body.appendChild(el('p', { text: t('empty.pages') }));
      body.appendChild(el('p', { class: 'helper', text: t('empty.next') }));
    }
    state.booklet.pages.forEach(function (page, index) {
      var row = el('div', { class: 'page-row' });
      if (page.id === state.selectedId) row.setAttribute('aria-current', 'true');
      var pick = el('button', { type: 'button', class: 'pick', onclick: function () { selectPage(page.id); } },
        el('span', { class: 'name', text: (index + 1) + '. ' + pageLabel(page) }),
        el('span', { class: 'sub', text: Model.textOf(page.fields.title, t) })
      );
      row.appendChild(pick);
      row.appendChild(iconButton(t('action.up'), 'collapse', function () { onMove(index, -1); }, index === 0));
      row.appendChild(iconButton(t('action.down'), 'expand', function () { onMove(index, 1); }, index === state.booklet.pages.length - 1));
      row.appendChild(el('button', { type: 'button', class: 'pwa-control pwa-control-secondary', onclick: function () { onDuplicate(index); } }, t('action.duplicate')));
      row.appendChild(iconButton(t('action.delete'), 'delete', function () { onDelete(index); }, false));
      body.appendChild(row);
    });
    card.appendChild(body);
  }

  function iconNode(name) {
    var wrap = document.createElement('span');
    wrap.innerHTML = icon(name);
    return wrap.firstChild;
  }

  function iconButton(label, name, fn, disabled) {
    var button = el('button', {
      type: 'button',
      class: 'pwa-control pwa-control-secondary pwa-icon-control',
      'aria-label': label,
      title: label,
      onclick: fn
    });
    button.innerHTML = icon(name);
    button.disabled = !!disabled;
    return button;
  }

  function toggleButton(which, collapsed) {
    var button = el('button', {
      type: 'button',
      class: 'pwa-control pwa-control-quiet pwa-icon-control',
      'aria-expanded': collapsed ? 'false' : 'true',
      'aria-controls': which + '-body',
      'aria-label': (collapsed ? t('card.expand') : t('card.collapse')) + ' ' + t(which === 'pages' ? 'card.pages' : 'card.editor'),
      onclick: function () { onToggle(which); }
    });
    button.innerHTML = icon(collapsed ? 'expand' : 'collapse');
    return button;
  }

  function renderEditor() {
    var page = selected();
    var card = document.getElementById('editor-card');
    var collapsed = !!state.prefs.collapsed.editor;
    var stamp = page ? [page.id, state.lang, page.rows ? page.rows.length : 0, page.variant || '', page.mazeSize || ''].join(':') : 'empty';
    var keepFields = state.fieldStamp === stamp && document.getElementById('fields');
    if (!keepFields) {
      state.fieldStamp = stamp;
      card.innerHTML = '';
      card.appendChild(el('div', { class: 'card-head' },
        el('h2', { text: page ? pageLabel(page) : t('card.editor') }),
        toggleButton('editor', collapsed)
      ));
      var body = el('div', { class: 'card-body', id: 'editor-body' });
      if (collapsed) body.hidden = true;
      body.appendChild(el('div', { class: 'sheet-wrap' }, el('div', { class: 'sheet', id: 'preview' })));
      body.appendChild(el('p', { class: 'helper', text: t('field.wordsHelp') }));
      body.appendChild(el('div', { id: 'fields' }));
      card.appendChild(body);
      fillFields(page);
    } else if (collapsed) {
      document.getElementById('editor-body').hidden = true;
    }
    refreshPreview(page);
  }

  function fillFields(page) {
    var host = document.getElementById('fields');
    host.innerHTML = '';
    if (!page) return;
    var multiline = { tagline: 1, body: 1, hint: 1, thanks: 1 };
    Model.fieldList(page).forEach(function (entry, index) {
      var box = el('div', { class: 'field' });
      var id = 'field-' + index;
      var long = !!multiline[entry.key] || entry.key.indexOf(':item') !== -1 || entry.key.indexOf(':rule') !== -1 || entry.key === 'body';
      var control;
      if (long) {
        control = el('textarea', { id: id, maxlength: '500', 'data-key': entry.key });
        control.className = 'script';
        control.value = Model.textOf(entry.item, t);
      } else {
        control = el('input', { id: id, type: 'text', maxlength: '500', 'data-key': entry.key, value: Model.textOf(entry.item, t) });
        control.className = 'script';
      }
      control.addEventListener('input', onFieldInput);
      control.addEventListener('focus', function () {
        state.focus = { pageId: page.id, key: entry.key };
        renderBench();
      });
      control.addEventListener('blur', function () { state.editToken = ''; });
      var label = entry.label;
      if (entry.label === 'label.note' || entry.label === 'label.rule' || entry.label === 'label.line') {
        label = t(entry.label) + ' ' + ((entry.index != null ? entry.index : index) + 1);
      } else label = t(entry.label);
      box.appendChild(el('label', { for: id, text: label }));
      box.appendChild(control);
      if (entry.key === 'sample') {
        box.appendChild(el('p', { class: 'helper', text: t('field.sampleHelp') }));
      } else {
        var codeId = id + '-code';
        var select = el('select', { id: codeId, class: 'pwa-control', 'data-key': entry.key });
        Model.ENCODINGS.forEach(function (code) {
          var option = document.createElement('option');
          option.value = code;
          option.textContent = t('field.' + code);
          select.appendChild(option);
        });
        select.value = entry.item.encoding || 'plain';
        select.addEventListener('change', onEncoding);
        select.addEventListener('focus', function () { state.focus = { pageId: page.id, key: entry.key }; renderBench(); });
        var codeLabel = el('label', { for: codeId, text: t('field.code') });
        box.appendChild(codeLabel);
        box.appendChild(select);
      }
      if (entry.rowId && (entry.key.slice(-5) === ':item' || entry.key.slice(-7) === ':object' || entry.key.slice(-5) === ':note' || entry.key.slice(-5) === ':rule')) {
        box.appendChild(el('button', {
          type: 'button',
          class: 'pwa-control pwa-control-danger',
          onclick: function () { onDeleteRow(page, entry.rowId); }
        }, t('action.removeRow')));
      }
      host.appendChild(box);
    });
    if (page.type === 'checklist' || page.type === 'tasks' || page.type === 'finds' || page.type === 'fieldNotes' || page.type === 'rules') {
      var add = el('button', { type: 'button', class: 'pwa-control pwa-control-secondary', onclick: function () { onAddRow(page); } }, t('action.addRow'));
      add.disabled = page.rows.length >= Model.LIMITS.rows;
      host.appendChild(add);
      if (page.rows.length >= Model.LIMITS.rows) host.appendChild(el('p', { class: 'helper', text: t('limit.rows') }));
    }
    if (page.type === 'maze') {
      var sizeId = 'maze-size';
      var sizeSelect = el('select', { id: sizeId, class: 'pwa-control', onchange: function (event) { onMazeSize(page, event.target.value); } });
      Object.keys(Maze.SIZES).forEach(function (key) {
        var option = document.createElement('option');
        option.value = key;
        option.textContent = t('maze.' + key);
        sizeSelect.appendChild(option);
      });
      sizeSelect.value = Model.mazeSizeOf(page);
      host.appendChild(el('label', { for: sizeId, text: t('maze.size') }));
      host.appendChild(sizeSelect);
      host.appendChild(el('p', { class: 'helper', text: t('maze.sizeHelp') }));
      host.appendChild(el('p', { class: 'helper', text: t('field.newMazeHelp') }));
      host.appendChild(el('button', { type: 'button', class: 'pwa-control pwa-control-secondary', onclick: function () { onNewMaze(page); } }, t('action.newMaze')));
    }
  }

  function refreshPreview(page) {
    var frame = document.getElementById('preview');
    if (!frame) return;
    if (!page) {
      frame.innerHTML = '';
      return;
    }
    var sc = Layout.pageScene(page, { t: t, showWords: state.showWords, forPrint: false, index: indexOf(page), paper: state.booklet.paper, corner: !!state.prefs.corner });
    frame.innerHTML = Layout.svg(sc);
  }

  function indexOf(page) {
    var i;
    for (i = 0; i < state.booklet.pages.length; i++) if (state.booklet.pages[i].id === page.id) return i;
    return 0;
  }

  function renderIssues() {
    var list = document.getElementById('issues');
    list.innerHTML = '';
    issues().forEach(function (issue) {
      var item = document.createElement('li');
      item.textContent = issue.text;
      list.appendChild(item);
    });
  }

  function renderSettings() {
    var panel = document.getElementById('settings');
    panel.hidden = !state.settings;
    document.getElementById('settings-back').hidden = !state.settings;
    if (!state.settings) return;
    text('settings-title', t('settings.title'));
    text('set-lang-h', t('settings.language'));
    text('set-lang-help', t('settings.languageHelp'));
    text('set-pages-h', t('settings.pages'));
    text('corner-laura-label', t('settings.corner'));
    text('set-corner-help', t('settings.cornerHelp'));
    document.getElementById('corner-laura').checked = !!state.prefs.corner;
    text('set-data-h', t('settings.data'));
    text('set-data-help', t('backup.help'));
    labelButton('export-backup', t('action.export'), t('action.export'), 'export');
    labelButton('import-backup', t('action.import'), t('action.import'), 'import');
    text('backup-state', backupState());
    text('set-install-h', t('settings.install'));
    text('set-install-help', t('install.help'));
    text('set-update-h', t('settings.updates'));
    labelButton('check-updates', t('action.check'), t('action.check'), 'check');
    labelButton('update-app', t('action.update'), t('action.update'), 'update');
    text('update-msg', updateMessage());
    document.getElementById('update-app').hidden = state.update !== 'ready';
    text('set-help-h', t('settings.help'));
    text('help-what', t('help.what'));
    text('help-codes', t('help.codes'));
    text('help-fold', t('help.fold'));
    text('help-privacy', t('help.privacy'));
    text('diag-intro', t('diag.intro'));
    text('copy-diag', t('action.copyDiagnostics'));
    text('version-line', t('settings.version') + ' ' + VERSION);
    var close = document.getElementById('close-settings');
    close.setAttribute('aria-label', t('action.close'));
    close.innerHTML = icon('close');
  }

  function backupState() {
    if (!state.prefs.lastExportAt) return t('backup.lastNever');
    if (state.prefs.lastExportRevision === state.booklet.revision) return t('backup.lastFresh');
    return t('backup.lastStale');
  }

  function updateMessage() {
    if (state.update === 'checking') return t('update.checking');
    if (state.update === 'current') return t('update.current');
    if (state.update === 'offline') return t('update.offline');
    if (state.update === 'failed') return t('update.failed');
    if (state.update === 'ready') return t('update.ready');
    if (state.update === 'blocked') return t('update.blocked');
    if (state.update === 'unavailable') return t('update.unavailable');
    return '';
  }

  function renderBench() {
    var panel = document.getElementById('bench');
    panel.hidden = !state.bench;
    document.getElementById('bench-back').hidden = !state.bench;
    if (!state.bench) return;
    text('bench-title', t('bench.title'));
    text('bench-help', t('bench.help'));
    text('bench-code-label', t('field.code'));
    var select = document.getElementById('bench-code');
    if (!select.options.length) {
      Model.ENCODINGS.forEach(function (code) {
        if (code === 'plain') return;
        var option = document.createElement('option');
        option.value = code;
        option.textContent = t('field.' + code);
        select.appendChild(option);
      });
    } else {
      Array.prototype.forEach.call(select.options, function (option) {
        option.textContent = t('field.' + option.value);
      });
    }
    select.value = state.benchCode;
    var area = document.getElementById('bench-text');
    if (document.activeElement !== area) area.value = state.benchText;
    var reading = window.CampCodes.reading(state.benchText, state.benchCode);
    text('bench-read-label', t('bench.decoded'));
    text('bench-read', reading.text || '—');
    text('bench-warn', reading.warnings.length ? t('bench.warnings') + ' ' + window.CampCodes.warningChars(reading.warnings).join(' ') : t('bench.clear'));
    var page = Model.makePage('message');
    Model.setText(page.fields.title, t('bench.title'));
    Model.setText(page.fields.hint, '');
    Model.setText(page.fields.body, state.benchText);
    Model.setEncoding(page.fields.body, state.benchCode);
    document.getElementById('bench-preview').innerHTML = Layout.svg(Layout.pageScene(page, { t: t, showWords: false, forPrint: true, index: null, paper: state.booklet.paper, corner: !!state.prefs.corner }));
    var apply = document.getElementById('bench-apply');
    apply.textContent = t('action.applyField');
    var ready = state.focus && selected() && selected().id === state.focus.pageId && Model.findField(selected(), state.focus.key);
    apply.disabled = !ready;
    text('bench-apply-help', ready ? '' : t('bench.noField'));
    var close = document.getElementById('close-bench');
    close.setAttribute('aria-label', t('action.close'));
    close.innerHTML = icon('close');
  }

  function renderConfirm() {
    var panel = document.getElementById('confirm');
    var back = document.getElementById('confirm-back');
    panel.hidden = !state.confirm;
    back.hidden = !state.confirm;
    if (!state.confirm) return;
    text('confirm-title', state.confirm.title);
    text('confirm-body', state.confirm.body);
    text('confirm-ok', state.confirm.ok);
    text('confirm-cancel', t('action.cancel'));
  }

  function renderImport() {
    var panel = document.getElementById('import-panel');
    var back = document.getElementById('import-back');
    panel.hidden = !state.importing;
    back.hidden = !state.importing;
    if (!state.importing) return;
    var item = state.importing;
    text('import-title', t('backup.previewTitle'));
    text('import-count', t('backup.pages') + ': ' + item.booklet.pages.length);
    var box = document.getElementById('restore-prefs');
    var label = document.getElementById('restore-prefs-label');
    label.textContent = t('backup.restorePrefs');
    text('import-prefs-help', item.preferences ? t('backup.prefsHelp') : t('backup.noPrefs'));
    box.disabled = !item.preferences;
    if (!item.preferences) box.checked = false;
    var changes = document.getElementById('import-changes');
    changes.innerHTML = '';
    if (item.preferences && box.checked) {
      Backup.preferenceChanges(state.prefs, item.preferences).forEach(function (change) {
        var li = document.createElement('li');
        li.textContent = fill('backup.prefLanguage', { lang: langName(change.to || 'en') });
        changes.appendChild(li);
      });
    }
    text('import-replace', t('action.replace'));
    text('import-cancel', t('action.cancel'));
  }

  function renderRemote() {
    var banner = document.getElementById('remote');
    banner.hidden = !state.remote;
    if (!state.remote) return;
    banner.innerHTML = '';
    banner.appendChild(el('p', { text: t('storage.otherWindow') }));
    var row = el('div', { class: 'pwa-actions' });
    row.appendChild(el('button', { type: 'button', class: 'pwa-control pwa-control-primary', onclick: reloadRemote }, t('storage.reload')));
    row.appendChild(el('button', { type: 'button', class: 'pwa-control pwa-control-secondary', onclick: keepMine }, t('storage.keep')));
    banner.appendChild(row);
  }

  function onFieldInput(event) {
    var page = selected();
    var key = event.target.getAttribute('data-key');
    var item = Model.findField(page, key);
    if (!item) return;
    var token = page.id + ':' + key;
    if (state.editToken !== token) {
      snapshot();
      state.editToken = token;
      document.getElementById('undo').disabled = false;
    }
    var ok = Model.setText(item, event.target.value);
    if (!ok) {
      event.target.value = item.text;
      warn(t('limit.chars'));
    } else warn('');
    touch();
    saveBooklet();
    refreshPreview(page);
    renderIssues();
    var sub = document.querySelector('#pages-card .page-row[aria-current="true"] .sub');
    if (sub) sub.textContent = Model.textOf(page.fields.title, t);
  }

  function onEncoding(event) {
    var page = selected();
    var item = Model.findField(page, event.target.getAttribute('data-key'));
    if (!item) return;
    snapshot();
    Model.setEncoding(item, event.target.value);
    changed();
  }

  function selectPage(id) {
    state.selectedId = id;
    state.fieldStamp = '';
    render();
  }

  function onPaper(event) {
    var next = event.target.value;
    if (!Model.knownPaper(next)) return;
    var current = Model.knownPaper(state.booklet.paper) ? state.booklet.paper : 'white';
    if (next === current) return;
    snapshot();
    state.booklet.paper = next;
    touch();
    saveBooklet();
    render();
  }

  function onAddPage() {
    var type = document.getElementById('add-type').value;
    snapshot();
    var result = Model.addPage(state.booklet, type);
    if (!result.ok) {
      state.undo.pop();
      warn(t(result.error || 'limit.pages'));
      return;
    }
    state.selectedId = result.page.id;
    changed();
  }

  function onMove(index, dir) {
    snapshot();
    if (!Model.movePage(state.booklet, index, dir).ok) {
      state.undo.pop();
      return;
    }
    changed();
  }

  function onDuplicate(index) {
    snapshot();
    var result = Model.duplicatePage(state.booklet, index);
    if (!result.ok) {
      state.undo.pop();
      warn(t(result.error || 'limit.pages'));
      return;
    }
    state.selectedId = result.page.id;
    changed();
  }

  function onDelete(index) {
    ask(t('confirm.deleteTitle'), t('confirm.deleteBody'), t('action.remove'), function () {
      snapshot();
      Model.deletePage(state.booklet, index);
      if (!selected()) state.selectedId = state.booklet.pages[Math.max(0, index - 1)] ? state.booklet.pages[Math.max(0, index - 1)].id : (state.booklet.pages[0] && state.booklet.pages[0].id);
      changed();
    });
  }

  function onAddRow(page) {
    snapshot();
    var result = Model.addRow(page);
    if (!result.ok) {
      state.undo.pop();
      warn(t(result.error || 'limit.rows'));
      return;
    }
    changed();
  }

  function onDeleteRow(page, rowId) {
    ask(t('confirm.rowTitle'), t('confirm.rowBody'), t('action.removeRow'), function () {
      snapshot();
      Model.deleteRow(page, rowId);
      changed();
    });
  }

  function onMazeSize(page, sizeId) {
    if (!Maze.knownSize(sizeId) || Model.mazeSizeOf(page) === sizeId) return;
    snapshot();
    Model.setMazeSize(page, sizeId);
    changed();
  }

  function onNewMazes() {
    snapshot();
    var result = Model.reseedMazes(state.booklet);
    if (!result.ok) {
      state.undo.pop();
      return;
    }
    changed();
  }

  function onNewMaze(page) {
    ask(t('confirm.mazeTitle'), t('confirm.mazeBody'), t('action.newMaze'), function () {
      snapshot();
      Model.reseedMaze(page);
      changed();
    });
  }

  function onToggle(which) {
    state.prefs.collapsed[which] = !state.prefs.collapsed[which];
    if (!savePrefs()) warn(t('storage.failed'));
    if (which === 'editor') state.fieldStamp = '';
    render();
  }

  function ask(title, body, ok, done) {
    state.confirm = { title: title, body: body, ok: ok, done: done };
    renderConfirm();
    document.getElementById('confirm-cancel').focus();
  }

  function setLang(code) {
    if (code !== 'en' && code !== 'pt') return;
    var previous = state.lang;
    state.lang = code;
    state.prefs.language = code;
    state.fieldStamp = '';
    if (!savePrefs()) {
      warn(t('storage.languageSession'));
      state.prefs.language = previous === code ? null : state.prefs.language;
    }
    render();
    if (!state.saveFailed) say(t('storage.saved'));
  }

  function exportBackup() {
    var payload = Backup.pack(state.booklet, state.prefs);
    var name = 'archeology-camp-guide-' + payload.exportedAt.slice(0, 10) + '.json';
    download(JSON.stringify(payload, null, 2), name, 'application/json');
    state.prefs.lastExportAt = payload.exportedAt;
    state.prefs.lastExportRevision = state.booklet.revision;
    savePrefs();
    renderSettings();
    say(t('backup.lastFresh'));
  }

  function download(textOrBytes, name, type) {
    var blob = textOrBytes instanceof Uint8Array ? new Blob([textOrBytes], { type: type }) : new Blob([textOrBytes], { type: type });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return blob;
  }

  function makePdf() {
    if (!state.booklet.pages.length) {
      warn(t('pdf.none'));
      return;
    }
    var problems = issues();
    renderIssues();
    if (problems.length) {
      warn(t('pdf.blocked'));
      return;
    }
    try {
      var scenes = Layout.bookletScenes(state.booklet, { t: t, corner: !!state.prefs.corner });
      var sheets = Pdf.impose(scenes);
      var bytes = Pdf.scenesToPdf(sheets, t('app.title'));
      var name = 'archeology-camp-guide.pdf';
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var file = typeof File === 'function' ? new File([blob], name, { type: 'application/pdf' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: t('app.title') }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          download(bytes, name, 'application/pdf');
          say(t('pdf.shareFail'));
        });
      } else download(bytes, name, 'application/pdf');
      var blanks = Impose.padCount(state.booklet.pages.length) - state.booklet.pages.length;
      say(fill('pdf.ready', {
        sheets: String(sheets.length / 2),
        pages: String(Impose.padCount(state.booklet.pages.length)),
        blanks: String(blanks)
      }));
      warn('');
    } catch (err) {
      warn(t('pdf.failed'));
    }
  }

  function diagnostics() {
    return [
      t('app.title'),
      VERSION,
      state.lang === 'pt' ? 'pt-PT' : 'en',
      'pages ' + state.booklet.pages.length,
      navigator.onLine ? 'online' : 'offline'
    ].join('\n');
  }

  function copyDiagnostics() {
    var text = diagnostics();
    state.diagText = text;
    var box = document.getElementById('diag-box');
    box.hidden = false;
    box.value = text;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        say(t('diag.copied'));
      }).catch(function () {
        warn(t('diag.manual'));
      });
    } else warn(t('diag.manual'));
  }

  function reloadRemote() {
    var stored = readJSON(BOOKLET_KEY);
    if (stored && stored.pages) {
      state.booklet = stored;
      if (Model.ensureItemRows(state.booklet) || Model.ensureBackThanks(state.booklet)) saveBooklet();
      state.undo = [];
      state.selectedId = state.booklet.pages[0] ? state.booklet.pages[0].id : null;
      state.fieldStamp = '';
    }
    state.remote = false;
    render();
  }

  function keepMine() {
    state.remote = false;
    saveBooklet();
    render();
  }

  function applyImport(restorePrefs) {
    var item = state.importing;
    if (!item) return;
    var prevBook = localStorage.getItem(BOOKLET_KEY);
    var prevPrefs = localStorage.getItem(PREFS_KEY);
    var nextBook = item.booklet;
    if (!nextBook.revision) nextBook.revision = 1;
    Model.singleGlyphChart(nextBook);
    Model.ensureItemRows(nextBook);
    Model.ensureColoring(nextBook);
    Model.ensureLions(nextBook);
    Model.ensureBackThanks(nextBook);
    var nextPrefs = {
      language: state.prefs.language,
      collapsed: state.prefs.collapsed,
      corner: !!state.prefs.corner,
      lastExportAt: state.prefs.lastExportAt,
      lastExportRevision: null
    };
    if (restorePrefs && item.preferences) {
      nextPrefs.language = item.preferences.language;
      nextPrefs.collapsed = item.preferences.collapsed;
      if (item.preferences.corner != null) nextPrefs.corner = !!item.preferences.corner;
    }
    try {
      writeJSON(BOOKLET_KEY, nextBook);
      writeJSON(PREFS_KEY, nextPrefs);
    } catch (err) {
      try {
        if (prevBook == null) localStorage.removeItem(BOOKLET_KEY);
        else localStorage.setItem(BOOKLET_KEY, prevBook);
        if (prevPrefs == null) localStorage.removeItem(PREFS_KEY);
        else localStorage.setItem(PREFS_KEY, prevPrefs);
      } catch (ignore) { /* keep the on-screen booklet */ }
      warn(t('storage.failed'));
      return;
    }
    state.booklet = nextBook;
    state.prefs = nextPrefs;
    state.lang = nextPrefs.language === 'en' || nextPrefs.language === 'pt' ? nextPrefs.language : state.lang;
    state.undo = [];
    state.selectedId = nextBook.pages[0] ? nextBook.pages[0].id : null;
    state.fieldStamp = '';
    state.importing = null;
    say(t('backup.replaced'));
    render();
  }

  function checkUpdates(manual) {
    if (!manual) {
      var last = 0;
      try { last = Number(sessionStorage.getItem('acg-update-check') || 0); } catch (err) { last = 0; }
      if (Date.now() - last < 300000) return;
      try { sessionStorage.setItem('acg-update-check', String(Date.now())); } catch (err) { /* session only */ }
    }
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') {
      state.update = 'unavailable';
      renderSettings();
      return;
    }
    if (!navigator.onLine) {
      state.update = 'offline';
      renderSettings();
      return;
    }
    state.update = 'checking';
    renderSettings();
    fetch('sw.js?ts=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('status');
      return res.text();
    }).then(function (text) {
      var match = /var VERSION = '([^']+)'/.exec(text);
      var remote = match && match[1];
      if (!remote || remote === VERSION) {
        state.update = 'current';
        renderSettings();
        return;
      }
      if (state.reg && state.reg.update) return state.reg.update();
      state.update = 'ready';
      renderSettings();
    }).catch(function () {
      state.update = manual ? 'failed' : 'failed';
      renderSettings();
    });
  }

  function applyUpdate() {
    if (state.saveFailed) {
      state.update = 'blocked';
      renderSettings();
      return;
    }
    state.updateWanted = true;
    var waiting = state.reg && state.reg.waiting;
    if (waiting) waiting.postMessage('skip-waiting');
    else location.reload();
  }

  function bootUpdates() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      state.reg = reg;
      reg.addEventListener('updatefound', function () {
        var worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            state.update = 'ready';
            renderSettings();
          }
        });
      });
      if (reg.waiting && navigator.serviceWorker.controller) {
        state.update = 'ready';
        renderSettings();
      }
    }).catch(function () { state.update = 'failed'; });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (state.updateWanted) location.reload();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkUpdates(false);
    });
    window.addEventListener('online', function () { checkUpdates(false); });
  }

  function bind() {
    document.getElementById('language').addEventListener('change', function (event) { setLang(event.target.value); });
    document.getElementById('settings-language').addEventListener('change', function (event) { setLang(event.target.value); });
    document.getElementById('corner-laura').addEventListener('change', function (event) {
      state.prefs.corner = !!event.target.checked;
      if (!savePrefs()) warn(t('storage.failed'));
      render();
    });
    document.getElementById('open-settings').addEventListener('click', function () {
      state.settings = true;
      render();
      document.getElementById('close-settings').focus();
    });
    document.getElementById('close-settings').addEventListener('click', function () {
      state.settings = false;
      render();
      document.getElementById('open-settings').focus();
    });
    document.getElementById('show-words').addEventListener('click', function () {
      state.showWords = !state.showWords;
      render();
    });
    document.getElementById('open-bench').addEventListener('click', function () {
      state.bench = true;
      render();
      document.getElementById('bench-text').focus();
    });
    document.getElementById('close-bench').addEventListener('click', function () {
      state.bench = false;
      render();
      document.getElementById('open-bench').focus();
    });
    document.getElementById('bench-text').addEventListener('input', function (event) {
      state.benchText = event.target.value.slice(0, Model.LIMITS.chars);
      if (event.target.value.length > Model.LIMITS.chars) event.target.value = state.benchText;
      renderBench();
    });
    document.getElementById('bench-code').addEventListener('change', function (event) {
      state.benchCode = event.target.value;
      renderBench();
    });
    document.getElementById('bench-apply').addEventListener('click', function () {
      var page = selected();
      if (!state.focus || !page || page.id !== state.focus.pageId) return;
      var item = Model.findField(page, state.focus.key);
      if (!item) return;
      snapshot();
      Model.setText(item, state.benchText);
      if (state.focus.key !== 'sample') Model.setEncoding(item, state.benchCode);
      state.bench = false;
      changed();
      say(t('bench.applied'));
    });
    document.getElementById('make-pdf').addEventListener('click', makePdf);
    document.getElementById('new-mazes').addEventListener('click', onNewMazes);
    document.getElementById('undo').addEventListener('click', function () {
      var raw = state.undo.pop();
      if (!raw) return;
      state.booklet = JSON.parse(raw);
      if (!selected()) state.selectedId = state.booklet.pages[0] ? state.booklet.pages[0].id : null;
      state.fieldStamp = '';
      saveBooklet();
      render();
    });
    document.getElementById('export-backup').addEventListener('click', exportBackup);
    document.getElementById('import-backup').addEventListener('click', function () {
      document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data = null;
        try { data = JSON.parse(String(reader.result || '')); } catch (err) { data = null; }
        var checked = Backup.validate(data);
        if (!checked.ok) {
          warn(t('backup.invalid') + ' ' + checked.errors[0]);
          return;
        }
        state.importing = checked;
        renderImport();
        document.getElementById('restore-prefs').checked = !!checked.preferences;
        renderImport();
        document.getElementById('import-cancel').focus();
      };
      reader.readAsText(file);
    });
    document.getElementById('import-replace').addEventListener('click', function () {
      applyImport(document.getElementById('restore-prefs').checked);
    });
    document.getElementById('import-cancel').addEventListener('click', function () {
      state.importing = null;
      say(t('backup.kept'));
      render();
    });
    document.getElementById('restore-prefs').addEventListener('change', renderImport);
    document.getElementById('confirm-cancel').addEventListener('click', function () {
      state.confirm = null;
      render();
    });
    document.getElementById('confirm-ok').addEventListener('click', function () {
      var job = state.confirm;
      state.confirm = null;
      if (job && job.done) job.done();
    });
    document.getElementById('check-updates').addEventListener('click', function () { checkUpdates(true); });
    document.getElementById('update-app').addEventListener('click', applyUpdate);
    document.getElementById('copy-diag').addEventListener('click', copyDiagnostics);
    document.getElementById('install-app').addEventListener('click', function () {
      if (!state.installEvent) return;
      state.installEvent.prompt();
      state.installEvent = null;
      render();
    });
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      state.installEvent = event;
      render();
    });
    window.addEventListener('storage', function (event) {
      if (event.key !== BOOKLET_KEY || event.newValue == null) return;
      if (event.newValue === JSON.stringify(state.booklet)) return;
      state.remote = true;
      renderRemote();
    });
  }

  function boot() {
    load();
    bind();
    render();
    bootUpdates();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
