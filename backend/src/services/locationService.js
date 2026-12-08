const Location = require('../models/Location');
const Group = require('../models/Group');
const User = require('../models/User');

// Save a user's latest position and push it to whoever is allowed to see it.
exports.shareLocation = async (io, userId, { lat, lng, accuracy }) => {
  const updatedAt = new Date();
  await Location.findOneAndUpdate({ user: userId }, { lat, lng, accuracy, updatedAt }, { upsert: true });
  const user = await User.findById(userId).select('name');
  if (!user) return;
  const payload = { userId: String(userId), name: user.name, lat, lng, accuracy, updatedAt };
  const groups = await Group.find({ 'members.user': userId }).select('membersCanSeeAll');
  for (const g of groups) {
    const room = g.membersCanSeeAll ? `group:${g._id}` : `admin:${g._id}`;
    io.to(room).emit('location:update', { groupId: String(g._id), ...payload });
  }
};

// Locations the requesting user is allowed to see in a group.
exports.visibleLocations = async (group, userId) => {
  const isAdmin = String(group.admin) === String(userId);
  const ids = isAdmin || group.membersCanSeeAll
    ? group.members.map((m) => m.user._id || m.user)
    : [userId];
  const locs = await Location.find({ user: { $in: ids } }).populate('user', 'name');
  return locs.map((l) => ({
    userId: String(l.user._id), name: l.user.name,
    lat: l.lat, lng: l.lng, accuracy: l.accuracy, updatedAt: l.updatedAt,
  }));
};
