const { Schema, model } = require('mongoose');
module.exports = model('User', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  nameKey: { type: String, unique: true, sparse: true },
  pinHash: { type: String },
  fcmToken: { type: String },
}, { timestamps: true }));
