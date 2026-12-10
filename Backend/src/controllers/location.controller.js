const locationService = require('../services/location.service');

module.exports = {
  async getAll(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await locationService.getAll(),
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
        data: await locationService.getDeleted(),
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
        data: await locationService.getById(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async geocode(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await locationService.geocode(req.body),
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
        data: await locationService.create(req.body),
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
        data: await locationService.update(req.params.id, req.body),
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
        data: await locationService.softDelete(req.params.id),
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
        data: await locationService.restoreDelete(req.params.id),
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
        data: await locationService.updateIsActive(req.params.id, req.body.isActive),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
