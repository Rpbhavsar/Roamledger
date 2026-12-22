import {
  getAuthenticatedUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const result = await registerUser({ name, email, password });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await loginUser({ email, password });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function profile(req, res) {
  const user = await getAuthenticatedUser(req.authToken);
  res.status(200).json({ user });
}

export async function logout(req, res, next) {
  try {
    await logoutUser(req.authToken);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}
