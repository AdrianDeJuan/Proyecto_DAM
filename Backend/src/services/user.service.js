const mongoose = require('mongoose');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const Seller = require('../models/seller.model');
const userRepository = require('../repositories/user.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de usuario inválido',
      400,
      'INVALID_ID'
    );
  }
};

const requireUser = (user) => {
  if (!user) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  return user;
};

class UserService {
  getAll() {
    return userRepository.getAll();
  }

  getDeleted() {
    return userRepository.getDeleted();
  }

  async getById(id) {
    validateId(id);
    return requireUser(await userRepository.getById(id));
  }

  async getByEmail(email) {
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      throw new AppError(
        'email no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    return requireUser(await userRepository.getByEmail(email));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#checkRelations(payload);

    const data = {
      ...payload,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null
    };

    if (await userRepository.emailExists(data.email)) {
      throw this.#duplicateEmailError();
    }

    try {
      return await userRepository.create(data);
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireUser(await userRepository.getById(id));
    await this.#checkRelations({
      role: payload.role !== undefined
        ? payload.role
        : this.#relationId(current.role),
      location: Object.prototype.hasOwnProperty.call(payload, 'location')
        ? payload.location
        : this.#relationId(current.location)
    });

    const data = { ...payload };

    if (data.name !== undefined) data.name = data.name.trim();
    if (data.email !== undefined) {
      data.email = data.email.trim().toLowerCase();

      if (await userRepository.emailExists(data.email, id)) {
        throw this.#duplicateEmailError();
      }
    }
    if (data.phone !== undefined) data.phone = data.phone?.trim() || null;

    await this.#assertSellerConsistency(id, current, data);

    try {
      return requireUser(await userRepository.updateById(id, data));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    requireUser(await userRepository.getById(id));
    await this.#assertNoSellerReference(id);

    const deletedAt = new Date();
    const user = await userRepository.softDeleteById(id, deletedAt);

    requireUser(user);
    await imageRepository.softDeleteByEntity('User', id, deletedAt);

    return user;
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedUser = requireUser(
      await userRepository.getDeletedById(id)
    );
    await this.#checkRelations({
      role: this.#relationId(deletedUser.role),
      location: this.#relationId(deletedUser.location)
    });

    const user = await userRepository.restoreDeleteById(id);

    requireUser(user);
    await imageRepository.restoreByEntity(
      'User',
      id,
      deletedUser.deletedAt
    );

    return user;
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

    const current = requireUser(await userRepository.getById(id));

    if (!isActive) {
      await this.#assertSellerConsistency(id, current, { isActive: false });
    } else {
      await this.#checkRelations({
        role: this.#relationId(current.role),
        location: this.#relationId(current.location)
      });
      await this.#assertSellerConsistency(id, current, { isActive: true });
    }

    return requireUser(
      await userRepository.updateIsActiveById(id, isActive)
    );
  }

  async #checkRelations(payload) {
    if (payload.role !== undefined) {
      if (!mongoose.isObjectIdOrHexString(payload.role)) {
        throw new AppError(
          'role debe ser un MongoId válido',
          400,
          'INVALID_ID'
        );
      }

      const role = await Role.findOne({
        _id: payload.role,
        deletedAt: null,
        isActive: { $ne: false }
      });

      if (!role) {
        throw new AppError(
          'El rol no existe o está inactivo',
          404,
          'RELATED_ENTITY_NOT_FOUND'
        );
      }
    }

    if (payload.location !== undefined && payload.location !== null) {
      if (!mongoose.isObjectIdOrHexString(payload.location)) {
        throw new AppError(
          'location debe ser un MongoId válido',
          400,
          'INVALID_ID'
        );
      }

      const location = await Location.findOne({
        _id: payload.location,
        deletedAt: null,
        isActive: { $ne: false }
      });

      if (!location) {
        throw new AppError(
          'La ubicación no existe o está inactiva',
          404,
          'RELATED_ENTITY_NOT_FOUND'
        );
      }
    }
  }

  async #assertNoSellerReference(userId) {
    const hasSeller = await Seller.exists({
      user: userId,
      deletedAt: null
    });

    if (hasSeller) {
      throw new AppError(
        'No se puede eliminar o desactivar el usuario porque tiene un perfil de vendedor asociado.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  async #assertSellerConsistency(userId, current, changes) {
    const hasSeller = await Seller.exists({
      user: userId
    });

    if (!hasSeller) return;

    const currentRoleId = this.#relationId(current.role);
    const nextRoleId = changes.role || currentRoleId;
    const nextRole = await Role.findById(nextRoleId).select('name');
    const nextStatus = changes.status || current.status;
    const nextIsActive = changes.isActive ?? current.isActive ?? true;

    if (
      !nextRole ||
      nextRole.name !== 'seller' ||
      nextRole.isActive === false ||
      nextRole.deletedAt ||
      nextStatus !== 'active' ||
      !nextIsActive
    ) {
      throw new AppError(
        'No se puede cambiar el rol o desactivar este usuario porque tiene un perfil de vendedor asociado.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  #relationId(value) {
    if (!value) return null;
    return String(value._id || value);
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
      'name',
      'email',
      'phone',
      'role',
      'location',
      'status',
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

    if (required && payload.role === undefined) {
      throw new AppError(
        'role es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (required) {
      for (const field of ['name', 'email']) {
        if (typeof payload[field] !== 'string' || !payload[field].trim()) {
          throw new AppError(
            `${field} es obligatorio`,
            400,
            'VALIDATION_ERROR'
          );
        }
      }
    }

    if (
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
        payload.name.trim().length < 2 ||
        payload.name.trim().length > 120)
    ) {
      throw new AppError(
        'name debe tener entre 2 y 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.email !== undefined &&
      (typeof payload.email !== 'string' ||
        payload.email.trim().length > 200 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim()))
    ) {
      throw new AppError(
        'email no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.phone !== undefined &&
      payload.phone !== null &&
      (typeof payload.phone !== 'string' || payload.phone.length > 40)
    ) {
      throw new AppError(
        'phone debe ser texto y no superar 40 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.location !== undefined &&
      payload.location !== null &&
      !mongoose.isObjectIdOrHexString(payload.location)
    ) {
      throw new AppError(
        'location debe ser un MongoId válido o null',
        400,
        'INVALID_ID'
      );
    }

    if (
      payload.role !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.role)
    ) {
      throw new AppError(
        'role debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    if (
      payload.status !== undefined &&
      !['active', 'inactive', 'suspended'].includes(payload.status)
    ) {
      throw new AppError(
        'status no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.isActive !== undefined &&
      typeof payload.isActive !== 'boolean'
    ) {
      throw new AppError(
        'isActive debe ser booleano',
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  #duplicateEmailError() {
    return new AppError(
      'Ya existe un usuario con ese email.',
      409,
      'DUPLICATE_EMAIL'
    );
  }

  #handleDuplicateError(error) {
    if (
      error?.code === 11000 &&
      (error.keyPattern?.email || error.keyValue?.email)
    ) {
      throw this.#duplicateEmailError();
    }
  }
}

module.exports = new UserService();
