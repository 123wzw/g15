const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  room: { type: String, required: true, enum: ['livingroom', 'kitchen', 'bedroom'] },
  type: { type: String, required: true, enum: ['light', 'ac', 'curtain'] },
  status: { type: String, default: 'off' },
  temperature: { type: Number, default: 24 },
  position: { type: Number, default: 0 },
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Device', deviceSchema);
