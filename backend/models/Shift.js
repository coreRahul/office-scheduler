const mongoose = require('mongoose');

const ShiftSchema = new mongoose.Schema({
  sno:       { type: String, required: true, trim: true },   // Service/Serial Number
  name:      { type: String, required: true, trim: true },
  rank:      { type: String, required: true, trim: true },
  date:      { type: String, required: true },               // "YYYY-MM-DD"
  startTime: { type: String, required: true },               // "HH:MM"
  endTime:   { type: String, required: true },               // "HH:MM"
  startMins: { type: Number, required: true },
  endMins:   { type: Number, required: true },
  task:      { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

ShiftSchema.index({ sno: 1, date: 1 });

module.exports = mongoose.model('Shift', ShiftSchema);
