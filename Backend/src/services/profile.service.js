const mongoose = require('mongoose');
const profileRepository = require('../repositories/profile.repository');
const Location = require('../models/location.model');
const imageService = require('./image.service');
const AppError = require('../utils/app-error');

class ProfileService {
  async getMyProfile(userId) {
    this.#validateUserId(userId);

    const profile = await profileRepository.getByUserId(userId);

    if (!profile) {
      throw new AppError(
        'No se ha encontrado el perfil de este usuario',
        404,
        'PROFILE_NOT_FOUND'
      );
    }

    return this.#includeAvatar(profile, userId);
  }

  async updateMyProfile(userId, payload) {
    this.#validateUserId(userId);
    this.#validatePayload(payload);

    const current = await profileRepository.getByUserId(userId);

    if (!current) {
      throw new AppError(
        'No se ha encontrado el perfil de este usuario',
        404,
        'PROFILE_NOT_FOUND'
      );
    }

    const data = { ...payload };

    if (data.name !== undefined) {
      data.name = data.name.trim();
    }

    if (data.phone !== undefined) {
      data.phone = data.phone?.trim() || null;
    }

    if (data.location !== undefined && data.location !== null) {
      if (!mongoose.isObjectIdOrHexString(data.location)) {
        throw new AppError(
          'location debe ser un MongoId válido o null',
          400,
          'INVALID_ID'
        );
      }

      const location = await Location.findOne({
        _id: data.location,
        deletedAt: null,
        isActive: true
      });

      if (!location) {
        throw new AppError(
          'La ubicación no existe o está inactiva',
          404,
          'RELATED_ENTITY_NOT_FOUND'
        );
      }
    }

    const profile = await profileRepository.updateByUserId(userId, data);

    if (!profile) {
      throw new AppError(
        'No se pudo actualizar el perfil',
        404,
        'PROFILE_NOT_FOUND'
      );
    }

    return this.#includeAvatar(profile, userId);
  }

  async updateMyAvatar(userId, url) {
    this.#validateUserId(userId);

    const profile = await profileRepository.getByUserId(userId);
    if (!profile) {
      throw new AppError(
        'No se ha encontrado el perfil de este usuario',
        404,
        'PROFILE_NOT_FOUND'
      );
    }

    await imageService.setUserAvatar(userId, url);
    return this.getMyProfile(userId);
  }

  async removeMyAvatar(userId) {
    this.#validateUserId(userId);

    const profile = await profileRepository.getByUserId(userId);
    if (!profile) {
      throw new AppError(
        'No se ha encontrado el perfil de este usuario',
        404,
        'PROFILE_NOT_FOUND'
      );
    }

    await imageService.removeUserAvatar(userId);
    return this.getMyProfile(userId);
  }

  async #includeAvatar(profile, userId) {
    const avatar = await imageService.getUserAvatar(userId);

    return {
      ...profile,
      avatar: avatar
        ? { _id: String(avatar._id), url: avatar.url }
        : null
    };
  }

  #validateUserId(userId) {
    if (!mongoose.isObjectIdOrHexString(userId)) {
      throw new AppError(
        'ID de usuario inválido',
        400,
        'INVALID_ID'
      );
    }
  }

  #validatePayload(payload) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      !Object.keys(payload).length
    ) {
      throw new AppError(
        'Debes enviar al menos un campo para actualizar',
        400,
        'VALIDATION_ERROR'
      );
    }

    const allowed = ['name', 'phone', 'location'];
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
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
        payload.name.trim().length < 2 ||
        payload.name.trim().length > 120)
    ) {
      throw new AppError(
        'name debe tener entre 2 y 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.phone !== undefined &&
      payload.phone !== null &&
      (typeof payload.phone !== 'string' || payload.phone.length > 40)
    ) {
      throw new AppError(
        'phone debe ser texto y no superar 40 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.location !== undefined &&
      payload.location !== null &&
      !mongoose.isObjectIdOrHexString(payload.location)
    ) {
      throw new AppError(
        'location debe ser un MongoId válido o null',
        400,
        'INVALID_ID'
      );
    }
  }
}

module.exports = new ProfileService();
