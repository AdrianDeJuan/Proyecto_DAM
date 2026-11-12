const Image = require('../models/image.model');

class ImageRepository {
  async getByEntityIds(entityType, entityIds = []) {
    const ids = [...new Set(
      (entityIds || [])
        .filter(Boolean)
        .map((id) => String(id))
    )];

    if (!ids.length) return [];

    return Image.find({
      entityType,
      entityId: { $in: ids },
      deletedAt: null,
      isActive: { $ne: false }
    })
      .sort({
        isMain: -1,
        order: 1,
        createdAt: 1
      })
      .lean();
  }

  async getAll(filter = {}) {
    const query = {
      deletedAt: null
    };

    if (filter.entityId) query.entityId = filter.entityId;
    if (filter.entityType) query.entityType = filter.entityType;

    return Image.find(query)
      .sort({
        isMain: -1,
        order: 1,
        createdAt: 1
      })
      .lean();
  }

  async getById(id) {
    return Image.findOne({
      _id: id,
      deletedAt: null
    }).lean();
  }

  async getDeletedById(id) {
    return Image.findOne({
      _id: id,
      deletedAt: { $type: 'date' }
    }).lean();
  }

  async create(data) {
    return Image.create(data);
  }

  async updateById(id, data) {
    return Image.findOneAndUpdate(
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

  async unsetMainForEntity(entityType, entityId, excludeId) {
    const filter = {
      entityType,
      entityId,
      deletedAt: null,
      isMain: true
    };

    if (excludeId) filter._id = { $ne: excludeId };

    return Image.updateMany(
      filter,
      { $set: { isMain: false } }
    );
  }

  async softDeleteByEntity(entityType, entityId, deletedAt) {
    return Image.updateMany(
      {
        entityType,
        entityId,
        deletedAt: null
      },
      {
        $set: { deletedAt }
      }
    );
  }

  async restoreByEntity(entityType, entityId, deletedAt) {
    if (!deletedAt) return { modifiedCount: 0 };

    return Image.updateMany(
      {
        entityType,
        entityId,
        deletedAt
      },
      {
        $set: { deletedAt: null }
      }
    );
  }

  async softDeleteById(id, deletedAt = new Date()) {
    return Image.findOneAndUpdate(
      {
        _id: id,
        deletedAt: null
      },
      { $set: { deletedAt } },
      { new: true }
    ).lean();
  }

  async restoreDeleteById(id) {
    return Image.findOneAndUpdate(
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
    return Image.findOneAndUpdate(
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
}

module.exports = new ImageRepository();
