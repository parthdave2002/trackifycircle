const { Schema, model } = require('mongoose');
module.exports = model('Group', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  code: { type: String, required: true, unique: true, index: true },
  admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
    _id: false,
  }],
  // false = only admin sees every member's location
  membersCanSeeAll: { type: Boolean, default: false },
  destination: { name: String, lat: Number, lng: Number },
}, { timestamps: true }));
