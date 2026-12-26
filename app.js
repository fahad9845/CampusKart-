require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const helmet = require('helmet');
const path = require('path');
const mongoose = require('mongoose');
const connect = require('./config/database');
function createApp(options = {}) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || process.env.SESSION_SECRET.startsWith('replace-with')) throw new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:'], 'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null } }, strictTransportSecurity: process.env.NODE_ENV === 'production' ? undefined : false }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules/bootstrap/dist')));
  app.use(express.urlencoded({ extended: false, limit: '32kb' }));
  const store = options.store || MongoStore.create({ client: mongoose.connection.getClient(), collectionName: 'sessions', ttl: 7 * 24 * 60 * 60 });
  app.locals.sessionStore = store;
  app.use(session({ name: 'campuskart.sid', secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false, store, cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 } }));
  app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); Object.assign(res.locals, { user: null, csrf: '', flash: null }); next(); });
  app.use(require('./middleware/security').context);
  app.use(require('./routes'));
  app.use((req, res) => res.status(404).render('error', { title: 'Page not found', message: 'The page you are looking for does not exist.' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    let status = err.status || 500;
    let message = 'Something went wrong. Please try again.';
    if (err.code === 11000) { status = 409; message = req.path === '/register' ? 'This email is already registered. Please log in.' : 'You have already requested this product.'; }
    else if (err.name === 'MulterError') { status = 400; message = 'Upload one image up to 5 MB with the required fields.'; }
    else if (err.name === 'ValidationError' || err.name === 'CastError') { status = 400; message = 'Check your form values and try again.'; }
    else if (status < 500) message = err.message;
    if (status >= 500) console.error('Request failed:', err.name);
    res.status(status).render('error', { title: status >= 500 ? 'Something went wrong' : 'Please check your request', message });
  });
  return app;
}
if (require.main === module) {
  connect().then(() => {
    const app = createApp();
    const server = app.listen(process.env.PORT || 8080, () => console.log(`CampusKart is running at http://localhost:${process.env.PORT || 8080}`));
    server.on('error', error => { console.error('Server could not start:', error.code); process.exit(1); });
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await app.locals.sessionStore.close(); await mongoose.disconnect(); process.exit(0); }));
  }).catch(error => { console.error('Startup failed. Check MongoDB availability, MONGODB_URI and SESSION_SECRET in .env.', error.name); process.exit(1); });
}
module.exports = createApp;
