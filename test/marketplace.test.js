const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const supertest = require('supertest');
const sharp = require('sharp');
const bcrypt = require('bcrypt');
const fs = require('fs/promises');
const path = require('path');
const User = require('../models/User');
const Product = require('../models/Product');
const PurchaseRequest = require('../models/PurchaseRequest');
let database, app, seller, buyer, stranger, admin, guest, image, productId, requestId;
const uploaded = new Set();
async function token(agent, url = '/login') {
  const response = await agent.get(url).expect(200);
  const match = response.text.match(/name="_csrf" value="([a-f0-9]+)"/);
  assert.ok(match, `CSRF token on ${url}`);
  return match[1];
}
async function register(agent, email) {
  return agent.post('/register').type('form').send({ _csrf: await token(agent, '/register'), name: 'Test Student', college: 'Test Engineering College', email, password: 'Test-pass-123', role: 'admin' }).expect(302);
}
async function listing(agent, url, values = {}) {
  const csrf = await token(agent, '/products/new');
  let request = agent.post(url).field('_csrf', csrf);
  const data = { name: 'Engineering Mathematics textbook', description: 'A useful textbook in good condition.', price: '350', category: 'Books and Notes', condition: 'Good', college: 'Test Engineering College', contact: '9876543210', ...values };
  for (const [key, value] of Object.entries(data)) request = request.field(key, value);
  return request.attach('image', image, { filename: 'book.png', contentType: 'image/png' });
}
before(async () => {
  process.env.SESSION_SECRET = 'test-session-secret-with-more-than-thirty-two-characters';
  process.env.NODE_ENV = 'test';
  database = await MongoMemoryServer.create();
  process.env.MONGODB_URI = database.getUri();
  await require('../config/database')();
  await Promise.all([User.init(), Product.init(), PurchaseRequest.init()]);
  app = require('../app')();
  seller = supertest.agent(app); buyer = supertest.agent(app); stranger = supertest.agent(app); admin = supertest.agent(app); guest = supertest.agent(app);
  // Establish cookies before building POST requests (Supertest snapshots its cookie jar).
  for (const agent of [seller, buyer, stranger, admin, guest]) await token(agent);
  image = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#255ade' } }).png().toBuffer();
});
after(async () => {
  if (mongoose.connection.readyState === 1) for (const p of await Product.find()) if (p.image.startsWith('/uploads/')) uploaded.add(p.image);
  for (const file of uploaded) await fs.unlink(path.join(__dirname, '../public', file)).catch(() => {});
  if (app) await app.locals.sessionStore.close();
  await mongoose.disconnect();
  if (database) await database.stop();
});
test('home and assets render; anonymous protected routes redirect', async () => {
  const home = await guest.get('/').expect(200);
  assert.match(home.text, /Good finds/);
  assert.match(home.text, /No finds just yet/);
  await guest.get('/images/campus-essentials.svg').expect(200);
  await guest.get('/vendor/bootstrap/css/bootstrap.min.css').expect(200);
  await guest.get('/dashboard').expect(302);
  await guest.get('/products/new').expect(302);
  await guest.post('/products').expect(302);
});
test('registration hashes passwords, ignores role, prevents duplicates and invalid forms', async () => {
  await register(seller, 'seller@example.com');
  await register(buyer, 'buyer@example.com');
  await register(stranger, 'stranger@example.com');
  const user = await User.findOne({ email: 'seller@example.com' }).select('+password');
  assert.equal(user.role, 'student');
  assert.notEqual(user.password, 'Test-pass-123');
  assert.ok(await bcrypt.compare('Test-pass-123', user.password));
  await guest.post('/register').type('form').send({ _csrf: await token(guest), email: 'seller@example.com', name: 'Duplicate', college: 'Test College', password: 'Test-pass-123' }).expect(409);
  await guest.post('/register').type('form').send({ _csrf: await token(guest), email: 'bad', name: 'A', password: 'short' }).expect(400);
  await buyer.get('/admin').expect(403);
});
test('login and logout work, session is regenerated, invalid credentials fail', async () => {
  await guest.post('/login').type('form').send({ _csrf: await token(guest), email: 'seller@example.com', password: 'Wrong-pass-123' }).expect(401);
  const oldToken = await token(guest);
  await guest.post('/login').type('form').send({ _csrf: oldToken, email: 'seller@example.com', password: 'Test-pass-123' }).expect(302);
  const newToken = await token(guest, '/dashboard');
  assert.notEqual(oldToken, newToken);
  await guest.post('/logout').type('form').send({ _csrf: newToken }).expect(302);
  await guest.get('/dashboard').expect(302);
});
test('CSRF rejects missing and malformed tokens', async () => {
  await seller.post('/logout').expect(403);
  await seller.post('/logout').type('form').send({}).expect(403);
  await seller.post('/logout').type('form').send({ _csrf: 'é'.repeat(64) }).expect(403);
});
test('seller creates an image listing and search/filter/sort work', async () => {
  (await listing(seller, '/products')).status === 302 || assert.fail('Listing creation failed');
  const product = await Product.findOne();
  productId = product.id;
  uploaded.add(product.image);
  assert.match(product.image, /^\/uploads\/.*\.webp$/);
  const result = await guest.get('/products?q=Mathematics&category=Books%20and%20Notes&min=100&max=500&sort=low').expect(200);
  assert.match(result.text, /Engineering Mathematics textbook/);
  assert.doesNotMatch(result.text, /9876543210/);
  const empty = await guest.get('/products?max=100').expect(200);
  assert.match(empty.text, /No finds just yet/);
  await guest.get('/products?min=500&max=100').expect(400);
  await guest.get('/products?max=abc').expect(400);
  await guest.get('/products?q=%5B').expect(200);
  await guest.get('/products?college=Test').expect(200);
  await seller.get(`/products/${productId}/edit`).expect(200);
  await guest.get('/products/invalid').expect(404);
});
test('invalid image content, oversized upload and invalid price are rejected', async () => {
  const original = image;
  image = Buffer.from('this is not an image');
  assert.equal((await listing(seller, '/products')).status, 400);
  image = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');
  assert.equal((await listing(seller, '/products')).status, 400);
  image = Buffer.alloc(5 * 1024 * 1024 + 1);
  assert.equal((await listing(seller, '/products')).status, 400);
  image = original;
  assert.equal((await listing(seller, '/products', { price: '-5' })).status, 400);
  assert.equal(await Product.countDocuments(), 1);
});
test('ownership prevents unauthorized edits, deletes and marking sold', async () => {
  await buyer.get(`/products/${productId}/edit`).expect(404);
  assert.equal((await listing(buyer, `/products/${productId}/edit`)).status, 403);
  const csrf = await token(buyer, '/dashboard');
  await buyer.post(`/products/${productId}/delete`).type('form').send({ _csrf: csrf }).expect(404);
  await buyer.post(`/products/${productId}/sold`).type('form').send({ _csrf: csrf }).expect(404);
  assert.equal((await listing(seller, `/products/${productId}/edit`, { price: '325' })).status, 302);
  uploaded.add((await Product.findById(productId)).image);
});
test('purchase flow prevents self/duplicate requests and reveals contact only after acceptance', async () => {
  await seller.post(`/products/${productId}/request`).type('form').send({ _csrf: await token(seller, '/dashboard') }).expect(400);
  await buyer.post(`/products/${productId}/request`).type('form').send({ _csrf: await token(buyer, '/dashboard') }).expect(302);
  await buyer.post(`/products/${productId}/request`).type('form').send({ _csrf: await token(buyer, '/dashboard') }).expect(409);
  const pending = await buyer.get(`/products/${productId}`).expect(200);
  assert.doesNotMatch(pending.text, /9876543210/);
  requestId = (await PurchaseRequest.findOne()).id;
  await buyer.post(`/requests/${requestId}/respond`).type('form').send({ _csrf: await token(buyer, '/dashboard'), status: 'accepted' }).expect(400);
  await seller.post(`/requests/${requestId}/respond`).type('form').send({ _csrf: await token(seller, '/dashboard'), status: 'accepted' }).expect(302);
  const accepted = await buyer.get(`/products/${productId}`).expect(200);
  assert.match(accepted.text, /tel:9876543210/);
  const anonymous = await guest.get(`/products/${productId}`).expect(200);
  assert.doesNotMatch(anonymous.text, /9876543210/);
  const other = await stranger.get(`/products/${productId}`).expect(200);
  assert.doesNotMatch(other.text, /9876543210/);
});
test('seller can reject requests and mark an item sold', async () => {
  await stranger.post(`/products/${productId}/request`).type('form').send({ _csrf: await token(stranger, '/dashboard') }).expect(302);
  const user = await User.findOne({ email: 'stranger@example.com' });
  const request = await PurchaseRequest.findOne({ buyer: user._id });
  await seller.post(`/requests/${request.id}/respond`).type('form').send({ _csrf: await token(seller, '/dashboard'), status: 'rejected' }).expect(302);
  assert.equal((await PurchaseRequest.findById(request.id)).status, 'rejected');
  await seller.post(`/products/${productId}/sold`).type('form').send({ _csrf: await token(seller, '/dashboard') }).expect(302);
  assert.equal((await Product.findById(productId)).status, 'sold');
  const results = await guest.get('/products').expect(200);
  assert.doesNotMatch(results.text, /Engineering Mathematics textbook/);
});
test('admin can disable students, revoke session access, restore accounts and remove listings', async () => {
  await User.create({ name: 'Administrator', email: 'admin@example.com', college: 'Test College', role: 'admin', password: await bcrypt.hash('Admin-pass-123', 4) });
  await admin.post('/login').type('form').send({ _csrf: await token(admin), email: 'admin@example.com', password: 'Admin-pass-123' }).expect(302);
  await admin.get('/admin').expect(200);
  const user = await User.findOne({ email: 'seller@example.com' });
  await admin.post(`/admin/students/${user.id}/toggle`).type('form').send({ _csrf: await token(admin, '/admin') }).expect(302);
  await seller.get('/dashboard').expect(302);
  await guest.get(`/products/${productId}`).expect(404);
  await admin.post(`/admin/students/${user.id}/toggle`).type('form').send({ _csrf: await token(admin, '/admin') }).expect(302);
  await admin.post(`/products/${productId}/delete`).type('form').send({ _csrf: await token(admin, '/admin') }).expect(302);
  assert.equal(await Product.countDocuments(), 0);
  assert.equal(await PurchaseRequest.countDocuments(), 0);
  await guest.get('/does-not-exist').expect(404);
});
