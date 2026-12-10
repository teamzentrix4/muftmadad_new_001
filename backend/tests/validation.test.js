const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePersonName,
  validateMobileNumber,
  validateEmailAddress,
  validateStrongPassword,
} = require('../utils/validation');

test('validatePersonName accepts Unicode, hyphenated and multi-word names and rejects invalid input', () => {
  assert.equal(validatePersonName('  Rahul Sharma  '), 'Rahul Sharma');
  assert.equal(validatePersonName("O'Connor Anne-Marie"), "O'Connor Anne-Marie");
  assert.equal(validatePersonName('आरव वर्मा'), 'आरव वर्मा');
  assert.equal(validatePersonName('Patient'), 'Patient');

  assert.throws(() => validatePersonName(''), { message: 'Name is required.', field: 'name' });
  assert.throws(() => validatePersonName('   '), { message: 'Name is required.', field: 'name' });
  assert.throws(() => validatePersonName('Rahul123'), { message: 'Please enter a valid name.', field: 'name' });
  assert.throws(() => validatePersonName('---'), { message: 'Please enter a valid name.', field: 'name' });
  assert.throws(() => validatePersonName('A@B'), { message: 'Please enter a valid name.', field: 'name' });
});

test('validateMobileNumber enforces valid Indian/international digits and rejects zeros/letters', () => {
  assert.equal(validateMobileNumber('9876543210'), '9876543210');
  assert.equal(validateMobileNumber('+91 98765-43210'), '9876543210');
  assert.equal(validateMobileNumber('+1 415 555 2671', { allowInternational: true }), '+14155552671');

  assert.throws(() => validateMobileNumber(''), { message: 'Mobile number is required.', field: 'phone' });
  assert.throws(() => validateMobileNumber('0000000000'), { message: 'Please enter a valid mobile number.', field: 'phone' });
  assert.throws(() => validateMobileNumber('5123456789'), { message: 'Please enter a valid mobile number.', field: 'phone' });
  assert.throws(() => validateMobileNumber('98765abc10'), { message: 'Please enter a valid mobile number.', field: 'phone' });
});

test('validateEmailAddress trims, lowercases, and rejects invalid formats', () => {
  assert.equal(validateEmailAddress('  User.Test+1@Example.COM  ', { required: true }), 'user.test+1@example.com');
  assert.equal(validateEmailAddress('', { required: false }), null);

  assert.throws(() => validateEmailAddress('', { required: true }), { message: 'Email address is required.', field: 'email' });
  assert.throws(() => validateEmailAddress('bad email@example.com', { required: true }), { message: 'Please enter a valid email address.', field: 'email' });
  assert.throws(() => validateEmailAddress('invalid@domain', { required: true }), { message: 'Please enter a valid email address.', field: 'email' });
});

test('validateStrongPassword requires 8+ chars, upper, lower, digit, and special character', () => {
  assert.equal(validateStrongPassword('Valid@123'), 'Valid@123');

  assert.throws(() => validateStrongPassword(''), { message: 'Password is required.', field: 'password' });
  assert.throws(() => validateStrongPassword('Short@1'), /at least 8 characters/);
  assert.throws(() => validateStrongPassword('lowercase@1'), /one uppercase letter/);
  assert.throws(() => validateStrongPassword('UPPERCASE@1'), /one lowercase letter/);
  assert.throws(() => validateStrongPassword('NoDigits@Pass'), /one number/);
  assert.throws(() => validateStrongPassword('NoSpecial123'), /one special character/);
});
