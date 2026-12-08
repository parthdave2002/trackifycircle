const crypto = require('crypto');
const router = require('express').Router();
const User = require('../models/User');
const { auth, signToken } = require('../middleware/auth');
const { asyncHandler } = require('../utils/helpers');

const hashPin = (pin) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pin, salt, 32).toString('hex')}`;
};
const checkPin = (pin, stored = '') => {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(pin, salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Same name + PIN = same user. New name = new account.
router.post('/login', asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();
  const pin = String(req.body.pin || '');
  if (!name) return res.status(400).json({ error: 'Name is required' });
  if (!/^\d{4,6}$/.test(pin)) return res.status(400).json({ error: 'PIN must be 4 to 6 digits' });

  const nameKey = name.toLowerCase();
  let user = await User.findOne({ nameKey });
  if (user) {
    if (!user.pinHash)
      return res.status(409).json({ error: 'This account has no saved PIN and must be recovered by an administrator.' });
    if (!checkPin(pin, user.pinHash))
      return res.status(401).json({ error: 'This name is already taken. Enter its PIN, or choose another name.' });
  } else {
    try {
      user = await User.create({ name, nameKey, pinHash: hashPin(pin) });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'That name was just taken. Try again.' });
      throw e;
    }
  }
  res.json({ token: signToken(user._id), user: { id: user._id, name: user.name } });
}));

router.patch('/fcm-token', auth, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.userId }, { fcmToken: req.body.token });
  res.json({ ok: true });
}));

module.exports = router;