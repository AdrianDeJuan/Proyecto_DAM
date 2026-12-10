const Location = require('../models/location.model');
require('../models/profile.model');

class LocationRepository {
  #populate(query) {
    return query.populate({
      path: 'user',
      select: 'email roles status isActive deletedAt',
      populate: [
        { path: 'profile', select: 'name' },
        { path: 'roles', select: 'name isActive deletedAt' }
      ]
    });
  }

  async getAll() {
    return this.#populate(
      Location.find({ deletedAt: null }).sort({ city: 1, street: 1 })
    ).lean();
  }

  async getDeleted() {
    return this.#populate(
      Location.find({ deletedAt: { $type: 'date' } }).sort({ deletedAt: -1 })
    ).lean();
  }

  async getDeletedById(id) {
    return this.#populate(Location.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    })).lean();
  }

  async getById(id) {
    return this.#populate(Location.findOne({
      _id: id,
      deletedAt: null
    })).lean();
  }

  async create(data) {
    const location = await Location.create(data);
    return this.getById(location._id);
  }

  async updateById(id, data) {
    return this.#populate(Location.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: data },
      { new: true, runValidators: true }
    )).lean();
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return this.#populate(Location.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt } },
      { new: true }
    )).lean();
  }

  async restoreDeleteById(id) {
    return this.#populate(Location.findOneAndUpdate(
      { _id: id, deletedAt: { $type: 'date' } },
      { $set: { deletedAt: null } },
      { new: true, runValidators: true }
    )).lean();
  }

  async updateIsActiveById(id, isActive) {
    return this.#populate(Location.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { isActive } },
      { new: true, runValidators: true }
    )).lean();
  }
}

module.exports = new LocationRepository();
