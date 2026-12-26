require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connect = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');
const { password } = require('../middleware/validation');
const samples = [
  ['Engineering Mathematics textbook', 350, 'Books and Notes', 'book', 'Good'],
  ['Scientific calculator', 650, 'Calculators', 'calculator', 'Like new'],
  ['Java programming book', 280, 'Books and Notes', 'book', 'Good'],
  ['Computer Networks notes', 150, 'Books and Notes', 'stationery', 'Good'],
  ['Laptop — 8 GB RAM, 256 GB SSD', 18500, 'Electronics', 'laptop', 'Good'],
  ['Wireless keyboard', 750, 'Electronics', 'keyboard', 'Like new'],
  ['White lab coat — size M', 220, 'Lab Equipment', 'coat', 'Good'],
  ['Engineering drawing kit', 450, 'Stationery', 'stationery', 'Like new'],
  ['Compact study table', 1200, 'Hostel Essentials', 'table', 'Good'],
  ['Everyday campus backpack', 500, 'Others', 'backpack', 'Good'],
  ['Basketball', 400, 'Sports Equipment', 'sport', 'Good'],
  ['Over-ear headphones', 950, 'Electronics', 'headphones', 'Like new'],
  ['Adjustable study lamp', 380, 'Hostel Essentials', 'lamp', 'Good'],
  ['Semester notebook bundle', 120, 'Stationery', 'stationery', 'Like new'],
  ['Physics practical record and notes', 180, 'Books and Notes', 'book', 'Fair'],
  ['Spare scientific calculator', 480, 'Calculators', 'calculator', 'Good']
];
async function seed() {
  const hash = await bcrypt.hash(password(process.env.SEED_PASSWORD), 12);
  await connect();
  const students = [];
  const names = ['Aarav Sharma', 'Ananya Rao', 'Rohan Patel'];
  for (let i = 0; i < names.length; i++) {
    const email = `demo${i + 1}@campuskart.example`;
    let student = await User.findOne({ email });
    if (!student) student = await User.create({ email, name: names[i], college: 'RV College of Engineering', password: hash });
    students.push(student);
  }
  let added = 0;
  for (const [index, sample] of samples.entries()) {
    const [name, price, category, image, condition] = sample;
    const seller = students[index % students.length];
    if (await Product.exists({ name, seller: seller._id })) continue;
    await Product.create({ name, price, category, condition, image: `/images/${image}.svg`, description: `${name}, used during my college semester. ${condition === 'Like new' ? 'Very lightly used and well cared for.' : 'In working condition with normal signs of use.'} Available for inspection and pickup on campus. This is a demonstration listing with an illustrative image.`, seller: seller._id, college: seller.college, contact: '0000000000', featured: index < 4 });
    added++;
  }
  console.log(`Added ${added} sample listings. Demo accounts: demo1@campuskart.example through demo3@campuskart.example. Existing accounts and listings were preserved.`);
}
seed().catch(error => { console.error('Seed failed:', error.status ? error.message : error.name); process.exitCode = 1; }).finally(() => mongoose.disconnect());
