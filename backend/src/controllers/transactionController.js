import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '../services/transactionService.js';

export async function list(req, res, next) {
  try {
    const transactions = await listTransactions(req.authUserId, {
      type: req.query.type,
      category: req.query.category,
      paymentMethod: req.query.paymentMethod,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
      search: req.query.search,
      sort: req.query.sort,
    });
    res.status(200).json({ transactions });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req, res, next) {
  try {
    const transaction = await getTransaction(req.params.id, req.authUserId);
    res.status(200).json({ transaction });
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const transaction = await createTransaction(req.authUserId, req.body);
    res.status(201).json({ transaction });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const transaction = await updateTransaction(
      req.params.id,
      req.authUserId,
      req.body,
    );
    res.status(200).json({ transaction });
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteTransaction(req.params.id, req.authUserId);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}
