const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('rules.md fits custom-instructions field', () => {
  assert.ok(read('rules.md').length <= 1500, `length ${read('rules.md').length}`);
});

test('rules.md states the four meanings', () => {
  const rules = read('rules.md');
  for (const s of ['**bold**', '`code`', '~~strikethrough~~', '*italic*']) {
    assert.ok(rules.includes(s), `missing ${s}`);
  }
});

test('SKILL.md is in sync with rules.md', () => {
  const { buildSkill } = require('../scripts/sync-skill.js');
  assert.strictEqual(read('skills/readr/SKILL.md'), buildSkill(read('rules.md')));
});

test('SKILL.md frontmatter names the skill readr', () => {
  assert.ok(read('skills/readr/SKILL.md').startsWith('---\nname: readr\n'));
});

test('hermes/rules.md is a copy of rules.md', () => {
  assert.strictEqual(read('hermes/rules.md'), read('rules.md'));
});
