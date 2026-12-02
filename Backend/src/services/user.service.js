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
    throw new AppError('ID de usuario inválido', 400, 'INVALID_ID');
  }
};

const requireUser = (user) => {
  if (!user) {
    throw new AppError('Usuario no encontrado', 404, 'NOT_FOUND');
  }
  return user;
};

const roleIdsOf = (roles = []) => roles.map((role) => String(role?._id || role));
const roleNamesOf = (roles = []) => roles.map((role) => role?.name).filter(Boolean);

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
      throw new AppError('email no es válido', 400, 'VALIDATION_ERROR');
    }
    return requireUser(await userRepository.getByEmail(email));
  }

  async create(payload) {
    this.#validatePayload(payload, true);

    const data = this.#normalizePayload(payload);
    const roleDocuments = await this.#checkRelations(data.roles, data.location);

    if (await userRepository.emailExists(data.email)) {
      throw this.#duplicateEmailError();
    }

    const passwordHash = await hashPassword(data.password);
    let user;
    let createdSeller = false;

    try {
      user = await User.create({
        email: data.email,
        passwordHash,
        roles: roleDocuments.map((role) => role._id),
        status: data.status || 'active',
        isActive: data.isActive ?? true
      });

      await profileRepository.create({
        user: user._id,
        name: data.name,
        phone: data.phone,
        location: data.location
      });

      if (roleNamesOf(roleDocuments).includes('seller')) {
        await Seller.create({
          user: user._id,
          displayName: data.name,
          bio: ''
        });
        createdSeller = true;
      }

      return requireUser(await userRepository.getById(user._id));
    } catch (error) {
      if (user?._id) {
        if (createdSeller) await Seller.deleteOne({ user: user._id });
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
    const currentRoleIds = roleIdsOf(current.roles);
    const nextRoleIds = data.roles || currentRoleIds;
    const nextLocationId = Object.prototype.hasOwnProperty.call(data, 'location')
      ? data.location
      : this.#relationId(current.profile?.location);
    const nextRoleDocuments = await this.#checkRelations(nextRoleIds, nextLocationId);

    const accountChanges = {};
    const profileChanges = {};

    for (const field of ['email', 'roles', 'status', 'isActive']) {
      if (data[field] !== undefined) accountChanges[field] = data[field];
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

    await this.#assertSellerConsistency(id, current, {
      roles: nextRoleDocuments,
      status: data.status || current.status,
      isActive: data.isActive ?? current.isActive ?? true
    });
    await this.#assertLastAdministratorIsPreserved(id, current, {
      roles: nextRoleDocuments,
      status: data.status || current.status,
      isActive: data.isActive ?? current.isActive ?? true
    });

    const isAddingSeller = (
      roleNamesOf(nextRoleDocuments).includes('seller') &&
      !roleNamesOf(current.roles).includes('seller')
    );
    let createdSeller = false;

    try {
      if (isAddingSeller) {
        const existingSeller = await Seller.findOne({ user: id });
        if (existingSeller?.deletedAt) {
          throw new AppError(
            'Este usuario tiene un perfil de vendedor en la papelera. Restáuralo antes de volver a activar el rol.',
            409,
            'SELLER_PROFILE_DELETED'
          );
        }
        if (!existingSeller) {
          await Seller.create({
            user: id,
            displayName: profileChanges.name || current.profile?.name || null,
            bio: ''
          });
          createdSeller = true;
        }
      }

      if (Object.keys(accountChanges).length) {
        await userRepository.updateById(id, accountChanges);
      }

      if (Object.keys(profileChanges).length) {
        const updatedProfile = await profileRepository.updateByUserId(id, profileChanges);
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
      if (createdSeller) {
        await Seller.deleteOne({ user: id });
        if (accountChanges.roles) {
          await userRepository.updateById(id, { roles: currentRoleIds });
        }
      }
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async enableSeller(userId, payload = {}) {
    validateId(userId);
    this.#validateSellerActivationPayload(payload);

    const current = requireUser(await userRepository.getById(userId));
    if (current.status !== 'active' || current.isActive === false) {
      throw new AppError('La cuenta no está activa', 403, 'ACCOUNT_DISABLED');
    }

    const currentRoleNames = roleNamesOf(current.roles);
    if (currentRoleNames.includes('admin') || !currentRoleNames.includes('buyer')) {
      throw new AppError(
        'Solo una cuenta compradora puede activar un perfil de vendedor.',
        403,
        'INVALID_ROLE_COMBINATION'
      );
    }

    const sellerRole = await Role.findOne({
      name: 'seller',
      deletedAt: null,
      isActive: true
    });

    if (!sellerRole) {
      throw new AppError(
        'La activación de vendedores no está disponible porque el rol seller no está configurado.',
        503,
        'SELLER_ROLE_UNAVAILABLE'
      );
    }

    const existingSeller = await Seller.findOne({ user: userId });
    if (existingSeller?.deletedAt) {
      throw new AppError(
        'Ya existe un perfil de vendedor eliminado. Contacta con administración para restaurarlo.',
        409,
        'SELLER_PROFILE_DELETED'
      );
    }

    const currentRoleIds = roleIdsOf(current.roles);
    const hasSellerRole = currentRoleIds.includes(String(sellerRole._id));
    const nextRoleIds = hasSellerRole
      ? currentRoleIds
      : [...currentRoleIds, String(sellerRole._id)];

    let seller = existingSeller;
    let createdSeller = false;

    try {
      if (!seller) {
        const sellerData = {
          user: userId,
          displayName: payload.displayName?.trim() || current.profile?.name || null,
          bio: payload.bio?.trim() || ''
        };

        for (const field of ['trustScore', 'trustLevel', 'totalSales', 'isVerified', 'isActive']) {
          if (payload[field] !== undefined) sellerData[field] = payload[field];
        }

        seller = await Seller.create(sellerData);
        createdSeller = true;
      } else {
        let sellerChanged = false;

        if (payload.displayName !== undefined) {
          seller.displayName = payload.displayName?.trim() || current.profile?.name || seller.displayName;
          sellerChanged = true;
        }
        if (payload.bio !== undefined) {
          seller.bio = payload.bio.trim();
          sellerChanged = true;
        }
        for (const field of ['trustScore', 'trustLevel', 'totalSales', 'isVerified', 'isActive']) {
          if (payload[field] !== undefined) {
            seller[field] = payload[field];
            sellerChanged = true;
          }
        }

        if (sellerChanged) await seller.save();
      }

      if (!hasSellerRole) {
        const updatedUser = await userRepository.updateById(userId, {
          roles: nextRoleIds
        });
        requireUser(updatedUser);
      }

      const updatedUser = requireUser(await userRepository.getById(userId));
      const roles = roleNamesOf(updatedUser.roles);
      const permissions = [...new Set(updatedUser.roles.flatMap((role) => role.permissions || []))];
      return {
        seller,
        roles,
        role: roles.includes('admin') ? 'admin' : (roles.includes('buyer') ? 'buyer' : roles[0]),
        permissions
      };
    } catch (error) {
      if (createdSeller) await Seller.deleteOne({ _id: seller._id });
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    const current = requireUser(await userRepository.getById(id));
    await this.#assertNoSellerReference(id);
    await this.#assertLastAdministratorIsPreserved(id, current, {
      roles: [],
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
    const deletedUser = requireUser(await userRepository.getDeletedById(id));
    const profile = await profileRepository.getDeletedByUserId(id);

    await this.#checkRelations(
      roleIdsOf(deletedUser.roles),
      this.#relationId(profile?.location)
    );

    const user = await userRepository.restoreDeleteById(id);
    requireUser(user);

    if (profile) {
      await profileRepository.restoreByUserId(id, deletedUser.deletedAt);
    }

    await imageRepository.restoreByEntity('User', id, deletedUser.deletedAt);
    return requireUser(await userRepository.getById(id));
  }

  async updateIsActive(id, isActive) {
    validateId(id);
    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }

    const current = requireUser(await userRepository.getById(id));
    if (!isActive) {
      await this.#assertSellerConsistency(id, current, { isActive: false });
      await this.#assertLastAdministratorIsPreserved(id, current, { isActive: false });
    } else {
      await this.#checkRelations(
        roleIdsOf(current.roles),
        this.#relationId(current.profile?.location)
      );
    }

    return requireUser(await userRepository.updateIsActiveById(id, isActive));
  }

  #normalizePayload(payload) {
    const data = { ...payload };
    if (data.name !== undefined) data.name = data.name.trim();
    if (data.email !== undefined) data.email = data.email.trim().toLowerCase();
    if (data.phone !== undefined) data.phone = data.phone?.trim() || null;
    if (data.roles !== undefined) {
      data.roles = [...new Set(data.roles.map((id) => String(id)))];
    }
    return data;
  }

  async #checkRelations(roleIds, locationId) {
    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      throw new AppError('roles debe contener al menos un rol', 400, 'VALIDATION_ERROR');
    }

    if (roleIds.some((id) => !mongoose.isObjectIdOrHexString(id))) {
      throw new AppError('Todos los elementos de roles deben ser MongoId válidos', 400, 'INVALID_ID');
    }

    const uniqueIds = [...new Set(roleIds.map(String))];
    if (uniqueIds.length !== roleIds.length) {
      throw new AppError('No puedes asignar el mismo rol más de una vez', 400, 'DUPLICATE_ROLE');
    }

    const roles = await Role.find({
      _id: { $in: uniqueIds },
      deletedAt: null,
      isActive: true
    });

    if (roles.length !== uniqueIds.length) {
      throw new AppError('Uno o varios roles no existen o están inactivos', 404, 'RELATED_ENTITY_NOT_FOUND');
    }

    const names = roleNamesOf(roles);
    if (names.includes('admin') && names.length > 1) {
      throw new AppError('El rol admin debe asignarse de forma exclusiva', 400, 'INVALID_ROLE_COMBINATION');
    }
    if (!names.includes('admin') && !names.includes('buyer')) {
      throw new AppError('Toda cuenta no administrativa debe conservar el rol buyer', 400, 'BUYER_ROLE_REQUIRED');
    }

    if (locationId !== undefined && locationId !== null) {
      if (!mongoose.isObjectIdOrHexString(locationId)) {
        throw new AppError('location debe ser un MongoId válido o null', 400, 'INVALID_ID');
      }

      const location = await Location.findOne({
        _id: locationId,
        deletedAt: null,
        isActive: true
      });

      if (!location) {
        throw new AppError('La ubicación no existe o está inactiva', 404, 'RELATED_ENTITY_NOT_FOUND');
      }
    }

    return roles;
  }

  async #assertNoSellerReference(userId) {
    const hasSeller = await Seller.exists({ user: userId, deletedAt: null });
    if (hasSeller) {
      throw new AppError(
        'No se puede eliminar o desactivar el usuario porque tiene un perfil de vendedor asociado.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  async #assertLastAdministratorIsPreserved(userId, current, changes = {}) {
    const currentRoles = current?.roles || [];
    const currentAdminRole = currentRoles.find((role) => role?.name === 'admin');
    if (!currentAdminRole) return;

    const nextRoles = changes.roles || currentRoles;
    const remainsAdmin = roleNamesOf(nextRoles).includes('admin') &&
      (changes.status || current.status) === 'active' &&
      (changes.isActive ?? current.isActive) !== false;

    if (remainsAdmin) return;

    const activeAdminCount = await User.countDocuments({
      roles: currentAdminRole._id,
      status: 'active',
      isActive: true,
      deletedAt: null
    });

    if (activeAdminCount <= 1) {
      throw new AppError(
        'No puedes eliminar, desactivar o quitar el rol del último administrador activo.',
        409,
        'LAST_ADMIN_REQUIRED'
      );
    }
  }

  async #assertSellerConsistency(userId, current, changes = {}) {
    const seller = await Seller.findOne({ user: userId });
    if (!seller) return;

    const nextRoles = changes.roles || current.roles || [];
    const keepsSellerRole = roleNamesOf(nextRoles).includes('seller');
    const nextStatus = changes.status || current.status;
    const nextIsActive = changes.isActive ?? current.isActive ?? true;

    if (!keepsSellerRole || (!seller.deletedAt && (nextStatus !== 'active' || !nextIsActive))) {
      throw new AppError(
        'No se puede quitar el rol seller o desactivar este usuario mientras conserve un perfil de vendedor.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  #relationId(value) {
    if (!value) return null;
    return String(value._id || value);
  }

  #validateSellerActivationPayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new AppError('Los datos del perfil de vendedor no son válidos', 400, 'VALIDATION_ERROR');
    }

    const allowed = [
      'displayName',
      'bio',
      'trustScore',
      'trustLevel',
      'totalSales',
      'isVerified',
      'isActive'
    ];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) {
      throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    }

    if (payload.displayName !== undefined && payload.displayName !== null && (typeof payload.displayName !== 'string' || payload.displayName.trim().length > 120)) {
      throw new AppError('displayName debe ser texto y no superar 120 caracteres', 400, 'VALIDATION_ERROR');
    }
    if (payload.bio !== undefined && (typeof payload.bio !== 'string' || payload.bio.length > 2000)) {
      throw new AppError('bio debe ser texto y no superar 2000 caracteres', 400, 'VALIDATION_ERROR');
    }
    if (payload.trustScore !== undefined && (typeof payload.trustScore !== 'number' || !Number.isFinite(payload.trustScore) || payload.trustScore < 0 || payload.trustScore > 100)) {
      throw new AppError('trustScore debe ser un número entre 0 y 100', 400, 'VALIDATION_ERROR');
    }
    if (payload.trustLevel !== undefined && !['nuevo', 'verificado', 'vendedor_confiable', 'top_vendedor'].includes(payload.trustLevel)) {
      throw new AppError('trustLevel no es válido', 400, 'VALIDATION_ERROR');
    }
    if (payload.totalSales !== undefined && (!Number.isInteger(payload.totalSales) || payload.totalSales < 0)) {
      throw new AppError('totalSales debe ser un entero no negativo', 400, 'VALIDATION_ERROR');
    }
    if (payload.isVerified !== undefined && typeof payload.isVerified !== 'boolean') {
      throw new AppError('isVerified debe ser booleano', 400, 'VALIDATION_ERROR');
    }
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Object.keys(payload).length) {
      throw new AppError('Debes enviar un objeto con datos', 400, 'VALIDATION_ERROR');
    }

    const allowed = ['name', 'email', 'password', 'phone', 'roles', 'location', 'status', 'isActive'];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) {
      throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    }

    if (required) {
      for (const field of ['name', 'email', 'password']) {
        if (typeof payload[field] !== 'string' || !payload[field].trim()) {
          throw new AppError(`${field} es obligatorio`, 400, 'VALIDATION_ERROR');
        }
      }
      if (!Array.isArray(payload.roles) || payload.roles.length === 0) {
        throw new AppError('roles debe contener al menos un rol', 400, 'VALIDATION_ERROR');
      }
    }

    if (payload.name !== undefined && (typeof payload.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 120)) {
      throw new AppError('name debe tener entre 2 y 120 caracteres', 400, 'VALIDATION_ERROR');
    }
    if (payload.email !== undefined && (typeof payload.email !== 'string' || payload.email.trim().length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim()))) {
      throw new AppError('email no es válido', 400, 'VALIDATION_ERROR');
    }
    if (payload.password !== undefined) validatePassword(payload.password);
    if (payload.phone !== undefined && payload.phone !== null && (typeof payload.phone !== 'string' || payload.phone.length > 40)) {
      throw new AppError('phone debe ser texto y no superar 40 caracteres', 400, 'VALIDATION_ERROR');
    }
    if (payload.location !== undefined && payload.location !== null && !mongoose.isObjectIdOrHexString(payload.location)) {
      throw new AppError('location debe ser un MongoId válido o null', 400, 'INVALID_ID');
    }
    if (payload.roles !== undefined && (!Array.isArray(payload.roles) || payload.roles.length === 0 || payload.roles.some((id) => !mongoose.isObjectIdOrHexString(id)))) {
      throw new AppError('roles debe ser un array no vacío de MongoId válidos', 400, 'INVALID_ID');
    }
    if (payload.status !== undefined && !['active', 'inactive', 'suspended'].includes(payload.status)) {
      throw new AppError('status no es válido', 400, 'VALIDATION_ERROR');
    }
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }
  }

  #duplicateEmailError() {
    return new AppError('Ya existe un usuario con ese email.', 409, 'DUPLICATE_EMAIL');
  }

  #handleDuplicateError(error) {
    if (error?.code === 11000 && error.keyPattern?.email) {
      throw this.#duplicateEmailError();
    }
    if (error?.code === 11000 && error.keyPattern?.user) {
      throw new AppError('El usuario ya tiene un perfil de vendedor.', 409, 'DUPLICATE_SELLER');
    }
  }
}

module.exports = new UserService();
