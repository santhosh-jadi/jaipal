export function isEmail(val) {
  return typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

export function cleanString(val, max = 500) {
  if (val === null || val === undefined) return '';
  return String(val).trim().slice(0, max);
}

export function toNumber(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function makeOrderNumber(prefix = 'SB') {
  const yr = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `${prefix}-${yr}-${rand}`;
}
