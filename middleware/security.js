const crypto = require('crypto');
const User = require('../models/User');
exports.context = async (req, res, next) => {
  req.user = req.session.userId ? await User.findOne({ _id: req.session.userId, active: true }) : null;
  if (!req.user) delete req.session.userId;
  req.session.csrf ||= crypto.randomBytes(32).toString('hex');
  res.locals.user = req.user;
  res.locals.csrf = req.session.csrf;
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  res.locals.money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  next();
};
exports.csrf = (req, res, next) => {
  const token = req.body?._csrf || req.get('x-csrf-token');
  if (typeof token !== 'string' || Buffer.byteLength(token) !== Buffer.byteLength(req.session.csrf) || !crypto.timingSafeEqual(Buffer.from(token), Buffer.from(req.session.csrf))) {
    return res.status(403).render('error', { title: 'Form expired', message: 'Your form could not be verified. Reload the page and try again.' });
  }
  next();
};
exports.auth = (req, res, next) => {
  if (!req.user) { req.session.flash = { type: 'info', message: 'Please log in to continue.' }; return res.redirect('/login'); }
  next();
};
exports.admin = (req, res, next) => req.user?.role === 'admin' ? next() : res.status(403).render('error', { title: 'Access denied', message: 'This page is for administrators.' });
exports.id = (req, res, next) => /^[a-f0-9]{24}$/i.test(req.params.id) ? next() : res.status(404).render('error', { title: 'Not found', message: 'This item does not exist.' });
