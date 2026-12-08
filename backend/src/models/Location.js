const { Schema, model } = require('mongoose');
module.exports = model('Location', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  lat: Number,
  lng: Number,
  accuracy: Number,
  updatedAt: { type: Date, default: Date.now },
}));
