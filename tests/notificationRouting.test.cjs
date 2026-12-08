const { test } = require('node:test');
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

const { resolveNotificationTarget, resolveNotificationLink } = load('lib/notifications/routing.ts');
const BATCH = '64b000000000000000000001';

test('a recorded class push opens the batch videos with the video to play', () => {
  const target = resolveNotificationTarget({
    data: { type: 'RECORDED_CLASS', batchId: BATCH, recordedClassId: 'rec1', subjectId: 'sub1' },
  });
  assert.deepEqual(target, {
    kind: 'route',
    href: { pathname: '/batches/details/[slug]/recorded-videos', params: { slug: BATCH, recordedClassId: 'rec1' } },
  });
});

test('a notice opens that notice, and the list only when no notice id is known', () => {
  assert.deepEqual(
    resolveNotificationTarget({ event: 'NOTICE', batchId: BATCH, data: { type: 'NOTICE', noticeId: 'n1', batchId: BATCH } }).href,
    { pathname: '/batches/details/[slug]/notice/[noticeId]', params: { slug: BATCH, noticeId: 'n1' } },
  );
  assert.deepEqual(
    resolveNotificationTarget({ event: 'NOTICE', batchId: BATCH, data: { type: 'NOTICE' } }).href,
    { pathname: '/batches/details/[slug]/notice', params: { slug: BATCH } },
  );
});

test('a live class carries its id to the live screen', () => {
  assert.deepEqual(
    resolveNotificationTarget({ data: { type: 'LIVE_CLASS', batchId: BATCH, liveClassId: 'live1', reminder: 'STARTING_NOW' } }).href,
    { pathname: '/batches/details/[slug]/live', params: { slug: BATCH, liveClassId: 'live1' } },
  );
});

test('an announcement opens its own screen and keeps the link for the button', () => {
  const target = resolveNotificationTarget({
    event: 'ANNOUNCEMENT',
    data: { type: 'ANNOUNCEMENT', link: 'https://example.com/offer', imageUrl: 'https://example.com/a.png' },
    notification: { id: 'notif1', title: 'Holiday', body: 'Closed tomorrow', receivedAt: '2026-11-20T00:00:00.000Z' },
  });
  assert.deepEqual(target, {
    kind: 'route',
    href: {
      pathname: '/notifications/[notificationId]',
      params: {
        notificationId: 'notif1', title: 'Holiday', body: 'Closed tomorrow', event: 'ANNOUNCEMENT',
        receivedAt: '2026-11-20T00:00:00.000Z', link: 'https://example.com/offer', imageUrl: 'https://example.com/a.png',
      },
    },
  });
});

test('a tapped announcement push uses the id from its payload', () => {
  const target = resolveNotificationTarget({
    data: { type: 'ANNOUNCEMENT', notificationId: 'notif2' },
    notification: { id: null, title: 'Hello', body: null },
  });
  assert.equal(target.href.params.notificationId, 'notif2');
  assert.equal(target.href.params.title, 'Hello');
});

test('with nothing to show, the inbox is the destination', () => {
  assert.deepEqual(resolveNotificationTarget({ data: {} }), { kind: 'route', href: '/notifications' });
  assert.deepEqual(resolveNotificationTarget({ data: { type: 'ANNOUNCEMENT' } }), { kind: 'route', href: '/notifications' });
});

test('events without a batch or a known screen fall back to the notification screen', () => {
  const summary = { id: 'n', title: 'Reply', body: 'Someone replied' };
  assert.equal(resolveNotificationTarget({ event: 'DISCUSSION', data: {}, notification: summary }).href.pathname, '/notifications/[notificationId]');
  assert.equal(resolveNotificationTarget({ event: 'EXAM', data: {}, notification: summary }).href.pathname, '/notifications/[notificationId]');
});

test('non-announcement events still follow an explicit link', () => {
  assert.deepEqual(resolveNotificationTarget({ event: 'PURCHASE', data: { link: 'https://example.com/receipt' } }), { kind: 'external', url: 'https://example.com/receipt' });
  assert.deepEqual(resolveNotificationTarget({ event: 'EXAM', data: { link: 'nkeducation://courses' } }), { kind: 'route', href: '/courses' });
});

test('links on the notification screen are resolved or rejected', () => {
  assert.deepEqual(resolveNotificationLink(' https://example.com '), { kind: 'external', url: 'https://example.com' });
  assert.deepEqual(resolveNotificationLink('/courses'), { kind: 'route', href: '/courses' });
  assert.equal(resolveNotificationLink('javascript:alert(1)'), null);
  assert.equal(resolveNotificationLink(''), null);
});
