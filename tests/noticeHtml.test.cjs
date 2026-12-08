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

const { prepareNoticeHtml } = load('lib/richText/noticeHtml.ts');

test('paragraphs from the dashboard editor stay separate', () => {
  assert.equal(
    prepareNoticeHtml('<p>Exam on Friday</p><p>Bring your admit card</p>'),
    '<p>Exam on Friday</p><p>Bring your admit card</p>',
  );
});

test('a blank line the admin typed is kept', () => {
  assert.equal(prepareNoticeHtml('<p>One</p><p></p><p>Two</p>'), '<p>One</p><p>&nbsp;</p><p>Two</p>');
});

test('links written in the editor are left alone', () => {
  const html = '<p>Read the <a target="_blank" rel="noopener noreferrer nofollow" href="https://nk1steducation.com/syllabus">syllabus</a></p>';
  assert.equal(prepareNoticeHtml(html), html);
});

test('plain URLs and emails in older notices become links', () => {
  assert.equal(
    prepareNoticeHtml('<div>Join https://zoom.us/j/123?pwd=a&amp;b=c. Or www.nk1st.com, mail help@nk1st.com</div>'),
    '<div>Join <a href="https://zoom.us/j/123?pwd=a&amp;b=c">https://zoom.us/j/123?pwd=a&amp;b=c</a>. Or <a href="https://www.nk1st.com">www.nk1st.com</a>, mail <a href="mailto:help@nk1st.com">help@nk1st.com</a></div>',
  );
});

test('pasted colours, handlers and script links are dropped', () => {
  assert.equal(
    prepareNoticeHtml('<p style="color:#fff" class="x"><span style="color: white">Hi</span> <a href="javascript:alert(1)" onclick="x()">bad</a></p><script>alert(1)</script>'),
    '<p><span>Hi</span> <a>bad</a></p>',
  );
});

test('empty content renders as an empty span', () => {
  assert.equal(prepareNoticeHtml(''), '<span></span>');
  assert.equal(prepareNoticeHtml(null), '<span></span>');
});
