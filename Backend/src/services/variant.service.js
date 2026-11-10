const mongoose = require('mongoose');
const { randomBytes } = require('crypto');
const Variant = require('../models/variant.model');
const ProductModel = require('../models/product.model');
const variantRepository = require('../repositories/variant.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');
const Product = ProductModel.Product;

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new AppError('ID de variante inválido',
    400,
    'INVALID_ID');
};
const requireVariant = (value) => {
  if (!value) throw new AppError('Variante no encontrada',
    404,
    'NOT_FOUND');
  return value;
};

class VariantService {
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
      'Variant',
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
    return this.#withImages(await variantRepository.getAll());
  }
  async getDeleted() {
    return this.#withImages(await variantRepository.getDeleted());
  }
  async getById(id) {
    validateId(id);
    const variant = await variantRepository.getById(id);
    return requireVariant(await this.#withImages(variant));
  }
  async getBySku(sku) {
    if (typeof sku !== 'string' || !sku.trim()) throw new AppError('sku es obligatorio',
      400,
      'VALIDATION_ERROR');
    const variant = await variantRepository.getBySku(sku.trim());
    return requireVariant(await this.#withImages(variant));
  }
  async getByProductId(productId) {
    validateId(productId);
    const product = await Product.findOne({
      _id: productId,
      deletedAt: null
    });
    if (!product) throw new AppError('Producto no encontrado',
      404,
      'NOT_FOUND');
    return this.#withImages(await variantRepository.getByProductId(productId));
  }
  async create(payload) {
    this.#validatePayload(payload, true);
    const product = await this.#checkProduct(payload.product);
    const sku = payload.sku?.trim() || await this.#generateSku(product);
    const variant = await variantRepository.create({
      ...payload,
      sku
    });
    return this.#withImages(variant);
  }
  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);
    if (payload.product !== undefined) await this.#checkProduct(payload.product);
    const variant = await variantRepository.updateById(id, payload);
    return requireVariant(await this.#withImages(variant));
  }
  async softDelete(id) {
    validateId(id);
    const variant = await variantRepository.softDeleteById(id);
    return requireVariant(await this.#withImages(variant));
  }
  async restoreDelete(id) {
    validateId(id);
    const variant = await variantRepository.restoreDeleteById(id);
    return requireVariant(await this.#withImages(variant));
  }
  async updateIsActive(id, value) {
    validateId(id);
    if (typeof value !== 'boolean') throw new AppError('isActive debe ser booleano',
      400,
      'VALIDATION_ERROR');
    const variant = await variantRepository.updateIsActiveById(id, value);
    return requireVariant(await this.#withImages(variant));
  }
  async changeStatus(id, status) {
    validateId(id);
    if (
      !['available',
        'reserved',
        'sold'].includes(status)
    )
      throw new AppError('status no es válido',
        400,
        'VALIDATION_ERROR');
    const variant = await variantRepository.updateStatusById(id, status);
    return requireVariant(await this.#withImages(variant));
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
    const allowed = ['product',
      'sku',
      'model',
      'color',
      'price',
      'stock',
      'status',
      'extraAttributes',
      'isActive'];
    const unknown = Object.keys(payload).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`,
      400,
      'VALIDATION_ERROR');
    if (
      required &&
      (payload.product === undefined ||
        payload.price === undefined)
    )
      throw new AppError('product y price son obligatorios',
        400,
        'VALIDATION_ERROR');
    if (
      payload.product !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.product)
    )
      throw new AppError('product debe ser un MongoId válido',
        400,
        'INVALID_ID');
    if (
      payload.sku !== undefined &&
      (typeof payload.sku !== 'string' ||
        !payload.sku.trim())
    )
      throw new AppError('sku debe ser texto no vacío',
        400,
        'VALIDATION_ERROR');
    for (const field of ['model', 'color']) {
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
      payload.price !== undefined &&
      (typeof payload.price !== 'number' ||
        !Number.isFinite(payload.price) ||
        payload.price < 0)
    )
      throw new AppError('price debe ser un número mayor o igual que 0',
        400,
        'VALIDATION_ERROR');
    if (
      payload.stock !== undefined &&
      (!Number.isInteger(payload.stock) ||
        payload.stock < 0)
    )
      throw new AppError('stock debe ser un entero mayor o igual que 0',
        400,
        'VALIDATION_ERROR');
    if (
      payload.status !== undefined &&
      !['available',
        'reserved',
        'sold'].includes(payload.status)
    )
      throw new AppError('status no es válido',
        400,
        'VALIDATION_ERROR');
    if (
      payload.extraAttributes !== undefined &&
      (!payload.extraAttributes ||
        typeof payload.extraAttributes !== 'object' ||
        Array.isArray(payload.extraAttributes) ||
        Object.values(payload.extraAttributes).some((value) => typeof value !== 'string'))
    )
      throw new AppError('extraAttributes debe ser un objeto de textos',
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

  async #generateSku(product) {
    const prefix = String(product.slug || product.name || 'PRODUCT')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20) || 'PRODUCT';


    for (let attempt = 0; attempt < 5; attempt += 1) {
      const sku = `${prefix}-${randomBytes(6).toString('hex').toUpperCase()}`;
      if (!(await variantRepository.skuExists(sku))) return sku;
    }

    throw new AppError('No se pudo generar un SKU único. Inténtalo de nuevo.',
      500,
      'SKU_GENERATION_ERROR');
  }

  async #checkProduct(id) {
    const product = await Product.findOne({
      _id: id,
      deletedAt: null,
      isActive: true
    });
    if (!product) throw new AppError('El producto no existe o está inactivo',
      404,
      'NOT_FOUND');
    return product;
  }
}
module.exports = new VariantService();
