// SessionStart hook: plain stdout is added to Claude's context.
const fs = require('node:fs');
const path = require('node:path');

const root = process.env.CLAUDE_PLUGIN_ROOT || path.join(__dirname, '..');
try {
  process.stdout.write(fs.readFileSync(path.join(root, 'rules.md'), 'utf8'));
} catch {
  // No rules, no context: never block the session.
}
