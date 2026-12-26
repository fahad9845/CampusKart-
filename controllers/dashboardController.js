const User = require('../models/User');
const Product = require('../models/Product');
const PurchaseRequest = require('../models/PurchaseRequest');
exports.dashboard = async (req, res) => {
  const [products, received, sent] = await Promise.all([
    Product.find({ seller: req.user._id }).sort({ createdAt: -1 }),
    PurchaseRequest.find({ seller: req.user._id }).populate('product').populate('buyer').sort({ createdAt: -1 }),
    PurchaseRequest.find({ buyer: req.user._id }).populate('product').populate('seller').sort({ createdAt: -1 })
  ]);
  res.render('dashboard', { title: 'Your campus corner', products, received, sent });
};
exports.request = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, status: 'available' }).populate('seller');
  if (!product || !product.seller?.active || product.seller.id === req.user.id) return res.status(400).render('error', { title: 'Request unavailable', message: 'You cannot request this product.' });
  await PurchaseRequest.create({ product: product._id, seller: product.seller._id, buyer: req.user._id });
  req.session.flash = { type: 'success', message: 'Request sent! You can contact the seller once they accept.' };
  res.redirect('/dashboard');
};
exports.respond = async (req, res) => {
  if (!['accepted', 'rejected'].includes(req.body.status)) return res.sendStatus(400);
  const request = await PurchaseRequest.findOne({ _id: req.params.id, seller: req.user._id, status: 'pending' }).populate('product').populate('buyer');
  if (!request || request.product?.status !== 'available' || !request.buyer?.active) return res.status(400).render('error', { title: 'Request unavailable', message: 'This request can no longer be updated.' });
  await PurchaseRequest.updateOne({ _id: request._id, status: 'pending' }, { status: req.body.status });
  res.redirect('/dashboard');
};
exports.admin = async (req, res) => {
  const [students, products, total, available, sold] = await Promise.all([User.find({ role: 'student' }).sort({ createdAt: -1 }), Product.find().populate('seller').sort({ createdAt: -1 }), Product.countDocuments(), Product.countDocuments({ status: 'available' }), Product.countDocuments({ status: 'sold' })]);
  res.render('admin', { title: 'Campus overview', students, products, total, available, sold });
};
exports.toggleStudent = async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: 'student' });
  if (!student) return res.sendStatus(404);
  student.active = !student.active;
  await student.save();
  req.session.flash = { type: 'success', message: student.active ? 'Student account enabled.' : 'Student account disabled. Their listings are hidden and sessions cannot access protected pages.' };
  res.redirect('/admin');
};
