const mongoose = require('mongoose');
const { Product } = require('../models/product.model');
const User = require('../models/user.model');
const Seller = require('../models/seller.model');
const Variant = require('../models/variant.model');
const Category = require('../models/category.model');
const Location = require('../models/location.model');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');

const ENTITY_MODELS = {
  Product,
  User,
  Seller,
  Variant,
  Category,
  Location
};
const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de imagen inválido',
    400,
    'INVALID_ID');
};
const requireImage = (value) => {
  if (!value) throw new AppError('Imagen no encontrada',
    404,
    'NOT_FOUND');
  return value;
};

class ImageService {
  getAll(query = {}) {
    if (
      query.entityType !== undefined &&
      !Object.keys(ENTITY_MODELS).includes(query.entityType)
    )
      throw new AppError('entityType no es válido',
      400,
      'VALIDATION_ERROR');
    if (
      query.entityId !== undefined &&
      !mongoose.isObjectIdOrHexString(query.entityId)
    )
      throw new AppError('entityId debe ser un MongoId válido',
      400,
      'INVALID_ID');
    return imageRepository.getAll(query);
  }
  async getById(id) {
    validateId(id);
    return requireImage(await imageRepository.getById(id));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#checkEntity(payload.entityType, payload.entityId);
    return imageRepository.create(payload);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    const current = requireImage(await imageRepository.getById(id));
    await this.#checkEntity(payload.entityType || current.entityType, payload.entityId || current.entityId);
    return requireImage(await imageRepository.updateById(id, payload));
  }
  async softDelete(id) {
    validateId(id);
    return requireImage(await imageRepository.softDeleteById(id));
  }
  async restoreDelete(id) {
    validateId(id);
    return requireImage(await imageRepository.restoreDeleteById(id));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    return requireImage(await imageRepository.updateIsActiveById(id, value));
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
    const allowed = ['url',
      'publicId',
      'entityId',
      'entityType',
      'isMain',
      'order',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (
      required &&
      (typeof payload.url !== 'string' ||
      !payload.url.trim() ||
      payload.entityId === undefined ||
      payload.entityType === undefined)
    )
      throw new AppError('url, entityId y entityType son obligatorios',
      400,
      'VALIDATION_ERROR');
    if (
      payload.url !== undefined &&
      (typeof payload.url !== 'string' ||
      !/^https?:\/\//i.test(payload.url))
    )
      throw new AppError('url debe ser una URL http o https',
      400,
      'VALIDATION_ERROR');
    if (
      payload.publicId !== undefined &&
      payload.publicId !== null &&
      typeof payload.publicId !== 'string'
    )
      throw new AppError('publicId debe ser texto',
      400,
      'VALIDATION_ERROR');
    if (
      payload.entityId !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.entityId)
    )
      throw new AppError('entityId debe ser un MongoId válido',
      400,
      'INVALID_ID');
    if (
      payload.entityType !== undefined &&
      !Object.keys(ENTITY_MODELS).includes(payload.entityType)
    )
      throw new AppError('entityType no es válido',
      400,
      'VALIDATION_ERROR');
    if (
      payload.isMain !== undefined &&
      typeof payload.isMain !== 'boolean'
    )
      throw new AppError('isMain debe ser booleano',
      400,
      'VALIDATION_ERROR');
    if (
      payload.isActive !== undefined &&
      typeof payload.isActive !== 'boolean'
    )
      throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    if (
      payload.order !== undefined &&
      (!Number.isInteger(payload.order) ||
      payload.order < 0)
    )
      throw new AppError('order debe ser un entero mayor o igual que 0',
      400,
      'VALIDATION_ERROR');
  }

  async #checkEntity(type, id) {
    if (!type || !id) return;
    const Model = ENTITY_MODELS[type];
    if (!Model) throw new AppError('entityType no es válido',
      400,
      'VALIDATION_ERROR');
    const exists = await Model.exists({
      _id: id,
      deletedAt: null
    });
    if (!exists) throw new AppError('La entidad asociada a la imagen no existe',
      404,
      'NOT_FOUND');
  }
}
module.exports = new ImageService();
