const { Product } = require('../models/product.model');

class ProductRepository {
  async findAll({ filter, page, limit, sort }) {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter)
    ]);

    return { items, total };
  }

  async findById(id) {
    return Product.findOne({ _id: id, deletedAt: null }).lean();
  }

  async findBySlug(slug) {
    return Product.findOne({ slug, deletedAt: null }).lean();
  }

  async create(data) {
    const product = await Product.create(data);
    return product.toObject();
  }

  async updateById(id, data) {
    return Product.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: data },
      { new: true, runValidators: true, lean: true }
    );
  }

  async updateIsActiveById(id, isActive) {
    return Product.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { isActive } },
      { new: true, runValidators: true, lean: true }
    );
  }

  async updateStatusById(id, status) {
    return Product.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { status } },
      { new: true, runValidators: true, lean: true }
    );
  }

  async softDeleteById(id) {
    return Product.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true, runValidators: true, lean: true }
    );
  }

  async restoreDeleteById(id) {
    return Product.findOneAndUpdate(
      { _id: id, deletedAt: { $type: 'date' } },
      { $set: { deletedAt: null } },
      { new: true, runValidators: true, lean: true }
    );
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
