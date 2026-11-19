const argon2 = require('argon2');
const AppError = require('./app-error');

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 128;

const validatePassword = (password) => {
  if (
    typeof password !== 'string' ||
    password.length < PASSWORD_MIN_LENGTH ||
    password.length > PASSWORD_MAX_LENGTH
  ) {
    throw new AppError(
      `La contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} caracteres`,
      400,
      'INVALID_PASSWORD'
    );
  }
};

const hashPassword = async (password) => {
  validatePassword(password);

  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1
  });
};

const verifyPassword = async (password, passwordHash) => {
  if (
    typeof password !== 'string' ||
    typeof passwordHash !== 'string' ||
    !passwordHash.startsWith('$argon2')
  ) {
    return false;
  }

  try {
    return await argon2.verify(passwordHash, password);
  } catch (_error) {
    return false;
  }
};

module.exports = {
  hashPassword,
  verifyPassword,
  validatePassword,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH
};
