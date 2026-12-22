import {
  createBudget,
  deleteBudget,
  getBudget,
  listBudgets,
  updateBudget,
} from '../services/budgetService.js';

export async function list(req, res, next) {
  try {
    const budgets = await listBudgets(req.authUserId);
    res.status(200).json({ budgets });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const budget = await getBudget(req.params.id, req.authUserId);
    res.status(200).json({ budget });
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const budget = await createBudget(req.authUserId, req.body);
    res.status(201).json({ budget });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const budget = await updateBudget(
      req.params.id,
      req.authUserId,
      req.body,
    );
    res.status(200).json({ budget });
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteBudget(req.params.id, req.authUserId);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}
