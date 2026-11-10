const mongoose = require('mongoose');
const Seller = require('../models/seller.model');
const User = require('../models/user.model');
require('../models/role.model');
const sellerRepository = require('../repositories/seller.repository');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de vendedor inválido',
    400,
    'INVALID_ID');
};
const requireSeller = (value) => {
  if (!value) throw new AppError('Vendedor no encontrado',
    404,
    'NOT_FOUND');
  return value;
};

class SellerService {
  getAll() {
    return sellerRepository.getAll();
  }
  getDeleted() {
    return sellerRepository.getDeleted();
  }
  async getById(id) {
    validateId(id);
    return requireSeller(await sellerRepository.getById(id));
  }
  async getByUserId(userId) {
    if (!mongoose.isObjectIdOrHexString(userId)) throw new AppError('ID de usuario inválido',
      400,
      'INVALID_ID');
    return requireSeller(await sellerRepository.getByUserId(userId));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#checkUser(payload.user);
    return sellerRepository.create(payload);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    if (payload.user !== undefined) await this.#checkUser(payload.user, id);
    return requireSeller(await sellerRepository.updateById(id, payload));
  }
  async softDelete(id) {
    validateId(id);
    return requireSeller(await sellerRepository.softDeleteById(id));
  }
  async restoreDelete(id) {
    validateId(id);
    return requireSeller(await sellerRepository.restoreDeleteById(id));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    return requireSeller(await sellerRepository.updateIsActiveById(id, value));
  }

  #validatePayload(payload, required) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      !Object.keys(payload).length
    )
      throw new AppError('Debes enviar un objeto con datos',
      400,
      'VALIDATION_ERROR');
    const allowed = ['user',
      'displayName',
      'bio',
      'trustScore',
      'trustLevel',
      'totalSales',
      'isVerified',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (required && payload.user === undefined) throw new AppError('user es obligatorio',
      400,
      'VALIDATION_ERROR');
    if (
      payload.user !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.user)
    )
      throw new AppError('user debe ser un MongoId válido',
      400,
      'INVALID_ID');
    if (
      payload.displayName !== undefined &&
      payload.displayName !== null &&
      typeof payload.displayName !== 'string'
    )
      throw new AppError('displayName debe ser texto',
      400,
      'VALIDATION_ERROR');
    if (
      payload.bio !== undefined &&
      typeof payload.bio !== 'string'
    )
      throw new AppError('bio debe ser texto',
      400,
      'VALIDATION_ERROR');
    if (
      payload.trustScore !== undefined &&
      (typeof payload.trustScore !== 'number' ||
      payload.trustScore < 0 ||
      payload.trustScore > 100)
    )
      throw new AppError('trustScore debe estar entre 0 y 100',
      400,
      'VALIDATION_ERROR');
    if (
      payload.trustLevel !== undefined &&
      !['nuevo',
      'verificado',
      'vendedor_confiable',
      'top_vendedor'].includes(payload.trustLevel)
    )
      throw new AppError('trustLevel no es válido',
        400,
        'VALIDATION_ERROR');
    if (
      payload.totalSales !== undefined &&
      (!Number.isInteger(payload.totalSales) ||
      payload.totalSales < 0)
    )
      throw new AppError('totalSales debe ser un entero mayor o igual que 0',
      400,
      'VALIDATION_ERROR');
    for (const field of ['isVerified', 'isActive']) {
      if (
        payload[field] !== undefined &&
        typeof payload[field] !== 'boolean'
      ) {
        throw new AppError(
          `${field} debe ser booleano`,
          400,
          'VALIDATION_ERROR'
        );
      }
    }
  }

  async #checkUser(id, excludeSellerId) {
    const user = await User.findOne({
      _id: id,
      deletedAt: null,
      isActive: true,
      status: 'active'
    }).populate('role', 'name isActive deletedAt');
    if (!user) throw new AppError('El usuario no existe o está inactivo',
      404,
      'NOT_FOUND');
    if (
      !user.role ||
      user.role.name !== 'seller' ||
      !user.role.isActive ||
      user.role.deletedAt
    )
      throw new AppError('El usuario debe tener el rol seller activo',
      400,
      'INVALID_ROLE');
    const duplicateFilter = {
      user: id,
      deletedAt: null
    };
    if (excludeSellerId) duplicateFilter._id = { $ne: excludeSellerId };
    const alreadySeller = await Seller.exists(duplicateFilter);
    if (alreadySeller) throw new AppError('Este usuario ya tiene un perfil de vendedor',
      409,
      'DUPLICATE_SELLER');
  }
}
module.exports = new SellerService();
