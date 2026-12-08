const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/helpers');

const UA = 'CirclePin/1.0 (group live location app)';
router.use(auth);
router.use(rateLimit({
  windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Slow down.' },
}));

const cache = new Map();
const hit = (key, ttl) => { const h = cache.get(key); return h && Date.now() - h.at < ttl ? h.data : null; };
const remember = (key, data) => { if (cache.size > 500) cache.clear(); cache.set(key, { at: Date.now(), data }); };

// Place search: /api/places/search?q=gandhinagar
router.get('/search', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 3) return res.json([]);
  const key = `s:${q.toLowerCase()}`;
  const cached = hit(key, 24 * 3600 * 1000);
  if (cached) return res.json(cached);

  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`,
    { headers: { 'User-Agent': UA, 'Accept-Language': 'en' } });
  if (!r.ok) return res.status(502).json({ error: 'Place search is unavailable right now' });
  const data = (await r.json()).map((p) => ({
    name: p.name || String(p.display_name).split(',')[0],
    label: p.display_name,
    lat: Number(p.lat),
    lng: Number(p.lon),
  }));
  remember(key, data);
  res.json(data);
}));

// Driving route: /api/places/route?fromLat=..&fromLng=..&toLat=..&toLng=..
router.get('/route', asyncHandler(async (req, res) => {
  const [a, b, c, d] = ['fromLat', 'fromLng', 'toLat', 'toLng'].map((k) => Number(req.query[k]));
  if ([a, b, c, d].some((n) => !Number.isFinite(n))) return res.status(400).json({ error: 'Invalid coordinates' });
  const key = `r:${a.toFixed(3)},${b.toFixed(3)}>${c.toFixed(4)},${d.toFixed(4)}`;
  const cached = hit(key, 60 * 1000);
  if (cached) return res.json(cached);

  const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${b},${a};${d},${c}?overview=simplified&geometries=geojson`,
    { headers: { 'User-Agent': UA } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.code !== 'Ok' || !j.routes?.length) return res.status(404).json({ error: 'No route found' });
  const rt = j.routes[0];
  const data = {
    distance: rt.distance, // metres
    duration: rt.duration, // seconds
    coordinates: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
  };
  remember(key, data);
  res.json(data);
}));

module.exports = router;