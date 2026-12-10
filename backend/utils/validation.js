const NAME_REGEX = /^[\p{L}\p{M} '-]{2,100}$/u;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

function makeError(message, field = null, status = 400) {
  const err = new Error(message);
  err.status = status;
  err.statusCode = status;
  if (field) err.field = field;
  return err;
}

function validatePersonName(value, { required = true, label = 'Name', field = 'name' } = {}) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    if (required) throw makeError(`${label} is required.`, field);
    return '';
  }
  if (!NAME_REGEX.test(trimmed) || !/\p{L}/u.test(trimmed)) {
    throw makeError('Please enter a valid name.', field);
  }
  return trimmed;
}

function validateMobileNumber(value, { required = true, allowInternational = false, field = 'phone' } = {}) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) {
    if (required) throw makeError('Mobile number is required.', field);
    return '';
  }
  if (/[a-zA-Z]/.test(raw)) {
    throw makeError('Please enter a valid mobile number.', field);
  }
  const digits = raw.replace(/\D/g, '');
  if (!digits || /^0+$/.test(digits)) {
    throw makeError('Please enter a valid mobile number.', field);
  }
  if (allowInternational && raw.startsWith('+') && !raw.startsWith('+91')) {
    if (digits.length < 8 || digits.length > 15) {
      throw makeError('Please enter a valid mobile number.', field);
    }
    return '+' + digits;
  }
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) {
    throw makeError('Please enter a valid mobile number.', field);
  }
  return ten;
}

function validateEmailAddress(value, { required = false, field = 'email' } = {}) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    if (required) throw makeError('Email address is required.', field);
    return null;
  }
  if (/\s/.test(trimmed) || !EMAIL_REGEX.test(trimmed)) {
    throw makeError('Please enter a valid email address.', field);
  }
  return trimmed.toLowerCase();
}

function validateStrongPassword(value, { field = 'password' } = {}) {
  const str = typeof value === 'string' ? value : '';
  if (!str) {
    throw makeError('Password is required.', field);
  }
  const missing = [];
  if (str.length < 8) missing.push('at least 8 characters');
  if (!/[A-Z]/.test(str)) missing.push('one uppercase letter');
  if (!/[a-z]/.test(str)) missing.push('one lowercase letter');
  if (!/\d/.test(str)) missing.push('one number');
  if (!/[^A-Za-z0-9\s]/.test(str)) missing.push('one special character');
  if (missing.length > 0 || !PASSWORD_COMPLEXITY_REGEX.test(str)) {
    throw makeError(`Password must include ${missing.join(', ')}.`, field);
  }
  return str;
}

module.exports = {
  NAME_REGEX,
  EMAIL_REGEX,
  PASSWORD_COMPLEXITY_REGEX,
  makeError,
  validatePersonName,
  validateMobileNumber,
  validateEmailAddress,
  validateStrongPassword,
};
