const roleService = require('../services/role.service');

module.exports = {
  async getAll(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await roleService.getAll(),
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
        data: await roleService.getDeleted(),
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
        data: await roleService.getById(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getByName(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await roleService.getByName(req.params.name),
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
        data: await roleService.create(req.body),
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
        data: await roleService.update(req.params.id, req.body),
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
        data: await roleService.softDelete(req.params.id),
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
        data: await roleService.restoreDelete(req.params.id),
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
        data: await roleService.updateIsActive(req.params.id, req.body.isActive),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
