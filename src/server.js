const employeRoutes = require('./routes/employe.routes');
const adminRoutes = require('./routes/admin.routes');
const path = require('path');
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
require('dotenv').config();

const publicRoutes = require('./routes/public.routes');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');

const app = express();

app.use('/employe', employeRoutes);
app.use('/admin', adminRoutes);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'assets')));


app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-dev-secret',
  resave: false,
  saveUninitialized: false
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  next();
});

app.use('/', publicRoutes);
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/employe', employeRoutes);

app.get('/health', (_req, res) => res.json({ ok: true, service: 'EcoRide-SSR' }));

app.use((req, res) => res.status(404).render('public/404', { title: '404' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`EcoRide SSR → http://localhost:${PORT}`));

const mongo = require('./db/mongo');