const mongoose = require('mongoose');
const productRepository = require('../repositories/product.repository');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');

const ALLOWED_STATUSES = ['available', 'reserved', 'sold'];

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
  async list({
    page = 1,
    limit = 10,
    search,
    category,
    status,
    seller,
    minPrice,
    maxPrice,
    sortBy = 'createdAt',
    order = 'desc'
  }) {
    const filter = { deletedAt: null };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      filter.$or = [
        { name: regex },
        { description: regex },
        { category: regex },
        { seller: regex }
      ];
    }

    if (category) filter.category = category.trim();
    if (status) filter.status = status;
    if (seller) filter.seller = seller.trim();

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    const allowedSortFields = ['createdAt', 'updatedAt', 'price', 'name'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sort = { [safeSortBy]: order === 'asc' ? 1 : -1 };

    return productRepository.findAll({ filter, page, limit, sort });
  }

  async getById(id) {
    validateId(id);
    return validateProduct(await productRepository.findById(id));
  }

  async getBySlug(slug) {
    const normalizedSlug = slug?.trim().toLowerCase();

    if (!normalizedSlug) {
      throw new AppError('slug es obligatorio', 400, 'VALIDATION_ERROR');
    }

    return validateProduct(await productRepository.findBySlug(normalizedSlug));
  }

  async create(data) {
    if (!data || !Object.keys(data).length) {
      throw new AppError(
        'No se pueden enviar datos vacíos para crear un producto',
        400,
        'VALIDATION_ERROR'
      );
    }

    const productData = { ...data };
    if (!productData.slug && productData.name) {
      productData.slug = generateSlug(productData.name);
    }

    return productRepository.create(productData);
  }

  async update(id, data) {
    validateId(id);

    if (!data || !Object.keys(data).length) {
      throw new AppError(
        'Debes enviar al menos un campo para actualizar',
        400,
        'VALIDATION_ERROR'
      );
    }

    const product = await productRepository.updateById(id, data);
    return validateProduct(product);
  }

  async softDelete(id) {
    validateId(id);

    const product = await productRepository.softDeleteById(id);
    return validateProduct(product);
  }

  async updateIsActive(id, isActive) {
    validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }

    const product = await productRepository.updateIsActiveById(id, isActive);
    return validateProduct(product);
  }

  async changeStatus(id, status) {
    validateId(id);

    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(
        'status debe ser available, reserved o sold',
        400,
        'VALIDATION_ERROR'
      );
    }

    const product = await productRepository.updateStatusById(id, status);
    return validateProduct(product);
  }

  async restoreDelete(id) {
    validateId(id);

    const product = await productRepository.restoreDeleteById(id);
    return validateProduct(product);
  }
}

module.exports = new ProductService();
