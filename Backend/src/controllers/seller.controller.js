const sellerService = require('../services/seller.service');

module.exports = {
  async getAll(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await sellerService.getAll(),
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
        data: await sellerService.getDeleted(),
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
        data: await sellerService.getById(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getByUserId(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await sellerService.getByUserId(req.params.userId),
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
        data: await sellerService.create(req.body),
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
        data: await sellerService.update(req.params.id, req.body),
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
        data: await sellerService.softDelete(req.params.id),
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
        data: await sellerService.restoreDelete(req.params.id),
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
        data: await sellerService.updateIsActive(req.params.id, req.body.isActive),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
