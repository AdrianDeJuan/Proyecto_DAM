const mongoose = require('mongoose');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const Seller = require('../models/seller.model');
const userRepository = require('../repositories/user.repository');
const profileRepository = require('../repositories/profile.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');
const { hashPassword, validatePassword } = require('../utils/password.util');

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

    const data = this.#normalizePayload(payload);
    await this.#checkRelations(data.role, data.location);

    if (await userRepository.emailExists(data.email)) {
      throw this.#duplicateEmailError();
    }

    const passwordHash = await hashPassword(data.password);
    const accountData = {
      email: data.email,
      passwordHash,
      role: data.role,
      status: data.status || 'active',
      isActive: data.isActive ?? true
    };

    let user;

    try {
      user = await User.create(accountData);

      await profileRepository.create({
        user: user._id,
        name: data.name,
        phone: data.phone,
        location: data.location
      });

      return requireUser(await userRepository.getById(user._id));
    } catch (error) {
      if (user?._id) {
        await userRepository.deleteById(user._id);
        await profileRepository.deleteByUserId(user._id);
      }

      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireUser(await userRepository.getById(id));
    const data = this.#normalizePayload(payload);

    const nextRoleId = data.role || this.#relationId(current.role);
    const nextLocationId = Object.prototype.hasOwnProperty.call(data, 'location')
      ? data.location
      : this.#relationId(current.profile?.location);

    await this.#checkRelations(nextRoleId, nextLocationId);

    const accountChanges = {};
    const profileChanges = {};

    for (const field of ['email', 'role', 'status', 'isActive']) {
      if (data[field] !== undefined) {
        accountChanges[field] = data[field];
      }
    }

    for (const field of ['name', 'phone', 'location']) {
      if (Object.prototype.hasOwnProperty.call(data, field)) {
        profileChanges[field] = data[field];
      }
    }

    if (data.email !== undefined && await userRepository.emailExists(data.email, id)) {
      throw this.#duplicateEmailError();
    }

    if (data.password !== undefined) {
      accountChanges.passwordHash = await hashPassword(data.password);
    }

    await this.#assertSellerConsistency(id, current, accountChanges);
    await this.#assertLastAdministratorIsPreserved(id, current, accountChanges);

    try {
      if (Object.keys(accountChanges).length) {
        await userRepository.updateById(id, accountChanges);
      }

      if (Object.keys(profileChanges).length) {
        const updatedProfile = await profileRepository.updateByUserId(
          id,
          profileChanges
        );

        if (!updatedProfile) {
          throw new AppError(
            'No se ha encontrado el perfil que se intenta actualizar',
            404,
            'PROFILE_NOT_FOUND'
          );
        }
      }

      return requireUser(await userRepository.getById(id));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    requireUser(await userRepository.getById(id));
    await this.#assertNoSellerReference(id);
    await this.#assertLastAdministratorIsPreserved(id, await userRepository.getById(id), {
      isActive: false,
      status: 'inactive'
    });

    const deletedAt = new Date();
    const user = await userRepository.softDeleteById(id, deletedAt);

    requireUser(user);
    await profileRepository.softDeleteByUserId(id, deletedAt);
    await imageRepository.softDeleteByEntity('User', id, deletedAt);

    return user;
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedUser = requireUser(
      await userRepository.getDeletedById(id)
    );
    const profile = await profileRepository.getDeletedByUserId(id);

    await this.#checkRelations(
      this.#relationId(deletedUser.role),
      this.#relationId(profile?.location)
    );

    const user = await userRepository.restoreDeleteById(id);

    requireUser(user);

    if (profile) {
      await profileRepository.restoreByUserId(id, deletedUser.deletedAt);
    }

    await imageRepository.restoreByEntity(
      'User',
      id,
      deletedUser.deletedAt
    );

    return requireUser(await userRepository.getById(id));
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
      await this.#assertLastAdministratorIsPreserved(id, current, {
        isActive: false
      });
    } else {
      await this.#checkRelations(
        this.#relationId(current.role),
        this.#relationId(current.profile?.location)
      );
      await this.#assertSellerConsistency(id, current, { isActive: true });
    }

    return requireUser(await userRepository.updateIsActiveById(id, isActive));
  }

  #normalizePayload(payload) {
    const data = { ...payload };

    if (data.name !== undefined) data.name = data.name.trim();
    if (data.email !== undefined) data.email = data.email.trim().toLowerCase();
    if (data.phone !== undefined) data.phone = data.phone?.trim() || null;

    return data;
  }

  async #checkRelations(roleId, locationId) {
    if (!mongoose.isObjectIdOrHexString(roleId)) {
      throw new AppError(
        'role debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    const role = await Role.findOne({
      _id: roleId,
      deletedAt: null,
      isActive: true
    });

    if (!role) {
      throw new AppError(
        'El rol no existe o está inactivo',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    if (locationId !== undefined && locationId !== null) {
      if (!mongoose.isObjectIdOrHexString(locationId)) {
        throw new AppError(
          'location debe ser un MongoId válido o null',
          400,
          'INVALID_ID'
        );
      }

      const location = await Location.findOne({
        _id: locationId,
        deletedAt: null,
        isActive: true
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

  async #assertLastAdministratorIsPreserved(userId, current, changes) {
    if (current?.role?.name !== 'admin') return;

    const nextRoleId = changes.role || this.#relationId(current.role);
    const nextRole = await Role.findById(nextRoleId).select('name');
    const remainsActiveAdmin = (
      nextRole?.name === 'admin' &&
      (changes.status || current.status) === 'active' &&
      (changes.isActive ?? current.isActive) !== false
    );

    if (remainsActiveAdmin) return;

    const activeAdminCount = await User.countDocuments({
      role: current.role._id || current.role,
      status: 'active',
      isActive: true,
      deletedAt: null
    });

    if (activeAdminCount <= 1) {
      throw new AppError(
        'No puedes eliminar, desactivar o cambiar el rol del último administrador activo.',
        409,
        'LAST_ADMIN_REQUIRED'
      );
    }
  }

  async #assertSellerConsistency(userId, current, changes) {
    const hasSeller = await Seller.exists({ user: userId });

    if (!hasSeller) return;

    const currentRoleId = this.#relationId(current.role);
    const nextRoleId = changes.role || currentRoleId;
    const nextRole = await Role.findById(nextRoleId);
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
      'password',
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

    if (required) {
      for (const field of ['name', 'email', 'password', 'role']) {
        if (
          typeof payload[field] !== 'string' ||
          !payload[field].trim()
        ) {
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

    if (payload.password !== undefined) {
      validatePassword(payload.password);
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
    if (error?.code === 11000) {
      throw this.#duplicateEmailError();
    }
  }
}

module.exports = new UserService();
