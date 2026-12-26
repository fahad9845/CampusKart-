const bcrypt = require('bcrypt');
const User = require('../models/User');
const v = require('../middleware/validation');
async function signIn(req, user) {
  await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
  req.session.userId = user.id;
  await new Promise((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));
}
exports.form = (req, res) => res.render('auth', { title: req.path === '/register' ? 'Join your campus community' : 'Welcome back', register: req.path === '/register' });
exports.register = async (req, res) => {
  const name = v.text(req.body.name, 2, 80, 'Full name');
  const email = v.email(req.body.email);
  const college = v.text(req.body.college, 2, 120, 'College');
  const password = await bcrypt.hash(v.password(req.body.password), 12);
  const user = await User.create({ name, email, college, password, role: 'student' });
  await signIn(req, user);
  res.redirect('/dashboard');
};
exports.login = async (req, res) => {
  const email = v.email(req.body.email);
  const password = v.password(req.body.password);
  const user = await User.findOne({ email, active: true }).select('+password');
  if (!user || !await bcrypt.compare(password, user.password)) return res.status(401).render('error', { title: 'Unable to log in', message: 'Email or password is incorrect, or your account is disabled.' });
  await signIn(req, user);
  res.redirect('/dashboard');
};
exports.logout = (req, res, next) => req.session.destroy(err => { if (err) return next(err); res.clearCookie('campuskart.sid'); res.redirect('/'); });
