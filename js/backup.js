/* Versioned booklet backup. Validation happens before any write. */
(function (root, factory) {
  var Model = root.CampModel || require('./model');
  var Maze = root.CampMaze || require('./maze');
  var api = factory(Model, Maze);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampBackup = api;
}(typeof window !== 'undefined' ? window : global, function (Model, Maze) {
  var APP = 'archeology-camp-guide';
  var SCHEMA = 1;

  function isField(value) {
    if (!value || typeof value !== 'object') return false;
    if (value.text != null && typeof value.text !== 'string') return false;
    if (value.text != null && value.text.length > Model.LIMITS.chars) return false;
    if (value.encoding != null && Model.ENCODINGS.indexOf(value.encoding) === -1) return false;
    if (value.seed != null && typeof value.seed !== 'string') return false;
    return true;
  }

  function validatePage(page, errors, index) {
    if (!page || typeof page !== 'object') {
      errors.push('Page ' + (index + 1) + ' is missing.');
      return;
    }
    if (typeof page.id !== 'string' || !page.id) errors.push('Page ' + (index + 1) + ' has no id.');
    if (Model.TYPES.indexOf(page.type) === -1) errors.push('Page ' + (index + 1) + ' has an unknown type.');
    var fields = page.fields || {};
    Object.keys(fields).forEach(function (key) {
      if (!isField(fields[key])) errors.push('Page ' + (index + 1) + ' field ' + key + ' is not valid.');
    });
    var rows = page.rows || [];
    if (!Array.isArray(rows) || rows.length > Model.LIMITS.rows) errors.push('Page ' + (index + 1) + ' has too many lines.');
    rows.forEach(function (row, rowIndex) {
      if (!row || typeof row.id !== 'string') errors.push('Page ' + (index + 1) + ' line ' + (rowIndex + 1) + ' has no id.');
      Object.keys(row || {}).forEach(function (key) {
        if (key === 'id') return;
        if (!isField(row[key])) errors.push('Page ' + (index + 1) + ' line ' + (rowIndex + 1) + ' is not valid.');
      });
    });
    if (page.type === 'maze') {
      if (!Maze.valid(page.maze)) errors.push('Page ' + (index + 1) + ' maze does not solve.');
      if (page.mazeSize != null && !Maze.knownSize(page.mazeSize)) errors.push('Page ' + (index + 1) + ' maze size is not supported.');
    }
    if (page.type === 'hieroglyphs' && page.variant && page.variant !== 'am' && page.variant !== 'nz') errors.push('Page ' + (index + 1) + ' chart half is missing.');
    if (page.type === 'morse' && page.variant !== 'letters' && page.variant !== 'digits') errors.push('Page ' + (index + 1) + ' Morse half is missing.');
  }

  function validate(data) {
    var errors = [];
    if (!data || typeof data !== 'object') return { ok: false, errors: ['The file is empty.'] };
    if (data.app !== APP) errors.push('This file belongs to another app.');
    if (data.schema !== SCHEMA) errors.push('This backup version is not supported.');
    var booklet = data.booklet;
    if (!booklet || !Array.isArray(booklet.pages)) errors.push('The booklet is missing.');
    else if (booklet.pages.length > Model.LIMITS.pages) errors.push('The booklet has too many pages.');
    else if (booklet.paper != null && !Model.knownPaper(booklet.paper)) errors.push('The page background in this file is not supported.');
    else {
      var ids = {};
      booklet.pages.forEach(function (page, index) {
        validatePage(page, errors, index);
        if (page && page.id) {
          if (ids[page.id]) errors.push('Two pages share an id.');
          ids[page.id] = true;
        }
      });
    }
    var preferences = null;
    if (data.preferences != null) {
      if (typeof data.preferences !== 'object') errors.push('Preferences are not an object.');
      else {
        preferences = {};
        if (data.preferences.language != null && data.preferences.language !== 'en' && data.preferences.language !== 'pt') {
          errors.push('The language in this file is not supported.');
        } else preferences.language = data.preferences.language || null;
        preferences.collapsed = data.preferences.collapsed && typeof data.preferences.collapsed === 'object'
          ? { pages: !!data.preferences.collapsed.pages, editor: !!data.preferences.collapsed.editor }
          : { pages: false, editor: false };
        if (Object.prototype.hasOwnProperty.call(data.preferences, 'corner')) preferences.corner = !!data.preferences.corner;
      }
    }
    return {
      ok: errors.length === 0,
      errors: errors,
      booklet: booklet,
      preferences: preferences
    };
  }

  function preferenceChanges(current, incoming) {
    if (!incoming) return [];
    var changes = [];
    var nextLang = incoming.language || null;
    var curLang = current.language || null;
    if (nextLang !== curLang) changes.push({ key: 'language', from: curLang, to: nextLang });
    return changes;
  }

  function pack(booklet, preferences) {
    return {
      app: APP,
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      booklet: booklet,
      preferences: {
        language: preferences.language || null,
        collapsed: preferences.collapsed || { pages: false, editor: false },
        corner: !!preferences.corner
      }
    };
  }

  return {
    APP: APP,
    SCHEMA: SCHEMA,
    validate: validate,
    preferenceChanges: preferenceChanges,
    pack: pack
  };
}));
