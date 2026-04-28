const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const { asyncHandler } = require('../middleware/errorHandler');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'attendify_secret', {
  expiresIn: process.env.JWT_EXPIRE || '7d'
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.isActive) return res.status(401).json({ success: false, message: 'Invalid credentials' });

  const isMatch = await user.comparePassword(password);
  if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

  user.lastLogin = new Date();
  await user.save();

  let extraData = {};
  if (user.role === 'student') {
    const student = await Student.findOne({ userId: user._id }).populate('classId', 'name grade section');
    extraData = { student };
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user: user.toJSON(),
    ...extraData
  });
});

// POST /api/auth/signup
const signup = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ success: false, message: 'Email already registered' });

  const user = await User.create({ name, email, password, role: role || 'teacher', phone });

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user: user.toJSON()
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  let extraData = {};
  if (user.role === 'student') {
    const student = await Student.findOne({ userId: user._id }).populate('classId', 'name grade section');
    extraData = { student };
  }
  res.json({ success: true, user, ...extraData });
});

// POST /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) return res.status(400).json({ success: false, message: 'Current password incorrect' });
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = { login, signup, getMe, changePassword };
