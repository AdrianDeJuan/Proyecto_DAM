const authService = require('../services/auth.service');

module.exports = {
  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);

      return res.status(200).json({
        success: true,
        data: result,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },

  async logout(req, res, next) {
    try {
      const result = await authService.logout(req.auth);

      return res.status(200).json({
        success: true,
        data: result,
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
