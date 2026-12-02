const profileService = require('../services/profile.service');
const sellerService = require('../services/seller.service');

module.exports = {
  async getMyProfile(req, res, next) {
    try {
      const profile = await profileService.getMyProfile(req.auth.userId);

      return res.status(200).json({
        success: true,
        data: profile,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },

  async updateMyProfile(req, res, next) {
    try {
      const profile = await profileService.updateMyProfile(
        req.auth.userId,
        req.body
      );

      return res.status(200).json({
        success: true,
        data: profile,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },

  async updateMyAvatar(req, res, next) {
    try {
      const profile = await profileService.updateMyAvatar(
        req.auth.userId,
        req.body.url
      );

      return res.status(200).json({
        success: true,
        data: profile,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },


  async enableSellerProfile(req, res, next) {
    try {
      const result = await sellerService.enableForUser(req.auth.userId, req.body);

      return res.status(201).json({
        success: true,
        data: result,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async removeMyAvatar(req, res, next) {
    try {
      const profile = await profileService.removeMyAvatar(req.auth.userId);

      return res.status(200).json({
        success: true,
        data: profile,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
