const mongoose = require('mongoose');
module.exports = async function connect() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env before starting.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
};
