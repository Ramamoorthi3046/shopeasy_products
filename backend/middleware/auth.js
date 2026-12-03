import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { forbidden, unauthorized } from './error.js';

// Reads the token from the header  Authorization: Bearer <token>
const getToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.split(' ')[1] : null;
};

// Protects routes: only logged-in users get through
export const protect = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (!token) return next(unauthorized('Not authorized, token missing'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) return next(unauthorized('User no longer exists'));

    req.user = user;
    next();
  } catch (err) {
    return next(unauthorized('Not authorized, token invalid or expired'));
  }
};

// Sets req.user if a valid token is sent, but lets everyone else through as guests
export const optionalAuth = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findByPk(decoded.id);
    }
  } catch (err) {
    // A bad token just means "guest"
  }
  next();
};

// Use after protect: only admins get through
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return next(forbidden('Admin access required'));
  next();
};
