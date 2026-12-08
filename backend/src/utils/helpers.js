const crypto = require('crypto');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
exports.generateCode = (len = 6) =>
  Array.from(crypto.randomBytes(len), (b) => ALPHABET[b % ALPHABET.length]).join('');
exports.asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
exports.validCoords = (c) =>
  c && typeof c.lat === 'number' && typeof c.lng === 'number' &&
  Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;

  // Returns null (no destination), undefined (invalid), or a clean {name, lat, lng}
exports.parseDestination = (d) => {
  if (!d) return null;
  const lat = Number(d.lat), lng = Number(d.lng);
  const name = String(d.name || '').trim().slice(0, 120);
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return undefined;
  return { name, lat, lng };
};
