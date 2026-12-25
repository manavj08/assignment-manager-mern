const router = require('express').Router();
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { audit } = require('../utils/audit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many attempts. Please try again later' },
});

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

function checkSignup({ name, email, password }) {
  const errors = [];
  if (!name || String(name).trim().length < 2) errors.push('Name must be at least 2 characters');
  if (!email || !/^\S+@\S+\.\S+$/.test(String(email))) errors.push('A valid email is required');
  if (!password || String(password).length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.push('Password must be at least 8 characters and contain a letter and a number');
  if (errors.length) throw new HttpError(400, errors.join('. '), errors);
}

// Public registration always creates a STUDENT (role is never taken from the request).
router.post('/register', limiter, asyncHandler(async (req, res) => {
  checkSignup(req.body);
  const { name, email, password } = req.body;
  const user = await User.create({ name: String(name).trim(), email: String(email), password: String(password), role: 'student' });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
}));

router.post('/login', limiter, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(String(password)))) throw new HttpError(401, 'Invalid email or password');
  res.json({ token: sign(user), user: publicUser(user) });
}));

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

// Faculty accounts can only be created by an existing faculty member.
router.post('/faculty', protect, authorize('faculty'), asyncHandler(async (req, res) => {
  checkSignup(req.body);
  const { name, email, password } = req.body;
  const user = await User.create({ name: String(name).trim(), email: String(email), password: String(password), role: 'faculty' });
  await audit(req.user, 'create', 'faculty', user._id, `Created faculty account ${user.email}`);
  res.status(201).json({ user: publicUser(user) });
}));

module.exports = router;
