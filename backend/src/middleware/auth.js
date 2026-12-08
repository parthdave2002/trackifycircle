const jwt = require('jsonwebtoken');
const verifyToken = (t) => jwt.verify(t, process.env.JWT_SECRET);
const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '90d' });
function auth(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    req.userId = verifyToken(h.replace('Bearer ', '')).id;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
}
module.exports = { auth, verifyToken, signToken };
