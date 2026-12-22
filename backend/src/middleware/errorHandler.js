export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(error, _req, res, _next) {
  const status = Number.isInteger(error.status) ? error.status : 500;

  if (status >= 500) {
    console.error('Backend error', {
      name: error.name,
      code: error.code,
    });
  }

  res.status(status).json({
    error: {
      message:
        status >= 500
          ? 'Internal server error'
          : error.message || 'Request failed',
    },
  });
}
