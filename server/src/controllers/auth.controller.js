import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import Channel from '../models/Channel.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';
import env from '../config/env.js';

const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRY });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRY });
};

// POST /api/v1/auth/register
export const register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('Email already registered');
  }

  // Create user
  const user = await User.create({
    name,
    email,
    passwordHash: password,
  });

  // Create default workspace
  const workspace = await Workspace.create({
    name: `${name}'s Workspace`,
    ownerId: user._id,
    members: [{ userId: user._id, role: 'owner' }],
  });

  // Create #general channel
  await Channel.create({
    workspaceId: workspace._id,
    name: 'general',
    type: 'public',
    memberIds: [user._id],
    createdBy: user._id,
  });

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.status(201).json({
    success: true,
    data: {
      user: user.toJSON(),
      workspace,
      accessToken,
      refreshToken,
    },
  });
});

// POST /api/v1/auth/login
export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Update last active
  user.lastActiveAt = new Date();

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Get user workspaces
  const workspaces = await Workspace.find({ 'members.userId': user._id });

  res.json({
    success: true,
    data: {
      user: user.toJSON(),
      workspaces,
      accessToken,
      refreshToken,
    },
  });
});

// POST /api/v1/auth/refresh
export const refresh = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const user = await User.findById(decoded.userId).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const newAccessToken = generateAccessToken(user._id);
  const newRefreshToken = generateRefreshToken(user._id);
  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    data: {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    },
  });
});

// POST /api/v1/auth/logout
export const logout = catchAsync(async (req, res) => {
  await User.findByIdAndUpdate(req.userId, { refreshToken: null });
  res.json({ success: true, data: { message: 'Logged out successfully' } });
});

// GET /api/v1/auth/me
export const getMe = catchAsync(async (req, res) => {
  const workspaces = await Workspace.find({ 'members.userId': req.userId });
  res.json({
    success: true,
    data: {
      user: req.user,
      workspaces,
    },
  });
});

// PATCH /api/v1/auth/me
export const updateMe = catchAsync(async (req, res) => {
  const { name, avatar, jobTitle, department, phone, bio } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (avatar !== undefined) updates.avatar = avatar;
  if (jobTitle !== undefined) updates.jobTitle = jobTitle;
  if (department !== undefined) updates.department = department;
  if (phone !== undefined) updates.phone = phone;
  if (bio !== undefined) updates.bio = bio;

  const user = await User.findByIdAndUpdate(req.userId, updates, { new: true, runValidators: true });
  res.json({ success: true, data: { user } });
});

// PATCH /api/v1/auth/me/password
export const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.userId).select('+passwordHash');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  user.passwordHash = newPassword;
  await user.save();

  res.json({ success: true, data: { message: 'Password changed successfully' } });
});

// PATCH /api/v1/auth/me/preferences
export const updatePreferences = catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.userId,
    { preferences: { ...req.user.preferences, ...req.body } },
    { new: true }
  );
  res.json({ success: true, data: { user } });
});
