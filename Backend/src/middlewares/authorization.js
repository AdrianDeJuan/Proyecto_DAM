const AppError = require('../utils/app-error');

const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.auth) {
    return next(new AppError(
      'Debes iniciar sesión para continuar',
      401,
      'UNAUTHORIZED'
    ));
  }

  const userRoles = Array.isArray(req.auth.roles)
    ? req.auth.roles
    : (req.auth.role ? [req.auth.role] : []);

  if (!allowedRoles.some((role) => userRoles.includes(role))) {
    return next(new AppError(
      'No tienes permisos para realizar esta operación',
      403,
      'FORBIDDEN'
    ));
  }

  return next();
};

const authorizePermissions = (...requiredPermissions) => (req, _res, next) => {
  if (!req.auth) {
    return next(new AppError(
      'Debes iniciar sesión para continuar',
      401,
      'UNAUTHORIZED'
    ));
  }

  const userPermissions = req.auth.permissions || [];
  const hasAllPermissions = requiredPermissions.every(
    (permission) => userPermissions.includes('*') || userPermissions.includes(permission)
  );

  if (!hasAllPermissions) {
    return next(new AppError(
      'No tienes los permisos necesarios para realizar esta operación',
      403,
      'FORBIDDEN'
    ));
  }

  return next();
};

module.exports = {
  authorizeRoles,
  authorizePermissions
};
