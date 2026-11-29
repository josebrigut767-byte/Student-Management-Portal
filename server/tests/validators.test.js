import test from 'node:test';
import assert from 'node:assert/strict';
import { validateStudentFields, validateAccount, UUID_RE } from '../src/utils/validators.js';
import { detectImageType } from '../src/utils/fileCheck.js';
import { toCsv } from '../src/utils/csv.js';

const good = { firstName: 'Ada', surname: "O'Neil-Smith", address: '12 Allen Avenue, Ikeja', phone: '0803 123 4567', gender: 'Female', className: 'JSS2' };

test('accepts a valid student', () => {
  const { errors, values } = validateStudentFields(good);
  assert.deepEqual(errors, {});
  assert.equal(values.class, 'JSS2');
  assert.equal(values.phone_number, '0803 123 4567');
});

test('rejects bad names, phone, gender and class', () => {
  const { errors } = validateStudentFields({ ...good, firstName: 'A1', phone: 'abc', gender: 'Other', className: 'JSS9' });
  assert.ok(errors.firstName && errors.phone && errors.gender && errors.className);
});

test('rejects phone numbers that are too short or too long', () => {
  assert.ok(validateStudentFields({ ...good, phone: '12345' }).errors.phone);
  assert.ok(validateStudentFields({ ...good, phone: '1'.repeat(16) }).errors.phone);
});

test('rejects non-string input (type confusion)', () => {
  const { errors } = validateStudentFields({ ...good, firstName: ['x'], address: { a: 1 } });
  assert.ok(errors.firstName && errors.address);
});

test('students may only change the fields allowed', () => {
  const { values } = validateStudentFields({ ...good, className: 'SS3', firstName: 'Hacker' }, { fields: ['address', 'phone'], partial: true });
  assert.deepEqual(Object.keys(values).sort(), ['address', 'phone_number']);
});

test('partial updates skip fields that were not sent', () => {
  const { errors, values } = validateStudentFields({ address: 'New address here 1' }, { partial: true });
  assert.deepEqual(errors, {});
  assert.deepEqual(Object.keys(values), ['address']);
});

test('account validation normalises email and enforces password rules', () => {
  assert.equal(validateAccount({ email: ' A@B.com ', password: 'abc12345' }).email, 'a@b.com');
  assert.ok(validateAccount({ email: 'nope', password: 'short' }).errors.email);
  assert.ok(validateAccount({ email: 'a@b.com', password: 'onlyletters' }).errors.password);
  assert.ok(validateAccount({ email: 'a@b.com', password: 'x1'.repeat(40) }).errors.password);
});

test('detects real JPG and PNG files by content and rejects others', () => {
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]))?.mime, 'image/jpeg');
  assert.equal(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))?.mime, 'image/png');
  assert.equal(detectImageType(Buffer.from('<?php echo 1; ?>')), null);
  assert.equal(detectImageType(Buffer.from('GIF89a......')), null);
});

test('CSV escapes quotes and blocks spreadsheet formulas', () => {
  const csv = toCsv(['A', 'B'], [['=cmd()', '+234 803 123 4567'], ['say "hi", ok', 'x']]);
  assert.ok(csv.includes("'=cmd()"));
  assert.ok(csv.includes('+234 803 123 4567'));
  assert.ok(csv.includes('"say ""hi"", ok"'));
});

test('UUID check', () => {
  assert.ok(UUID_RE.test('123e4567-e89b-12d3-a456-426614174000'));
  assert.ok(!UUID_RE.test("1; drop table students"));
});
