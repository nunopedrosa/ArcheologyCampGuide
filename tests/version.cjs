var assert = require('assert');
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
function read(name) { return fs.readFileSync(path.join(root, name), 'utf8'); }

var version = read('version.js').match(/APP_VERSION = '([^']+)'/)[1];
assert.strictEqual(version, '1.3.10');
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

var profile = read('scripts/deploy-profile.sh');
var marker = "<<'PUBLIC_FILES'\n";
var start = profile.indexOf(marker);
assert.ok(start !== -1);
var listed = profile.slice(start + marker.length).split('\nPUBLIC_FILES')[0].split('\n').filter(Boolean);
var required = ['sw.js', 'shared-icons.svg', 'fonts/OFL.txt'];
assets.forEach(function (asset) {
  if (asset === './') return;
  required.push(asset.replace(/^\.\//, '').split('?')[0]);
});
required.forEach(function (file) {
  assert.ok(listed.indexOf(file) !== -1, 'deploy profile missing ' + file);
  assert.ok(fs.existsSync(path.join(root, file)), file);
});
assert.ok(profile.indexOf('https://camp.basecentral.link') !== -1);
assert.ok(profile.indexOf('$HOME/camp.basecentral.link') !== -1);
assert.ok(read('scripts/deploy.sh').indexOf('deploy-profile.sh') !== -1);
assert.ok(read('scripts/deploy-core.sh').indexOf('BaseCentral deploy 1.0.0') !== -1);

console.log('version ok', version, assets.length, 'assets', listed.length, 'public files');
