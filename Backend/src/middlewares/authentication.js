const User = require('../models/user.model');
require('../models/role.model');
const RevokeToken = require('../models/revoke_token.model');
const AppError = require('../utils/app-error');
const { verifyAccessToken } = require('../utils/token.util');

const unauthorized = (message = 'Debes iniciar sesión para continuar') => new AppError(
  message,
  401,
  'UNAUTHORIZED'
);

const authentication = async (req, _res, next) => {
  try {
    const authorization = req.headers.authorization || '';
    const [scheme, token] = authorization.trim().split(/\s+/);

    if (scheme !== 'Bearer' || !token) {
      throw unauthorized();
    }

    let payload;

    try {
      // jsonwebtoken verifica también exp; el token se rechaza al alcanzar
      // la duración configurada mediante JWT_EXPIRES_IN.
      payload = verifyAccessToken(token);
    } catch (_error) {
      throw unauthorized('El token no es válido o ha expirado');
    }

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number' ||
      (!Array.isArray(payload.roles) && typeof payload.role !== 'string') ||
      !payload.user ||
      payload.user.id !== payload.sub ||
      typeof payload.user.email !== 'string'
    ) {
      throw unauthorized('El token no contiene los datos necesarios');
    }

    const revoked = await RevokeToken.exists({
      jti: payload.jti,
      expiresAt: { $gt: new Date() }
    });

    if (revoked) {
      throw unauthorized('La sesión ha sido cerrada');
    }

    const user = await User.findOne({
      _id: payload.sub,
      deletedAt: null,
      // Los documentos antiguos pueden no tener isActive; el modelo lo considera true por defecto.
      isActive: { $ne: false },
      status: 'active'
    }).populate('roles', 'name permissions isActive deletedAt');

    const assignedRoles = Array.isArray(user?.roles) ? user.roles : [];
    const activeRoles = assignedRoles.filter((role) => (
      role && role.isActive !== false && !role.deletedAt
    ));

    if (!user || !activeRoles.length || activeRoles.length !== assignedRoles.length) {
      throw unauthorized('La cuenta o alguno de sus roles ya no están disponibles');
    }

    if (user.email !== payload.user.email) {
      throw unauthorized('Los datos de la cuenta han cambiado. Inicia sesión de nuevo');
    }

    // Los roles vigentes se leen siempre desde MongoDB. El contenido del JWT
    // identifica la sesión, pero nunca concede permisos por sí solo.
    const roleNames = activeRoles.map((role) => role.name);
    const primaryRole = roleNames.includes('admin')
      ? 'admin'
      : (roleNames.includes('buyer') ? 'buyer' : roleNames[0]);
    const permissions = [...new Set(activeRoles.flatMap((role) => role.permissions || []))];

    req.token = token;
    req.auth = {
      userId: String(user._id),
      email: user.email,
      role: primaryRole,
      roles: roleNames,
      permissions,
      jti: payload.jti,
      exp: payload.exp
    };
    req.user = {
      id: String(user._id),
      email: user.email,
      role: primaryRole,
      roles: roleNames,
      permissions
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authentication;
