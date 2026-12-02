const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const AppError = require('./app-error');

const DEFAULT_ACCESS_TOKEN_EXPIRES_IN = '1h';

const getAccessTokenExpiresIn = () => {
  const expiresIn = (process.env.JWT_EXPIRES_IN || DEFAULT_ACCESS_TOKEN_EXPIRES_IN).trim();

  // Evita que valores sin unidad (por ejemplo, '3600') se interpreten como milisegundos.
  if (!/^\d+\s*(s|m|h|d|w|y)$/i.test(expiresIn)) {
    throw new AppError(
      'JWT_EXPIRES_IN debe usar un formato como 30m, 1h, 2h o 1d',
      500,
      'AUTH_CONFIGURATION_ERROR'
    );
  }

  return expiresIn.replace(/\s+/g, '');
};

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new AppError(
      'JWT_SECRET debe estar configurada y contener al menos 32 bytes',
      500,
      'AUTH_CONFIGURATION_ERROR'
    );
  }

  return secret;
};

const signAccessToken = (user, roles) => {
  const roleList = Array.isArray(roles) ? roles : (roles ? [roles] : []);
  const roleNames = roleList.map((role) => role?.name).filter(Boolean);

  if (!user?._id || !user?.email || !roleNames.length) {
    throw new AppError(
      'No se puede generar un token sin usuario y roles válidos',
      500,
      'TOKEN_GENERATION_ERROR'
    );
  }

  const userId = String(user._id);
  const jti = crypto.randomUUID();
  const primaryRole = roleNames.includes('admin')
    ? 'admin'
    : (roleNames.includes('buyer') ? 'buyer' : roleNames[0]);
  const permissions = [...new Set(roleList.flatMap((role) => (
    Array.isArray(role.permissions) ? role.permissions : []
  )))];

  const token = jwt.sign(
    {
      sub: userId,
      user: {
        id: userId,
        email: user.email
      },
      role: primaryRole,
      roles: roleNames,
      permissions,
      jti
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: getAccessTokenExpiresIn(),
      issuer: process.env.JWT_ISSUER || 'revendia-api',
      audience: process.env.JWT_AUDIENCE || 'revendia-client'
    }
  );

  const decoded = jwt.decode(token);

  return {
    token,
    jti,
    expiresAt: new Date(decoded.exp * 1000),
    expiresIn: decoded.exp - decoded.iat
  };
};

const verifyAccessToken = (token) => jwt.verify(
  token,
  getJwtSecret(),
  {
    algorithms: ['HS256'],
    issuer: process.env.JWT_ISSUER || 'revendia-api',
    audience: process.env.JWT_AUDIENCE || 'revendia-client'
  }
);

module.exports = {
  getAccessTokenExpiresIn,
  getJwtSecret,
  signAccessToken,
  verifyAccessToken
};
