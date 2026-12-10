const mongoose = require('mongoose');
const Seller = require('../models/seller.model');
const User = require('../models/user.model');
const Location = require('../models/location.model');
require('../models/role.model');
const sellerRepository = require('../repositories/seller.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');
const userService = require('./user.service');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de vendedor inválido',
      400,
      'INVALID_ID'
    );
  }
};

const requireSeller = (seller) => {
  if (!seller) {
    throw new AppError(
      'Vendedor no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  return seller;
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
    if (!mongoose.isObjectIdOrHexString(userId)) {
      throw new AppError(
        'ID de usuario inválido',
        400,
        'INVALID_ID'
      );
    }
    return requireSeller(await sellerRepository.getByUserId(userId));
  }

  async enableForUser(userId, payload = {}) {
    return userService.enableSeller(userId, payload);
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const data = this.#normalizePayload(payload);

    if (await Seller.exists({ user: data.user })) {
      throw this.#duplicateUserError();
    }

    try {
      const { user: userId, ...sellerData } = data;
      await userService.enableSeller(userId, sellerData);
      return requireSeller(await sellerRepository.getByUserId(userId));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireSeller(await sellerRepository.getById(id));

    const currentUserId = String(current.user?._id || current.user);
    const nextUserId = payload.user !== undefined
      ? String(payload.user)
      : currentUserId;

    if (nextUserId !== currentUserId) {
      throw new AppError(
        'No se puede cambiar el usuario propietario de un perfil de vendedor. Crea otro perfil para otra cuenta.',
        409,
        'SELLER_OWNER_IMMUTABLE'
      );
    }

    await this.#checkUser(nextUserId, id);

    if (payload.isActive === false) {
      throw new AppError(
        'No se puede desactivar solamente el perfil vendedor porque la cuenta conserva el rol seller. Para retirar al vendedor, elimina su cuenta desde la gestión de usuarios; sus ubicaciones se eliminarán en cascada.',
        409,
        'SELLER_ACCOUNT_MANAGED_BY_USER'
      );
    }

    const data = this.#normalizePayload(payload);

    try {
      return requireSeller(await sellerRepository.updateById(id, data));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    requireSeller(await sellerRepository.getById(id));

    throw new AppError(
      'El perfil vendedor no se puede eliminar por separado de su cuenta. Elimina el usuario desde la gestión de usuarios para aplicar las comprobaciones de integridad y la cascada sobre sus ubicaciones.',
      409,
      'SELLER_ACCOUNT_MANAGED_BY_USER'
    );
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedSeller = requireSeller(
      await sellerRepository.getDeletedById(id)
    );
    await this.#checkUser(
      String(deletedSeller.user?._id || deletedSeller.user),
      id
    );

    const seller = await sellerRepository.restoreDeleteById(id);

    requireSeller(seller);
    await imageRepository.restoreByEntity(
      'Seller',
      id,
      deletedSeller.deletedAt
    );

    return seller;
  }

  async updateIsActive(id, isActive) {
    validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError(
        'isActive debe ser booleano',
        400,
        'VALIDATION_ERROR'
      );
    }

    const current = requireSeller(await sellerRepository.getById(id));

    if (!isActive) {
      throw new AppError(
        'No se puede desactivar solamente el perfil vendedor. Para retirar al vendedor, elimina su cuenta desde la gestión de usuarios.',
        409,
        'SELLER_ACCOUNT_MANAGED_BY_USER'
      );
    }

    await this.#checkUser(
      String(current.user?._id || current.user),
      id
    );

    return requireSeller(
      await sellerRepository.updateIsActiveById(id, true)
    );
  }

  #normalizePayload(payload) {
    const data = { ...payload };

    if (typeof data.displayName === 'string') {
      data.displayName = data.displayName.trim() || null;
    }
    if (data.bio !== undefined) data.bio = data.bio.trim();

    return data;
  }

  async #checkUser(id, excludeSellerId) {
    if (!mongoose.isObjectIdOrHexString(id)) {
      throw new AppError(
        'user debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    const user = await User.findOne({
      _id: id,
      deletedAt: null,
      isActive: { $ne: false },
      status: 'active'
    }).populate('roles', 'name isActive deletedAt');

    if (!user) {
      throw new AppError(
        'El usuario no existe o está inactivo',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    const hasSellerRole = Array.isArray(user.roles) && user.roles.some((role) => (
      role?.name === 'seller' && role.isActive !== false && !role.deletedAt
    ));

    if (!hasSellerRole) {
      throw new AppError(
        'El usuario debe tener el rol seller activo',
        400,
        'INVALID_ROLE'
      );
    }

    const hasActiveLocation = await Location.exists({
      user: id,
      deletedAt: null,
      isActive: { $ne: false }
    });
    if (!hasActiveLocation) {
      throw new AppError(
        'Todo vendedor debe tener al menos un punto de venta activo.',
        409,
        'SELLER_REQUIRES_LOCATION'
      );
    }

    // Seller.user es unique en MongoDB incluso para documentos en papelera.
    const duplicateFilter = { user: id };

    if (excludeSellerId) {
      duplicateFilter._id = { $ne: excludeSellerId };
    }

    if (await Seller.exists(duplicateFilter)) {
      throw this.#duplicateUserError();
    }
  }


  #validatePayload(payload, required) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      !Object.keys(payload).length
    ) {
      throw new AppError(
        'Debes enviar un objeto con datos',
        400,
        'VALIDATION_ERROR'
      );
    }

    const allowed = [
      'user',
      'initialLocation',
      'displayName',
      'bio',
      'trustScore',
      'trustLevel',
      'totalSales',
      'isVerified',
      'isActive'
    ];
    const unknown = Object.keys(payload).filter(
      (field) => !allowed.includes(field)
    );

    if (unknown.length) {
      throw new AppError(
        `Campos no permitidos: ${unknown.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }
    if (!required && payload.initialLocation !== undefined) {
      throw new AppError('El punto de venta inicial solo se indica al crear el perfil vendedor.', 400, 'VALIDATION_ERROR');
    }

    if (required && payload.user === undefined) {
      throw new AppError(
        'user es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.user !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.user)
    ) {
      throw new AppError(
        'user debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }
    if (required) {
      const location = payload.initialLocation;
      if (!location || typeof location !== 'object' || Array.isArray(location) || typeof location.city !== 'string' || !location.city.trim()) {
        throw new AppError('Debes proporcionar un punto de venta inicial para crear un vendedor.', 400, 'SELLER_REQUIRES_LOCATION');
      }
      if (location.street !== undefined && (typeof location.street !== 'string' || location.street.length > 200)) {
        throw new AppError('street no puede superar 200 caracteres.', 400, 'VALIDATION_ERROR');
      }
      if (location.postalCode !== undefined && (typeof location.postalCode !== 'string' || location.postalCode.length > 20)) {
        throw new AppError('postalCode no puede superar 20 caracteres.', 400, 'VALIDATION_ERROR');
      }
      if (location.country !== undefined && (typeof location.country !== 'string' || location.country.length > 100)) {
        throw new AppError('country no puede superar 100 caracteres.', 400, 'VALIDATION_ERROR');
      }
    }

    if (
      payload.displayName !== undefined &&
      payload.displayName !== null &&
      (typeof payload.displayName !== 'string' ||
        payload.displayName.length > 120)
    ) {
      throw new AppError(
        'displayName debe ser texto y no superar 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.bio !== undefined &&
      (typeof payload.bio !== 'string' || payload.bio.length > 2000)
    ) {
      throw new AppError(
        'bio debe ser texto y no superar 2000 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.trustScore !== undefined &&
      (typeof payload.trustScore !== 'number' ||
        !Number.isFinite(payload.trustScore) ||
        payload.trustScore < 0 ||
        payload.trustScore > 100)
    ) {
      throw new AppError(
        'trustScore debe ser un número entre 0 y 100',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.trustLevel !== undefined &&
      ![
        'nuevo',
        'verificado',
        'vendedor_confiable',
        'top_vendedor'
      ].includes(payload.trustLevel)
    ) {
      throw new AppError(
        'trustLevel no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.totalSales !== undefined &&
      (!Number.isInteger(payload.totalSales) || payload.totalSales < 0)
    ) {
      throw new AppError(
        'totalSales debe ser un entero mayor o igual que 0',
        400,
        'VALIDATION_ERROR'
      );
    }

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

  #duplicateUserError() {
    return new AppError(
      'Este usuario ya tiene un perfil de vendedor, incluso si está en la papelera.',
      409,
      'DUPLICATE_SELLER'
    );
  }

  #handleDuplicateError(error) {
    if (
      error?.code === 11000 &&
      (error.keyPattern?.user || error.keyValue?.user)
    ) {
      throw this.#duplicateUserError();
    }
  }
}

module.exports = new SellerService();
