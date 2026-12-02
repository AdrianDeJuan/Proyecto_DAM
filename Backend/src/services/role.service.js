const mongoose = require('mongoose');
const roleRepository = require('../repositories/role.repository');
const User = require('../models/user.model');
const AppError = require('../utils/app-error');

const SYSTEM_ROLE_NAMES = new Set(['admin', 'buyer', 'seller']);

const requireRole = (role) => {
  if (!role) {
    throw new AppError(
      'Rol no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  return role;
};

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de rol inválido',
      400,
      'INVALID_ID'
    );
  }
};

class RoleService {
  getAll() {
    return roleRepository.getAll();
  }

  getDeleted() {
    return roleRepository.getDeleted();
  }

  async getById(id) {
    validateId(id);
    return requireRole(await roleRepository.getById(id));
  }

  async getByName(name) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new AppError(
        'name es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    return requireRole(await roleRepository.getByName(name));
  }

  async create(payload) {
    this.#validatePayload(payload, true);

    const data = {
      ...payload,
      name: payload.name.trim().toLowerCase(),
      description: payload.description?.trim() || '',
      permissions: this.#normalizePermissions(payload.permissions || [])
    };

    if (await roleRepository.nameExists(data.name)) {
      throw this.#duplicateNameError();
    }

    try {
      return await roleRepository.create(data);
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireRole(await roleRepository.getById(id));
    const data = { ...payload };

    if (data.name !== undefined) {
      data.name = data.name.trim().toLowerCase();

      if (SYSTEM_ROLE_NAMES.has(current.name) && data.name !== current.name) {
        throw this.#systemRoleProtectedError();
      }

      if (await roleRepository.nameExists(data.name, id)) {
        throw this.#duplicateNameError();
      }

      if (current.name === 'seller' && data.name !== 'seller') {
        await this.#assertNoUsers(id);
      }
    }

    if (data.description !== undefined) {
      data.description = data.description.trim();
    }

    if (data.permissions !== undefined) {
      data.permissions = this.#normalizePermissions(data.permissions);
    }

    if (data.isActive === false) {
      if (SYSTEM_ROLE_NAMES.has(current.name)) {
        throw this.#systemRoleProtectedError();
      }
      await this.#assertNoUsers(id);
    }

    try {
      return requireRole(await roleRepository.updateById(id, data));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    const current = requireRole(await roleRepository.getById(id));
    if (SYSTEM_ROLE_NAMES.has(current.name)) {
      throw this.#systemRoleProtectedError();
    }
    await this.#assertNoUsers(id);

    return requireRole(await roleRepository.softDeleteById(id));
  }

  async restoreDelete(id) {
    validateId(id);
    return requireRole(await roleRepository.restoreDeleteById(id));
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

    if (!isActive) {
      const current = requireRole(await roleRepository.getById(id));
      if (SYSTEM_ROLE_NAMES.has(current.name)) {
        throw this.#systemRoleProtectedError();
      }
      await this.#assertNoUsers(id);
    }

    return requireRole(
      await roleRepository.updateIsActiveById(id, isActive)
    );
  }

  async #assertNoUsers(roleId) {
    const hasUsers = await User.exists({
      roles: roleId,
      deletedAt: null
    });

    if (hasUsers) {
      throw new AppError(
        'No se puede eliminar, desactivar o renombrar este rol porque hay usuarios asociados.',
        409,
        'REFERENCE_CONFLICT'
      );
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
      'name',
      'description',
      'permissions',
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

    if (
      required &&
      (typeof payload.name !== 'string' || !payload.name.trim())
    ) {
      throw new AppError(
        'name es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
        payload.name.trim().length < 2 ||
        payload.name.trim().length > 80)
    ) {
      throw new AppError(
        'name debe tener entre 2 y 80 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.description !== undefined &&
      (typeof payload.description !== 'string' || payload.description.length > 500)
    ) {
      throw new AppError(
        'description debe ser texto y no superar 500 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.permissions !== undefined &&
      (!Array.isArray(payload.permissions) ||
        payload.permissions.some((permission) =>
          typeof permission !== 'string' || !permission.trim()
        ))
    ) {
      throw new AppError(
        'permissions debe ser un array de textos no vacíos',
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

  #normalizePermissions(permissions) {
    return [...new Set(permissions.map((permission) => permission.trim()))];
  }

  #systemRoleProtectedError() {
    return new AppError(
      'Los roles del sistema admin, buyer y seller no se pueden renombrar, desactivar ni eliminar.',
      409,
      'SYSTEM_ROLE_PROTECTED'
    );
  }

  #duplicateNameError() {
    return new AppError(
      'Ya existe un rol con ese nombre.',
      409,
      'DUPLICATE_ROLE_NAME'
    );
  }

  #handleDuplicateError(error) {
    if (error?.code === 11000) {
      throw this.#duplicateNameError();
    }
  }
}

module.exports = new RoleService();
