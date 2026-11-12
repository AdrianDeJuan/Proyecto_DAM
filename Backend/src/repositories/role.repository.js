const Role = require('../models/role.model');

class RoleRepository {
  async getAll() {
    return Role.find({ deletedAt: null }).sort({ name: 1 }).lean();
  }

  async getDeleted() {
    return Role.find({ deletedAt: { $type: 'date' } }).sort({ deletedAt: -1 }).lean();
  }

  async getDeletedById(id) {
    return Role.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    }).lean();
  }

  async getById(id) {
    return Role.findOne({
      _id: id,
      deletedAt: null
    }).lean();
  }

  async nameExists(name, excludeId) {
    const filter = { name: name.trim().toLowerCase() };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await Role.exists(filter));
  }

  async getByName(name) {
    return Role.findOne({
      name: name.trim().toLowerCase(),
      deletedAt: null
    }).lean();
  }

  async create(data) {
    return Role.create(data);
  }

  async updateById(id, data) {
    return Role.findOneAndUpdate({
      _id: id,
      deletedAt: null
    },
      { $set: data },
      {
        new: true,
        runValidators: true
      }).lean();
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return Role.findOneAndUpdate({
      _id: id,
      deletedAt: null
    },
      { $set: { deletedAt } },
      { new: true }).lean();
  }

  async restoreDeleteById(id) {
    return Role.findOneAndUpdate({
      _id: id,
      deletedAt: { $type: 'date' }
    },
      { $set: { deletedAt: null } },
      {
        new: true,
        runValidators: true
      }).lean();
  }

  async updateIsActiveById(id, isActive) {
    return Role.findOneAndUpdate({
      _id: id,
      deletedAt: null
    },
      { $set: { isActive } },
      {
        new: true,
        runValidators: true
      }).lean();
  }
}

module.exports = new RoleRepository();
