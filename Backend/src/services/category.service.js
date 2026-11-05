const mongoose = require('mongoose');
const categoryRepository = require('../repositories/category.repository');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');

const hasOwn = (object, field) => Object.prototype.hasOwnProperty.call(object, field);
const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de categoría inválido', 400, 'INVALID_ID');
};
const requiredCategory = (category) => {
  if (!category) throw new AppError('Categoría no encontrada', 404, 'NOT_FOUND');
  return category;
};

class CategoryService {
  getAll() { return categoryRepository.getAll(); }
  getDeleted() { return categoryRepository.getDeleted(); }

  async getById(id) {
    validateId(id);
    return requiredCategory(await categoryRepository.getById(id));
  }

  async getBySlug(slug) {
    if (typeof slug !== 'string' || !slug.trim()) throw new AppError('slug es obligatorio', 400, 'VALIDATION_ERROR');
    return requiredCategory(await categoryRepository.getBySlug(slug.trim().toLowerCase()));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const data = { ...payload, name: payload.name.trim() };
    data.slug = await this.#uniqueSlug(payload.slug || data.name);
    if (data.description !== undefined) data.description = data.description.trim();
    return categoryRepository.create(data);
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
    return requiredCategory(await categoryRepository.updateById(id, data));
  }

  async softDelete(id) {
    validateId(id);
    return requiredCategory(await categoryRepository.softDeleteById(id));
  }

  async restoreDelete(id) {
    validateId(id);
    return requiredCategory(await categoryRepository.restoreDeleteById(id));
  }

  async updateIsActive(id, isActive) {
    validateId(id);
    if (typeof isActive !== 'boolean') throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    return requiredCategory(await categoryRepository.updateIsActiveById(id, isActive));
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new AppError('El payload debe ser un objeto', 400, 'VALIDATION_ERROR');
    if (!Object.keys(payload).length) throw new AppError('Debes enviar al menos un campo', 400, 'VALIDATION_ERROR');
    const allowed = ['name', 'slug', 'description', 'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    if (required && (!payload.name || typeof payload.name !== 'string')) throw new AppError('name es obligatorio', 400, 'VALIDATION_ERROR');
    if (payload.name !== undefined && (typeof payload.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 100)) throw new AppError('name debe tener entre 2 y 100 caracteres', 400, 'VALIDATION_ERROR');
    if (payload.slug !== undefined && (typeof payload.slug !== 'string' || !payload.slug.trim())) throw new AppError('slug debe ser texto no vacío', 400, 'VALIDATION_ERROR');
    if (payload.description !== undefined && typeof payload.description !== 'string') throw new AppError('description debe ser texto', 400, 'VALIDATION_ERROR');
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
  }

  async #uniqueSlug(value, excludeId) {
    const base = generateSlug(String(value || '').trim());
    if (!base) throw new AppError('No se pudo generar un slug válido', 400, 'VALIDATION_ERROR');
    let slug = base;
    let index = 1;
    while (await categoryRepository.slugExists(slug, excludeId)) slug = `${base}-${index++}`;
    return slug;
  }
}

module.exports = new CategoryService();
