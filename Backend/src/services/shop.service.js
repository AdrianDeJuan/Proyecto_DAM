const shopRepository = require('../repositories/shop.repository');
const imageRepository = require('../repositories/image.repository');
const AppError = require('../utils/app-error');

const HOME_PRODUCTS_LIMIT = 8;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

function toPublicImage(image) {
  return {
    _id: image._id,
    url: image.url,
    isMain: image.isMain,
    order: image.order
  };
}

function toPublicSeller(seller) {
  if (!seller) return null;

  const displayName = seller.displayName || seller.user?.profile?.name || 'Vendedor';
  return {
    _id: seller._id,
    displayName,
    bio: seller.bio || '',
    trustScore: seller.trustScore,
    trustLevel: seller.trustLevel,
    totalSales: seller.totalSales,
    isVerified: seller.isVerified
  };
}

function toPublicProduct(product, includeVariants = false) {
  const publicProduct = { ...product };
  delete publicProduct.deletedAt;
  delete publicProduct.isActive;
  delete publicProduct.status;
  delete publicProduct.updatedAt;

  if (!includeVariants) delete publicProduct.variants;

  return {
    ...publicProduct,
    seller: toPublicSeller(product.seller),
    images: (product.images || []).map(toPublicImage)
  };
}

function attachImagesByEntity(records, images, fieldName = 'images') {
  const imageMap = new Map();

  images.forEach((image) => {
    const key = String(image.entityId);
    const current = imageMap.get(key) || [];
    current.push(image);
    imageMap.set(key, current);
  });

  return records.map((record) => ({
    ...record,
    [fieldName]: (imageMap.get(String(record._id)) || []).map(toPublicImage)
  }));
}

function normalizeVariantAttributeFilter(attributes, definitions) {
  const normalized = {};
  const definitionsByKey = new Map(
    definitions.map((definition) => [definition.key, definition])
  );

  Object.entries(attributes || {}).forEach(([key, rawValue]) => {
    const definition = definitionsByKey.get(key);
    if (!definition) {
      throw new AppError(
        `El atributo de variante "${key}" no existe en la categoría seleccionada`,
        400,
        'UNKNOWN_VARIANT_ATTRIBUTE'
      );
    }

    switch (definition.type) {
      case 'text':
      case 'textarea':
        normalized[key] = rawValue.trim();
        break;
      case 'select':
        if (!definition.options.includes(rawValue)) {
          throw new AppError(
            `El valor "${rawValue}" no es válido para el atributo "${definition.label}"`,
            400,
            'INVALID_VARIANT_ATTRIBUTE_VALUE'
          );
        }
        normalized[key] = rawValue;
        break;
      case 'number': {
        const numericValue = Number(rawValue);
        if (!Number.isFinite(numericValue)) {
          throw new AppError(
            `El filtro "${definition.label}" debe ser numérico`,
            400,
            'INVALID_VARIANT_ATTRIBUTE_VALUE'
          );
        }
        normalized[key] = numericValue;
        break;
      }
      case 'boolean':
        if (rawValue !== 'true' && rawValue !== 'false') {
          throw new AppError(
            `El filtro "${definition.label}" debe ser true o false`,
            400,
            'INVALID_VARIANT_ATTRIBUTE_VALUE'
          );
        }
        normalized[key] = rawValue === 'true';
        break;
      default:
        throw new AppError(
          `El tipo del atributo "${definition.label}" no permite filtrado`,
          400,
          'INVALID_VARIANT_ATTRIBUTE_TYPE'
        );
    }
  });

  return normalized;
}

class ShopService {
  async getHome() {
    const categories = await shopRepository.getActiveCategories();
    const categoryImages = categories.length
      ? await imageRepository.getByEntityIds(
        'Category',
        categories.map((category) => category._id)
      )
      : [];

    const latestResult = await this.getProducts({
      page: DEFAULT_PAGE,
      limit: HOME_PRODUCTS_LIMIT,
      sort: 'newest',
      variantAttributes: {}
    });

    return {
      categories: attachImagesByEntity(categories, categoryImages),
      latestProducts: latestResult.data
    };
  }

  async getProducts(query) {
    const page = query.page || DEFAULT_PAGE;
    const limit = Math.min(query.limit || DEFAULT_LIMIT, MAX_LIMIT);
    let categoryId = null;
    let variantAttributes = {};

    if (query.category) {
      const category = await shopRepository.findActiveCategoryBySlug(
        query.category.trim().toLowerCase()
      );

      if (!category) {
        throw new AppError('Categoría no encontrada o no disponible', 404, 'CATEGORY_NOT_FOUND');
      }

      categoryId = category._id;
      variantAttributes = normalizeVariantAttributeFilter(
        query.variantAttributes,
        category.variantAttributes || []
      );
    } else if (Object.keys(query.variantAttributes || {}).length) {
      throw new AppError(
        'Debes indicar category para filtrar por atributos de variante',
        400,
        'CATEGORY_REQUIRED_FOR_ATTRIBUTE_FILTERS'
      );
    }

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new AppError(
        'minPrice no puede ser mayor que maxPrice',
        400,
        'INVALID_PRICE_RANGE'
      );
    }

    const { data, total } = await shopRepository.findPublishedProducts({
      categoryId,
      sellerId: query.sellerId || null,
      locationId: query.locationId || null,
      search: query.search || null,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      variantAttributes,
      page,
      limit,
      sort: query.sort || 'newest'
    });

    const productImages = data.length
      ? await imageRepository.getByEntityIds(
        'Product',
        data.map((product) => product._id)
      )
      : [];

    return {
      data: attachImagesByEntity(data, productImages).map((product) => toPublicProduct(product)),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getProductDetails(slug) {
    const product = await shopRepository.findPublishedProductBySlug(
      slug.trim().toLowerCase()
    );

    if (!product) {
      throw new AppError('Producto no encontrado o no disponible', 404, 'PRODUCT_NOT_FOUND');
    }

    const [productImages, variantImages] = await Promise.all([
      imageRepository.getByEntityIds('Product', [product._id]),
      imageRepository.getByEntityIds(
        'Variant',
        product.variants.map((variant) => variant._id)
      )
    ]);

    const productWithImages = {
      ...product,
      images: attachImagesByEntity([{ _id: product._id }], productImages)[0].images,
      variants: attachImagesByEntity(product.variants, variantImages)
    };

    return toPublicProduct(productWithImages, true);
  }
}

module.exports = new ShopService();
