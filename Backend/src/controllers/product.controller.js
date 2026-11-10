const productService = require('../services/product.service');

const getAll = async (_req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.getAll(),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getDeleted = async (_req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.getDeleted(),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.getById(req.params.id),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getProductBySlug = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.getBySlug(req.params.slug),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    return res.status(201).json({
      success: true,
      data: await productService.create(req.body),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.update(req.params.id, req.body),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const softDeleteProduct = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.softDelete(req.params.id),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const updateProductIsActive = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.updateIsActive(req.params.id, req.body.isActive),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const changeProductStatus = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.changeStatus(req.params.id, req.body.status),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const restoreDeletedProduct = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await productService.restoreDelete(req.params.id),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAll,
  getDeleted,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  softDeleteProduct,
  updateProductIsActive,
  changeProductStatus,
  restoreDeletedProduct
};
