const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', output)(() => ({}), mod, mod.exports);
  return mod.exports;
}

let history;

beforeEach(() => {
  // Fresh module state for every test.
  history = load('lib/navigation/routeHistory.ts');
});

function visit(...paths) {
  paths.forEach((p) => history.recordRoute(p));
}

test('back from a batch skips the video player it opened (the reported bug)', () => {
  visit(
    '/profile/batches',
    '/batches/details/abc',
    '/batches/details/abc/recorded-videos',
    '/video-player',
    '/batches/details/abc/recorded-videos',
    '/batches/details/abc',
  );

  assert.equal(history.getLastRouteOutside('/batches/details/abc'), '/profile/batches');
});

test('opened from a notification, there is nothing to return to', () => {
  visit('/batches/details/abc/recorded-videos', '/video-player', '/batches/details/abc');

  assert.equal(history.getLastRouteOutside('/batches/details/abc'), null);
});

test('the inbox is returnable, a single notification is not', () => {
  assert.equal(history.isReturnableRoute('/notifications'), true);
  assert.equal(history.isReturnableRoute('/notifications/abc'), false);
});

test('screens that need their caller\'s data are not returnable', () => {
  for (const p of ['/video-player', '/pdf-viewer', '/discussions/x', '/discussions/form', '/checkout/batch/x', '/auth']) {
    assert.equal(history.isReturnableRoute(p), false, p);
  }
});

test('normal screens stay returnable, including Home and look-alike names', () => {
  for (const p of ['/', '/courses/abc', '/profile/batches', '/batches', '/video-players-guide']) {
    assert.equal(history.isReturnableRoute(p), true, p);
  }
});

test('the current route still includes viewers (CategoryExplorer relies on it)', () => {
  visit('/batches/details/abc/notes', '/pdf-viewer');

  assert.equal(history.getCurrentRoute(), '/pdf-viewer');
});
