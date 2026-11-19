const { Product } = require('../models/product.model');
require('../models/profile.model');
require('../models/variant.model');
require('../models/category.model');

class ProductRepository {
  #populate(query) {
    return query
      .populate('category', 'name slug description productAttributes variantAttributes isActive')
      .populate({
        path: 'seller',
        select: 'user displayName bio trustScore trustLevel totalSales isVerified isActive',
        populate: {
          path: 'user',
          select: 'email',
          populate: {
            path: 'profile',
            select: 'name phone location',
            populate: {
              path: 'location',
              select: 'city street postalCode'
            }
          }
        }
      })
      .populate('location', 'city street postalCode')
      .populate({
        path: 'variants',
        match: { deletedAt: null },
        options: { sort: { createdAt: -1 } }
      });
  }

  async getAll() {
    return this.#populate(
      Product.find({ deletedAt: null }).sort({ createdAt: -1 })
    ).lean();
  }

  async getDeleted() {
    return this.#populate(
      Product.find({
        deletedAt: { $type: 'date' }
      }).sort({ deletedAt: -1 })
    ).lean();
  }

  async getDeletedById(id) {
    return this.#populate(
      Product.findOne({
        _id: id,
        deletedAt: { $type: 'date' }
      })
    ).lean();
  }

  async getById(id) {
    return this.#populate(
      Product.findOne({
        _id: id,
        deletedAt: null
      })
    ).lean();
  }

  async getBySlug(slug) {
    return this.#populate(
      Product.findOne({
        slug,
        deletedAt: null
      })
    ).lean();
  }

  async create(data) {
    const product = await Product.create(data);
    return this.getById(product._id);
  }

  async updateById(id, data) {
    return this.#populate(
      Product.findOneAndUpdate(
        {
          _id: id,
          deletedAt: null
        },
        { $set: data },
        {
          new: true,
          runValidators: true
        }
      )
    ).lean();
  }

  async updateIsActiveById(id, isActive) {
    return this.#populate(
      Product.findOneAndUpdate(
        {
          _id: id,
          deletedAt: null
        },
        { $set: { isActive } },
        {
          new: true,
          runValidators: true
        }
      )
    ).lean();
  }

  async updateStatusById(id, status) {
    return this.#populate(
      Product.findOneAndUpdate(
        {
          _id: id,
          deletedAt: null
        },
        { $set: { status } },
        {
          new: true,
          runValidators: true
        }
      )
    ).lean();
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return this.#populate(
      Product.findOneAndUpdate(
        {
          _id: id,
          deletedAt: null
        },
        { $set: { deletedAt } },
        { new: true }
      )
    ).lean();
  }

  async restoreDeleteById(id) {
    return this.#populate(
      Product.findOneAndUpdate(
        {
          _id: id,
          deletedAt: { $type: 'date' }
        },
        { $set: { deletedAt: null } },
        {
          new: true,
          runValidators: true
        }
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

  // Métodos usados por el seeder.
  async deleteAll() {
    return Product.deleteMany({});
  }

  async insertMany(products) {
    return Product.insertMany(products);
  }
}

module.exports = new ProductRepository();
