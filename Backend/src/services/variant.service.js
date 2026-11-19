const mongoose = require('mongoose');
const variantRepository = require('../repositories/variant.repository');
const imageRepository = require('../repositories/image.repository');
const { Product } = require('../models/product.model');
require('../models/category.model');
const Variant = require('../models/variant.model');
const AppError = require('../utils/app-error');
const { generateUniqueSku } = require('../utils/sku.util');
const { validateAttributeValues } = require('../utils/attribute.util');

const ALLOWED_STATUSES = ['available', 'reserved', 'sold'];

const requireVariant = (variant) => {
  if (!variant) {
    throw new AppError('Variante no encontrada', 404, 'NOT_FOUND');
  }
  return variant;
};

class VariantService {
  async #withImages(variants) {
    const variantList = Array.isArray(variants)
      ? variants
      : variants
        ? [variants]
        : [];

    if (!variantList.length) return Array.isArray(variants) ? [] : null;

    const images = await imageRepository.getByEntityIds(
      'Variant',
      variantList.map((variant) => variant._id)
    );
    const imagesByVariant = new Map();

    images.forEach((image) => {
      const variantId = String(image.entityId);
      const currentImages = imagesByVariant.get(variantId) || [];
      currentImages.push(image);
      imagesByVariant.set(variantId, currentImages);
    });

    const result = variantList.map((variant) => ({
      ...variant,
      images: imagesByVariant.get(String(variant._id)) || []
    }));

    return Array.isArray(variants) ? result : result[0];
  }

  async getAll() {
    return this.#withImages(await variantRepository.getAll());
  }

  async getDeleted() {
    return this.#withImages(await variantRepository.getDeleted());
  }

  async getById(id) {
    this.#validateId(id, 'variante');
    return requireVariant(await this.#withImages(await variantRepository.getById(id)));
  }

  async getBySku(sku) {
    if (typeof sku !== 'string' || !sku.trim() || sku.trim().length > 100) {
      throw new AppError('sku debe ser un texto válido de hasta 100 caracteres', 400, 'VALIDATION_ERROR');
    }
    return requireVariant(await this.#withImages(await variantRepository.getBySku(sku.trim().toUpperCase())));
  }

  async getByProductId(productId) {
    this.#validateId(productId, 'producto');
    const product = await Product.findOne({ _id: productId, deletedAt: null });

    if (!product) {
      throw new AppError('Producto no encontrado', 404, 'RELATED_ENTITY_NOT_FOUND');
    }

    return this.#withImages(await variantRepository.getByProductId(productId));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const product = await this.#checkProduct(payload.product);
    const attributes = validateAttributeValues(
      payload.attributes || {},
      product.category?.variantAttributes || [],
      'attributes de la variante'
    );
    if (Object.keys(attributes).length) {
      await this.#assertUniqueAttributeCombination(product._id, attributes);
    }

    const data = this.#normalizePayload({ ...payload, attributes });
    delete data.imageUrls;

    let variant;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const sku = data.sku || generateUniqueSku(product);
      if (await variantRepository.skuExists(sku)) {
        if (data.sku) throw this.#duplicateSkuError();
        continue;
      }

      try {
        variant = await variantRepository.create({ ...data, sku });
        break;
      } catch (error) {
        if (error?.code === 11000 && !data.sku) continue;
        this.#handleDuplicateKey(error);
        throw error;
      }
    }

    if (!variant) {
      throw new AppError('No se pudo generar un SKU único. Inténtalo de nuevo.', 500, 'SKU_GENERATION_ERROR');
    }

    try {
      const result = await Product.updateOne(
        { _id: product._id, deletedAt: null },
        { $addToSet: { variants: variant._id } }
      );

      if (!result.matchedCount) {
        throw new AppError('No se pudo asociar la variante al producto', 409, 'VARIANT_LINK_ERROR');
      }
    } catch (error) {
      await variantRepository.deleteById(variant._id).catch(() => null);
      throw error;
    }

    return this.#withImages(await variantRepository.getById(variant._id));
  }

  async update(id, payload) {
    this.#validateId(id, 'variante');
    this.#validatePayload(payload, false);

    if (Object.prototype.hasOwnProperty.call(payload, 'product')) {
      throw new AppError('No se puede cambiar el producto al que pertenece una variante.', 400, 'VALIDATION_ERROR');
    }

    const current = requireVariant(await variantRepository.getById(id));
    const productId = String(current.product?._id || current.product);
    const product = await this.#checkProduct(productId, true);
    const attributes = validateAttributeValues(
      Object.prototype.hasOwnProperty.call(payload, 'attributes')
        ? payload.attributes
        : (current.attributes || {}),
      product.category?.variantAttributes || [],
      'attributes de la variante'
    );

    if (Object.prototype.hasOwnProperty.call(payload, 'attributes') && Object.keys(attributes).length) {
      await this.#assertUniqueAttributeCombination(product._id, attributes, id);
    }

    const data = this.#normalizePayload({ ...payload, attributes });
    try {
      const variant = await variantRepository.updateById(id, data);
      return requireVariant(await this.#withImages(variant));
    } catch (error) {
      this.#handleDuplicateKey(error);
      throw error;
    }
  }

  async softDelete(id) {
    this.#validateId(id, 'variante');
    requireVariant(await variantRepository.getById(id));

    const deletedAt = new Date();
    const variant = await variantRepository.softDeleteById(id, deletedAt);
    requireVariant(variant);
    await imageRepository.softDeleteByEntity('Variant', id, deletedAt);
    // La referencia se conserva en Product.variants para poder restaurarla sin perder la relación.
    return this.#withImages(variant);
  }

  async restoreDelete(id) {
    this.#validateId(id, 'variante');
    const deletedVariant = requireVariant(await variantRepository.getDeletedById(id));
    const productId = String(deletedVariant.product?._id || deletedVariant.product);
    const product = await this.#checkProduct(productId, true);
    const attributes = validateAttributeValues(
      deletedVariant.attributes || {},
      product.category?.variantAttributes || [],
      'attributes de la variante'
    );
    if (Object.keys(attributes).length) {
      await this.#assertUniqueAttributeCombination(product._id, attributes, id);
    }

    const variant = await variantRepository.restoreDeleteById(id);
    requireVariant(variant);
    await Product.updateOne(
      { _id: product._id, deletedAt: null },
      { $addToSet: { variants: variant._id } }
    );
    await imageRepository.restoreByEntity('Variant', id, deletedVariant.deletedAt);
    return this.#withImages(variant);
  }

  async updateIsActive(id, isActive) {
    this.#validateId(id, 'variante');
    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }

    const current = requireVariant(await variantRepository.getById(id));
    if (isActive) {
      await this.#checkProduct(String(current.product?._id || current.product), true);
    }

    return requireVariant(await this.#withImages(await variantRepository.updateIsActiveById(id, isActive)));
  }

  async changeStatus(id, status) {
    this.#validateId(id, 'variante');
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError('status debe ser available, reserved o sold', 400, 'VALIDATION_ERROR');
    }

    return requireVariant(await this.#withImages(await variantRepository.updateStatusById(id, status)));
  }

  async #checkProduct(id, requireActive = true) {
    this.#validateId(id, 'producto');
    const filter = { _id: id, deletedAt: null };
    if (requireActive) filter.isActive = { $ne: false };

    const product = await Product.findOne(filter)
      .populate('category', 'name slug productAttributes variantAttributes isActive deletedAt');

    if (!product || !product.category || product.category.deletedAt || product.category.isActive === false) {
      throw new AppError(
        requireActive ? 'El producto o su categoría no existen o están inactivos' : 'Producto no encontrado',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    return product;
  }

  async #assertUniqueAttributeCombination(productId, attributes, excludeId) {
    const filter = { product: productId, deletedAt: null };
    if (excludeId) filter._id = { $ne: excludeId };
    const existing = await Variant.find(filter).select('_id attributes').lean();
    const signature = this.#attributeSignature(attributes);

    if (existing.some((variant) => this.#attributeSignature(variant.attributes || {}) === signature)) {
      throw new AppError(
        'Ya existe una variante con esa misma combinación de atributos para este producto.',
        409,
        'DUPLICATE_VARIANT_ATTRIBUTES'
      );
    }
  }

  #attributeSignature(attributes) {
    return JSON.stringify(Object.keys(attributes || {}).sort().reduce((result, key) => {
      result[key] = attributes[key];
      return result;
    }, {}));
  }

  #validateId(id, label = 'variante') {
    if (!mongoose.isObjectIdOrHexString(id)) {
      throw new AppError(`ID de ${label} inválido`, 400, 'INVALID_ID');
    }
  }

  #normalizePayload(payload) {
    const data = { ...payload };
    if (data.sku !== undefined) data.sku = data.sku.trim().toUpperCase();
    if (data.attributes === undefined) data.attributes = {};
    return data;
  }

  #validatePayload(payload, required) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Object.keys(payload).length) {
      throw new AppError('Debes enviar un objeto con datos', 400, 'VALIDATION_ERROR');
    }

    const allowed = ['product', 'sku', 'price', 'stock', 'status', 'attributes', 'isActive'];
    const unknown = Object.keys(payload).filter((field) => !allowed.includes(field));
    if (unknown.length) {
      throw new AppError(`Campos no permitidos: ${unknown.join(', ')}`, 400, 'VALIDATION_ERROR');
    }

    if (required && (payload.product === undefined || payload.price === undefined)) {
      throw new AppError('product y price son obligatorios', 400, 'VALIDATION_ERROR');
    }
    if (payload.product !== undefined && !mongoose.isObjectIdOrHexString(payload.product)) {
      throw new AppError('product debe ser un MongoId válido', 400, 'INVALID_ID');
    }
    if (payload.sku !== undefined && (typeof payload.sku !== 'string' || !payload.sku.trim() || payload.sku.trim().length > 100)) {
      throw new AppError('sku debe tener entre 1 y 100 caracteres', 400, 'VALIDATION_ERROR');
    }
    if (payload.price !== undefined && (typeof payload.price !== 'number' || !Number.isFinite(payload.price) || payload.price < 0)) {
      throw new AppError('price debe ser un número mayor o igual que 0', 400, 'VALIDATION_ERROR');
    }
    if (payload.stock !== undefined && (!Number.isInteger(payload.stock) || payload.stock < 0)) {
      throw new AppError('stock debe ser un entero mayor o igual que 0', 400, 'VALIDATION_ERROR');
    }
    if (payload.status !== undefined && !ALLOWED_STATUSES.includes(payload.status)) {
      throw new AppError('status no es válido', 400, 'VALIDATION_ERROR');
    }
    if (payload.attributes !== undefined && (!payload.attributes || typeof payload.attributes !== 'object' || Array.isArray(payload.attributes))) {
      throw new AppError('attributes debe ser un objeto', 400, 'VALIDATION_ERROR');
    }
    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') {
      throw new AppError('isActive debe ser booleano', 400, 'VALIDATION_ERROR');
    }
  }

  #duplicateSkuError() {
    return new AppError('Ya existe una variante con ese SKU.', 409, 'DUPLICATE_SKU');
  }

  #handleDuplicateKey(error) {
    if (error?.code === 11000 && (error.keyPattern?.sku || error.keyValue?.sku)) {
      throw this.#duplicateSkuError();
    }
  }
}

module.exports = new VariantService();
