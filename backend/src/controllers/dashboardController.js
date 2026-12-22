import {
  getDashboardCategories,
  getDashboardSummary,
  getMonthlyDashboard,
  getRecentTransactions,
} from '../services/dashboardService.js';

export async function summary(req, res, next) {
  try {
    const result = await getDashboardSummary(req.authUserId, {
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    });
    res.status(200).json({ summary: result });
  } catch (error) {
    next(error);
  }
}

export async function monthly(req, res, next) {
  try {
    const months = await getMonthlyDashboard(req.authUserId, req.query.months);
    res.status(200).json({ months });
  } catch (error) {
    next(error);
  }
}

export async function categories(req, res, next) {
  try {
    const result = await getDashboardCategories(req.authUserId, {
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    });
    res.status(200).json({ categories: result });
  } catch (error) {
    next(error);
  }
}

export async function recent(req, res, next) {
  try {
    const transactions = await getRecentTransactions(
      req.authUserId,
      req.query.limit,
    );
    res.status(200).json({ transactions });
  } catch (error) {
    next(error);
  }
}
