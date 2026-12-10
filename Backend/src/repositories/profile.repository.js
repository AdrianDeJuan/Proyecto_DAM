const Profile = require('../models/profile.model');

class ProfileRepository {
  async getByUserId(userId) {
    return Profile.findOne({ user: userId, deletedAt: null }).lean();
  }

  async getDeletedByUserId(userId) {
    return Profile.findOne({
      user: userId,
      deletedAt: { $type: 'date' }
    }).lean();
  }

  async create(data) {
    await Profile.create(data);
    return this.getByUserId(data.user);
  }

  async updateByUserId(userId, data) {
    return Profile.findOneAndUpdate(
      { user: userId, deletedAt: null },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();
  }

  async softDeleteByUserId(userId, deletedAt) {
    return Profile.findOneAndUpdate(
      { user: userId, deletedAt: null },
      { $set: { deletedAt } },
      { new: true }
    ).lean();
  }

  async deleteByUserId(userId) {
    return Profile.deleteOne({ user: userId });
  }

  async restoreByUserId(userId, deletedAt) {
    if (!deletedAt) return null;

    return Profile.findOneAndUpdate(
      { user: userId, deletedAt },
      { $set: { deletedAt: null } },
      { new: true, runValidators: true }
    ).lean();
  }
}

module.exports = new ProfileRepository();
