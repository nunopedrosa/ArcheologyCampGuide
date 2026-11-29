/* One nested A6 booklet on A4. Each sheet consumes eight pages.
   The k=0 row matches front N,1,N-2,3 and back 2,N-1,4,N-3.
   Later sheets step by four page numbers. A step of two would reprint
   the first sheet's pages and skip the middle of a 16-page book. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CampImpose = api;
}(typeof window !== 'undefined' ? window : global, function () {
  var A6W = 105;
  var A6H = 148;
  var A4W = 210;
  var A4H = 297;
  var GAP = 1;

  function padCount(count) {
    if (!count) return 0;
    return Math.ceil(count / 8) * 8;
  }

  function slots(n, sheet) {
    var k = sheet * 4;
    return {
      front: [n - k, 1 + k, n - 2 - k, 3 + k],
      back: [2 + k, n - 1 - k, 4 + k, n - 3 - k]
    };
  }

  function sheets(n) {
    var padded = padCount(n);
    var out = [];
    var s;
    var count = padded / 8;
    for (s = 0; s < count; s++) {
      var pair = slots(padded, s);
      out.push({ side: 'front', sheet: s, cells: pair.front });
      out.push({ side: 'back', sheet: s, cells: pair.back });
    }
    return out;
  }

  function cellOrigin(index) {
    var col = index % 2;
    var row = Math.floor(index / 2);
    return { x: col * A6W, y: row * (A6H + GAP) };
  }

  return {
    A6W: A6W,
    A6H: A6H,
    A4W: A4W,
    A4H: A4H,
    GAP: GAP,
    padCount: padCount,
    slots: slots,
    sheets: sheets,
    cellOrigin: cellOrigin
  };
}));
