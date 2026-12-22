function authorizationError(message = 'Forbidden.') {
  const error = new Error(message);
  error.status = 403;
  return error;
}

export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      next(authorizationError());
      return;
    }
    next();
  };
}
