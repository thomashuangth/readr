// MessageDisplay hook: colors readr styles on screen only.
// The transcript and what Claude sees keep the original text.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { colorize } = require('./colorize.js');

const EMPTY = { inFence: false };

function handle(input, store, env) {
  const delta = typeof input.delta === 'string' ? input.delta : '';
  // Colors are for the interactive terminal only. Print mode (claude -p), the SDKs and the
  // IDE or desktop apps would show the escape codes as text, or pass them on to scripts.
  const entry = env.CLAUDE_CODE_ENTRYPOINT;
  if (env.NO_COLOR || (entry && entry !== 'cli')) return delta;
  try {
    const id = String(input.message_id || '');
    const state = input.index === 0 ? EMPTY : store.get(id) || EMPTY;
    const result = colorize(delta, state);
    if (input.final) store.del(id);
    else store.set(id, result.state);
    return result.text;
  } catch {
    return delta;
  }
}

function fileStore(dir) {
  const file = (id) => path.join(dir, 'readr-' + id.replace(/[^\w-]/g, '_') + '.json');
  return {
    get(id) {
      try {
        return JSON.parse(fs.readFileSync(file(id), 'utf8'));
      } catch {
        return undefined;
      }
    },
    set(id, state) {
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(file(id), JSON.stringify(state));
      } catch {}
    },
    del(id) {
      try {
        fs.unlinkSync(file(id));
      } catch {}
    },
  };
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      return; // No output: Claude Code shows the original text.
    }
    // Without a string delta there is nothing to color: print nothing so the original stays.
    if (!input || typeof input !== 'object' || typeof input.delta !== 'string') return;
    const store = fileStore(process.env.CLAUDE_PLUGIN_DATA || os.tmpdir());
    const displayContent = handle(input, store, process.env);
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: 'MessageDisplay', displayContent } }),
    );
  });
}

if (require.main === module) main();

module.exports = { handle };
