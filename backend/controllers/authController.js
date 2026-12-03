import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { conflict, unauthorized } from '../middleware/error.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// What we send to the browser about a user (never the password)
const userPayload = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });

// POST /api/auth/signup  (everyone who signs up is a customer)
// The fields were already checked by validateSignup in the route
export const signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const exists = await User.findOne({ where: { email } });
    if (exists) return next(conflict('Email is already registered'));

    const user = await User.create({ name, email, password, role: 'customer' });
    res.status(201).json({
      status: true,
      message: 'User created successfully',
      data: { token: signToken(user), user: userPayload(user) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) return next(unauthorized('Invalid email or password'));

    res.json({
      status: true,
      message: 'Login successful',
      data: { token: signToken(user), user: userPayload(user) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
export const me = (req, res) => {
  res.json({ status: true, message: 'OK', data: { user: userPayload(req.user) } });
};
