const userService = require('../services/user.service');

module.exports = {
  async getAll(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.getAll(),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getDeleted(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.getDeleted(),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getById(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.getById(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getByEmail(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.getByEmail(req.params.email),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async create(req, res, next) {
    try {
      return res.status(201).json({
        success: true,
        data: await userService.create(req.body),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async update(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.update(req.params.id, req.body),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async softDelete(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.softDelete(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async restoreDelete(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.restoreDelete(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async updateIsActive(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await userService.updateIsActive(req.params.id, req.body.isActive),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
