import {
  getApplicationStats,
  listUsers,
  setUserStatus,
} from '../services/adminService.js';

export async function users(req, res, next) {
  try {
    const result = await listUsers();
    res.status(200).json({ users: result });
  } catch (error) {
    next(error);
  }
}

export async function status(req, res, next) {
  try {
    await setUserStatus(req.params.id, req.body.isActive, req.authUserId);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function stats(req, res, next) {
  try {
    const result = await getApplicationStats();
    res.status(200).json({ stats: result });
  } catch (error) {
    next(error);
  }
}
