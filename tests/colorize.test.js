const test = require('node:test');
const assert = require('node:assert');
const { colorizeLine, colorize, WRAPS, COLORS } = require('../hooks/colorize.js');

const t = (k, o, i, c) => '<' + k + '>' + i + '</' + k + '>';

test('bold becomes key point', () => {
  assert.strictEqual(colorizeLine('un **mot** ici', t), 'un <bold>mot</bold> ici');
});

test('inline code becomes technical', () => {
  assert.strictEqual(colorizeLine('lance `npm test`', t), 'lance <code>npm test</code>');
});

test('strikethrough and italic', () => {
  assert.strictEqual(
    colorizeLine('~~faux~~ et *fais ça*', t),
    '<strike>faux</strike> et <italic>fais ça</italic>',
  );
});

test('markers inside inline code are protected', () => {
  assert.strictEqual(colorizeLine('`a**b**c`', t), '<code>a**b**c</code>');
});

test('list bullets and arithmetic are not italic', () => {
  assert.strictEqual(colorizeLine('* item', t), '* item');
  assert.strictEqual(colorizeLine('2 * 3 * 4', t), '<number>2</number> * <number>3</number> * <number>4</number>');
});

test('unclosed or space-padded markers are left untouched', () => {
  assert.strictEqual(colorizeLine('**start sans fin', t), '**start sans fin');
  assert.strictEqual(colorizeLine('** espace **', t), '** espace **');
});

test('bold inside a table cell', () => {
  assert.strictEqual(colorizeLine('| **a** | b |', t), '| <bold>a</bold> | b |');
});

test('fenced code is not colored and fence state is returned', () => {
  const r = colorize('```py\nf(**kw)\n```\n**x**\n', { inFence: false }, t);
  assert.strictEqual(r.text, '```py\nf(**kw)\n```\n<bold>x</bold>\n');
  assert.strictEqual(r.state.inFence, false);
});

test('open fence at end of text leaves state inFence', () => {
  assert.strictEqual(colorize('```\n**kw**\n', { inFence: false }, t).state.inFence, true);
});

test('tilde fences also toggle', () => {
  const r = colorize('~~~\n**kw**\n~~~\n', { inFence: false }, t);
  assert.strictEqual(r.text, '~~~\n**kw**\n~~~\n');
});

test('wrap variants produce their formats', () => {
  assert.strictEqual(WRAPS.V2('bold', '**', 'x', '**'), '**\x1b[33mx\x1b[39m**');
  assert.strictEqual(WRAPS.V1('code', '`', 'x', '`'), '\x1b[94m`x`\x1b[39m');
  assert.strictEqual(WRAPS.V3('bold', '**', 'x', '**'), '\x1b[1;33mx\x1b[0m');
});

test('colors are fixed per meaning', () => {
  assert.deepStrictEqual(COLORS, { bold: 33, code: 94, strike: 31, italic: 32, danger: '97;41', number: 35 });
});

test('nested longer fence keeps inner fences as content', () => {
  const text = '````md\n```py\nf(**kw**)\n```\n````\n**x**\n';
  assert.strictEqual(colorize(text, { inFence: false }, t).text, '````md\n```py\nf(**kw**)\n```\n````\n<bold>x</bold>\n');
});

test('fence closes only with the same character', () => {
  const text = '```\n~~~\n**kw**\n```\n';
  assert.strictEqual(colorize(text, { inFence: false }, t).text, text);
});

test('closing fence cannot carry an info string', () => {
  const r = colorize('```py\n```python\n**kw**\n', { inFence: false }, t);
  assert.strictEqual(r.text, '```py\n```python\n**kw**\n');
  assert.strictEqual(r.state.inFence, true);
});

test('default wrap drops ~~ so terminals without strikethrough show no raw markers', () => {
  assert.strictEqual(colorizeLine('~~`rm -rf /`~~ non'), '`\x1b[9;31mrm -rf /\x1b[29;39m` non');
});

test('default wrap keeps markers for bold', () => {
  assert.strictEqual(colorizeLine('**x**'), '**\x1b[33mx\x1b[39m**');
});

test('triple stars mean danger, not bold', () => {
  assert.strictEqual(colorizeLine('***irréversible*** ici', t), '<danger>irréversible</danger> ici');
});

test('danger has white text on red background', () => {
  assert.strictEqual(COLORS.danger, '97;41');
  assert.strictEqual(WRAPS.V2('danger', '***', 'x', '***'), '***\x1b[97;41mx\x1b[39;49m***');
});

test('numbers with units are colored automatically', () => {
  assert.strictEqual(colorizeLine('coût 373 € et 12,5 % en 2026', t), 'coût <number>373 €</number> et <number>12,5 %</number> en <number>2026</number>');
});

test('dates and times are numbers', () => {
  assert.strictEqual(colorizeLine('le 2026-12-04 à 21:50', t), 'le <number>2026-12-04</number> à <number>21:50</number>');
});

test('digits inside identifiers are not numbers', () => {
  assert.strictEqual(colorizeLine('v2 md5 w19:p3 file_2 a-1', t), 'v2 md5 w19:p3 file_2 a-1');
});

test('ordered list marker is not colored', () => {
  assert.strictEqual(colorizeLine('1. Premier point 3 fois', t), '1. Premier point <number>3</number> fois');
  assert.strictEqual(colorizeLine('  12) item', t), '  12) item');
});

test('urls and markdown links are left untouched', () => {
  assert.strictEqual(colorizeLine('voir http://localhost:3000/a/1 et 2', t), 'voir http://localhost:3000/a/1 et <number>2</number>');
  assert.strictEqual(colorizeLine('[doc **v2**](https://x.io/3) ok', t), '[doc **v2**](https://x.io/3) ok');
});

test('headings are left untouched', () => {
  assert.strictEqual(colorizeLine('## Titre **gras** 2026', t), '## Titre **gras** 2026');
});

test('code inside bold keeps its own color and bold color resumes after it', () => {
  assert.strictEqual(
    colorizeLine('**avant `npm test` après**'),
    '**\x1b[33mavant \x1b[39m`\x1b[94mnpm test\x1b[39m`\x1b[33m après\x1b[39m**',
  );
});

test('danger badge is padded on the left; text that follows provides the right pad', () => {
  assert.strictEqual(colorizeLine('***x*** : y'), '***\x1b[97;41m x\x1b[39;49m*** : y');
});

test('danger badge is padded on both sides only at end of line, a table cell pads itself', () => {
  assert.strictEqual(colorizeLine('fin ***x***'), 'fin ***\x1b[97;41m x \x1b[39;49m***');
  assert.strictEqual(colorizeLine('| ***x*** |'), '| ***\x1b[97;41m x\x1b[39;49m*** |');
});

test('thousands separated by a space stay one number', () => {
  assert.strictEqual(colorizeLine('| 1 200 € |', t), '| <number>1 200 €</number> |');
});

test('code inside a danger badge keeps the red background', () => {
  assert.strictEqual(
    colorizeLine('***`rm -r` skips***'),
    '***\x1b[97;41m \x1b[39;49m`\x1b[97;41mrm -r\x1b[39;49m`\x1b[97;41m skips \x1b[39;49m***',
  );
});
