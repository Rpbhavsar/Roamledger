import jwt from 'jsonwebtoken';
import { validateEnvironment } from '../config/env.js';
import { getAuthenticatedUser } from '../services/authService.js';

const env = validateEnvironment();

function authenticationError() {
  const error = new Error('Authentication required.');
  error.status = 401;
  return error;
}

export async function authenticate(req, _res, next) {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    next(authenticationError());
    return;
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    next(authenticationError());
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload.sub) {
      next(authenticationError());
      return;
    }

    const user = await getAuthenticatedUser(token);
    req.authToken = token;
    req.authUserId = Number(user.id);
    req.authUser = user;
    next();
  } catch {
    next(authenticationError());
  }
}
