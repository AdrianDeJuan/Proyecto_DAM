const mongoose = require('mongoose');
const roleRepository = require('../repositories/role.repository');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de rol inválido',
    400,
    'INVALID_ID');
};
const requireRole = (value) => {
  if (!value) throw new AppError('Rol no encontrado',
    404,
    'NOT_FOUND');
  return value;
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
    if (typeof name !== 'string' || !name.trim()) throw new AppError('name es obligatorio',
      400,
      'VALIDATION_ERROR');
    return requireRole(await roleRepository.getByName(name));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    const data = {
      ...payload,
      name: payload.name.trim().toLowerCase()
    };
    return roleRepository.create(data);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    const data = { ...payload };
    if (data.name) data.name = data.name.trim().toLowerCase();
    return requireRole(await roleRepository.updateById(id, data));
  }
  async softDelete(id) {
    validateId(id);
    return requireRole(await roleRepository.softDeleteById(id));
  }
  async restoreDelete(id) {
    validateId(id);
    return requireRole(await roleRepository.restoreDeleteById(id));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    return requireRole(await roleRepository.updateIsActiveById(id, value));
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
    const allowed = ['name',
      'description',
      'permissions',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (
      required &&
      (typeof payload.name !== 'string' ||
      !payload.name.trim())
    )
      throw new AppError('name es obligatorio',
      400,
      'VALIDATION_ERROR');
    if (
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
      !payload.name.trim())
    )
      throw new AppError('name debe ser texto no vacío',
      400,
      'VALIDATION_ERROR');
    if (
      payload.description !== undefined &&
      typeof payload.description !== 'string'
    )
      throw new AppError('description debe ser texto',
      400,
      'VALIDATION_ERROR');
    if (
      payload.permissions !== undefined &&
      (!Array.isArray(payload.permissions) ||
      payload.permissions.some((v) => typeof v !== 'string'))
    )
      throw new AppError('permissions debe ser un array de textos',
      400,
      'VALIDATION_ERROR');
    if (
      payload.isActive !== undefined &&
      typeof payload.isActive !== 'boolean'
    )
      throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
  }
}
module.exports = new RoleService();
