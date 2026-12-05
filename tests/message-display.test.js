const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { handle } = require('../hooks/message-display.js');
const { colorize } = require('../hooks/colorize.js');

const SCRIPT = path.join(__dirname, '..', 'hooks', 'message-display.js');

function memStore() {
  const m = new Map();
  const deleted = [];
  return {
    get: (id) => m.get(id),
    set: (id, s) => m.set(id, s),
    del: (id) => { deleted.push(id); m.delete(id); },
    deleted,
  };
}

function run(stdin, env = {}) {
  return spawnSync('node', [SCRIPT], { input: stdin, encoding: 'utf8', env: { ...process.env, ...env } });
}

test('single batch is colorized', () => {
  const out = handle({ message_id: 'm', index: 0, final: true, delta: '**a**\n' }, memStore(), {});
  assert.strictEqual(out, colorize('**a**\n', { inFence: false }).text);
  assert.notStrictEqual(out, '**a**\n');
});

test('fence spanning batches stays uncolored', () => {
  const store = memStore();
  handle({ message_id: 'm', index: 0, final: false, delta: '```\n' }, store, {});
  const b1 = handle({ message_id: 'm', index: 1, final: false, delta: 'f(**kw)\n' }, store, {});
  const b2 = handle({ message_id: 'm', index: 2, final: true, delta: '```\n**x**\n' }, store, {});
  assert.strictEqual(b1, 'f(**kw)\n');
  assert.strictEqual(b2, colorize('```\n**x**\n', { inFence: true }).text);
  assert.notStrictEqual(b2, '```\n**x**\n');
});

test('index 0 ignores stale state', () => {
  const store = memStore();
  store.set('m', { inFence: true });
  const out = handle({ message_id: 'm', index: 0, final: false, delta: '**a**\n' }, store, {});
  assert.strictEqual(out, colorize('**a**\n', { inFence: false }).text);
});

test('final batch deletes state', () => {
  const store = memStore();
  handle({ message_id: 'm', index: 0, final: true, delta: 'x\n' }, store, {});
  assert.deepStrictEqual(store.deleted, ['m']);
});

test('NO_COLOR passes text through', () => {
  const out = handle({ message_id: 'm', index: 0, final: true, delta: '**a**\n' }, memStore(), { NO_COLOR: '1' });
  assert.strictEqual(out, '**a**\n');
});

test('print mode and SDKs get plain text, not escape codes', () => {
  for (const entry of ['sdk-cli', 'sdk-ts', 'sdk-py', 'claude-vscode', 'claude-desktop']) {
    const out = handle({ message_id: 'm', index: 0, final: true, delta: '**a**\n' }, memStore(), { CLAUDE_CODE_ENTRYPOINT: entry });
    assert.strictEqual(out, '**a**\n', entry);
  }
});

test('the interactive terminal gets colors', () => {
  for (const env of [{ CLAUDE_CODE_ENTRYPOINT: 'cli' }, {}]) {
    const out = handle({ message_id: 'm', index: 0, final: true, delta: '**a**\n' }, memStore(), env);
    assert.ok(out.includes('\x1b[33m'), JSON.stringify(env));
  }
});

test('empty or invalid stdin exits 0 without output', () => {
  for (const input of ['', 'not json']) {
    const r = run(input);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.stdout, '');
  }
});

test('valid input prints MessageDisplay JSON', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readr-test-'));
  const r = run(JSON.stringify({ message_id: 'v', index: 0, final: true, delta: '**a**\n' }), { CLAUDE_PLUGIN_DATA: dir });
  assert.strictEqual(r.status, 0, r.stderr);
  const json = JSON.parse(r.stdout);
  assert.strictEqual(json.hookSpecificOutput.hookEventName, 'MessageDisplay');
  assert.strictEqual(json.hookSpecificOutput.displayContent, colorize('**a**\n', { inFence: false }).text);
});

test('state persists across processes and corrupt state is treated as empty', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readr-test-'));
  const env = { CLAUDE_PLUGIN_DATA: dir };
  run(JSON.stringify({ message_id: 'p', index: 0, final: false, delta: '```\n' }), env);
  const r1 = run(JSON.stringify({ message_id: 'p', index: 1, final: false, delta: '**kw**\n' }), env);
  assert.strictEqual(JSON.parse(r1.stdout).hookSpecificOutput.displayContent, '**kw**\n');

  fs.writeFileSync(path.join(dir, 'readr-c.json'), '{broken');
  const r2 = run(JSON.stringify({ message_id: 'c', index: 1, final: true, delta: '**a**\n' }), env);
  assert.strictEqual(r2.status, 0, r2.stderr);
  assert.strictEqual(JSON.parse(r2.stdout).hookSpecificOutput.displayContent, colorize('**a**\n', { inFence: false }).text);
  assert.ok(!fs.existsSync(path.join(dir, 'readr-c.json')), 'final batch removes state file');
});

test('input without a string delta prints nothing so the original stays', () => {
  for (const input of ['{}', '[]', '{"message_id":"x","index":0,"final":true}', '{"delta":42}']) {
    const r = run(input);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.strictEqual(r.stdout, '', `stdin ${input}`);
  }
});
