const mongoose = require('mongoose');
const categoryRepository = require('../repositories/category.repository');
const imageRepository = require('../repositories/image.repository');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');

const hasOwn = (object, field) => Object.prototype.hasOwnProperty.call(object, field);
const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de categoría inválido',
    400,
    'INVALID_ID');
};
const requiredCategory = (category) => {
  if (!category) throw new AppError('Categoría no encontrada',
    404,
    'NOT_FOUND');
  return category;
};

class CategoryService {
  async #withImages(entities) {
    const entityList = Array.isArray(entities) ? entities : entities ? [entities] : [];

    if (!entityList.length) {
      return Array.isArray(entities) ? [] : null;
    }

    const images = await imageRepository.getByEntityIds(
      'Category',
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
    return this.#withImages(await categoryRepository.getAll());
  }
  async getDeleted() {
    return this.#withImages(await categoryRepository.getDeleted());
  }

  async getById(id) {
    validateId(id);
    const category = await categoryRepository.getById(id);
    return requiredCategory(await this.#withImages(category));
  }

  async getBySlug(slug) {
    if (typeof slug !== 'string' || !slug.trim()) throw new AppError('slug es obligatorio',
      400,
      'VALIDATION_ERROR');
    const category = await categoryRepository.getBySlug(slug.trim().toLowerCase());
    return requiredCategory(await this.#withImages(category));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const data = {
      ...payload,
      name: payload.name.trim()
    };
    data.slug = await this.#uniqueSlug(payload.slug || data.name);
    if (data.description !== undefined) data.description = data.description.trim();
    const category = await categoryRepository.create(data);
    return this.#withImages(category);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    const current = requiredCategory(await categoryRepository.getById(id));
    const data = { ...payload };
    if (data.name) data.name = data.name.trim();
    if (data.description !== undefined) data.description = data.description.trim();
    if (hasOwn(payload, 'slug') || payload.name) {
      data.slug = await this.#uniqueSlug(payload.slug || payload.name, current._id);
    }
    const category = await categoryRepository.updateById(id, data);
    return requiredCategory(await this.#withImages(category));
  }

  async softDelete(id) {
    validateId(id);
    const category = await categoryRepository.softDeleteById(id);
    return requiredCategory(await this.#withImages(category));
  }

  async restoreDelete(id) {
    validateId(id);
    const category = await categoryRepository.restoreDeleteById(id);
    return requiredCategory(await this.#withImages(category));
  }

  async updateIsActive(id, isActive) {
    validateId(id);
    if (typeof isActive !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    const category = await categoryRepository.updateIsActiveById(id, isActive);
    return requiredCategory(await this.#withImages(category));
  }

  #validatePayload(payload, required) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    )
      throw new AppError('El payload debe ser un objeto',
        400,
        'VALIDATION_ERROR');
    if (!Object.keys(payload).length) throw new AppError('Debes enviar al menos un campo',
      400,
      'VALIDATION_ERROR');
    const allowed = ['name',
      'slug',
      'description',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (
      required &&
      (!payload.name ||
        typeof payload.name !== 'string')
    )
      throw new AppError('name es obligatorio',
        400,
        'VALIDATION_ERROR');
    if (
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
        payload.name.trim().length < 2 ||
        payload.name.trim().length > 100)
    )
      throw new AppError('name debe tener entre 2 y 100 caracteres',
        400,
        'VALIDATION_ERROR');
    if (
      payload.slug !== undefined &&
      (typeof payload.slug !== 'string' ||
        !payload.slug.trim())
    )
      throw new AppError('slug debe ser texto no vacío',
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
      payload.isActive !== undefined &&
      typeof payload.isActive !== 'boolean'
    )
      throw new AppError('isActive debe ser booleano',
        400,
        'VALIDATION_ERROR');
  }

  async #uniqueSlug(value, excludeId) {
    const base = generateSlug(String(value || '').trim());
    if (!base) throw new AppError('No se pudo generar un slug válido',
      400,
      'VALIDATION_ERROR');
    let slug = base;
    let index = 1;
    while (await categoryRepository.slugExists(slug, excludeId)) slug = `${base}-${index++}`;
    return slug;
  }
}

module.exports = new CategoryService();
