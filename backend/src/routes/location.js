const router = require('express').Router();
const { auth } = require('../middleware/auth');
const { asyncHandler, validCoords } = require('../utils/helpers');
const { shareLocation } = require('../services/locationService');

// Used by the phone's background task, where sockets are unreliable
router.post('/', auth, asyncHandler(async (req, res) => {
  if (!validCoords(req.body)) return res.status(400).json({ error: 'Invalid coordinates' });
  await shareLocation(req.app.get('io'), req.userId, req.body);
  res.json({ ok: true });
}));

module.exports = router;
