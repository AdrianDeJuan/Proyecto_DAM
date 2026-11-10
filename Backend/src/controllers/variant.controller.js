const variantService = require('../services/variant.service');

module.exports = {
  async getAll(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await variantService.getAll(),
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
        data: await variantService.getDeleted(),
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
        data: await variantService.getById(req.params.id),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getBySku(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await variantService.getBySku(req.params.sku),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async getByProductId(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await variantService.getByProductId(req.params.productId),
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
        data: await variantService.create(req.body),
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
        data: await variantService.update(req.params.id, req.body),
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
        data: await variantService.softDelete(req.params.id),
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
        data: await variantService.restoreDelete(req.params.id),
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
        data: await variantService.updateIsActive(req.params.id, req.body.isActive),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  },
  async changeStatus(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        data: await variantService.changeStatus(req.params.id, req.body.status),
        error: null
      });
    } catch (error) {
      return next(error);
    }
  }
};
