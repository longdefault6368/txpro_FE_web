const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const file = path.resolve(__dirname, '../src/app/admin/users/user-login-history.tsx');
const compiled = new Module(file, module);
const nativeRequire = Module.createRequire(file);
compiled.require = name => name === '@/utils/api' ? {} : nativeRequire(name);
compiled._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
}).outputText, file);
const { loginHistoryTime, LoginHistoryTable } = compiled.exports;

test('Vietnam login time shows time before date and crosses UTC midnight correctly', () => {
  assert.equal(loginHistoryTime('2026-12-15T17:04:05Z'), '00:04:05 · 16/12/2026');
  assert.equal(loginHistoryTime('bad date'), '—');
});

test('admin device rows distinguish browser and app and escape untrusted metadata', () => {
  const row = { id: 'a', createdAt: '2026-12-15T17:04:05Z', role: 'tai-xe', method: 'password',
    clientType: 'app', platform: 'android', deviceId: 'install-a', deviceModel: '<script>alert(1)</script>',
    osVersion: '12', appVersion: '1.0.0', appBuild: '20', browser: '', ip: '127.0.0.1' };
  const html = renderToStaticMarkup(React.createElement(LoginHistoryTable, { rows: [row,
    { ...row, id: 'b', method: 'biometric', clientType: 'web', platform: 'web', browser: 'Chrome', deviceModel: '', appVersion: '', appBuild: '' },
  ] }));
  for (const content of ['16/12/2026', 'Android', 'Chrome', 'TXE PRO 1.0.0', 'Build 20', '127.0.0.1', 'install-a', 'Mật khẩu', 'Sinh trắc học']) {
    assert.ok(html.includes(content), content);
  }
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.equal((html.match(/scope="col"/g) || []).length, 5);
});
