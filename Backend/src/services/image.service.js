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

const requireImage = (image) => {
  if (!image) {
    throw new AppError(
      'Imagen no encontrada',
      404,
      'NOT_FOUND'
    );
  }

  return image;
};

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de imagen inválido',
      400,
      'INVALID_ID'
    );
  }
};

class ImageService {
  async getAll(query = {}) {
    if (!query || typeof query !== 'object' || Array.isArray(query)) {
      throw new AppError(
        'Los filtros de imágenes no son válidos',
        400,
        'VALIDATION_ERROR'
      );
    }

    const allowed = ['entityId', 'entityType'];
    const unknown = Object.keys(query).filter(
      (field) => !allowed.includes(field)
    );

    if (unknown.length) {
      throw new AppError(
        `Filtros no permitidos: ${unknown.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      query.entityType !== undefined &&
      !Object.prototype.hasOwnProperty.call(ENTITY_MODELS, query.entityType)
    ) {
      throw new AppError(
        'entityType no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      query.entityId !== undefined &&
      !mongoose.isObjectIdOrHexString(query.entityId)
    ) {
      throw new AppError(
        'entityId debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    if (query.entityId && !query.entityType) {
      throw new AppError(
        'entityType es obligatorio cuando se filtra por entityId',
        400,
        'VALIDATION_ERROR'
      );
    }

    return imageRepository.getAll(query);
  }

  async getById(id) {
    validateId(id);
    return requireImage(await imageRepository.getById(id));
  }

  // El avatar del usuario se guarda en Image, asociado a su documento User.
  // El ID siempre procede del middleware de autenticación, nunca del cliente.
  async getUserAvatar(userId) {
    validateId(userId);

    const images = await imageRepository.getByEntityIds('User', [userId]);
    return images.find((image) => image.isMain) || null;
  }

  async setUserAvatar(userId, url) {
    validateId(userId);

    const payload = {
      url,
      entityId: userId,
      entityType: 'User',
      isMain: true,
      order: 0,
      isActive: true
    };

    this.#validatePayload(payload, true);
    const data = this.#normalizePayload(payload);
    await this.#checkEntity('User', userId);

    const currentAvatar = await this.getUserAvatar(userId);
    const image = currentAvatar
      ? await imageRepository.updateById(currentAvatar._id, {
          url: data.url,
          isMain: true,
          order: 0,
          isActive: true
        })
      : await imageRepository.create(data);

    requireImage(image);

    await imageRepository.unsetMainForEntity(
      'User',
      userId,
      image._id
    );

    return imageRepository.getById(image._id);
  }

  async removeUserAvatar(userId) {
    validateId(userId);

    const currentAvatar = await this.getUserAvatar(userId);
    if (!currentAvatar) return null;

    return imageRepository.softDeleteById(currentAvatar._id);
  }

  async create(payload) {
    this.#validatePayload(payload, true);

    const data = this.#normalizePayload(payload);
    await this.#checkEntity(data.entityType, data.entityId);

    const image = await imageRepository.create(data);

    if (image.isMain) {
      await imageRepository.unsetMainForEntity(
        image.entityType,
        image.entityId,
        image._id
      );
    }

    return imageRepository.getById(image._id);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireImage(await imageRepository.getById(id));
    const data = this.#normalizePayload(payload);
    const entityType = data.entityType || current.entityType;
    const entityId = data.entityId || String(current.entityId);

    await this.#checkEntity(entityType, entityId);

    const image = requireImage(await imageRepository.updateById(id, data));

    if (image.isMain) {
      await imageRepository.unsetMainForEntity(
        image.entityType,
        image.entityId,
        image._id
      );
    }

    return imageRepository.getById(image._id);
  }

  async softDelete(id) {
    validateId(id);
    return requireImage(await imageRepository.softDeleteById(id));
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedImage = requireImage(
      await imageRepository.getDeletedById(id)
    );
    await this.#checkEntity(
      deletedImage.entityType,
      String(deletedImage.entityId)
    );

    const image = requireImage(await imageRepository.restoreDeleteById(id));

    if (image.isMain) {
      await imageRepository.unsetMainForEntity(
        image.entityType,
        image.entityId,
        image._id
      );
    }

    return imageRepository.getById(image._id);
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

    const current = requireImage(await imageRepository.getById(id));

    if (isActive) {
      await this.#checkEntity(
        current.entityType,
        String(current.entityId)
      );
    }

    return requireImage(
      await imageRepository.updateIsActiveById(id, isActive)
    );
  }

  #normalizePayload(payload) {
    const data = { ...payload };

    if (data.url !== undefined) data.url = data.url.trim();
    if (data.publicId !== undefined && typeof data.publicId === 'string') {
      data.publicId = data.publicId.trim() || null;
    }

    return data;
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
      'url',
      'publicId',
      'entityId',
      'entityType',
      'isMain',
      'order',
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
      (typeof payload.url !== 'string' ||
        !payload.url.trim() ||
        payload.entityId === undefined ||
        payload.entityType === undefined)
    ) {
      throw new AppError(
        'url, entityId y entityType son obligatorios',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (payload.url !== undefined) {
      if (typeof payload.url !== 'string' || !payload.url.trim()) {
        throw new AppError(
          'url debe ser un texto no vacío',
          400,
          'VALIDATION_ERROR'
        );
      }

      let parsedUrl;

      try {
        parsedUrl = new URL(payload.url.trim());
      } catch (_error) {
        throw new AppError(
          'url debe ser una dirección válida',
          400,
          'VALIDATION_ERROR'
        );
      }

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new AppError(
          'url debe utilizar http o https',
          400,
          'VALIDATION_ERROR'
        );
      }
    }

    if (
      payload.publicId !== undefined &&
      payload.publicId !== null &&
      typeof payload.publicId !== 'string'
    ) {
      throw new AppError(
        'publicId debe ser texto o null',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.entityId !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.entityId)
    ) {
      throw new AppError(
        'entityId debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    if (
      payload.entityType !== undefined &&
      !Object.prototype.hasOwnProperty.call(ENTITY_MODELS, payload.entityType)
    ) {
      throw new AppError(
        'entityType no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    for (const field of ['isMain', 'isActive']) {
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

    if (
      payload.order !== undefined &&
      (!Number.isInteger(payload.order) || payload.order < 0)
    ) {
      throw new AppError(
        'order debe ser un entero mayor o igual que 0',
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  async #checkEntity(entityType, entityId) {
    const Model = ENTITY_MODELS[entityType];

    if (!Model) {
      throw new AppError(
        'entityType no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    const entity = await Model.findOne({
      _id: entityId,
      deletedAt: null,
      isActive: { $ne: false }
    });

    if (!entity) {
      throw new AppError(
        'La entidad asociada a la imagen no existe o está inactiva',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    if (entityType === 'User' && entity.status !== 'active') {
      throw new AppError(
        'No se pueden asociar imágenes a un usuario inactivo',
        409,
        'RELATED_ENTITY_INACTIVE'
      );
    }
  }
}

module.exports = new ImageService();
