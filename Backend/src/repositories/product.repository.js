const { Product } = require('../models/product.model');
const Variant = require('../models/variant.model');

class ProductRepository {
  #populate(query) {
    return query
      .populate('category', 'name slug description isActive')
      .populate({
        path: 'seller',
        select: 'user displayName bio trustScore trustLevel totalSales isVerified',
        populate: {
          path: 'user',
          select: 'name'
        }
      })
      .populate('location', 'city street postalCode');
  }

  // async findAll({
  //   filter = { deletedAt: null },
  //   page = 1,
  //   limit = 10,
  //   sort = { createdAt: -1 },
  //   minPrice,
  //   maxPrice
  // }) {
  //   const skip = (page - 1) * limit;
  //   const hasPriceFilter = minPrice !== undefined || maxPrice !== undefined;
  //   const priceFilter = {};

  //   if (minPrice !== undefined) priceFilter.$gte = minPrice;
  //   if (maxPrice !== undefined) priceFilter.$lte = maxPrice;

  //   const variantFilter = hasPriceFilter ? { price: priceFilter } : {};
  //   let productFilter = { ...filter };

  //   // El precio pertenece a Variant, no al esquema Product.
  //   if (hasPriceFilter) {
  //     const productIds = await Variant.distinct('product', variantFilter);

  //     if (productIds.length === 0) {
  //       return { items: [], total: 0 };
  //     }

  //     productFilter._id = { $in: productIds };
  //   }

  //   // Para ordenar por precio se usa el precio de una de las variantes del producto.
  //   if (sort.price) {
  //     const variants = await Variant.find(variantFilter)
  //       .select('product price')
  //       .sort({ price: sort.price, createdAt: 1 })
  //       .lean();

  //     const productIds = [];
  //     const seenIds = new Set();

  //     for (const variant of variants) {
  //       const id = String(variant.product);
  //       if (!seenIds.has(id)) {
  //         seenIds.add(id);
  //         productIds.push(variant.product);
  //       }
  //     }

  //     if (productIds.length === 0) {
  //       return { items: [], total: 0 };
  //     }

  //     productFilter._id = { $in: productIds };

  //     const [products, total] = await Promise.all([
  //       this.#populate(Product.find(productFilter)).lean(),
  //       Product.countDocuments(productFilter)
  //     ]);

  //     const position = new Map(
  //       productIds.map((id, index) => [String(id), index])
  //     );

  //     products.sort(
  //       (first, second) =>
  //         position.get(String(first._id)) - position.get(String(second._id))
  //     );

  //     return { items: products.slice(skip, skip + limit), total };
  //   }

  //   const [items, total] = await Promise.all([
  //     this.#populate(
  //       Product.find(productFilter).sort(sort).skip(skip).limit(limit)
  //     ).lean(),
  //     Product.countDocuments(productFilter)
  //   ]);

  //   return { items, total };
  // }

  async findAll() {
    const items = await Product.find({ deletedAt: null })
      .sort({ createdAt: -1 }) // Opcional: ordenados del más nuevo al más antiguo
      .lean(); // Devuelve objetos planos de JavaScript

    return items;
  }

  async findById(id) {
    return this.#populate(
      Product.findOne({ _id: id, deletedAt: null })
    ).lean();
  }

  async findBySlug(slug) {
    return this.#populate(
      Product.findOne({ slug, deletedAt: null })
    ).lean();
  }

  async create(data) {
    const product = await Product.create(data);
    return this.findById(product._id);
  }

  async updateById(id, data) {
    return this.#populate(
      Product.findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: data },
        { new: true, runValidators: true }
      )
    ).lean();
  }

  async updateIsActiveById(id, isActive) {
    return this.#populate(
      Product.findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: { isActive } },
        { new: true, runValidators: true }
      )
    ).lean();
  }

  async updateStatusById(id, status) {
    return this.#populate(
      Product.findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: { status } },
        { new: true, runValidators: true }
      )
    ).lean();
  }

  async softDeleteById(id) {
    return this.#populate(
      Product.findOneAndUpdate(
        { _id: id, deletedAt: null },
        { $set: { deletedAt: new Date() } },
        { new: true, runValidators: true }
      )
    ).lean();
  }

  async restoreDeleteById(id) {
    return this.#populate(
      Product.findOneAndUpdate(
        { _id: id, deletedAt: { $type: 'date' } },
        { $set: { deletedAt: null } },
        { new: true, runValidators: true }
      )
    ).lean();
  }

  async slugExists(slug, excludeId) {
    const filter = { slug };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await Product.exists(filter));
  }

  // Uso exclusivo de los comandos seed:clear y seed:reset; no está expuesto por HTTP.
  async deleteAll() {
    return Product.deleteMany({});
  }

  async insertMany(products) {
    return Product.insertMany(products);
  }
}

module.exports = new ProductRepository();
