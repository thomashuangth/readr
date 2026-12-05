// Colors readr's markdown styles and numbers with ANSI codes. Pure, no I/O.

const ESC = '\x1b[';

// Fixed meaning -> ANSI SGR color (foreground, plus background for danger).
const COLORS = { bold: 33, code: 94, strike: 31, italic: 32, danger: '97;41', number: 35 };
const RESET = { danger: '39;49' };
const open = (kind) => `${ESC}${COLORS[kind]}m`;
const close = (kind) => `${ESC}${RESET[kind] || '39'}m`;
const STRIKE = [`${ESC}9;${COLORS.strike}m`, `${ESC}29;39m`];

// V3 drops the markers, so the style itself must come from SGR codes.
const SGR = { bold: '1;33', code: '94', strike: '9;31', italic: '3;32', danger: '1;97;41', number: '35' };

// Claude Code restarts its own style after an inline code span, which drops our
// color: paint each text segment separately. Code spans get the code color, except
// inside danger and strike, where they keep the span's own style.
function paint(kind, inner, [on, off] = [open(kind), close(kind)]) {
  const [codeOn, codeOff] = kind === 'danger' || kind === 'strike' ? [on, off] : [open('code'), close('code')];
  return inner
    .split(/(`[^`]+`)/)
    .filter((seg) => seg !== '')
    .map((seg) =>
      kind !== 'code' && seg.length > 1 && seg.startsWith('`') && seg.endsWith('`')
        ? '`' + codeOn + seg.slice(1, -1) + codeOff + '`'
        : on + seg + off,
    )
    .join('');
}

// Three ways to write a colored span. readr uses V2: Claude Code still renders the markdown, and adds the color.
const WRAPS = {
  V1: (kind, o, inner, c) => `${open(kind)}${o}${inner}${c}${close(kind)}`,
  V2: (kind, o, inner, c) => `${o}${paint(kind, inner)}${c}`,
  V3: (kind, o, inner, c) => `${ESC}${SGR[kind]}m${inner}${ESC}0m`,
};

// V2 puts the color inside the markers. Strikethrough is the exception:
// Claude Code prints a literal ~~x~~ in terminals it does not list as supporting
// strikethrough, so the markers go and ANSI draws the strike (9) and the red.
// Danger is a badge on a red background. Claude Code extends a style over the
// space that follows a span, so that space already pads the badge on the right:
// pad the left, and the right only at the end of a line (a table cell pads itself).
const WRAP = (kind, o, inner, c, atEnd = false) => {
  if (kind === 'strike') return paint('strike', inner, STRIKE);
  if (kind === 'danger') return WRAPS.V2(kind, o, ' ' + inner + (atEnd ? ' ' : ''), c);
  return WRAPS.V2(kind, o, inner, c);
};

// Leftmost match wins; at the same position, earlier alternatives win.
// Links and URLs are kept as they are (escape codes would break them).
// Code comes before styles so its content is never re-colored. A span needs
// non-space right inside both markers and must close on the same line.
const UNIT = '(?:\\s?(?:%|€|\\$|k€|ms|min|s|h|Mo|Go|Ko|MB|GB|KB|px))?';
const SPAN = new RegExp(
  [
    '(?<keep>\\[[^\\]]*\\]\\([^)\\s]*\\)|https?:\\/\\/[^\\s)>\\]]+)',
    '(?<code>`)(?<codeIn>[^`]+)`',
    '(?<strike>~~)(?<strikeIn>(?=\\S).+?(?<=\\S))~~',
    '(?<!\\*)(?<danger>\\*\\*\\*)(?<dangerIn>(?=[^\\s*]).+?(?<=[^\\s*]))\\*\\*\\*(?!\\*)',
    '(?<bold>\\*\\*)(?<boldIn>(?=\\S).+?(?<=\\S))\\*\\*',
    '(?<![*\\w])(?<italic>\\*)(?<italicIn>(?=[^\\s*]).*?(?<=[^\\s*]))\\*(?![*\\w])',
    '(?<![\\w.\\-/:,])(?<numberIn>\\d+(?:[ \\u00a0\\u202f]\\d{3}(?!\\d))*(?:[.,:\\-/]\\d+)*' + UNIT + ')(?!\\w)',
  ].join('|'),
  'g',
);

const KINDS = ['code', 'strike', 'danger', 'bold', 'italic'];
const HEADING = /^\s{0,3}#{1,6}\s/;
const LIST_MARKER = /^\s*\d+[.)]\s+/;

function colorizeLine(line, wrap = WRAP) {
  if (HEADING.test(line)) return line;
  const marker = (line.match(LIST_MARKER) || [''])[0];
  const body = line.slice(marker.length).replace(SPAN, (...args) => {
    const g = args[args.length - 1];
    if (g.keep !== undefined) return g.keep;
    if (g.numberIn !== undefined) return wrap('number', '', g.numberIn, '');
    for (const kind of KINDS) {
      if (g[kind] !== undefined) {
        const rest = args[args.length - 2].slice(args[args.length - 3] + args[0].length);
        return wrap(kind, g[kind], g[kind + 'In'], g[kind], /^\s*$/.test(rest));
      }
    }
    return args[0];
  });
  return marker + body;
}

// CommonMark fences: a block opened by N backticks or tildes closes only on a
// line of the same character, at least N long, with nothing else after it.
const OPEN_FENCE = /^\s*(`{3,}(?!.*`)|~{3,})/;
const CLOSE_FENCE = /^\s*(`{3,}|~{3,})\s*$/;

function colorize(text, state, wrap = WRAP) {
  let fence = state && state.inFence ? { char: state.fenceChar || '`', len: state.fenceLen || 3 } : null;
  const out = text.split('\n').map((line) => {
    if (fence) {
      const m = line.match(CLOSE_FENCE);
      if (m && m[1][0] === fence.char && m[1].length >= fence.len) fence = null;
      return line;
    }
    const m = line.match(OPEN_FENCE);
    if (m) {
      fence = { char: m[1][0], len: m[1].length };
      return line;
    }
    return colorizeLine(line, wrap);
  });
  const next = fence ? { inFence: true, fenceChar: fence.char, fenceLen: fence.len } : { inFence: false };
  return { text: out.join('\n'), state: next };
}

module.exports = { COLORS, WRAPS, WRAP, colorizeLine, colorize };
