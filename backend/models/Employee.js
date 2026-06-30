const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  role:       { type: String, default: 'Staff' },
  department: { type: String, default: 'General' },
  color:      { type: String, default: '#3b82f6' }, // for calendar display
  createdAt:  { type: Date, default: Date.now }
});

module.exports = mongoose.model('Employee', EmployeeSchema);
