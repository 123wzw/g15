const mongoose = require('mongoose');

const conditionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['temperature', 'time', 'device_status', 'light_level', 'humidity']
  },
  operator: {
    type: String,
    required: true,
    enum: ['>', '<', '=', '>=', '<=', '!=', 'between', 'after', 'before']
  },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  value2: { type: mongoose.Schema.Types.Mixed },
  deviceId: { type: String },
  room: { type: String }
});

const actionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['turn_on', 'turn_off', 'set_temperature', 'set_position', 'notify']
  },
  deviceId: { type: String, required: true },
  value: { type: mongoose.Schema.Types.Mixed },
  delay: { type: Number, default: 0 }
});

const ruleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  enabled: { type: Boolean, default: true },
  operator: { type: String, required: true, enum: ['AND', 'OR'], default: 'AND' },
  conditions: [conditionSchema],
  actions: [actionSchema],
  triggerLimit: {
    maxPerHour: { type: Number, default: 5 },
    lastTriggered: { type: Date },
    triggerCount: { type: Number, default: 0 }
  },
  lastEvaluated: { type: Date },
  lastTriggered: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ruleSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('AutomationRule', ruleSchema);
