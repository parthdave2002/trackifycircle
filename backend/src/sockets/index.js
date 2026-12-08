const Group = require('../models/Group');
const { verifyToken } = require('../middleware/auth');
const { validCoords } = require('../utils/helpers');
const { shareLocation } = require('../services/locationService');

module.exports = (io) => {
  io.use((socket, next) => {
    try {
      socket.userId = verifyToken(socket.handshake.auth?.token).id;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    socket.join(`user:${socket.userId}`);
    const groups = await Group.find({ 'members.user': socket.userId }).select('admin');
    for (const g of groups) {
      socket.join(`group:${g._id}`);
      if (String(g.admin) === String(socket.userId)) socket.join(`admin:${g._id}`);
    }
    socket.on('location:update', async (c) => {
      if (!validCoords(c)) return;
      try { await shareLocation(io, socket.userId, c); } catch (e) { console.error(e.message); }
    });
  });
};
