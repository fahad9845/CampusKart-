exports.text = (value, min, max, label) => {
  if (typeof value !== 'string') throw Object.assign(new Error(`${label} is required.`), { status: 400 });
  const clean = value.trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  if (clean.length < min || clean.length > max) throw Object.assign(new Error(`${label} must be ${min}–${max} characters.`), { status: 400 });
  return clean;
};
exports.email = value => {
  const clean = exports.text(value, 5, 254, 'Email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  return clean;
};
exports.password = value => {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72) throw Object.assign(new Error('Password must be at least 8 characters and at most 72 bytes.'), { status: 400 });
  return value;
};
