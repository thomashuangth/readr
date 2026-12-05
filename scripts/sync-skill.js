// Builds skills/readr/SKILL.md and hermes/rules.md from rules.md (the single source of truth).
// The Hermes plugin keeps its own copy: a subdirectory install downloads only that folder.
const fs = require('node:fs');
const path = require('node:path');

const FRONTMATTER = `---
name: readr
description: Formatting rules that make replies easy to skim, with one fixed meaning per markdown style (bold = key point, code = technical, strikethrough = avoid, italic = action). Use when the user types /readr or asks for readable, skimmable or highlighted answers.
---
`;

function buildSkill(rules) {
  return FRONTMATTER + '\n' + rules;
}

if (require.main === module) {
  const root = path.join(__dirname, '..');
  const rules = fs.readFileSync(path.join(root, 'rules.md'), 'utf8');
  fs.writeFileSync(path.join(root, 'skills/readr/SKILL.md'), buildSkill(rules));
  fs.writeFileSync(path.join(root, 'hermes/rules.md'), rules);
}

module.exports = { buildSkill };
