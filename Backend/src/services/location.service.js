const mongoose = require('mongoose');
const locationRepository = require('../repositories/location.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de ubicación inválido',
    400,
    'INVALID_ID');
};
const requireLocation = (value) => {
  if (!value) throw new AppError('Ubicación no encontrada',
    404,
    'NOT_FOUND');
  return value;
};

class LocationService {
  async #withImages(entities) {
    const entityList = Array.isArray(entities)
      ? entities
      : entities
        ? [entities]
        : [];

    if (!entityList.length) {
      return Array.isArray(entities) ? [] : null;
    }

    const images = await imageRepository.getByEntityIds(
      'Location',
      entityList.map((entity) => entity._id)
    );
    const imagesByEntity = new Map();

    images.forEach((image) => {
      const entityId = String(image.entityId);
      const currentImages = imagesByEntity.get(entityId) || [];

      currentImages.push(image);
      imagesByEntity.set(entityId, currentImages);
    });

    const entitiesWithImages = entityList.map((entity) => ({
      ...entity,
      images: imagesByEntity.get(String(entity._id)) || []
    }));

    return Array.isArray(entities)
      ? entitiesWithImages
      : entitiesWithImages[0];
  }

  async getAll() {
    return this.#withImages(await locationRepository.getAll());
  }
  async getDeleted() {
    return this.#withImages(await locationRepository.getDeleted());
  }
  async getById(id) {
    validateId(id);
    const location = await locationRepository.getById(id);
    return requireLocation(await this.#withImages(location));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    const data = {
      ...payload,
      city: payload.city.trim()
    };
    if (data.street !== undefined) data.street = data.street.trim();
    const location = await locationRepository.create(data);
    return this.#withImages(location);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    const data = { ...payload };
    if (data.city) data.city = data.city.trim();
    if (data.street !== undefined) data.street = data.street.trim();
    const location = await locationRepository.updateById(id, data);
    return requireLocation(await this.#withImages(location));
  }
  async softDelete(id) {
    validateId(id);
    const location = await locationRepository.softDeleteById(id);
    return requireLocation(await this.#withImages(location));
  }
  async restoreDelete(id) {
    validateId(id);
    const location = await locationRepository.restoreDeleteById(id);
    return requireLocation(await this.#withImages(location));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    const location = await locationRepository.updateIsActiveById(id, value);
    return requireLocation(await this.#withImages(location));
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
    const allowed = ['city',
      'street',
      'postalCode',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (
      required &&
      (typeof payload.city !== 'string' ||
      !payload.city.trim())
    )
      throw new AppError('city es obligatorio',
      400,
      'VALIDATION_ERROR');
    if (
      payload.city !== undefined &&
      (typeof payload.city !== 'string' ||
      !payload.city.trim())
    )
      throw new AppError('city debe ser texto no vacío',
      400,
      'VALIDATION_ERROR');
    for (const field of ['street', 'postalCode']) {
      if (
        payload[field] !== undefined &&
        typeof payload[field] !== 'string'
      ) {
        throw new AppError(
          `${field} debe ser texto`,
          400,
          'VALIDATION_ERROR'
        );
      }
    }
    if (
      payload.isActive !== undefined &&
      typeof payload.isActive !== 'boolean'
    )
      throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
  }
}
module.exports = new LocationService();
