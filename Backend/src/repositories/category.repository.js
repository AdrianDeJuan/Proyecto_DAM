const Category = require('../models/category.model');

class CategoryRepository {
  async getAll() {
    return Category.find({ deletedAt: null })
      .sort({ name: 1 })
      .lean();
  }

  async getDeleted() {
    return Category.find({
      deletedAt: { $type: 'date' }
    })
      .sort({ deletedAt: -1 })
      .lean();
  }

  async getDeletedById(id) {
    return Category.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    }).lean();
  }

  async getById(id) {
    return Category.findOne({
      _id: id,
      deletedAt: null
    }).lean();
  }

  async getBySlug(slug) {
    return Category.findOne({
      slug,
      deletedAt: null
    }).lean();
  }

  async create(data) {
    const category = await Category.create(data);
    return this.getById(category._id);
  }

  async updateById(id, data) {
    return Category.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: data },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return Category.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { deletedAt } },
      { new: true }
    ).lean();
  }

  async restoreDeleteById(id) {
    return Category.findOneAndUpdate(
      {
        _id: id,
        deletedAt: { $type: 'date' }
      },
      { $set: { deletedAt: null } },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async updateIsActiveById(id, isActive) {
    return Category.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }
    ).lean();
  }

  async nameExists(name, excludeId) {
    const filter = { name };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await Category.exists(filter));
  }

  async slugExists(slug, excludeId) {
    const filter = { slug };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await Category.exists(filter));
  }
}

module.exports = new CategoryRepository();
