const Variant = require('../models/variant.model');

class VariantRepository {
  #populate(query) {
    return query.populate({
      path: 'product',
      select: 'name slug category seller location status isActive',
      populate: {
        path: 'category',
        select: 'name slug productAttributes variantAttributes isActive deletedAt'
      }
    });
  }

  async getAll() {
    return this.#populate(
      Variant.find({ deletedAt: null }).sort({ createdAt: -1 })
    ).lean();
  }

  async getDeleted() {
    return this.#populate(
      Variant.find({
        deletedAt: { $type: 'date' }
      }).sort({ deletedAt: -1 })
    ).lean();
  }

  async getDeletedById(id) {
    return this.#populate(
      Variant.findOne({
        _id: id,
        deletedAt: { $type: 'date' }
      })
    ).lean();
  }

  async getById(id) {
    return this.#populate(
      Variant.findOne({
        _id: id,
        deletedAt: null
      })
    ).lean();
  }

  async getBySku(sku) {
    return this.#populate(
      Variant.findOne({
        sku: sku.trim(),
        deletedAt: null
      })
    ).lean();
  }

  async skuExists(sku, excludeId) {
    const filter = { sku };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await Variant.exists(filter));
  }

  async getByProductId(productId) {
    return this.#populate(
      Variant.find({
        product: productId,
        deletedAt: null
      }).sort({ createdAt: -1 })
    ).lean();
  }

  async create(data) {
    const variant = await Variant.create(data);
    return this.getById(variant._id);
  }

  async deleteById(id) {
    return Variant.deleteOne({ _id: id });
  }

  async updateById(id, data) {
    return this.#populate(
      Variant.findOneAndUpdate(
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

  async softDeleteById(id, deletedAt = new Date()) {
    return this.#populate(
      Variant.findOneAndUpdate(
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
      Variant.findOneAndUpdate(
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

  async updateIsActiveById(id, isActive) {
    return this.#populate(
      Variant.findOneAndUpdate(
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
      Variant.findOneAndUpdate(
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
}

module.exports = new VariantRepository();
