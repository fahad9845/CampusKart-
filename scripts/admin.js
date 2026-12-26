require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connect = require('../config/database');
const User = require('../models/User');
const v = require('../middleware/validation');
async function createAdmin() {
  const name = v.text(process.env.ADMIN_NAME || 'Campus Administrator', 2, 80, 'Admin name');
  const email = v.email(process.env.ADMIN_EMAIL);
  const password = await bcrypt.hash(v.password(process.env.ADMIN_PASSWORD), 12);
  const college = v.text(process.env.ADMIN_COLLEGE || 'Campus Administration', 2, 120, 'College');
  await connect();
  if (await User.exists({ email })) throw Object.assign(new Error('That email already exists. Use a new administrator email; existing student accounts are never promoted by this script.'), { status: 400 });
  await User.create({ name, email, password, college, role: 'admin' });
  console.log('Administrator created. Remove ADMIN_PASSWORD from .env now.');
}
createAdmin().catch(error => { console.error('Admin creation failed:', error.status ? error.message : error.name); process.exitCode = 1; }).finally(() => mongoose.disconnect());
