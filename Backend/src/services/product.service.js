const mongoose = require('mongoose');
const productRepository = require('../repositories/product.repository');
const Variant = require('../models/variant.model');
const imageRepository = require('../repositories/image.repository');
const Category = require('../models/category.model');
const Seller = require('../models/seller.model');
const Location = require('../models/location.model');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const { generateSlug } = require('../utils/slug.util');
const AppError = require('../utils/app-error');
const { validateAttributeValues } = require('../utils/attribute.util');

const ALLOWED_STATUSES = [
  'available',
  'reserved',
  'sold',
  'draft'
];

const ALLOWED_FIELDS = [
  'name',
  'description',
  'category',
  'seller',
  'location',
  'status',
  'slug',
  'attributes'
];

const hasOwn = (object, field) => Object.prototype.hasOwnProperty.call(object, field);

const requireProduct = (product) => {
  if (!product) {
    throw new AppError(
      'Producto no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  return product;
};

class ProductService {
  async #withImages(products) {
    const productList = Array.isArray(products)
      ? products
      : products
        ? [products]
        : [];

    if (!productList.length) {
      return Array.isArray(products) ? [] : null;
    }

    const images = await imageRepository.getByEntityIds(
      'Product',
      productList.map((product) => product._id)
    );
    const imagesByProduct = new Map();

    images.forEach((image) => {
      const productId = String(image.entityId);
      const currentImages = imagesByProduct.get(productId) || [];

      currentImages.push(image);
      imagesByProduct.set(productId, currentImages);
    });

    const productsWithImages = productList.map((product) => ({
      ...product,
      images: imagesByProduct.get(String(product._id)) || []
    }));

    return Array.isArray(products)
      ? productsWithImages
      : productsWithImages[0];
  }

  async getAll() {
    return this.#withImages(await productRepository.getAll());
  }

  async getById(id) {
    this.#validateId(id);
    return requireProduct(
      await this.#withImages(await productRepository.getById(id))
    );
  }

  async getDeleted() {
    return this.#withImages(await productRepository.getDeleted());
  }

  async getBySlug(slug) {
    if (typeof slug !== 'string' || !slug.trim()) {
      throw new AppError(
        'slug es obligatorio',
        400,
        'VALIDATION_ERROR'
      );
    }

    const product = await productRepository.getBySlug(
      slug.trim().toLowerCase()
    );

    return requireProduct(await this.#withImages(product));
  }

  async create(payload) {
    this.#validatePayload(payload, true);
    await this.#ensureValidRelations(payload);

    const category = await Category.findOne({
      _id: payload.category,
      deletedAt: null,
      isActive: { $ne: false }
    }).lean();
    const attributes = validateAttributeValues(
      payload.attributes || {},
      category?.productAttributes || [],
      'attributes del producto'
    );

    if (payload.status && payload.status !== 'draft') {
      throw new AppError(
        'El producto se crea como borrador. Añade al menos una variante antes de publicarlo.',
        409,
        'PRODUCT_REQUIRES_VARIANT'
      );
    }

    const data = {
      ...payload,
      attributes,
      status: 'draft',
      name: payload.name.trim(),
      description: payload.description.trim()
    };

    data.slug = await this.#buildUniqueSlug(data.slug || data.name);

    try {
      const product = await productRepository.create(data);
      return this.#withImages(product);
    } catch (error) {
      this.#handleDuplicateSlug(error);
      throw error;
    }
  }

  async update(id, payload) {
    this.#validateId(id);
    this.#validatePayload(payload, false);

    const current = requireProduct(await productRepository.getById(id));
    const categoryId = hasOwn(payload, 'category')
      ? payload.category
      : this.#relationId(current.category);

    await this.#ensureValidRelations({
      category: categoryId,
      seller: hasOwn(payload, 'seller')
        ? payload.seller
        : this.#relationId(current.seller),
      location: hasOwn(payload, 'location')
        ? payload.location
        : this.#relationId(current.location)
    });

    const category = await Category.findOne({
      _id: categoryId,
      deletedAt: null,
      isActive: { $ne: false }
    }).lean();
    const attributes = validateAttributeValues(
      hasOwn(payload, 'attributes') ? payload.attributes : (current.attributes || {}),
      category?.productAttributes || [],
      'attributes del producto'
    );

    const currentCategoryId = this.#relationId(current.category);
    if (String(categoryId) !== String(currentCategoryId)) {
      await this.#assertExistingVariantsFitCategory(id, category?.variantAttributes || []);
    }

    const data = { ...payload, attributes };

    if (data.status === 'available') {
      const hasAvailableVariant = await Variant.exists({
        product: id,
        deletedAt: null,
        isActive: { $ne: false },
        status: 'available'
      });
      if (!hasAvailableVariant) {
        throw new AppError(
          'Añade al menos una variante activa y disponible antes de publicar el producto.',
          409,
          'PRODUCT_REQUIRES_VARIANT'
        );
      }
    }

    if (data.name !== undefined) data.name = data.name.trim();
    if (data.description !== undefined) data.description = data.description.trim();

    if (hasOwn(payload, 'slug') || hasOwn(payload, 'name')) {
      data.slug = await this.#buildUniqueSlug(
        payload.slug || payload.name || current.name,
        current._id
      );
    }

    try {
      const product = await productRepository.updateById(id, data);
      return requireProduct(await this.#withImages(product));
    } catch (error) {
      this.#handleDuplicateSlug(error);
      throw error;
    }
  }

  async softDelete(id) {
    this.#validateId(id);
    requireProduct(await productRepository.getById(id));
    await this.#assertNoVariants(id);

    const deletedAt = new Date();
    const product = await productRepository.softDeleteById(id, deletedAt);

    requireProduct(product);
    await imageRepository.softDeleteByEntity('Product', id, deletedAt);

    return this.#withImages(product);
  }

  async updateIsActive(id, isActive) {
    this.#validateId(id);

    if (typeof isActive !== 'boolean') {
      throw new AppError(
        'isActive debe ser booleano',
        400,
        'VALIDATION_ERROR'
      );
    }

    const current = requireProduct(await productRepository.getById(id));

    if (isActive) {
      await this.#ensureValidRelations({
        category: this.#relationId(current.category),
        seller: this.#relationId(current.seller),
        location: this.#relationId(current.location)
      });
    }

    return requireProduct(
      await this.#withImages(
        await productRepository.updateIsActiveById(id, isActive)
      )
    );
  }

  async changeStatus(id, status) {
    this.#validateId(id);

    if (!ALLOWED_STATUSES.includes(status)) {
      throw new AppError(
        'status debe ser available, reserved, sold o draft',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (status === 'available') {
      const hasAvailableVariant = await Variant.exists({
        product: id,
        deletedAt: null,
        isActive: { $ne: false },
        status: 'available'
      });

      if (!hasAvailableVariant) {
        throw new AppError(
          'Añade al menos una variante activa y disponible antes de publicar el producto.',
          409,
          'PRODUCT_REQUIRES_VARIANT'
        );
      }
    }

    return requireProduct(
      await this.#withImages(
        await productRepository.updateStatusById(id, status)
      )
    );
  }

  async restoreDelete(id) {
    this.#validateId(id);

    const deletedProduct = requireProduct(
      await productRepository.getDeletedById(id)
    );

    await this.#ensureValidRelations({
      category: this.#relationId(deletedProduct.category),
      seller: this.#relationId(deletedProduct.seller),
      location: this.#relationId(deletedProduct.location)
    });

    const product = await productRepository.restoreDeleteById(id);

    requireProduct(product);
    await imageRepository.restoreByEntity(
      'Product',
      id,
      deletedProduct.deletedAt
    );

    return this.#withImages(product);
  }

  async #assertExistingVariantsFitCategory(productId, definitions) {
    const variants = await Variant.find({ product: productId, deletedAt: null })
      .select('sku attributes')
      .lean();
    const combinations = new Set();

    for (const variant of variants) {
      let normalized;
      try {
        normalized = validateAttributeValues(
          variant.attributes || {},
          definitions,
          `atributos de la variante ${variant.sku}`
        );
      } catch (error) {
        throw new AppError(
          `No se puede cambiar la categoría: la variante "${variant.sku}" no cumple los atributos de la nueva categoría (${error.message}).`,
          409,
          'PRODUCT_CATEGORY_ATTRIBUTES_IN_USE'
        );
      }

      if (Object.keys(normalized).length) {
        const signature = JSON.stringify(Object.keys(normalized).sort().reduce((result, key) => {
          result[key] = normalized[key];
          return result;
        }, {}));
        if (combinations.has(signature)) {
          throw new AppError(
            `No se puede cambiar la categoría: la nueva configuración produciría variantes duplicadas (${variant.sku}).`,
            409,
            'PRODUCT_CATEGORY_DUPLICATE_VARIANTS'
          );
        }
        combinations.add(signature);
      }
    }
  }

  async #assertNoVariants(productId) {
    const hasVariants = await Variant.exists({
      product: productId,
      deletedAt: null
    });

    if (hasVariants) {
      throw new AppError(
        'No se puede eliminar el producto porque tiene variantes asociadas. Elimina primero sus variantes.',
        409,
        'REFERENCE_CONFLICT'
      );
    }
  }

  async #ensureValidRelations(payload) {
    const relations = [
      {
        field: 'category',
        Model: Category,
        label: 'categoría'
      },
      {
        field: 'location',
        Model: Location,
        label: 'ubicación'
      }
    ];

    for (const relation of relations) {
      const { field, Model, label } = relation;

      if (!hasOwn(payload, field)) continue;

      if (!mongoose.isObjectIdOrHexString(payload[field])) {
        throw new AppError(
          `${field} debe ser un MongoId válido`,
          400,
          'INVALID_ID'
        );
      }

      const exists = await Model.exists({
        _id: payload[field],
        deletedAt: null,
        isActive: { $ne: false }
      });

      if (!exists) {
        throw new AppError(
          `La ${label} asociada no existe o está inactiva`,
          404,
          'RELATED_ENTITY_NOT_FOUND'
        );
      }
    }

    if (hasOwn(payload, 'seller')) {
      if (!mongoose.isObjectIdOrHexString(payload.seller)) {
        throw new AppError(
          'seller debe ser un MongoId válido',
          400,
          'INVALID_ID'
        );
      }

      const seller = await Seller.findOne({
        _id: payload.seller,
        deletedAt: null,
        isActive: { $ne: false }
      }).select('user');

      if (!seller) {
        throw new AppError(
          'El vendedor asociado no existe o está inactivo',
          404,
          'RELATED_ENTITY_NOT_FOUND'
        );
      }

      const user = await User.findOne({
        _id: seller.user,
        deletedAt: null,
        isActive: { $ne: false },
        // En documentos anteriores a este campo, el default del modelo es 'active'.
        status: { $in: ['active', null] }
      }).populate('roles', 'name isActive deletedAt');

      const hasSellerRole = Array.isArray(user?.roles) && user.roles.some((role) => (
        role?.name === 'seller' && role.isActive !== false && !role.deletedAt
      ));

      if (!user || !hasSellerRole) {
        throw new AppError(
          'El usuario asociado al vendedor debe tener el rol seller activo',
          409,
          'INVALID_SELLER_RELATION'
        );
      }

      if (hasOwn(payload, 'location')) {
        const sellerOwnsLocation = await Location.exists({
          _id: payload.location,
          user: seller.user,
          deletedAt: null,
          isActive: { $ne: false }
        });
        if (!sellerOwnsLocation) {
          throw new AppError(
            'La ubicación seleccionada no pertenece al vendedor del producto o está inactiva.',
            409,
            'LOCATION_NOT_OWNED_BY_SELLER'
          );
        }
      }
    }
  }

  #validateId(id) {
    if (!mongoose.isObjectIdOrHexString(id)) {
      throw new AppError(
        'ID de producto inválido',
        400,
        'INVALID_ID'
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

    const unknown = Object.keys(payload).filter(
      (field) => !ALLOWED_FIELDS.includes(field)
    );

    if (unknown.length) {
      throw new AppError(
        `Campos no permitidos: ${unknown.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (required) {
      for (const field of [
        'name',
        'description',
        'category',
        'seller',
        'location'
      ]) {
        if (!hasOwn(payload, field)) {
          throw new AppError(
            `${field} es obligatorio`,
            400,
            'VALIDATION_ERROR'
          );
        }
      }
    }

    if (
      hasOwn(payload, 'name') &&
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
      hasOwn(payload, 'description') &&
      (typeof payload.description !== 'string' ||
        payload.description.trim().length < 5 ||
        payload.description.trim().length > 2000)
    ) {
      throw new AppError(
        'description debe tener entre 5 y 2000 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      hasOwn(payload, 'slug') &&
      (typeof payload.slug !== 'string' ||
        !payload.slug.trim() ||
        payload.slug.trim().length > 160)
    ) {
      throw new AppError(
        'slug debe tener entre 1 y 160 caracteres',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (
      hasOwn(payload, 'attributes') &&
      (!payload.attributes || typeof payload.attributes !== 'object' || Array.isArray(payload.attributes))
    ) {
      throw new AppError('attributes debe ser un objeto', 400, 'VALIDATION_ERROR');
    }

    if (
      hasOwn(payload, 'status') &&
      !ALLOWED_STATUSES.includes(payload.status)
    ) {
      throw new AppError(
        'status no es válido',
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  #relationId(value) {
    if (!value) return null;
    return String(value._id || value);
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

    let candidate = baseSlug.slice(0, 160);
    let suffix = 1;

    while (await productRepository.slugExists(candidate, excludeId)) {
      const suffixText = `-${suffix++}`;
      candidate = `${baseSlug.slice(0, 160 - suffixText.length)}${suffixText}`;

      if (suffix > 10000) {
        throw new AppError(
          'No se pudo generar un slug único',
          409,
          'SLUG_GENERATION_ERROR'
        );
      }
    }

    return candidate;
  }

  #handleDuplicateSlug(error) {
    if (
      error?.code === 11000 &&
      (error.keyPattern?.slug || error.keyValue?.slug)
    ) {
      throw new AppError(
        'Ya existe un producto con ese slug.',
        409,
        'DUPLICATE_SLUG'
      );
    }
  }
}

module.exports = new ProductService();
