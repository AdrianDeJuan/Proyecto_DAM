const User = require('../models/user.model');
require('../models/role.model');
require('../models/location.model');
require('../models/profile.model');

class UserRepository {
  #populate(query) {
    return query
      .populate('roles', 'name description permissions isActive deletedAt')
      .populate({
        path: 'profile',
        populate: {
          path: 'location',
          select: 'city street postalCode isActive deletedAt'
        }
      });
  }

  async getAll() {
    return this.#populate(
      User.find({ deletedAt: null }).sort({ createdAt: -1 })
    ).lean();
  }

  async getDeleted() {
    return this.#populate(
      User.find({ deletedAt: { $type: 'date' } }).sort({ deletedAt: -1 })
    ).lean();
  }

  async getDeletedById(id) {
    return this.#populate(User.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    })).lean();
  }

  async getById(id) {
    return this.#populate(User.findOne({
      _id: id,
      deletedAt: null
    })).lean();
  }

  async emailExists(email, excludeId) {
    const filter = { email: email.trim().toLowerCase() };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await User.exists(filter));
  }

  async getByEmail(email) {
    return this.#populate(User.findOne({
      email: email.trim().toLowerCase(),
      deletedAt: null
    })).lean();
  }

  async create(data) {
    const user = await User.create(data);
    return this.getById(user._id);
  }

  async updateById(id, data) {
    return this.#populate(User.findOneAndUpdate(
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
    return this.#populate(User.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { deletedAt } },
      { new: true }
    )).lean();
  }

  async restoreDeleteById(id) {
    return this.#populate(User.findOneAndUpdate(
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
    return this.#populate(User.findOneAndUpdate(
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

  async deleteById(id) {
    return User.deleteOne({ _id: id });
  }
}

module.exports = new UserRepository();
