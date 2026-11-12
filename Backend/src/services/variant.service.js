const mongoose = require('mongoose');
const variantRepository = require('../repositories/variant.repository');
const imageRepository = require('../repositories/image.repository');
const { Product } = require('../models/product.model');
const AppError = require('../utils/app-error');
const { generateUniqueSku } = require('../utils/sku.util');

const ALLOWED_STATUSES = [
  'available',
  'reserved',
  'sold'
];

const requireVariant = (variant) => {
  if (!variant) {
    throw new AppError(
      'Variante no encontrada',
      404,
      'NOT_FOUND'
    );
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

    if (!variantList.length) {
      return Array.isArray(variants) ? [] : null;
    }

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

    const variantsWithImages = variantList.map((variant) => ({
      ...variant,
      images: imagesByVariant.get(String(variant._id)) || []
    }));

    return Array.isArray(variants)
      ? variantsWithImages
      : variantsWithImages[0];
  }

  async getAll() {
    return this.#withImages(await variantRepository.getAll());
  }

  async getDeleted() {
    return this.#withImages(await variantRepository.getDeleted());
  }

  async getById(id) {
    this.#validateId(id);
    return requireVariant(
      await this.#withImages(await variantRepository.getById(id))
    );
  }

  async getBySku(sku) {
    if (
      typeof sku !== 'string' ||
      !sku.trim() ||
      sku.trim().length > 100
    ) {
      throw new AppError(
        'sku debe ser un texto válido de hasta 100 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    return requireVariant(
      await this.#withImages(
        await variantRepository.getBySku(sku.trim().toUpperCase())
      )
    );
  }

  async getByProductId(productId) {
    this.#validateId(productId, 'producto');

    const product = await Product.findOne({
      _id: productId,
      deletedAt: null
    });

    if (!product) {
      throw new AppError(
        'Producto no encontrado',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    return this.#withImages(
      await variantRepository.getByProductId(productId)
    );
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    const product = await this.#checkProduct(payload.product);
    const data = this.#normalizePayload(payload);

    if (data.sku !== undefined) {
      if (await variantRepository.skuExists(data.sku)) {
        throw this.#duplicateSkuError();
      }

      try {
        const variant = await variantRepository.create(data);
        return this.#withImages(variant);
      } catch (error) {
        this.#handleDuplicateKey(error);
        throw error;
      }
    }

    // Se genera y se confirma cada candidato antes de intentar guardarlo.
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const sku = generateUniqueSku(product);

      if (await variantRepository.skuExists(sku)) continue;

      try {
        const variant = await variantRepository.create({
          ...data,
          sku
        });

        return this.#withImages(variant);
      } catch (error) {
        if (error?.code === 11000) continue;
        throw error;
      }
    }

    throw new AppError(
      'No se pudo generar un SKU único. Inténtalo de nuevo.',
      500,
      'SKU_GENERATION_ERROR'
    );
  }

  async update(id, payload) {
    this.#validateId(id, 'variante');
    this.#validatePayload(payload, false);

    const current = requireVariant(await variantRepository.getById(id));
    const nextProductId = payload.product !== undefined
      ? payload.product
      : String(current.product?._id || current.product);

    await this.#checkProduct(nextProductId, true);

    const data = this.#normalizePayload(payload);

    if (data.sku !== undefined) {
      if (await variantRepository.skuExists(data.sku, id)) {
        throw this.#duplicateSkuError();
      }
    }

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

    return this.#withImages(variant);
  }

  async restoreDelete(id) {
    this.#validateId(id, 'variante');

    const deletedVariant = requireVariant(
      await variantRepository.getDeletedById(id)
    );
    await this.#checkProduct(
      String(deletedVariant.product?._id || deletedVariant.product),
      true
    );

    const variant = await variantRepository.restoreDeleteById(id);

    requireVariant(variant);
    await imageRepository.restoreByEntity(
      'Variant',
      id,
      deletedVariant.deletedAt
    );

    return this.#withImages(variant);
  }

  async updateIsActive(id, isActive) {
    this.#validateId(id, 'variante');

    if (typeof isActive !== 'boolean') {
      throw new AppError(
        'isActive debe ser booleano',
        400,
        'VALIDATION_ERROR'
      );
    }

    const current = requireVariant(await variantRepository.getById(id));

    if (isActive) {
      await this.#checkProduct(
        String(current.product?._id || current.product),
        true
      );
    }

    return requireVariant(
      await this.#withImages(
        await variantRepository.updateIsActiveById(id, isActive)
      )
    );
  }

  async changeStatus(id, status) {
    this.#validateId(id, 'variante');

    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(
        'status debe ser available, reserved o sold',
        400,
        'VALIDATION_ERROR'
      );
    }

    return requireVariant(
      await this.#withImages(
        await variantRepository.updateStatusById(id, status)
      )
    );
  }

  async #checkProduct(id, requireActive = true) {
    this.#validateId(id, 'producto');

    const filter = {
      _id: id,
      deletedAt: null
    };

    if (requireActive) {
      filter.isActive = { $ne: false };
    }

    const product = await Product.findOne(filter);

    if (!product) {
      throw new AppError(
        requireActive
          ? 'El producto no existe o está inactivo'
          : 'Producto no encontrado',
        404,
        'RELATED_ENTITY_NOT_FOUND'
      );
    }

    return product;
  }

  #validateId(id, label = 'variante') {
    if (!mongoose.isObjectIdOrHexString(id)) {
      throw new AppError(
        `ID de ${label} inválido`,
        400,
        'INVALID_ID'
      );
    }
  }

  #normalizePayload(payload) {
    const data = { ...payload };

    if (data.sku !== undefined) {
      data.sku = data.sku.trim().toUpperCase();
    }
    if (data.model !== undefined) data.model = data.model.trim();
    if (data.color !== undefined) data.color = data.color.trim();

    return data;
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
      'product',
      'sku',
      'model',
      'color',
      'price',
      'stock',
      'status',
      'extraAttributes',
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
      (payload.product === undefined || payload.price === undefined)
    ) {
      throw new AppError(
        'product y price son obligatorios',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.product !== undefined &&
      !mongoose.isObjectIdOrHexString(payload.product)
    ) {
      throw new AppError(
        'product debe ser un MongoId válido',
        400,
        'INVALID_ID'
      );
    }

    if (
      payload.sku !== undefined &&
      (typeof payload.sku !== 'string' ||
        !payload.sku.trim() ||
        payload.sku.trim().length > 100)
    ) {
      throw new AppError(
        'sku debe tener entre 1 y 100 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.model !== undefined &&
      (typeof payload.model !== 'string' || payload.model.length > 120)
    ) {
      throw new AppError(
        'model debe ser texto y no superar 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.color !== undefined &&
      (typeof payload.color !== 'string' || payload.color.length > 80)
    ) {
      throw new AppError(
        'color debe ser texto y no superar 80 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.price !== undefined &&
      (typeof payload.price !== 'number' ||
        !Number.isFinite(payload.price) ||
        payload.price < 0)
    ) {
      throw new AppError(
        'price debe ser un número mayor o igual que 0',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.stock !== undefined &&
      (!Number.isInteger(payload.stock) || payload.stock < 0)
    ) {
      throw new AppError(
        'stock debe ser un entero mayor o igual que 0',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.status !== undefined &&
      !ALLOWED_STATUSES.includes(payload.status)
    ) {
      throw new AppError(
        'status no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.extraAttributes !== undefined &&
      (!payload.extraAttributes ||
        typeof payload.extraAttributes !== 'object' ||
        Array.isArray(payload.extraAttributes) ||
        Object.values(payload.extraAttributes).some(
          (value) => typeof value !== 'string'
        ))
    ) {
      throw new AppError(
        'extraAttributes debe ser un objeto de textos',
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

  #duplicateSkuError() {
    return new AppError(
      'Ya existe una variante con ese SKU.',
      409,
      'DUPLICATE_SKU'
    );
  }

  #handleDuplicateKey(error) {
    if (
      error?.code === 11000 &&
      (error.keyPattern?.sku || error.keyValue?.sku)
    ) {
      throw this.#duplicateSkuError();
    }
  }
}

module.exports = new VariantService();
