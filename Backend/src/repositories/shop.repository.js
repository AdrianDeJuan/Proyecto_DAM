const { Product } = require('../models/product.model');
const Variant = require('../models/variant.model');
const Category = require('../models/category.model');
const Seller = require('../models/seller.model');
const Location = require('../models/location.model');
const User = require('../models/user.model');
const Role = require('../models/role.model');
require('../models/profile.model');

const PUBLIC_PRODUCT_FILTER = {
  deletedAt: null,
  isActive: { $ne: false },
  status: 'available'
};

const PUBLIC_VARIANT_FILTER = {
  deletedAt: null,
  isActive: { $ne: false },
  status: 'available',
  stock: { $gt: 0 }
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class ShopRepository {
  async getActiveCategories() {
    return Category.find({
      deletedAt: null,
      isActive: { $ne: false }
    })
      .select('name slug description productAttributes variantAttributes')
      .sort({ name: 1 })
      .lean();
  }

  async findActiveCategoryBySlug(slug) {
    return Category.findOne({
      slug,
      deletedAt: null,
      isActive: { $ne: false }
    })
      .select('name slug productAttributes variantAttributes')
      .lean();
  }

  async #getActiveRelationIds() {
    const [categoryIds, locationIds, sellerRoleIds] = await Promise.all([
      Category.find({ deletedAt: null, isActive: { $ne: false } }).distinct('_id'),
      Location.find({ deletedAt: null, isActive: { $ne: false } }).distinct('_id'),
      Role.find({
        name: 'seller',
        deletedAt: null,
        isActive: { $ne: false }
      }).distinct('_id')
    ]);

    const activeUserIds = sellerRoleIds.length
      ? await User.find({
        roles: { $in: sellerRoleIds },
        deletedAt: null,
        isActive: { $ne: false },
        status: 'active'
      }).distinct('_id')
      : [];

    const sellerIds = activeUserIds.length
      ? await Seller.find({
        user: { $in: activeUserIds },
        deletedAt: null,
        isActive: { $ne: false }
      }).distinct('_id')
      : [];

    return { categoryIds, locationIds, sellerIds };
  }

  #buildProductFilter({ categoryId, sellerId, locationId, search }, activeIds) {
    const filter = {
      ...PUBLIC_PRODUCT_FILTER,
      category: categoryId || { $in: activeIds.categoryIds },
      seller: sellerId || { $in: activeIds.sellerIds },
      location: locationId || { $in: activeIds.locationIds }
    };

    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: expression },
        { description: expression }
      ];
    }

    return filter;
  }

  #populatePublicProduct(query) {
    return query
      .select('_id name slug description category seller location attributes variants createdAt')
      .populate('category', 'name slug description productAttributes variantAttributes')
      .populate({
        path: 'seller',
        select: 'user displayName bio trustScore trustLevel totalSales isVerified',
        populate: {
          path: 'user',
          select: 'profile',
          populate: {
            path: 'profile',
            select: 'name'
          }
        }
      })
      .populate('location', 'city country publicLatitude publicLongitude approximationRadiusMeters');
  }

  async findPublishedProducts(params) {
    const activeIds = await this.#getActiveRelationIds();
    const productFilter = this.#buildProductFilter(params, activeIds);

    if (
      (params.sellerId && !activeIds.sellerIds.some((id) => String(id) === params.sellerId)) ||
      (params.locationId && !activeIds.locationIds.some((id) => String(id) === params.locationId)) ||
      (params.categoryId && !activeIds.categoryIds.some((id) => String(id) === String(params.categoryId)))
    ) {
      return { data: [], total: 0 };
    }

    const candidateProducts = await Product.find(productFilter)
      .select('_id variants')
      .lean();
    if (!candidateProducts.length) {
      return { data: [], total: 0 };
    }

    const candidateProductIds = candidateProducts.map((product) => product._id);
    const candidateVariantIds = candidateProducts.flatMap((product) => product.variants || []);
    if (!candidateVariantIds.length) {
      return { data: [], total: 0 };
    }

    const variantFilter = {
      ...PUBLIC_VARIANT_FILTER,
      _id: { $in: candidateVariantIds },
      product: { $in: candidateProductIds }
    };

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      variantFilter.price = {};
      if (params.minPrice !== undefined) variantFilter.price.$gte = params.minPrice;
      if (params.maxPrice !== undefined) variantFilter.price.$lte = params.maxPrice;
    }

    Object.entries(params.variantAttributes || {}).forEach(([key, value]) => {
      variantFilter[`attributes.${key}`] = value;
    });

    const summaries = await Variant.aggregate([
      { $match: variantFilter },
      {
        $group: {
          _id: '$product',
          priceFrom: { $min: '$price' },
          priceTo: { $max: '$price' },
          availableVariantsCount: { $sum: 1 }
        }
      }
    ]);

    if (!summaries.length) {
      return { data: [], total: 0 };
    }

    const total = summaries.length;
    const skip = (params.page - 1) * params.limit;
    let products;

    if (params.sort === 'price_asc' || params.sort === 'price_desc') {
      const direction = params.sort === 'price_asc' ? 1 : -1;
      summaries.sort((left, right) => {
        const priceDifference = (left.priceFrom - right.priceFrom) * direction;
        if (priceDifference !== 0) return priceDifference;
        return String(left._id).localeCompare(String(right._id));
      });

      const pageSummaries = summaries.slice(skip, skip + params.limit);
      const pageIds = pageSummaries.map((summary) => summary._id);
      const documents = await this.#populatePublicProduct(
        Product.find({ _id: { $in: pageIds } })
      ).lean();
      const documentsById = new Map(documents.map((product) => [String(product._id), product]));

      products = pageSummaries
        .map((summary) => {
          const product = documentsById.get(String(summary._id));
          return product
            ? {
              ...product,
              priceFrom: summary.priceFrom,
              priceTo: summary.priceTo,
              availableVariantsCount: summary.availableVariantsCount
            }
            : null;
        })
        .filter(Boolean);
    } else {
      const sortOptions = {
        newest: { createdAt: -1, _id: -1 },
        oldest: { createdAt: 1, _id: 1 },
        name_asc: { name: 1, _id: 1 },
        name_desc: { name: -1, _id: -1 }
      };
      const matchingIds = summaries.map((summary) => summary._id);
      const summaryById = new Map(summaries.map((summary) => [String(summary._id), summary]));

      const documents = await this.#populatePublicProduct(
        Product.find({ _id: { $in: matchingIds } })
          .sort(sortOptions[params.sort] || sortOptions.newest)
          .skip(skip)
          .limit(params.limit)
      ).lean();

      products = documents.map((product) => {
        const summary = summaryById.get(String(product._id));
        return {
          ...product,
          priceFrom: summary.priceFrom,
          priceTo: summary.priceTo,
          availableVariantsCount: summary.availableVariantsCount
        };
      });
    }

    return { data: products, total };
  }

  async findPublishedProductBySlug(slug) {
    const activeIds = await this.#getActiveRelationIds();
    if (!activeIds.categoryIds.length || !activeIds.sellerIds.length || !activeIds.locationIds.length) {
      return null;
    }

    const productFilter = {
      ...PUBLIC_PRODUCT_FILTER,
      slug,
      category: { $in: activeIds.categoryIds },
      seller: { $in: activeIds.sellerIds },
      location: { $in: activeIds.locationIds }
    };

    const product = await this.#populatePublicProduct(
      Product.findOne(productFilter)
    ).lean();

    if (!product) return null;

    const variants = await Variant.find({
      ...PUBLIC_VARIANT_FILTER,
      _id: { $in: product.variants || [] },
      product: product._id
    })
      .select('sku attributes price stock')
      .sort({ price: 1, createdAt: 1 })
      .lean();

    if (!variants.length) return null;

    return {
      ...product,
      variants,
      priceFrom: Math.min(...variants.map((variant) => variant.price)),
      priceTo: Math.max(...variants.map((variant) => variant.price)),
      availableVariantsCount: variants.length
    };
  }
}

module.exports = new ShopRepository();
