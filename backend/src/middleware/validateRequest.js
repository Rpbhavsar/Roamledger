import { validationResult } from 'express-validator';

export function validateRequest(req, res, next) {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    next();
    return;
  }

  res.status(400).json({
    error: {
      message: 'Validation failed',
      details: errors.array({ onlyFirstError: true }).map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    },
  });
}
