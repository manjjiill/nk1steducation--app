const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const compiled = ts.transpileModule(
  fs.readFileSync(path.join(__dirname, '../utils/batchEnrollment.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
const helperModule = { exports: {} };
new Function('module', 'exports', compiled)(helperModule, helperModule.exports);
const { getDisplayedEnrollmentCount: count } = helperModule.exports;
const now = new Date('2026-10-20T12:00:00.000Z');
const day = 86400000;
const age = (milliseconds) => new Date(now.getTime() - milliseconds).toISOString();
for (const [name, milliseconds, expected] of [
  ['12 hours', day / 2, 0],
  ['just below one day', day - 1, 0],
  ['exactly one day', day, 10],
  ['just below two days', 2 * day - 1, 10],
  ['exactly two days', 2 * day, 15],
  ['three days', 3 * day, 15],
  ['just below four days', 4 * day - 1, 15],
  ['exactly four days', 4 * day, 50],
  ['fourteen days', 14 * day, 50],
  ['just below fifteen days', 15 * day - 1, 50],
  ['exactly fifteen days', 15 * day, 500],
  ['100 days', 100 * day, 500],
  ['future date', -day, 0],
]) {
  test(name, () => assert.equal(count({ createdAt: age(milliseconds) }, now), expected));
}
for (const value of [undefined, null, '', 'not-a-date', new Date(NaN)]) {
  test(`missing/invalid createdAt: ${String(value)}`, () => assert.equal(count({ createdAt: value }, now), null));
}
for (const value of [237, 0, 237.9, 1000]) {
  test(`backend value ${value} overrides fallback`, () => {
    assert.equal(count({ enrolledStudents: value, createdAt: age(100 * day) }, now), Math.floor(value));
    assert.equal(count({ enrolledStudents: value, createdAt: 'invalid' }, now), Math.floor(value));
  });
}
for (const value of [null, undefined, NaN, Infinity, -Infinity, -1, '237']) {
  test(`invalid count ${String(value)} uses fallback`, () => assert.equal(count({ enrolledStudents: value, createdAt: age(2 * day) }, now), 15));
}
test('Date input supported', () => assert.equal(count({ createdAt: new Date(age(day)) }, now), 10));
test('invalid now does not fabricate fallback', () => assert.equal(count({ createdAt: age(day) }, new Date(NaN)), null));
