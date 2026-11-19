const mongoose = require('mongoose');
const categoryRepository = require('../repositories/category.repository');
const productRepository = require('../repositories/product.repository');
const imageRepository = require('../repositories/image.repository');
const { Product } = require('../models/product.model');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');
const Variant = require('../models/variant.model');
const { validateAttributeDefinitions, validateAttributeValues } = require('../utils/attribute.util');

const hasOwn = (object, field) => Object.prototype.hasOwnProperty.call(object, field);

const validateId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(
      'ID de categoría inválido',
      400,
      'INVALID_ID'
    );
  }
};

const requireCategory = (category) => {
  if (!category) {
    throw new AppError(
      'Categoría no encontrada',
      404,
      'NOT_FOUND'
    );
  }

  return category;
};

class CategoryService {
  async #withImages(categories) {
    const categoryList = Array.isArray(categories)
      ? categories
      : categories
        ? [categories]
        : [];

    if (!categoryList.length) {
      return Array.isArray(categories) ? [] : null;
    }

    const images = await imageRepository.getByEntityIds(
      'Category',
      categoryList.map((category) => category._id)
    );

    const imagesByCategory = new Map();

    images.forEach((image) => {
      const categoryId = String(image.entityId);
      const currentImages = imagesByCategory.get(categoryId) || [];

      currentImages.push(image);
      imagesByCategory.set(categoryId, currentImages);
    });

    const categoriesWithImages = categoryList.map((category) => ({
      ...category,
      images: imagesByCategory.get(String(category._id)) || []
    }));

    return Array.isArray(categories)
      ? categoriesWithImages
      : categoriesWithImages[0];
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

    return requireCategory(await this.#withImages(category));
  }

  async getBySlug(slug) {
    if (typeof slug !== 'string' || !slug.trim()) {
      throw new AppError(
        'slug es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    const category = await categoryRepository.getBySlug(
      slug.trim().toLowerCase()
    );

    return requireCategory(await this.#withImages(category));
  }

  async create(payload) {
    this.#validatePayload(payload, true);

    const data = {
      ...payload,
      name: payload.name.trim(),
      productAttributes: validateAttributeDefinitions(payload.productAttributes || [], 'productAttributes'),
      variantAttributes: validateAttributeDefinitions(payload.variantAttributes || [], 'variantAttributes')
    };

    if (await categoryRepository.nameExists(data.name)) {
      throw this.#duplicateCategoryNameError();
    }

    data.slug = await this.#buildUniqueSlug(payload.slug || data.name);

    if (data.description !== undefined) {
      data.description = data.description.trim();
    }

    try {
      const category = await categoryRepository.create(data);
      return this.#withImages(category);
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async update(id, payload) {
    validateId(id);
    this.#validatePayload(payload, false);

    const current = requireCategory(await categoryRepository.getById(id));
    const data = { ...payload };

    if (data.name !== undefined) {
      data.name = data.name.trim();

      if (await categoryRepository.nameExists(data.name, id)) {
        throw this.#duplicateCategoryNameError();
      }
    }

    if (data.description !== undefined) {
      data.description = data.description.trim();
    }

    if (hasOwn(payload, 'slug') || hasOwn(payload, 'name')) {
      data.slug = await this.#buildUniqueSlug(
        payload.slug || payload.name || current.name,
        current._id
      );
    }

    if (data.isActive === false) {
      await this.#assertNoProducts(id);
    }

    if (hasOwn(data, 'productAttributes')) {
      data.productAttributes = validateAttributeDefinitions(data.productAttributes, 'productAttributes');
      await this.#assertExistingProductAttributesFit(id, data.productAttributes);
    }

    if (hasOwn(data, 'variantAttributes')) {
      data.variantAttributes = validateAttributeDefinitions(data.variantAttributes, 'variantAttributes');
      await this.#assertExistingVariantAttributesFit(id, data.variantAttributes);
    }

    try {
      const category = await categoryRepository.updateById(id, data);
      return requireCategory(await this.#withImages(category));
    } catch (error) {
      this.#handleDuplicateError(error);
      throw error;
    }
  }

  async softDelete(id) {
    validateId(id);
    requireCategory(await categoryRepository.getById(id));
    await this.#assertNoProducts(id);

    const deletedAt = new Date();
    const category = await categoryRepository.softDeleteById(id, deletedAt);

    requireCategory(category);
    await imageRepository.softDeleteByEntity('Category', id, deletedAt);

    return this.#withImages(category);
  }

  async restoreDelete(id) {
    validateId(id);

    const deletedCategory = requireCategory(
      await categoryRepository.getDeletedById(id)
    );
    const category = await categoryRepository.restoreDeleteById(id);

    requireCategory(category);
    await imageRepository.restoreByEntity(
      'Category',
      id,
      deletedCategory.deletedAt
    );

    return this.#withImages(category);
  }

  async updateIsActive(id, isActive) {
    validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError(
        'isActive debe ser booleano',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (!isActive) {
      requireCategory(await categoryRepository.getById(id));
      await this.#assertNoProducts(id);
    }

    const category = await categoryRepository.updateIsActiveById(id, isActive);

    return requireCategory(await this.#withImages(category));
  }

  async #assertExistingProductAttributesFit(categoryId, definitions) {
    const products = await Product.find({ category: categoryId, deletedAt: null })
      .select('name attributes')
      .lean();

    for (const product of products) {
      try {
        validateAttributeValues(product.attributes || {}, definitions, `atributos del producto ${product.name}`);
      } catch (error) {
        throw new AppError(
          `No se pueden cambiar los atributos de producto: revisa el producto "${product.name}" (${error.message}).`,
          409,
          'CATEGORY_ATTRIBUTES_IN_USE'
        );
      }
    }
  }

  async #assertExistingVariantAttributesFit(categoryId, definitions) {
    const products = await Product.find({ category: categoryId, deletedAt: null })
      .select('_id name')
      .lean();
    const productIds = products.map((product) => product._id);
    const variants = await Variant.find({ product: { $in: productIds }, deletedAt: null })
      .select('sku attributes')
      .lean();

    for (const variant of variants) {
      try {
        validateAttributeValues(variant.attributes || {}, definitions, `atributos de la variante ${variant.sku}`);
      } catch (error) {
        throw new AppError(
          `No se pueden cambiar los atributos de variante: revisa la variante "${variant.sku}" (${error.message}).`,
          409,
          'CATEGORY_ATTRIBUTES_IN_USE'
        );
      }
    }
  }

  async #assertNoProducts(categoryId) {
    const hasProducts = await Product.exists({
      category: categoryId,
      deletedAt: null
    });

    if (hasProducts) {
      throw new AppError(
        'No se puede eliminar o desactivar la categoría porque tiene productos asociados. Cambia o elimina primero esos productos.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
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
      'name',
      'slug',
      'description',
      'productAttributes',
      'variantAttributes',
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
      (typeof payload.name !== 'string' || !payload.name.trim())
    ) {
      throw new AppError(
        'name es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.name !== undefined &&
      (typeof payload.name !== 'string' ||
        payload.name.trim().length < 2 ||
        payload.name.trim().length > 100)
    ) {
      throw new AppError(
        'name debe tener entre 2 y 100 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.slug !== undefined &&
      (typeof payload.slug !== 'string' ||
        !payload.slug.trim() ||
        payload.slug.trim().length > 120)
    ) {
      throw new AppError(
        'slug debe tener entre 1 y 120 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      payload.description !== undefined &&
      (typeof payload.description !== 'string' ||
        payload.description.length > 1000)
    ) {
      throw new AppError(
        'description debe ser texto y no superar 1000 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    for (const field of ['productAttributes', 'variantAttributes']) {
      if (payload[field] !== undefined) {
        validateAttributeDefinitions(payload[field], field);
      }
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

  async #buildUniqueSlug(value, excludeId) {
    const baseSlug = generateSlug(String(value || '').trim());

    if (!baseSlug) {
      throw new AppError(
        'No se pudo generar un slug válido',
        400,
        'VALIDATION_ERROR'
      );
    }

    let slug = baseSlug.slice(0, 120);
    let suffix = 1;

    while (await categoryRepository.slugExists(slug, excludeId)) {
      const suffixText = `-${suffix++}`;
      slug = `${baseSlug.slice(0, 120 - suffixText.length)}${suffixText}`;
    }

    return slug;
  }

  #duplicateCategoryNameError() {
    return new AppError(
      'Ya existe una categoría con ese nombre.',
      409,
      'DUPLICATE_CATEGORY_NAME'
    );
  }

  #handleDuplicateError(error) {
    if (error?.code !== 11000) return;

    if (error.keyPattern?.name || error.keyValue?.name) {
      throw this.#duplicateCategoryNameError();
    }

    if (error.keyPattern?.slug || error.keyValue?.slug) {
      throw new AppError(
        'Ya existe una categoría con ese slug.',
        409,
        'DUPLICATE_SLUG'
      );
    }
  }
}

module.exports = new CategoryService();
