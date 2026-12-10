const mongoose = require('mongoose');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const Seller = require('../models/seller.model');
const { Product } = require('../models/product.model');
const userRepository = require('../repositories/user.repository');
const profileRepository = require('../repositories/profile.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');
const { hashPassword, validatePassword } = require('../utils/password.util');
const locationService = require('./location.service');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError('ID de usuario inválido', 400, 'INVALID_ID');
  }
};

const requireUser = (user) => {
  if (!user) throw new AppError('Usuario no encontrado', 404, 'NOT_FOUND');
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
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new AppError('email no es válido', 400, 'VALIDATION_ERROR');
    }
    return requireUser(await userRepository.getByEmail(email));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const data = this.#normalizePayload(payload);
    const roleDocuments = await this.#checkRoles(data.roles);
    const isSeller = roleNamesOf(roleDocuments).includes('seller');

    if (isSeller) {
      if (!data.locations?.length) {
        throw new AppError(
          'Todo usuario con rol seller debe tener al menos un punto de venta.',
          400,
          'SELLER_REQUIRES_LOCATION'
        );
      }
      if (data.status && data.status !== 'active' || data.isActive === false) {
        throw new AppError('Un vendedor debe registrarse con una cuenta activa.', 400, 'SELLER_ACCOUNT_MUST_BE_ACTIVE');
      }
    } else if (data.locations?.length) {
      throw new AppError('Los usuarios compradores no pueden tener puntos de venta.', 400, 'BUYER_CANNOT_OWN_LOCATIONS');
    }

    if (await userRepository.emailExists(data.email)) throw this.#duplicateEmailError();

    const passwordHash = await hashPassword(data.password);
    let user;
    let createdSeller = false;
    const createdLocationIds = [];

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
        phone: data.phone
      });

      if (isSeller) {
        await Seller.create({ user: user._id, displayName: data.name, bio: '' });
        createdSeller = true;

        for (const locationData of data.locations) {
          const location = await locationService.create({
            user: String(user._id),
            ...locationData,
            isActive: true
          });
          createdLocationIds.push(location._id);
        }
      }

      return requireUser(await userRepository.getById(user._id));
    } catch (error) {
      if (createdLocationIds.length) {
        await Location.deleteMany({ _id: { $in: createdLocationIds } });
      }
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
    const nextRoleDocuments = await this.#checkRoles(nextRoleIds);

    const currentRoleNames = roleNamesOf(current.roles);
    const nextRoleNames = roleNamesOf(nextRoleDocuments);
    if (!currentRoleNames.includes('seller') && nextRoleNames.includes('seller')) {
      throw new AppError(
        'No se puede convertir una cuenta compradora en vendedora desde la gestión de usuarios. El perfil vendedor se crea durante el registro o mediante la gestión administrativa de vendedores.',
        409,
        'SELLER_REGISTRATION_ONLY'
      );
    }

    const accountChanges = {};
    const profileChanges = {};
    for (const field of ['email', 'roles', 'status', 'isActive']) {
      if (data[field] !== undefined) accountChanges[field] = data[field];
    }
    for (const field of ['name', 'phone']) {
      if (Object.prototype.hasOwnProperty.call(data, field)) profileChanges[field] = data[field];
    }

    if (data.email !== undefined && await userRepository.emailExists(data.email, id)) {
      throw this.#duplicateEmailError();
    }
    if (data.password !== undefined) accountChanges.passwordHash = await hashPassword(data.password);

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

    if (Object.keys(accountChanges).length) await userRepository.updateById(id, accountChanges);
    if (Object.keys(profileChanges).length) {
      const updatedProfile = await profileRepository.updateByUserId(id, profileChanges);
      if (!updatedProfile) {
        throw new AppError('No se ha encontrado el perfil que se intenta actualizar', 404, 'PROFILE_NOT_FOUND');
      }
    }

    return requireUser(await userRepository.getById(id));
  }

  // Este método se utiliza desde la gestión administrativa de vendedores.
  // No existe un endpoint de auto-conversión para el comprador.
  async enableSeller(userId, payload = {}) {
    validateId(userId);
    this.#validateSellerActivationPayload(payload);

    const current = requireUser(await userRepository.getById(userId));
    if (current.status !== 'active' || current.isActive === false) {
      throw new AppError('La cuenta no está activa', 403, 'ACCOUNT_DISABLED');
    }

    const currentRoleNames = roleNamesOf(current.roles);
    if (currentRoleNames.includes('admin') || !currentRoleNames.includes('buyer')) {
      throw new AppError('Solo una cuenta compradora puede recibir un perfil vendedor.', 403, 'INVALID_ROLE_COMBINATION');
    }

    const sellerRole = await Role.findOne({ name: 'seller', deletedAt: null, isActive: true });
    if (!sellerRole) {
      throw new AppError('El rol seller no está configurado.', 503, 'SELLER_ROLE_UNAVAILABLE');
    }

    if (await Seller.exists({ user: userId })) throw new AppError('Este usuario ya tiene o ha tenido un perfil vendedor.', 409, 'DUPLICATE_SELLER');

    const locationData = payload.initialLocation;
    const currentRoleIds = roleIdsOf(current.roles);
    const nextRoleIds = [...currentRoleIds, String(sellerRole._id)];
    let seller;
    let createdLocation;

    try {
      seller = await Seller.create({
        user: userId,
        displayName: payload.displayName?.trim() || current.profile?.name || null,
        bio: payload.bio?.trim() || '',
        trustScore: payload.trustScore,
        trustLevel: payload.trustLevel,
        totalSales: payload.totalSales,
        isVerified: payload.isVerified,
        isActive: true
      });

      await userRepository.updateById(userId, { roles: nextRoleIds });
      createdLocation = await locationService.create({
        user: String(userId),
        ...locationData,
        isActive: true
      });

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
      if (createdLocation?._id) await Location.deleteOne({ _id: createdLocation._id });
      await userRepository.updateById(userId, { roles: currentRoleIds });
      if (seller?._id) await Seller.deleteOne({ _id: seller._id });
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    const current = requireUser(await userRepository.getById(id));
    await this.#assertLastAdministratorIsPreserved(id, current, {
      roles: [], isActive: false, status: 'inactive'
    });

    const sellerRecord = await Seller.findOne({ user: id });
    const userHasSellerRole = roleNamesOf(current.roles).includes('seller');
    if (userHasSellerRole && (!sellerRecord || sellerRecord.deletedAt)) {
      throw new AppError('La cuenta tiene el rol seller, pero su perfil vendedor no está activo. Revisa esa relación antes de eliminar la cuenta.', 409, 'INVALID_SELLER_RELATION');
    }
    const seller = sellerRecord;
    if (seller) {
      const hasProducts = await Product.exists({ seller: seller._id });
      if (hasProducts) {
        throw new AppError(
          'No se puede eliminar la cuenta porque su perfil vendedor tiene productos asociados. Resuelve primero esas referencias.',
          409,
          'REFERENCE_CONFLICT'
        );
      }
    }

    const locations = await Location.find({ user: id, deletedAt: null }).select('_id').lean();
    const deletedAt = new Date();

    // Soft delete secuencial con una misma marca temporal para poder restaurar
    // exclusivamente los documentos afectados por esta cascada.
    const deletedUser = await userRepository.softDeleteById(id, deletedAt);
    requireUser(deletedUser);

    await profileRepository.softDeleteByUserId(id, deletedAt);
    if (seller) {
      await Seller.updateOne({ _id: seller._id, deletedAt: null }, { $set: { deletedAt } });
      await imageRepository.softDeleteByEntity('Seller', seller._id, deletedAt);
    }
    if (locations.length) {
      await Location.updateMany(
        { _id: { $in: locations.map((location) => location._id) }, deletedAt: null },
        { $set: { deletedAt } }
      );
      for (const location of locations) {
        await imageRepository.softDeleteByEntity('Location', location._id, deletedAt);
      }
    }
    await imageRepository.softDeleteByEntity('User', id, deletedAt);
    return requireUser(await userRepository.getDeletedById(id));
  }

  async restoreDelete(id) {
    validateId(id);
    const deletedUser = requireUser(await userRepository.getDeletedById(id));
    const deletedAt = deletedUser.deletedAt;
    const profile = await profileRepository.getDeletedByUserId(id);
    const seller = await Seller.findOne({ user: id, deletedAt }).lean();
    const locations = await Location.find({ user: id, deletedAt }).lean();
    const hasSellerRole = roleNamesOf(await this.#checkRoles(roleIdsOf(deletedUser.roles))).includes('seller');

    if (hasSellerRole && (!seller || !locations.some((location) => location.isActive !== false))) {
      throw new AppError(
        'No se puede restaurar el vendedor porque no tiene un punto de venta activo asociado a esta eliminación.',
        409,
        'SELLER_REQUIRES_LOCATION'
      );
    }

    await userRepository.restoreDeleteById(id);
    if (profile) await profileRepository.restoreByUserId(id, deletedAt);
    if (seller) {
      await Seller.updateOne({ _id: seller._id, deletedAt }, { $set: { deletedAt: null } });
      await imageRepository.restoreByEntity('Seller', seller._id, deletedAt);
    }
    if (locations.length) {
      await Location.updateMany({ user: id, deletedAt }, { $set: { deletedAt: null } });
      for (const location of locations) {
        await imageRepository.restoreByEntity('Location', location._id, deletedAt);
      }
    }
    await imageRepository.restoreByEntity('User', id, deletedAt);
    return requireUser(await userRepository.getById(id));
  }

  async updateIsActive(id, isActive) {
    validateId(id);
    if (typeof isActive !== 'boolean') throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');

    const current = requireUser(await userRepository.getById(id));
    if (!isActive) {
      await this.#assertSellerConsistency(id, current, { isActive: false });
      await this.#assertLastAdministratorIsPreserved(id, current, { isActive: false });
    } else {
      await this.#checkRoles(roleIdsOf(current.roles));
      await this.#assertSellerConsistency(id, current, { isActive: true });
    }
    return requireUser(await userRepository.updateIsActiveById(id, isActive));
  }

  #normalizePayload(payload) {
    const data = { ...payload };
    if (data.name !== undefined) data.name = data.name.trim();
    if (data.email !== undefined) data.email = data.email.trim().toLowerCase();
    if (data.phone !== undefined) data.phone = data.phone?.trim() || null;
    if (data.roles !== undefined) data.roles = [...new Set(data.roles.map(String))];
    if (Array.isArray(data.locations)) {
      data.locations = data.locations.map((location) => ({
        city: location.city.trim(),
        street: location.street?.trim() || '',
        postalCode: location.postalCode?.trim() || '',
        country: location.country?.trim() || 'España'
      }));
    }
    return data;
  }

  async #checkRoles(roleIds) {
    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      throw new AppError('roles debe contener al menos un rol', 400, 'VALIDATION_ERROR');
    }
    if (roleIds.some((id) => !mongoose.isObjectIdOrHexString(id))) {
      throw new AppError('Todos los elementos de roles deben ser MongoId válidos', 400, 'INVALID_ID');
    }

    const uniqueIds = [...new Set(roleIds.map(String))];
    if (uniqueIds.length !== roleIds.length) throw new AppError('No puedes asignar el mismo rol más de una vez', 400, 'DUPLICATE_ROLE');

    const roles = await Role.find({ _id: { $in: uniqueIds }, deletedAt: null, isActive: true });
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
    return roles;
  }

  async #assertLastAdministratorIsPreserved(userId, current, changes = {}) {
    const currentAdminRole = (current?.roles || []).find((role) => role?.name === 'admin');
    if (!currentAdminRole) return;

    const nextRoles = changes.roles || current.roles || [];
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
      throw new AppError('No puedes eliminar, desactivar o quitar el rol del último administrador activo.', 409, 'LAST_ADMIN_REQUIRED');
    }
  }

  async #assertSellerConsistency(userId, current, changes = {}) {
    const seller = await Seller.findOne({ user: userId });
    const currentHasSellerRole = roleNamesOf(current?.roles || []).includes('seller');
    if (!seller && !currentHasSellerRole) return;

    const nextRoles = changes.roles || current.roles || [];
    const keepsSellerRole = roleNamesOf(nextRoles).includes('seller');
    if (!seller || seller.deletedAt || seller.isActive === false || !keepsSellerRole) {
      throw new AppError(
        'No se puede quitar el rol seller ni eliminar la relación con su perfil vendedor.',
        409,
        'REFERENCE_CONFLICT'
      );
    }

    const activeLocationCount = await Location.countDocuments({
      user: userId,
      deletedAt: null,
      isActive: { $ne: false }
    });
    if (activeLocationCount < 1) {
      throw new AppError('Todo vendedor debe conservar al menos un punto de venta activo.', 409, 'SELLER_REQUIRES_LOCATION');
    }
  }

  #validateSellerActivationPayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new AppError('Los datos del perfil de vendedor no son válidos', 400, 'VALIDATION_ERROR');
    }
    const allowed = ['initialLocation', 'displayName', 'bio', 'trustScore', 'trustLevel', 'totalSales', 'isVerified', 'isActive'];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');

    const location = payload.initialLocation;
    if (!location || typeof location !== 'object' || Array.isArray(location) || !location.city?.trim()) {
      throw new AppError('Debes proporcionar los datos de al menos un punto de venta.', 400, 'SELLER_REQUIRES_LOCATION');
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
    if (payload.isActive === false) {
      throw new AppError('Un perfil vendedor debe crearse activo y con un punto de venta.', 400, 'SELLER_ACCOUNT_MUST_BE_ACTIVE');
    }
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Object.keys(payload).length) {
      throw new AppError('Debes enviar un objeto con datos', 400, 'VALIDATION_ERROR');
    }

    const allowed = ['name', 'email', 'password', 'phone', 'roles', 'locations', 'status', 'isActive'];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    if (!required && payload.locations !== undefined) {
      throw new AppError('No se pueden añadir puntos de venta desde la edición de usuarios.', 400, 'VALIDATION_ERROR');
    }

    if (required) {
      for (const field of ['name', 'email', 'password']) {
        if (typeof payload[field] !== 'string' || !payload[field].trim()) throw new AppError(`${field} es obligatorio`, 400, 'VALIDATION_ERROR');
      }
      if (!Array.isArray(payload.roles) || payload.roles.length === 0) throw new AppError('roles debe contener al menos un rol', 400, 'VALIDATION_ERROR');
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
    if (payload.roles !== undefined && (!Array.isArray(payload.roles) || payload.roles.length === 0 || payload.roles.some((id) => !mongoose.isObjectIdOrHexString(id)))) {
      throw new AppError('roles debe ser un array no vacío de MongoId válidos', 400, 'INVALID_ID');
    }
    if (payload.locations !== undefined) {
      if (!Array.isArray(payload.locations) || payload.locations.length > 10) {
        throw new AppError('locations debe ser un array con un máximo de 10 puntos de venta.', 400, 'VALIDATION_ERROR');
      }
      payload.locations.forEach((location, index) => {
        if (!location || typeof location !== 'object' || Array.isArray(location) || typeof location.city !== 'string' || !location.city.trim() || location.city.trim().length > 120) {
          throw new AppError(`locations[${index}].city es obligatorio.`, 400, 'VALIDATION_ERROR');
        }
        if (location.street !== undefined && (typeof location.street !== 'string' || location.street.length > 200)) throw new AppError(`locations[${index}].street no es válido.`, 400, 'VALIDATION_ERROR');
        if (location.postalCode !== undefined && (typeof location.postalCode !== 'string' || location.postalCode.length > 20)) throw new AppError(`locations[${index}].postalCode no es válido.`, 400, 'VALIDATION_ERROR');
        if (location.country !== undefined && (typeof location.country !== 'string' || !location.country.trim() || location.country.length > 100)) throw new AppError(`locations[${index}].country no es válido.`, 400, 'VALIDATION_ERROR');
      });
    }
    if (payload.status !== undefined && !['active', 'inactive', 'suspended'].includes(payload.status)) throw new AppError('status no es válido', 400, 'VALIDATION_ERROR');
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
  }

  #duplicateEmailError() {
    return new AppError('Ya existe un usuario con ese email.', 409, 'DUPLICATE_EMAIL');
  }

  #handleDuplicateError(error) {
    if (error?.code === 11000 && error.keyPattern?.email) throw this.#duplicateEmailError();
    if (error?.code === 11000 && error.keyPattern?.user) {
      throw new AppError('El usuario ya tiene un perfil de vendedor.', 409, 'DUPLICATE_SELLER');
    }
  }
}

module.exports = new UserService();
