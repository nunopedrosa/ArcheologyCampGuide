var assert = require('assert');
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
function read(name) { return fs.readFileSync(path.join(root, name), 'utf8'); }

var version = read('version.js').match(/APP_VERSION = '([^']+)'/)[1];
assert.strictEqual(version, '1.3.2');
assert.ok(read('sw.js').indexOf("var VERSION = '" + version + "'") !== -1);
assert.ok(read('index.html').indexOf('app.css?v=' + version) !== -1);
assert.ok(read('index.html').indexOf('js/app.js?v=' + version) !== -1);

var assets = read('sw.js').match(/'([^']+)'/g).map(function (item) {
  return item.slice(1, -1);
}).filter(function (item) {
  return item.indexOf('./') === 0 && item.indexOf('acg-') !== 0;
});
assets.forEach(function (asset) {
  if (asset === './') return;
  var file = asset.replace(/^\.\//, '').split('?')[0];
  assert.ok(fs.existsSync(path.join(root, file)), file);
});

console.log('version ok', version, assets.length, 'assets');
