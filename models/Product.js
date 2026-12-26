const mongoose = require('mongoose');
const { categories, conditions } = require('../config/constants');
const schema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 100 },
  description: { type: String, required: true, maxlength: 3000 },
  price: { type: Number, required: true, min: 1, max: 1000000 },
  category: { type: String, enum: categories, required: true },
  condition: { type: String, enum: conditions, required: true },
  image: { type: String, required: true },
  contact: { type: String, required: true, select: false },
  college: { type: String, required: true, maxlength: 120 },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['available', 'sold'], default: 'available' },
  featured: { type: Boolean, default: false }
}, { timestamps: true });
schema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model('Product', schema);
