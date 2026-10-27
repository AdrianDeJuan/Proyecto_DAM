const mongoose = require('mongoose');
const productRepository = require('../repositories/product.repository');
const Category = require('../models/category.model');
const Seller = require('../models/seller.model');
const Location = require('../models/location.model');
const User = require('../models/user.model');
require('../models/role.model'); // Registra Role para el populate de user.role.
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');

const ALLOWED_STATUSES = ['available', 'reserved', 'sold', 'draft'];
const ALLOWED_FIELDS = [
  'name', 'description', 'category', 'seller', 'location', 'status', 'slug'
];

const RELATIONS = [
  { field: 'category', Model: Category, label: 'categoría' },
  { field: 'seller', Model: Seller, label: 'vendedor' },
  { field: 'location', Model: Location, label: 'ubicación' }
];

const hasOwn = (object, field) =>
  Object.prototype.hasOwnProperty.call(object, field);

const validateId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('ID de producto inválido', 400, 'INVALID_ID');
  }
};

const validateProduct = (product) => {
  if (!product) {
    throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
  }

  return product;
};

class ProductService {
  // async list({
  //   page = 1,
  //   limit = 10,
  //   search,
  //   category,
  //   status,
  //   seller,
  //   minPrice,
  //   maxPrice,
  //   sortBy = 'createdAt',
  //   order = 'desc'
  // } = {}) {
  //   if (!Number.isInteger(page) || page < 1) {
  //     throw new AppError('page debe ser un entero mayor que 0', 400, 'VALIDATION_ERROR');
  //   }

  //   if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
  //     throw new AppError('limit debe ser un entero entre 1 y 100', 400, 'VALIDATION_ERROR');
  //   }

  //   if (search !== undefined && typeof search !== 'string') {
  //     throw new AppError('search debe ser texto', 400, 'VALIDATION_ERROR');
  //   }

  //   if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
  //     throw new AppError(
  //       'status debe ser available, reserved, sold o draft',
  //       400,
  //       'VALIDATION_ERROR'
  //     );
  //   }

  //   if (minPrice !== undefined && (typeof minPrice !== 'number' || !Number.isFinite(minPrice) || minPrice < 0)) {
  //     throw new AppError('minPrice debe ser un número mayor o igual que 0', 400, 'VALIDATION_ERROR');
  //   }

  //   if (maxPrice !== undefined && (typeof maxPrice !== 'number' || !Number.isFinite(maxPrice) || maxPrice < 0)) {
  //     throw new AppError('maxPrice debe ser un número mayor o igual que 0', 400, 'VALIDATION_ERROR');
  //   }

  //   if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
  //     throw new AppError(
  //       'maxPrice debe ser mayor o igual que minPrice',
  //       400,
  //       'VALIDATION_ERROR'
  //     );
  //   }

  //   const allowedSortFields = ['createdAt', 'updatedAt', 'price', 'name'];
  //   if (!allowedSortFields.includes(sortBy)) {
  //     throw new AppError('sortBy no es válido', 400, 'VALIDATION_ERROR');
  //   }

  //   if (!['asc', 'desc'].includes(order)) {
  //     throw new AppError('order debe ser asc o desc', 400, 'VALIDATION_ERROR');
  //   }

  //   const relationsToValidate = {};
  //   if (category !== undefined) relationsToValidate.category = category;
  //   if (seller !== undefined) relationsToValidate.seller = seller;
  //   await this.#ensureValidRelations(relationsToValidate);

  //   const filter = { deletedAt: null };

  //   if (search?.trim()) {
  //     const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  //     const regex = new RegExp(escapedSearch, 'i');
  //     filter.$or = [{ name: regex }, { description: regex }];
  //   }

  //   if (category) filter.category = new mongoose.Types.ObjectId(category);
  //   if (status) filter.status = status;
  //   if (seller) filter.seller = new mongoose.Types.ObjectId(seller);

  //   const sort = { [sortBy]: order === 'asc' ? 1 : -1 };

  //   return productRepository.findAll({
  //     filter,
  //     page,
  //     limit,
  //     sort,
  //     minPrice,
  //     maxPrice
  //   });
  // }

  async getById(id) {
    validateId(id);
    return validateProduct(await productRepository.findById(id));
  }

  async getBySlug(slug) {
    if (typeof slug !== 'string' || !slug.trim()) {
      throw new AppError('slug es obligatorio', 400, 'VALIDATION_ERROR');
    }

    return validateProduct(await productRepository.findBySlug(slug.trim().toLowerCase()));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#ensureValidRelations(payload);

    const productData = { ...payload };
    productData.name = productData.name.trim();
    productData.description = productData.description.trim();
    productData.slug = await this.#buildUniqueSlug(productData.slug || productData.name);

    return productRepository.create(productData);
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    await this.#ensureValidRelations(payload);

    const current = validateProduct(await productRepository.findById(id));
    const updateData = { ...payload };

    if (hasOwn(payload, 'slug') || (payload.name && !hasOwn(payload, 'slug'))) {
      const slugSource = hasOwn(payload, 'slug') ? payload.slug : payload.name;
      updateData.slug = await this.#buildUniqueSlug(slugSource, current._id);
    }

    if (updateData.name) updateData.name = updateData.name.trim();
    if (updateData.description) updateData.description = updateData.description.trim();

    return validateProduct(await productRepository.updateById(id, updateData));
  }

  async softDelete(id) {
    validateId(id);
    return validateProduct(await productRepository.softDeleteById(id));
  }

  async updateIsActive(id, isActive) {
    validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }

    return validateProduct(await productRepository.updateIsActiveById(id, isActive));
  }

  async changeStatus(id, status) {
    validateId(id);

    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(
        'status debe ser available, reserved, sold o draft',
        400,
        'VALIDATION_ERROR'
      );
    }

    return validateProduct(await productRepository.updateStatusById(id, status));
  }

  async restoreDelete(id) {
    validateId(id);
    return validateProduct(await productRepository.restoreDeleteById(id));
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new AppError('El payload debe ser un objeto', 400, 'VALIDATION_ERROR');
    }

    const fields = Object.keys(payload);
    if (fields.length === 0) {
      throw new AppError(
        required
          ? 'No se pueden enviar datos vacíos para crear un producto'
          : 'Debes enviar al menos un campo para actualizar',
        400,
        'VALIDATION_ERROR'
      );
    }

    const unknownFields = fields.filter((field) => !ALLOWED_FIELDS.includes(field));
    if (unknownFields.length > 0) {
      throw new AppError(
        `Campos no permitidos: ${unknownFields.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (required) {
      for (const field of ['name', 'description', 'category', 'seller', 'location']) {
        if (!hasOwn(payload, field)) {
          throw new AppError(`${field} es obligatorio`, 400, 'VALIDATION_ERROR');
        }
      }
    }

    if (hasOwn(payload, 'name')) {
      if (typeof payload.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 120) {
        throw new AppError('name debe tener entre 2 y 120 caracteres', 400, 'VALIDATION_ERROR');
      }
    }

    if (hasOwn(payload, 'description')) {
      if (typeof payload.description !== 'string' || payload.description.trim().length < 5 || payload.description.trim().length > 2000) {
        throw new AppError('description debe tener entre 5 y 2000 caracteres', 400, 'VALIDATION_ERROR');
      }
    }

    if (hasOwn(payload, 'slug')) {
      if (typeof payload.slug !== 'string' || !payload.slug.trim() || payload.slug.trim().length > 160) {
        throw new AppError('slug debe ser texto y no puede estar vacío', 400, 'VALIDATION_ERROR');
      }
    }

    if (hasOwn(payload, 'status') && !ALLOWED_STATUSES.includes(payload.status)) {
      throw new AppError(
        'status debe ser available, reserved, sold o draft',
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  async #ensureValidRelations(payload) {
    for (const relation of RELATIONS) {
      const { field, Model, label } = relation;

      if (!hasOwn(payload, field)) continue;

      const id = payload[field];
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError(`${field} debe ser un MongoId válido`, 400, 'INVALID_ID');
      }

      let exists;
      if (field === 'seller') {
        const sellerProfile = await Seller.findById(id).select('user');
        if (!sellerProfile) {
          throw new AppError(`El ${label} asociado no existe`, 404, 'NOT_FOUND');
        }

        const user = await User.findById(sellerProfile.user).populate('role', 'name');
        if (!user || !user.role || user.role.name !== 'seller') {
          throw new AppError(
            'El usuario asociado al vendedor debe tener el rol seller',
            403,
            'INVALID_ROLE'
          );
        }
        exists = true;
      } else {
        exists = await Model.exists({ _id: id });
      }

      if (!exists) {
        throw new AppError(`La ${label} asociada no existe`, 404, 'NOT_FOUND');
      }
    }
  }

  async #buildUniqueSlug(value, excludeId) {
    const baseSlug = generateSlug(String(value || '').trim());

    if (!baseSlug) {
      throw new AppError(
        'No se pudo generar un slug válido a partir del nombre',
        400,
        'VALIDATION_ERROR'
      );
    }

    let candidate = baseSlug;
    let suffix = 1;

    while (await productRepository.slugExists(candidate, excludeId)) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }
}

module.exports = new ProductService();