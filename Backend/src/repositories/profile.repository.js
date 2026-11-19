const Profile = require('../models/profile.model');
require('../models/location.model');

class ProfileRepository {
  #populate(query) {
    return query.populate({
      path: 'location',
      select: 'city street postalCode isActive deletedAt'
    });
  }

  async getByUserId(userId) {
    return this.#populate(Profile.findOne({
      user: userId,
      deletedAt: null
    })).lean();
  }

  async getDeletedByUserId(userId) {
    return this.#populate(Profile.findOne({
      user: userId,
      deletedAt: { $type: 'date' }
    })).lean();
  }

  async create(data) {
    await Profile.create(data);
    return this.getByUserId(data.user);
  }

  async updateByUserId(userId, data) {
    return this.#populate(Profile.findOneAndUpdate(
      {
        user: userId,
        deletedAt: null
      },
      { $set: data },
      {
        new: true,
        runValidators: true
      }
    )).lean();
  }

  async softDeleteByUserId(userId, deletedAt) {
    return Profile.findOneAndUpdate(
      {
        user: userId,
        deletedAt: null
      },
      { $set: { deletedAt } },
      { new: true }
    ).lean();
  }

  async deleteByUserId(userId) {
    return Profile.deleteOne({ user: userId });
  }

  async restoreByUserId(userId, deletedAt) {
    if (!deletedAt) return null;

    return this.#populate(Profile.findOneAndUpdate(
      {
        user: userId,
        deletedAt
      },
      { $set: { deletedAt: null } },
      {
        new: true,
        runValidators: true
      }
    )).lean();
  }
}

module.exports = new ProfileRepository();
