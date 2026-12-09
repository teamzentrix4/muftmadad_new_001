'use client';

/* ─── MuftMadad Unified Form Validation Utilities ─────────────────────────────*/

export function validateRequired(value, label) {
  if (typeof value === 'boolean') {
    return value ? '' : label ? `${label} is required.` : 'This field is required.';
  }
  const str = String(value ?? '').trim();
  if (!str) {
    return label ? `${label} is required.` : 'This field is required.';
  }
  return '';
}

export function validateName(
  value,
  { required = true, label = 'Name', minLength = 2, maxLength = 80 } = {}
) {
  const raw = String(value ?? '');
  const trimmed = raw.trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (trimmed.length < minLength || trimmed.length > maxLength) {
    return 'Please enter a valid name.';
  }
  // Allow Unicode letters, combining marks, spaces, hyphens, and apostrophes (no digits/symbols)
  if (!/^[\p{L}\p{M} '-]+$/u.test(trimmed) || !/\p{L}/u.test(trimmed)) {
    return 'Please enter a valid name.';
  }
  return '';
}

export function sanitizePhoneInput(value, { allowInternational = false } = {}) {
  const str = String(value ?? '');
  if (allowInternational && str.trim().startsWith('+')) {
    return '+' + str.replace(/[^\d]/g, '').slice(0, 15);
  }
  return str.replace(/\D/g, '').slice(0, 10);
}

export function validateMobile(
  value,
  { required = true, label = 'Mobile number', allowInternational = false } = {}
) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return required ? `${label} is required.` : '';
  }
  // Reject alphabetic characters explicitly
  if (/[a-zA-Z]/.test(raw)) {
    return 'Please enter a valid mobile number.';
  }
  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly || /^0+$/.test(digitsOnly)) {
    return 'Please enter a valid mobile number.';
  }
  if (allowInternational && raw.startsWith('+') && !raw.startsWith('+91')) {
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      return 'Please enter a valid mobile number.';
    }
    return '';
  }
  const ten =
    digitsOnly.length === 12 && digitsOnly.startsWith('91')
      ? digitsOnly.slice(2)
      : digitsOnly;
  if (!/^[6-9]\d{9}$/.test(ten)) {
    return 'Please enter a valid mobile number.';
  }
  return '';
}

export function validateEmail(value, { required = false, label = 'Email address' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (/\s/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePassword(
  value,
  { required = true, requireComplexity = true, label = 'Password' } = {}
) {
  const str = String(value ?? '');
  if (!str) {
    return required ? `${label} is required.` : '';
  }
  if (!requireComplexity) {
    return '';
  }
  const missing = [];
  if (str.length < 8) missing.push('at least 8 characters');
  if (!/[A-Z]/.test(str)) missing.push('one uppercase letter');
  if (!/[a-z]/.test(str)) missing.push('one lowercase letter');
  if (!/\d/.test(str)) missing.push('one number');
  if (!/[^A-Za-z0-9\s]/.test(str)) missing.push('one special character');
  if (missing.length > 0) {
    return `Password must include ${missing.join(', ')}.`;
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword, { required = true } = {}) {
  if (!confirmPassword) {
    return required ? 'Confirm password is required.' : '';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return '';
}

export function validateDob(
  value,
  { required = true, allowFuture = false, maxAge = 120, label = 'Date of birth' } = {}
) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return required ? `${label} is required.` : '';
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    return `Please enter a valid ${label.toLowerCase()}.`;
  }
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (!allowFuture && d > today) {
    return `${label} cannot be in the future.`;
  }
  const oldest = new Date();
  oldest.setFullYear(oldest.getFullYear() - maxAge);
  if (d < oldest) {
    return `Please enter a valid ${label.toLowerCase()}.`;
  }
  return '';
}

export function validateAge(value, { required = true, min = 1, max = 120, label = 'Age' } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return required ? `${label} is required.` : '';
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
    return `Please enter a valid age between ${min} and ${max}.`;
  }
  return '';
}

export function validateAddress(
  value,
  { required = true, minLength = 3, maxLength = 500, label = 'Address' } = {}
) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (trimmed.length < minLength || trimmed.length > maxLength) {
    return `Please enter a valid ${label.toLowerCase()} (${minLength}-${maxLength} characters).`;
  }
  return '';
}

export function validatePincode(value, { required = true, label = 'PIN code' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (!/^\d{6}$/.test(trimmed) || trimmed === '000000') {
    return 'Please enter a valid 6-digit PIN code.';
  }
  return '';
}

export function validateSelect(value, label = 'Selection') {
  const str = String(value ?? '').trim();
  if (!str) {
    return `Please select a ${label.toLowerCase()}.`;
  }
  return '';
}

export function validateCheckbox(checked, message = 'This confirmation is required.') {
  return checked ? '' : message;
}

export function validateMessage(
  value,
  { required = true, minLength = 2, maxLength = 2000, label = 'Message' } = {}
) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (trimmed.length < minLength) {
    return `${label} must be at least ${minLength} characters.`;
  }
  if (trimmed.length > maxLength) {
    return `${label} must not exceed ${maxLength} characters.`;
  }
  return '';
}

export function validateNumber(
  value,
  { required = true, min = 0, max = 100000000, label = 'Value' } = {}
) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return required ? `${label} is required.` : '';
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return '';
}

export function validateFile(
  file,
  {
    required = false,
    allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    maxBytes = 5 * 1024 * 1024,
    label = 'File',
  } = {}
) {
  if (!file) {
    return required ? `${label} is required.` : '';
  }
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    return 'Unsupported file type. Please upload PDF, JPG, PNG, or WEBP.';
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `File size must be less than ${mb} MB.`;
  }
  return '';
}

export function focusFirstInvalidField(errors, container = null) {
  if (typeof document === 'undefined' || !errors) return;
  const firstKey = Object.keys(errors).find((k) => Boolean(errors[k]));
  if (!firstKey) return;
  const root = container || document;
  const target =
    root.querySelector(`[data-field="${firstKey}"]`) ||
    root.querySelector(`[name="${firstKey}"]`) ||
    root.querySelector(`[aria-invalid="true"]`);
  if (target && typeof target.focus === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => target.focus({ preventScroll: true }), 120);
  }
}

export function inputErrorBorder(hasError, baseClass = '') {
  if (!hasError) return baseClass;
  return `${baseClass} !border-rose-500 !ring-2 !ring-rose-100 focus:!border-rose-500 focus:!ring-rose-200`;
}
