const Product = require('../models/Product');
const PurchaseRequest = require('../models/PurchaseRequest');
const User = require('../models/User');
const { categories, conditions } = require('../config/constants');
const { text } = require('../middleware/validation');
const { saveImage, removeImage } = require('../middleware/upload');
const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
exports.browse = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const category = categories.includes(req.query.category) ? req.query.category : '';
  const college = typeof req.query.college === 'string' ? req.query.college.trim().slice(0, 120) : '';
  const filter = { status: 'available', seller: { $in: await User.find({ active: true }).distinct('_id') } };
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (q) filter.name = { $regex: escape(q), $options: 'i' };
  if (category) filter.category = category;
  if (college) filter.college = { $regex: escape(college), $options: 'i' };
  const min = req.query.min === undefined || req.query.min === '' ? '' : Number(req.query.min);
  const max = req.query.max === undefined || req.query.max === '' ? '' : Number(req.query.max);
  for (const price of [min, max]) if (price !== '' && (!Number.isFinite(price) || price < 0 || price > 1000000)) fail('Enter a valid price between 0 and 1,000,000.');
  if (min !== '' && max !== '' && min > max) fail('Minimum price cannot exceed maximum price.');
  if (min !== '' || max !== '') filter.price = { ...(min !== '' ? { $gte: min } : {}), ...(max !== '' ? { $lte: max } : {}) };
  const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
  const sort = req.query.sort === 'low' ? { price: 1 } : req.query.sort === 'high' ? { price: -1 } : { createdAt: -1 };
  const [products, count, featured] = await Promise.all([Product.find(filter).sort(sort).skip((page - 1) * 12).limit(12), Product.countDocuments(filter), Product.find({ ...filter, featured: true }).limit(4)]);
  const query = new URLSearchParams({ q, category, college, min: String(min), max: String(max), sort: typeof req.query.sort === 'string' ? req.query.sort : '' });
  res.render('home', { title: 'Good finds. Great campus life.', products, featured, count, categories, q, category, college, min, max, sort: req.query.sort || '', page, query: query.toString() });
};
exports.form = async (req, res) => {
  const product = req.params.id ? await Product.findOne({ _id: req.params.id, seller: req.user._id }).select('+contact') : null;
  if (req.params.id && !product) return res.status(404).render('error', { title: 'Not found', message: 'Your listing could not be found.' });
  res.render('product-form', { title: product ? 'Edit your listing' : 'Give it a second campus life', product, categories, conditions });
};
exports.save = async (req, res) => {
  const existing = req.params.id ? await Product.findOne({ _id: req.params.id, seller: req.user._id }) : null;
  if (req.params.id && !existing) return res.sendStatus(403);
  const data = { name: text(req.body.name, 3, 100, 'Product name'), description: text(req.body.description, 10, 3000, 'Description'), college: text(req.body.college, 2, 120, 'College'), contact: text(req.body.contact, 10, 15, 'Contact number'), price: Number(req.body.price), category: req.body.category, condition: req.body.condition };
  if (!/^\+?[0-9]{10,14}$/.test(data.contact)) fail('Enter a valid contact number with 10–14 digits.');
  if (!Number.isFinite(data.price) || data.price < 1 || data.price > 1000000 || Math.abs(data.price * 100 - Math.round(data.price * 100)) > 0.00001) fail('Enter a price from ₹1 to ₹10,00,000 with at most two decimal places.');
  if (!categories.includes(data.category) || !conditions.includes(data.condition)) fail('Choose a valid category and condition.');
  const image = await saveImage(req.file);
  if (!existing && !image) fail('Upload a JPEG, PNG or WebP product image (up to 5 MB).');
  try {
    if (existing) { const old = existing.image; Object.assign(existing, data, image ? { image } : {}); await existing.save(); if (image) await removeImage(old); }
    else await Product.create({ ...data, image, seller: req.user._id });
  } catch (error) { if (image) await removeImage(image); throw error; }
  req.session.flash = { type: 'success', message: existing ? 'Listing updated.' : 'Your listing is live!' };
  res.redirect('/dashboard');
};
exports.detail = async (req, res) => {
  const product = await Product.findById(req.params.id).populate('seller');
  if (!product || !product.seller?.active) return res.status(404).render('error', { title: 'Not found', message: 'This listing is no longer available.' });
  const request = req.user ? await PurchaseRequest.findOne({ product: product._id, buyer: req.user._id }) : null;
  const owner = req.user && product.seller.id === req.user.id;
  let contact = null;
  if (owner || request?.status === 'accepted') contact = (await Product.findById(product._id).select('+contact')).contact;
  res.render('product', { title: product.name, product, request, owner, contact });
};
exports.remove = async (req, res) => {
  const filter = { _id: req.params.id, ...(req.user.role === 'admin' ? {} : { seller: req.user._id }) };
  const product = await Product.findOneAndDelete(filter);
  if (!product) return res.sendStatus(404);
  await PurchaseRequest.deleteMany({ product: product._id });
  await removeImage(product.image);
  req.session.flash = { type: 'success', message: 'Listing removed.' };
  res.redirect(req.user.role === 'admin' ? '/admin' : '/dashboard');
};
exports.sold = async (req, res) => {
  const product = await Product.findOneAndUpdate({ _id: req.params.id, seller: req.user._id, status: 'available' }, { status: 'sold' });
  if (!product) return res.sendStatus(404);
  await PurchaseRequest.updateMany({ product: product._id, status: 'pending' }, { status: 'rejected' });
  req.session.flash = { type: 'success', message: 'Marked as sold. Pending requests were closed.' };
  res.redirect('/dashboard');
};
