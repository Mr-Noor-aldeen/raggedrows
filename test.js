/* Run with: node test.js */
const assert = require('assert');
const R = require('./core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (err) { console.error('FAIL ' + name); console.error('     ' + err.message); process.exitCode = 1; }
}

const MIXED = R.parseCsv('a,b,c\n1,2,3\n4,5\n6,7,8,9\n10,11,12');

test('a clean file has nothing to report', () => {
  const info = R.analyse(R.parseCsv('a,b\n1,2\n3,4'));
  assert.strictEqual(info.short.length, 0);
  assert.strictEqual(info.long.length, 0);
  assert.strictEqual(info.ok, 2);
});

test('the header decides the width', () => {
  assert.strictEqual(R.analyse(MIXED).width, 3);
});

test('a short row is found with how many cells it is missing', () => {
  const info = R.analyse(MIXED);
  assert.strictEqual(info.short.length, 1);
  assert.strictEqual(info.short[0].row, 3);
  assert.strictEqual(info.short[0].missing, 1);
});

test('a long row is found with the extra values', () => {
  const info = R.analyse(MIXED);
  assert.strictEqual(info.long.length, 1);
  assert.strictEqual(info.long[0].row, 4);
  assert.deepStrictEqual(info.long[0].values, ['9']);
});

test('row numbers count the header as row 1', () => {
  const rows = R.parseCsv('a,b\n1,2\n3');
  assert.strictEqual(R.analyse(rows).short[0].row, 3);
});

test('every data row is counted', () => {
  assert.strictEqual(R.analyse(MIXED).total, 4);
});

test('padding fills a short row with blanks', () => {
  const out = R.fix(MIXED, { mode: 'pad' });
  assert.deepStrictEqual(out.rows[2], ['4', '5', '']);
});

test('padding counts what it padded', () => {
  assert.strictEqual(R.fix(MIXED, { mode: 'pad' }).padded, 1);
});

test('trimming drops the extra cells', () => {
  const out = R.fix(MIXED, { mode: 'trim' });
  assert.deepStrictEqual(out.rows[3], ['6', '7', '8']);
});

test('the extra value is still reported after trimming', () => {
  const out = R.fix(MIXED, { mode: 'trim' });
  assert.deepStrictEqual(out.info.long[0].values, ['9']);
});

test('reporting changes nothing', () => {
  const out = R.fix(MIXED, { mode: 'report' });
  assert.deepStrictEqual(out.rows[3], ['6', '7', '8', '9']);
});

test('every row ends up the same width after a fix', () => {
  const out = R.fix(MIXED, { mode: 'pad' });
  assert.ok(out.rows.every(function (row) { return row.length === 3; }));
});

test('the header is left exactly as it was', () => {
  const out = R.fix(MIXED, { mode: 'pad' });
  assert.deepStrictEqual(out.rows[0], ['a', 'b', 'c']);
});

test('the row count does not change', () => {
  const out = R.fix(MIXED, { mode: 'pad' });
  assert.strictEqual(out.rows.length, MIXED.length);
});

test('a quoted comma is one cell, not two', () => {
  const rows = R.parseCsv('a,b\n"Silva, Ana",Lisbon');
  assert.strictEqual(R.analyse(rows).long.length, 0);
  assert.strictEqual(R.analyse(rows).ok, 1);
});

test('a trailing blank line is not a ragged row', () => {
  const rows = R.parseCsv('a,b\n1,2\n\n');
  assert.strictEqual(R.analyse(rows).total, 1);
  assert.strictEqual(R.analyse(rows).short.length, 0);
});

test('two short rows are both reported', () => {
  const rows = R.parseCsv('a,b,c\n1\n2\n3,4,5');
  assert.strictEqual(R.analyse(rows).short.length, 2);
});

test('an empty file is refused with a reason', () => {
  assert.match(R.analyse([]).reason, /empty/);
});

test('a fix on an empty file carries the reason', () => {
  assert.match(R.fix([], {}).reason, /empty/);
});

test('a clean file is untouched by a fix', () => {
  const rows = R.parseCsv('a,b\n1,2');
  assert.deepStrictEqual(R.fix(rows, { mode: 'pad' }).rows, rows);
});

test('a quoted comma survives a round trip', () => {
  assert.strictEqual(R.parseCsv(R.toCsv([['Silva, Ana']]))[0][0], 'Silva, Ana');
});

test('a semicolon file is read as columns', () => {
  assert.deepStrictEqual(R.parseCsv('a;b\n1;2')[1], ['1', '2']);
});

test('the file that was loaded is not modified', () => {
  R.fix(MIXED, { mode: 'trim' });
  assert.strictEqual(MIXED[3].length, 4);
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = R.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = R.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
if (passed !== 25) { console.error('expected 25 checks, ran ' + passed); process.exitCode = 1; }
