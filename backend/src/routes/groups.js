const router = require('express').Router();
const Group = require('../models/Group');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { asyncHandler, generateCode, parseDestination } = require('../utils/helpers');
const { visibleLocations } = require('../services/locationService');
const { notifyUser } = require('../services/notify');

router.use(auth);

const isAdmin = (g, uid) => String(g.admin) === String(uid);
const isMember = (g, uid) => g.members.some((m) => String(m.user._id || m.user) === String(uid));
const destOf = (g) =>
  g.destination && g.destination.lat != null
    ? { name: g.destination.name, lat: g.destination.lat, lng: g.destination.lng }
    : null;

async function loadGroup(req, res) {
  const g = await Group.findById(req.params.id).populate('members.user', 'name');
  if (!g) { res.status(404).json({ error: 'Group not found' }); return null; }
  if (!isMember(g, req.userId)) { res.status(403).json({ error: 'Not a member' }); return null; }
  return g;
}

// Create group (creator = admin)
router.post('/', asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Group name is required' });
  const destination = parseDestination(req.body.destination);
  if (destination === undefined) return res.status(400).json({ error: 'Invalid destination' });
  let code, tries = 0;
  do { code = generateCode(); } while (await Group.exists({ code }) && ++tries < 10);
  const g = await Group.create({
    name, code, admin: req.userId, members: [{ user: req.userId }],
    membersCanSeeAll: !!req.body.membersCanSeeAll,
    ...(destination ? { destination } : {}),
  });
  const io = req.app.get('io');
  io.in(`user:${req.userId}`).socketsJoin([`group:${g._id}`, `admin:${g._id}`]);
  res.status(201).json({ id: g._id, name: g.name, code: g.code, destination: destOf(g) });
}));

// Groups I belong to
router.get('/mine', asyncHandler(async (req, res) => {
  const groups = await Group.find({ 'members.user': req.userId });
  res.json(groups.map((g) => ({
    id: g._id, name: g.name, code: g.code,
    memberCount: g.members.length, isAdmin: isAdmin(g, req.userId),
  })));
}));

// Join with code
router.post('/join', asyncHandler(async (req, res) => {
  const code = (req.body.code || '').trim().toUpperCase();
  const g = await Group.findOne({ code });
  if (!g) return res.status(404).json({ error: 'Invalid code' });
  const io = req.app.get('io');
  if (!isMember(g, req.userId)) {
    g.members.push({ user: req.userId });
    await g.save();
    const u = await User.findById(req.userId).select('name');
    io.to(`group:${g._id}`).emit('member:joined', { groupId: String(g._id), userId: String(u._id), name: u.name });
    // notifyUser(g.admin, g.name, `${u.name} joined your group`, { groupId: g._id });
  }
  io.in(`user:${req.userId}`).socketsJoin(`group:${g._id}`);
  res.json({ id: g._id, name: g.name });
}));

// Group details + the locations I am allowed to see
router.get('/:id', asyncHandler(async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  res.json({
    id: g._id, name: g.name, code: g.code,
    isAdmin: isAdmin(g, req.userId),
    membersCanSeeAll: g.membersCanSeeAll,
    destination: destOf(g),
    members: g.members.map((m) => ({
      id: String(m.user._id), name: m.user.name, isAdmin: isAdmin(g, m.user._id),
    })),
    locations: await visibleLocations(g, req.userId),
  });
}));

// Admin toggles visibility
router.patch('/:id/settings', asyncHandler(async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (!isAdmin(g, req.userId)) return res.status(403).json({ error: 'Admin only' });
  g.membersCanSeeAll = !!req.body.membersCanSeeAll;
  await g.save();
  req.app.get('io').to(`group:${g._id}`).emit('group:settings', {
    groupId: String(g._id), membersCanSeeAll: g.membersCanSeeAll,
  });
  res.json({ membersCanSeeAll: g.membersCanSeeAll });
}));

// Admin removes a member
router.delete('/:id/members/:userId', asyncHandler(async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (!isAdmin(g, req.userId)) return res.status(403).json({ error: 'Admin only' });
  if (String(req.params.userId) === String(req.userId)) return res.status(400).json({ error: 'Admin cannot be removed' });
  g.members = g.members.filter((m) => String(m.user._id) !== req.params.userId);
  await g.save();
  const io = req.app.get('io');
  io.to(`group:${g._id}`).emit('member:removed', { groupId: String(g._id), userId: req.params.userId });
  io.in(`user:${req.params.userId}`).socketsLeave(`group:${g._id}`);
  // notifyUser(req.params.userId, g.name, 'You were removed from the group', { groupId: g._id });
  res.json({ ok: true });
}));

// Leave (admin leaving deletes the group)
router.post('/:id/leave', asyncHandler(async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  const io = req.app.get('io');
  if (isAdmin(g, req.userId)) {
    io.to(`group:${g._id}`).emit('group:deleted', { groupId: String(g._id) });
    io.in(`group:${g._id}`).socketsLeave([`group:${g._id}`, `admin:${g._id}`]);
    await g.deleteOne();
  } else {
    g.members = g.members.filter((m) => String(m.user._id) !== String(req.userId));
    await g.save();
    io.to(`group:${g._id}`).emit('member:removed', { groupId: String(g._id), userId: String(req.userId) });
    io.in(`user:${req.userId}`).socketsLeave(`group:${g._id}`);
  }
  res.json({ ok: true });
}));

// Admin sets or clears the destination
router.patch('/:id/destination', asyncHandler(async (req, res) => {
  const g = await loadGroup(req, res); if (!g) return;
  if (!isAdmin(g, req.userId)) return res.status(403).json({ error: 'Admin only' });
  const destination = parseDestination(req.body.destination);
  if (destination === undefined) return res.status(400).json({ error: 'Invalid destination' });
  await Group.updateOne({ _id: g._id }, destination ? { $set: { destination } } : { $unset: { destination: 1 } });
  req.app.get('io').to(`group:${g._id}`).emit('group:destination', { groupId: String(g._id), destination });
  res.json({ destination });
}));

module.exports = router;
