const mongoose = require('mongoose');
const Location = require('../models/location.model');
const User = require('../models/user.model');
const Seller = require('../models/seller.model');
const locationRepository = require('../repositories/location.repository');
const imageRepository = require('../repositories/image.repository');
const { Product } = require('../models/product.model');
const geocodingService = require('./geocoding.service');
const { createPublicCoordinates } = require('../utils/location.util');
const AppError = require('../utils/app-error');

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError('ID de ubicación inválido', 400, 'INVALID_ID');
  }
};

const requireLocation = (location) => {
  if (!location) {
    throw new AppError('Ubicación no encontrada', 404, 'NOT_FOUND');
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

    if (!locationList.length) return Array.isArray(locations) ? [] : null;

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

    const result = locationList.map((location) => ({
      ...location,
      images: imagesByLocation.get(String(location._id)) || []
    }));

    return Array.isArray(locations) ? result : result[0];
  }

  async getAll() {
    return this.#withImages(await locationRepository.getAll());
  }

  async getDeleted() {
    return this.#withImages(await locationRepository.getDeleted());
  }

  async getById(id) {
    validateId(id);
    return requireLocation(await this.#withImages(await locationRepository.getById(id)));
  }

  async geocode(payload) {
    this.#validateAddressPayload(payload);
    return geocodingService.geocodeAddress(payload);
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#requireActiveSellerOwner(payload.user);

    const coordinates = await this.#resolveCoordinates(payload);
    const publicCoordinates = createPublicCoordinates(
      coordinates.latitude,
      coordinates.longitude
    );

    const data = {
      user: payload.user,
      city: payload.city.trim(),
      street: payload.street?.trim() || '',
      postalCode: payload.postalCode?.trim() || '',
      country: payload.country?.trim() || 'España',
      formattedAddress: coordinates.formattedAddress || '',
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      ...publicCoordinates,
      isActive: payload.isActive ?? true,
      deletedAt: null
    };

    const location = await locationRepository.create(data);
    return this.#withImages(location);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireLocation(await locationRepository.getById(id));

    if (payload.isActive === false) {
      await this.#assertNoProductReferences(id);
      await this.#assertAnotherActiveLocation(current);
    }

    const addressChanged = ['city', 'street', 'postalCode', 'country']
      .some((field) => payload[field] !== undefined && payload[field] !== current[field]);
    const coordinates = await this.#resolveCoordinates(payload, current, addressChanged);
    const data = { ...payload };

    for (const field of ['city', 'street', 'postalCode', 'country']) {
      if (data[field] !== undefined) data[field] = data[field].trim();
    }

    if (coordinates) {
      data.latitude = coordinates.latitude;
      data.longitude = coordinates.longitude;
      data.formattedAddress = coordinates.formattedAddress || current.formattedAddress || '';
      Object.assign(
        data,
        createPublicCoordinates(coordinates.latitude, coordinates.longitude)
      );
    }

    delete data.user;
    const location = await locationRepository.updateById(id, data);
    return requireLocation(await this.#withImages(location));
  }

  async softDelete(id) {
    validateId(id);
    const current = requireLocation(await locationRepository.getById(id));
    await this.#assertNoProductReferences(id);
    await this.#assertAnotherActiveLocation(current);

    const deletedAt = new Date();
    const location = await locationRepository.softDeleteById(id, deletedAt);
    requireLocation(location);
    await imageRepository.softDeleteByEntity('Location', id, deletedAt);
    return this.#withImages(location);
  }

  async restoreDelete(id) {
    validateId(id);
    const deletedLocation = requireLocation(await locationRepository.getDeletedById(id));
    await this.#requireActiveSellerOwner(this.#relationId(deletedLocation.user));

    const location = await locationRepository.restoreDeleteById(id);
    requireLocation(location);
    await imageRepository.restoreByEntity('Location', id, deletedLocation.deletedAt);
    return this.#withImages(location);
  }

  async updateIsActive(id, isActive) {
    validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }

    const current = requireLocation(await locationRepository.getById(id));

    if (!isActive) {
      await this.#assertNoProductReferences(id);
      await this.#assertAnotherActiveLocation(current);
    } else {
      await this.#requireActiveSellerOwner(this.#relationId(current.user));
    }

    return requireLocation(await this.#withImages(
      await locationRepository.updateIsActiveById(id, isActive)
    ));
  }

  async #requireActiveSellerOwner(userId) {
    if (!mongoose.isObjectIdOrHexString(userId)) {
      throw new AppError('user debe ser un MongoId válido', 400, 'INVALID_ID');
    }

    const user = await User.findOne({
      _id: userId,
      deletedAt: null,
      isActive: { $ne: false },
      status: 'active'
    }).populate('roles', 'name isActive deletedAt');

    const hasSellerRole = Array.isArray(user?.roles) && user.roles.some((role) => (
      role?.name === 'seller' && role.isActive !== false && !role.deletedAt
    ));
    const seller = user && await Seller.findOne({
      user: userId,
      deletedAt: null,
      isActive: { $ne: false }
    }).select('_id');

    if (!user || !hasSellerRole || !seller) {
      throw new AppError(
        'La ubicación debe pertenecer a un usuario con un perfil de vendedor activo.',
        409,
        'LOCATION_OWNER_NOT_SELLER'
      );
    }

    return user;
  }

  async #resolveCoordinates(payload, current = null, addressChanged = true) {
    const hasLatitude = payload.latitude !== undefined;
    const hasLongitude = payload.longitude !== undefined;

    if (hasLatitude !== hasLongitude) {
      throw new AppError(
        'Debes proporcionar latitude y longitude conjuntamente.',
        400,
        'INVALID_COORDINATES'
      );
    }

    if (hasLatitude && hasLongitude) {
      this.#validateCoordinates(payload.latitude, payload.longitude);
      return {
        latitude: payload.latitude,
        longitude: payload.longitude,
        formattedAddress: payload.formattedAddress || current?.formattedAddress || ''
      };
    }

    if (current && !addressChanged) {
      return null;
    }

    const address = {
      city: payload.city ?? current?.city,
      street: payload.street ?? current?.street,
      postalCode: payload.postalCode ?? current?.postalCode,
      country: payload.country ?? current?.country ?? 'España'
    };
    this.#validateAddressPayload(address);
    return geocodingService.geocodeAddress(address);
  }

  async #assertNoProductReferences(locationId) {
    const hasProducts = await Product.exists({
      location: locationId,
      deletedAt: null
    });

    if (hasProducts) {
      throw new AppError(
        'No se puede eliminar o desactivar la ubicación porque está asociada a productos activos.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  async #assertAnotherActiveLocation(location) {
    if (location.isActive === false) return;

    const ownerId = this.#relationId(location.user);
    const activeLocations = await Location.countDocuments({
      user: ownerId,
      _id: { $ne: location._id },
      deletedAt: null,
      isActive: { $ne: false }
    });

    if (activeLocations === 0) {
      throw new AppError(
        'Un vendedor debe conservar al menos una ubicación de venta activa. Añade otra ubicación antes de eliminar o desactivar esta.',
        409,
        'SELLER_REQUIRES_LOCATION'
      );
    }
  }

  #relationId(value) {
    if (!value) return null;
    return String(value._id || value);
  }

  #validateAddressPayload(payload) {
    if (!payload || typeof payload.city !== 'string' || !payload.city.trim()) {
      throw new AppError('city es obligatorio para localizar la dirección.', 400, 'VALIDATION_ERROR');
    }
  }

  #validateCoordinates(latitude, longitude) {
    if (
      typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
    ) {
      throw new AppError(
        'latitude debe estar entre -90 y 90 y longitude entre -180 y 180.',
        400,
        'INVALID_COORDINATES'
      );
    }
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Object.keys(payload).length) {
      throw new AppError('Debes enviar un objeto con datos.', 400, 'VALIDATION_ERROR');
    }

    const allowed = [
      'user', 'city', 'street', 'postalCode', 'country',
      'latitude', 'longitude', 'isActive'
    ];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) {
      throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    }

    if (required && !mongoose.isObjectIdOrHexString(payload.user)) {
      throw new AppError('user debe ser un MongoId válido y es obligatorio.', 400, 'INVALID_ID');
    }

    if (required || payload.city !== undefined) {
      if (typeof payload.city !== 'string' || !payload.city.trim() || payload.city.trim().length > 120) {
        throw new AppError('city debe tener entre 1 y 120 caracteres.', 400, 'VALIDATION_ERROR');
      }
    }

    if (payload.street !== undefined && (typeof payload.street !== 'string' || payload.street.length > 200)) {
      throw new AppError('street debe ser texto y no superar 200 caracteres.', 400, 'VALIDATION_ERROR');
    }
    if (payload.postalCode !== undefined && (typeof payload.postalCode !== 'string' || payload.postalCode.length > 20)) {
      throw new AppError('postalCode debe ser texto y no superar 20 caracteres.', 400, 'VALIDATION_ERROR');
    }
    if (payload.country !== undefined && (typeof payload.country !== 'string' || !payload.country.trim() || payload.country.length > 100)) {
      throw new AppError('country debe ser texto y no superar 100 caracteres.', 400, 'VALIDATION_ERROR');
    }
    if (payload.latitude !== undefined || payload.longitude !== undefined) {
      this.#validateCoordinates(payload.latitude, payload.longitude);
    }
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano.', 400, 'VALIDATION_ERROR');
    }
  }
}

module.exports = new LocationService();
