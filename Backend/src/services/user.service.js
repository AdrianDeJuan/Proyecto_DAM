const mongoose = require('mongoose');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de usuario inválido',
    400,
    'INVALID_ID');
};
const requireUser = (value) => {
  if (!value) throw new AppError('Usuario no encontrado',
    404,
    'NOT_FOUND');
  return value;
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
    )
      throw new AppError('email no es válido',
      400,
      'VALIDATION_ERROR');
    return requireUser(await userRepository.getByEmail(email));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#checkRelations(payload);
    const data = {
      ...payload,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase()
    };
    return userRepository.create(data);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    await this.#checkRelations(payload);
    const data = { ...payload };
    if (data.name) data.name = data.name.trim();
    if (data.email) data.email = data.email.trim().toLowerCase();
    return requireUser(await userRepository.updateById(id, data));
  }
  async softDelete(id) {
    validateId(id);
    return requireUser(await userRepository.softDeleteById(id));
  }
  async restoreDelete(id) {
    validateId(id);
    return requireUser(await userRepository.restoreDeleteById(id));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    return requireUser(await userRepository.updateIsActiveById(id, value));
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
      'email',
      'phone',
      'role',
      'location',
      'status',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (required && payload.role === undefined) throw new AppError('role es obligatorio',
      400,
      'VALIDATION_ERROR');
    for (const field of ['name',
      'email']) {
      if (
        required &&
        (typeof payload[field] !== 'string' ||
        !payload[field].trim())
      )
        throw new AppError(`${field} es obligatorio`,
        400,
        'VALIDATION_ERROR');
      if (
        payload[field] !== undefined &&
        (typeof payload[field] !== 'string' ||
        !payload[field].trim())
      )
        throw new AppError(`${field} debe ser texto no vacío`,
        400,
        'VALIDATION_ERROR');
    }
    if (
      payload.email !== undefined &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())
    )
      throw new AppError('email no es válido',
      400,
      'VALIDATION_ERROR');
    if (
      payload.phone !== undefined &&
      payload.phone !== null &&
      typeof payload.phone !== 'string'
    )
      throw new AppError('phone debe ser texto',
      400,
      'VALIDATION_ERROR');
    if (
      payload.status !== undefined &&
      !['active',
      'inactive',
      'suspended'].includes(payload.status)
    )
      throw new AppError('status no es válido',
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

  async #checkRelations(payload) {
    if (
      payload.role !== undefined
    ) {
      if (!mongoose.isObjectIdOrHexString(payload.role)) throw new AppError('role debe ser un MongoId válido',
        400,
        'INVALID_ID');
      const role = await Role.findOne({
        _id: payload.role,
        deletedAt: null,
        isActive: true
      });
      if (!role) throw new AppError('El rol no existe o está inactivo',
        404,
        'NOT_FOUND');
    }
    if (
      payload.location !== undefined &&
      payload.location !== null
    ) {
      if (
        !mongoose.isObjectIdOrHexString(payload.location)
      )
        throw new AppError('location debe ser un MongoId válido',
        400,
        'INVALID_ID');
      const location = await Location.findOne({
        _id: payload.location,
        deletedAt: null,
        isActive: true
      });
      if (!location) throw new AppError('La ubicación no existe o está inactiva',
        404,
        'NOT_FOUND');
    }
  }
}
module.exports = new UserService();
