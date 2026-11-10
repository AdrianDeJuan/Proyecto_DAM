const productRepository = require('../repositories/product.repository');
const imageRepository = require('../repositories/image.repository');
const Category = require('../models/category.model');
const Seller = require('../models/seller.model');
const Location = require('../models/location.model');
const User = require('../models/user.model');
require('../models/role.model');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');

const ALLOWED_STATUSES = ['available',
  'reserved',
  'sold',
  'draft'];
const ALLOWED_FIELDS = ['name',
  'description',
  'category',
  'seller',
  'location',
  'status',
  'slug'];
const RELATIONS = [
  {
    field: 'category',
    Model: Category,
    label: 'categoría'
  },
  {
    field: 'seller',
    Model: Seller,
    label: 'vendedor'
  },
  {
    field: 'location',
    Model: Location,
    label: 'ubicación'
  }
];
const hasOwn = (object, field) => Object.prototype.hasOwnProperty.call(object, field);

const validateId = (id) => {
  if (
    typeof id !== 'string' ||
    !/^[a-fA-F0-9]{24}$/.test(id)
  ) {
    throw new AppError('ID de producto inválido',
      400,
      'INVALID_ID');
  }
};

const validateProduct = (product) => {
  if (!product) throw new AppError('Producto no encontrado',
    404,
    'NOT_FOUND');
  return product;
};

class ProductService {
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
      'Product',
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
    return this.#withImages(await productRepository.getAll());
  }

  async getById(id) {
    validateId(id);
    const product = await productRepository.getById(id);
    return validateProduct(await this.#withImages(product));
  }

  async getDeleted() {
    return this.#withImages(await productRepository.getDeleted());
  }

  async getBySlug(slug) {
    if (
      typeof slug !== 'string' ||
      !slug.trim()
    ) {
      throw new AppError('slug es obligatorio',
        400,
        'VALIDATION_ERROR');
    }
    const product = await productRepository.getBySlug(slug.trim().toLowerCase());
    return validateProduct(await this.#withImages(product));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#ensureValidRelations(payload);

    const productData = { ...payload };
    productData.name = productData.name.trim();
    productData.description = productData.description.trim();
    productData.slug = await this.#buildUniqueSlug(productData.slug || productData.name);
    const product = await productRepository.create(productData);
    return this.#withImages(product);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    await this.#ensureValidRelations(payload);

    const current = validateProduct(await productRepository.getById(id));
    const updateData = { ...payload };
    if (
      hasOwn(payload, 'slug') ||
      (payload.name &&
      !hasOwn(payload, 'slug'))
    ) {
      updateData.slug = await this.#buildUniqueSlug(hasOwn(payload, 'slug') ? payload.slug : payload.name, current._id);
    }
    if (updateData.name) updateData.name = updateData.name.trim();
    if (updateData.description) updateData.description = updateData.description.trim();
    const product = await productRepository.updateById(id, updateData);
    return validateProduct(await this.#withImages(product));
  }

  async softDelete(id) {
    validateId(id);
    const product = await productRepository.softDeleteById(id);
    return validateProduct(await this.#withImages(product));
  }

  async updateIsActive(id, isActive) {
    validateId(id);
    if (typeof isActive !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    const product = await productRepository.updateIsActiveById(id, isActive);
    return validateProduct(await this.#withImages(product));
  }

  async changeStatus(id, status) {
    validateId(id);
    if (
      !ALLOWED_STATUSES.includes(status)
    ) {
      throw new AppError('status debe ser available, reserved, sold o draft',
        400,
        'VALIDATION_ERROR');
    }
    const product = await productRepository.updateStatusById(id, status);
    return validateProduct(await this.#withImages(product));
  }

  async restoreDelete(id) {
    validateId(id);
    const product = await productRepository.restoreDeleteById(id);
    return validateProduct(await this.#withImages(product));
  }

  #validatePayload(payload, required) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      throw new AppError('El payload debe ser un objeto',
        400,
        'VALIDATION_ERROR');
    }
    const fields = Object.keys(payload);
    if (
      !fields.length
    ) {
      throw new AppError(
        required
          ? 'No se pueden enviar datos vacíos para crear un producto'
          : 'Debes enviar al menos un campo para actualizar',
        400,
        'VALIDATION_ERROR'
      );
    }
    const unknown = fields.filter((field) => !ALLOWED_FIELDS.includes(field));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');

    if (
      required
    ) {
      for (const field of ['name',
        'description',
        'category',
        'seller',
        'location']) {
        if (!hasOwn(payload, field)) throw new AppError(`${field} es obligatorio`,
          400,
          'VALIDATION_ERROR');
      }
    }
    if (
      hasOwn(payload, 'name') &&
      (typeof payload.name !== 'string' ||
      payload.name.trim().length < 2 ||
      payload.name.trim().length > 120)
    ) {
      throw new AppError('name debe tener entre 2 y 120 caracteres',
        400,
        'VALIDATION_ERROR');
    }
    if (
      hasOwn(payload, 'description') &&
      (typeof payload.description !== 'string' ||
      payload.description.trim().length < 5 ||
      payload.description.trim().length > 2000)
    ) {
      throw new AppError('description debe tener entre 5 y 2000 caracteres',
        400,
        'VALIDATION_ERROR');
    }
    if (
      hasOwn(payload, 'slug') &&
      (typeof payload.slug !== 'string' ||
      !payload.slug.trim() ||
      payload.slug.trim().length > 160)
    ) {
      throw new AppError('slug debe ser texto y no puede estar vacío',
        400,
        'VALIDATION_ERROR');
    }
    if (
      hasOwn(payload, 'status') &&
      !ALLOWED_STATUSES.includes(payload.status)
    ) {
      throw new AppError('status debe ser available, reserved, sold o draft',
        400,
        'VALIDATION_ERROR');
    }
  }

  async #ensureValidRelations(payload) {
    for (const { field, Model, label } of RELATIONS) {
      if (!hasOwn(payload, field)) continue;
      const id = payload[field];
      if (
        typeof id !== 'string' ||
        !/^[a-fA-F0-9]{24}$/.test(id)
      ) {
        throw new AppError(`${field} debe ser un MongoId válido`,
          400,
          'INVALID_ID');
      }

      if (
        field === 'seller'
      ) {
        const seller = await Seller.findOne({
          _id: id,
          deletedAt: null,
          isActive: true
        }).select('user');
        if (!seller) throw new AppError('El vendedor asociado no existe o está inactivo',
          404,
          'NOT_FOUND');
        const user = await User.findOne({
          _id: seller.user,
          deletedAt: null,
          isActive: true,
          status: 'active'
        }).populate('role', 'name isActive deletedAt');
        if (
          !user ||
          !user.role ||
          user.role.name !== 'seller' ||
          !user.role.isActive ||
          user.role.deletedAt
        ) {
          throw new AppError('El usuario asociado al vendedor debe tener el rol seller activo',
            403,
            'INVALID_ROLE');
        }
      } else {
        const exists = await Model.exists({
          _id: id,
          deletedAt: null,
          isActive: true
        });
        if (!exists) throw new AppError(`La ${label} asociada no existe o está inactiva`,
          404,
          'NOT_FOUND');
      }
    }
  }

  async #buildUniqueSlug(value, excludeId) {
    const baseSlug = generateSlug(String(value || '').trim());
    if (!baseSlug) throw new AppError('No se pudo generar un slug válido a partir del nombre',
      400,
      'VALIDATION_ERROR');

    let candidate = baseSlug;
    let suffix = 1;
    while (await productRepository.slugExists(candidate, excludeId)) {
      candidate = `${baseSlug}-${suffix++}`;
    }
    return candidate;
  }
}

module.exports = new ProductService();
