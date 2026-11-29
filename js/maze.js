/* Deterministic pyramid maze. The stored grid is the puzzle; the seed only rebuilds it. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampMaze = api;
}(typeof window !== 'undefined' ? window : global, function () {
  var SIZES = {
    small: { id: 'small', cols: 9, rows: 10 },
    large: { id: 'large', cols: 18, rows: 20 },
    huge: { id: 'huge', cols: 27, rows: 30 }
  };

  function knownSize(id) {
    return !!SIZES[id];
  }

  function sizeOf(id) {
    return SIZES[id] || SIZES.small;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function pyramidMask(cols, rows) {
    var mask = [];
    var r;
    var c;
    for (r = 0; r < rows; r++) {
      var row = [];
      var half = Math.floor((cols - 1) / 2);
      var inset = rows <= 1 ? 0 : Math.floor(half * (1 - r / (rows - 1)));
      for (c = 0; c < cols; c++) row.push(c >= inset && c < cols - inset);
      mask.push(row);
    }
    return mask;
  }

  function middle(mask, row) {
    var cols = [];
    var c;
    for (c = 0; c < mask[row].length; c++) if (mask[row][c]) cols.push(c);
    return cols[Math.floor(cols.length / 2)];
  }

  function generate(seed, cols, rows) {
    var dims = sizeOf('small');
    cols = cols || dims.cols;
    rows = rows || dims.rows;
    var mask = pyramidMask(cols, rows);
    var h = [];
    var v = [];
    var r;
    var c;
    for (r = 0; r <= rows; r++) {
      h[r] = [];
      for (c = 0; c < cols; c++) h[r][c] = true;
    }
    for (r = 0; r < rows; r++) {
      v[r] = [];
      for (c = 0; c <= cols; c++) v[r][c] = true;
    }
    var seen = [];
    for (r = 0; r < rows; r++) {
      seen[r] = [];
      for (c = 0; c < cols; c++) seen[r][c] = false;
    }
    var goal = { r: 0, c: middle(mask, 0) };
    var entrance = { r: rows - 1, c: middle(mask, rows - 1) };
    var random = rng(seed);
    var stack = [entrance];
    seen[entrance.r][entrance.c] = true;
    var dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var open = [];
      var d;
      for (d = 0; d < dirs.length; d++) {
        var nr = cur.r + dirs[d][0];
        var nc = cur.c + dirs[d][1];
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        if (!mask[nr][nc] || seen[nr][nc]) continue;
        open.push({ r: nr, c: nc });
      }
      if (!open.length) {
        stack.pop();
        continue;
      }
      var next = open[Math.floor(random() * open.length)];
      if (next.r === cur.r && next.c === cur.c + 1) v[cur.r][cur.c + 1] = false;
      else if (next.r === cur.r && next.c === cur.c - 1) v[cur.r][cur.c] = false;
      else if (next.r === cur.r + 1) h[cur.r + 1][cur.c] = false;
      else h[cur.r][cur.c] = false;
      seen[next.r][next.c] = true;
      stack.push(next);
    }
    return {
      seed: seed >>> 0,
      cols: cols,
      rows: rows,
      mask: mask,
      h: h,
      v: v,
      entrance: entrance,
      goal: goal
    };
  }

  function inside(maze, r, c) {
    return r >= 0 && c >= 0 && r < maze.rows && c < maze.cols && maze.mask[r][c];
  }

  function openBetween(maze, r, c, nr, nc) {
    if (!inside(maze, r, c) || !inside(maze, nr, nc)) return false;
    if (nr === r && nc === c + 1) return !maze.v[r][c + 1];
    if (nr === r && nc === c - 1) return !maze.v[r][c];
    if (nr === r + 1 && nc === c) return !maze.h[r + 1][c];
    if (nr === r - 1 && nc === c) return !maze.h[r][c];
    return false;
  }

  function reachable(maze) {
    var q = [maze.entrance];
    var seen = {};
    seen[maze.entrance.r + ',' + maze.entrance.c] = true;
    var dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    while (q.length) {
      var cur = q.shift();
      if (cur.r === maze.goal.r && cur.c === maze.goal.c) return true;
      var d;
      for (d = 0; d < dirs.length; d++) {
        var nr = cur.r + dirs[d][0];
        var nc = cur.c + dirs[d][1];
        var key = nr + ',' + nc;
        if (seen[key]) continue;
        if (!openBetween(maze, cur.r, cur.c, nr, nc)) continue;
        seen[key] = true;
        q.push({ r: nr, c: nc });
      }
    }
    return false;
  }

  function valid(maze) {
    if (!maze || !maze.cols || !maze.rows) return false;
    if (maze.cols < 3 || maze.rows < 3 || maze.cols > 36 || maze.rows > 40) return false;
    if (!maze.mask || maze.mask.length !== maze.rows) return false;
    if (!maze.h || maze.h.length !== maze.rows + 1) return false;
    if (!maze.v || maze.v.length !== maze.rows) return false;
    var r;
    var c;
    for (r = 0; r < maze.rows; r++) {
      if (!maze.mask[r] || maze.mask[r].length !== maze.cols) return false;
      if (!maze.v[r] || maze.v[r].length !== maze.cols + 1) return false;
      for (c = 0; c < maze.cols; c++) if (typeof maze.mask[r][c] !== 'boolean') return false;
    }
    for (r = 0; r <= maze.rows; r++) {
      if (!maze.h[r] || maze.h[r].length !== maze.cols) return false;
      for (c = 0; c < maze.cols; c++) if (typeof maze.h[r][c] !== 'boolean') return false;
    }
    for (r = 0; r < maze.rows; r++) {
      for (c = 0; c <= maze.cols; c++) if (typeof maze.v[r][c] !== 'boolean') return false;
    }
    if (!maze.entrance || !inside(maze, maze.entrance.r, maze.entrance.c)) return false;
    if (!maze.goal || !inside(maze, maze.goal.r, maze.goal.c)) return false;
    return reachable(maze);
  }

  return {
    SIZES: SIZES,
    knownSize: knownSize,
    sizeOf: sizeOf,
    generate: generate,
    reachable: reachable,
    valid: valid,
    pyramidMask: pyramidMask
  };
}));