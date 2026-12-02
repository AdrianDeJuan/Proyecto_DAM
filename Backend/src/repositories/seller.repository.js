const Seller = require('../models/seller.model');
require('../models/profile.model');
require('../models/role.model');
require('../models/location.model');

class SellerRepository {
  #populate(query) {
    return query.populate({
      path: 'user',
      select: 'email roles status isActive deletedAt',
      populate: [
        {
          path: 'roles',
          select: 'name isActive deletedAt'
        },
        {
          path: 'profile',
          populate: {
            path: 'location',
            select: 'city street postalCode'
          }
        }
      ]
    });
  }

  async getAll() {
    return this.#populate(Seller.find({ deletedAt: null }).sort({ createdAt: -1 })).lean();
  }

  async getDeleted() {
    return this.#populate(Seller.find({ deletedAt: { $type: 'date' } }).sort({ deletedAt: -1 })).lean();
  }

  async getDeletedById(id) {
    return this.#populate(Seller.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    })).lean();
  }

  async getById(id) {
    return this.#populate(Seller.findOne({
      _id: id,
      deletedAt: null
    })).lean();
  }

  async getByUserId(userId) {
    return this.#populate(Seller.findOne({
      user: userId,
      deletedAt: null
    })).lean();
  }

  async create(data) {
    const seller = await Seller.create(data);
    return this.getById(seller._id);
  }

  async updateById(id, data) {
    return this.#populate(Seller.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: data },
      {
        new: true,
        runValidators: true
      }
    )).lean();
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return this.#populate(Seller.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { deletedAt } },
      { new: true }
    )).lean();
  }

  async restoreDeleteById(id) {
    return this.#populate(Seller.findOneAndUpdate(
      {
        _id: id,
        deletedAt: { $type: 'date' }
      },
      { $set: { deletedAt: null } },
      {
        new: true,
        runValidators: true
      }
    )).lean();
  }

  async updateIsActiveById(id, isActive) {
    return this.#populate(Seller.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }
    )).lean();
  }
}

module.exports = new SellerRepository();
