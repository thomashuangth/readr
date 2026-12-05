const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');

test('session-start prints rules.md verbatim', () => {
  const r = spawnSync('node', [path.join(root, 'hooks/session-start.js')], {
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: root },
    encoding: 'utf8',
  });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, fs.readFileSync(path.join(root, 'rules.md'), 'utf8'));
});
