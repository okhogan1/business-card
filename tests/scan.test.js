// Run: node --test tests/
const test = require('node:test'), assert = require('node:assert');
const { parseCardText, parseQR, formatPhone } = require('../scan/scan.js');
const pick = ({ name, phone, email }) => [name, phone, email];

test('picks the cell number, never the fax', () => {
  const r = parseCardText(['Coastal Widgets LLC', 'Jane Q. Sample', 'Sales Manager', 'Office 252.555.0100  Fax 252.555.0101', 'Cell 252.555.0102', 'jane@coastalwidgets.example.com']);
  assert.deepEqual(pick(r), ['Jane Q. Sample', '(252) 555-0102', 'jane@coastalwidgets.example.com']);
  assert.equal(r.company, 'Coastal Widgets LLC');
});
test('a fax alone is not used', () => assert.equal(parseCardText(['Fax: 252-555-0101']).phone, ''));
test('labels after the number', () => assert.equal(parseCardText(['252-555-0100 office', '252-555-0102 cell']).phone, '(252) 555-0102'));
test('capitals, credentials and a space beside the @', () =>
  assert.deepEqual(pick(parseCardText(['PAT MCSAMPLE, CPA', '(910) 555-0147', 'pat @ example.com'])), ['Pat McSample', '(910) 555-0147', 'pat@example.com']));
test('no name rather than a company or job title', () => assert.equal(parseCardText(['Harbor Realty Group', 'Senior Loan Officer']).name, ''));
test('zip codes and licence numbers are not phones', () => assert.equal(parseCardText(['Morehead City, NC 28557-1234', 'NMLS 1234567']).phone, ''));
test('phone formats', () => {
  assert.equal(formatPhone('+1 252 555 0100'), '(252) 555-0100');
  assert.equal(formatPhone('252-555-0100 ext. 12'), '(252) 555-0100 x12');
  assert.equal(formatPhone('+44 20 7946 0000'), '+442079460000');
});
test('vCard QR', () => {
  const r = parseQR('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Sample;Jane;;;\r\nFN:Jane Sample\r\nORG:Widgets\\, Inc;\r\nTEL;TYPE=WORK,FAX:2525550101\r\nTEL;TYPE=CELL:+12525550102\r\nEMAIL:jane@example.com\r\nURL:https://example.com/jane\r\nEND:VCARD');
  assert.deepEqual(r, { name: 'Jane Sample', phone: '(252) 555-0102', email: 'jane@example.com', company: 'Widgets, Inc', url: 'https://example.com/jane' });
});
test('MECARD, mailto, tel and web QR codes', () => {
  assert.deepEqual(pick(parseQR('MECARD:N:Sample,Jane;TEL:2525550102;EMAIL:jane@example.com;;')), ['Jane Sample', '(252) 555-0102', 'jane@example.com']);
  assert.equal(parseQR('mailto:jane@example.com?subject=Hi').email, 'jane@example.com');
  assert.equal(parseQR('tel:+12525550102').phone, '(252) 555-0102');
  assert.equal(parseQR('https://example.com/c/1').url, 'https://example.com/c/1');
  assert.equal(parseQR('javascript:alert(1)').url, '');
});
test('mends stray spaces and a lost double letter in an email', () =>
  assert.equal(parseCardText(['Robert Tillman', '252-555-0111', 'robert. tilman@harborpoint. example.com']).email, 'robert.tillman@harborpoint.example.com'));
test('mends a split ending', () => {
  for (const t of ['jane@shop.example .com', 'jane@shop.example com', 'jane@shop.example,com']) assert.equal(parseCardText([t]).email, 'jane@shop.example.com');
});
test('first and last name on separate lines, beside a brokerage name', () => {
  const r = parseCardText(['Sam, the REALTOR', 'SAMPLE', 'ASSOCIATE BROKER', 'Keller Williams Example', '252.555.0102', 'sample@samtherealtor.example.com']);
  assert.equal(r.name, 'Sam Sample'); assert.equal(r.company, 'Keller Williams Example');
});
test('letters after a name, above a brokerage in large capitals', () => {
  const r = parseCardText([{ text: 'JB Sample, CCIM', height: 40 }, { text: 'KELLER WILLIAMS', height: 70 }, { text: '252.555.0102', height: 30 }, { text: 'office@example.com', height: 30 }]);
  assert.equal(r.name, 'JB Sample');
  assert.equal(parseCardText(['JB Sample, ccim', 'KELLER WILLIAMS', '252.555.0102']).name, 'JB Sample');
  assert.equal(parseCardText(['Morehead City, NC', '252.555.0102']).name, '');
});
