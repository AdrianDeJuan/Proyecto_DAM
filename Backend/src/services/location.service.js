const mongoose = require('mongoose');
const locationRepository = require('../repositories/location.repository');
const imageRepository = require('../repositories/image.repository');
const { Product } = require('../models/product.model');
const Profile = require('../models/profile.model');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de ubicación inválido',
      400,
      'INVALID_ID'
    );
  }
};

const requireLocation = (location) => {
  if (!location) {
    throw new AppError(
      'Ubicación no encontrada',
      404,
      'NOT_FOUND'
    );
  }

  return location;
};

class LocationService {
  async #withImages(locations) {
    const locationList = Array.isArray(locations)
      ? locations
      : locations
        ? [locations]
        : [];

    if (!locationList.length) {
      return Array.isArray(locations) ? [] : null;
    }

    const images = await imageRepository.getByEntityIds(
      'Location',
      locationList.map((location) => location._id)
    );
    const imagesByLocation = new Map();

    images.forEach((image) => {
      const locationId = String(image.entityId);
      const currentImages = imagesByLocation.get(locationId) || [];

      currentImages.push(image);
      imagesByLocation.set(locationId, currentImages);
    });

    const locationsWithImages = locationList.map((location) => ({
      ...location,
      images: imagesByLocation.get(String(location._id)) || []
    }));

    return Array.isArray(locations)
      ? locationsWithImages
      : locationsWithImages[0];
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
      city: payload.city.trim(),
      street: payload.street?.trim() || '',
      postalCode: payload.postalCode?.trim() || ''
    };

    const location = await locationRepository.create(data);

    return this.#withImages(location);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    requireLocation(await locationRepository.getById(id));

    if (payload.isActive === false) {
      await this.#assertNoReferences(id);
    }

    const data = { ...payload };

    if (data.city !== undefined) data.city = data.city.trim();
    if (data.street !== undefined) data.street = data.street.trim();
    if (data.postalCode !== undefined) data.postalCode = data.postalCode.trim();

    const location = await locationRepository.updateById(id, data);

    return requireLocation(await this.#withImages(location));
  }

  async softDelete(id) {
    validateId(id);
    requireLocation(await locationRepository.getById(id));
    await this.#assertNoReferences(id);

    const deletedAt = new Date();
    const location = await locationRepository.softDeleteById(id, deletedAt);

    requireLocation(location);
    await imageRepository.softDeleteByEntity('Location', id, deletedAt);

    return this.#withImages(location);
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedLocation = requireLocation(
      await locationRepository.getDeletedById(id)
    );
    const location = await locationRepository.restoreDeleteById(id);

    requireLocation(location);
    await imageRepository.restoreByEntity(
      'Location',
      id,
      deletedLocation.deletedAt
    );

    return this.#withImages(location);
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
      requireLocation(await locationRepository.getById(id));
      await this.#assertNoReferences(id);
    }

    const location = await locationRepository.updateIsActiveById(id, isActive);

    return requireLocation(await this.#withImages(location));
  }

  async #assertNoReferences(locationId) {
    const [hasProducts, hasUsers] = await Promise.all([
      Product.exists({
        location: locationId,
        deletedAt: null
      }),
      Profile.exists({
        location: locationId,
        deletedAt: null
      })
    ]);

    if (hasProducts || hasUsers) {
      throw new AppError(
        'No se puede eliminar o desactivar la ubicación porque está asociada a productos o usuarios.',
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
      'city',
      'street',
      'postalCode',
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
      (typeof payload.city !== 'string' || !payload.city.trim())
    ) {
      throw new AppError(
        'city es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.city !== undefined &&
      (typeof payload.city !== 'string' ||
        !payload.city.trim() ||
        payload.city.trim().length > 120)
    ) {
      throw new AppError(
        'city debe tener entre 1 y 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.street !== undefined &&
      (typeof payload.street !== 'string' || payload.street.length > 200)
    ) {
      throw new AppError(
        'street debe ser texto y no superar 200 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.postalCode !== undefined &&
      (typeof payload.postalCode !== 'string' || payload.postalCode.length > 20)
    ) {
      throw new AppError(
        'postalCode debe ser texto y no superar 20 caracteres',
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
}

module.exports = new LocationService();
