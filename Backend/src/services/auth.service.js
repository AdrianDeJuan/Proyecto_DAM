const User = require('../models/user.model');
require('../models/role.model');
require('../models/profile.model');
const RevokeToken = require('../models/revoke_token.model');
const AppError = require('../utils/app-error');
const { verifyPassword } = require('../utils/password.util');
const { signAccessToken } = require('../utils/token.util');

const INVALID_CREDENTIALS = () => new AppError(
  'Email o contraseña incorrectos',
  401,
  'INVALID_CREDENTIALS'
);

class AuthService {
  async login(payload) {
    this.#validateLoginPayload(payload);

    const email = payload.email.trim().toLowerCase();
    const user = await User.findOne({
      email,
      deletedAt: null
    })
      .select('+passwordHash')
      .populate('role', 'name permissions isActive deletedAt')
      .populate({
        path: 'profile',
        populate: { path: 'location', select: 'city street postalCode' }
      });

    if (!user || !user.passwordHash) {
      throw INVALID_CREDENTIALS();
    }

    const passwordMatches = await verifyPassword(
      payload.password,
      user.passwordHash
    );

    if (!passwordMatches) {
      throw INVALID_CREDENTIALS();
    }

    if (
      user.isActive === false ||
      user.status !== 'active' ||
      !user.role ||
      user.role.isActive === false ||
      user.role.deletedAt
    ) {
      throw new AppError(
        'La cuenta está inactiva o no tiene un rol disponible',
        403,
        'ACCOUNT_DISABLED'
      );
    }

    const tokenData = signAccessToken(user, user.role);

    return {
      accessToken: tokenData.token,
      tokenType: 'Bearer',
      expiresIn: tokenData.expiresIn,
      expiresAt: tokenData.expiresAt,
      user: {
        id: String(user._id),
        email: user.email,
        role: user.role.name,
        permissions: user.role.permissions || [],
        profile: user.profile || null
      }
    };
  }

  async logout(auth) {
    if (!auth?.jti || !auth?.userId || !auth?.exp) {
      throw new AppError(
        'La sesión no contiene información válida para cerrarse',
        401,
        'INVALID_TOKEN'
      );
    }

    const expiresAt = new Date(auth.exp * 1000);

    if (expiresAt <= new Date()) {
      return { message: 'La sesión ya había expirado' };
    }

    try {
      await RevokeToken.create({
        jti: auth.jti,
        user: auth.userId,
        expiresAt
      });
    } catch (error) {
      if (error?.code === 11000) {
        throw new AppError(
          'La sesión ya ha sido cerrada',
          401,
          'TOKEN_REVOKED'
        );
      }
      throw error;
    }

    return { message: 'Sesión cerrada correctamente' };
  }

  #validateLoginPayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new AppError(
        'Debes enviar email y contraseña',
        400,
        'VALIDATION_ERROR'
      );
    }

    const unknown = Object.keys(payload).filter(
      (field) => !['email', 'password'].includes(field)
    );

    if (unknown.length) {
      throw new AppError(
        `Campos no permitidos: ${unknown.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      typeof payload.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())
    ) {
      throw new AppError(
        'email no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      typeof payload.password !== 'string' ||
      !payload.password.length ||
      payload.password.length > 128
    ) {
      throw new AppError(
        'password es obligatorio y no puede superar 128 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }
  }
}

module.exports = new AuthService();
