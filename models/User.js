const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true },
  college: { type: String, required: true, maxlength: 120 },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('User', schema);
