const productService = require('../services/product.service');

const getProducts = async (req, res, next) => {
  try {
    const query = req.validatedQuery || req.query;
    const result = await productService.list(query);
    const { items, total } = result;
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: total ? Math.ceil(total / limit) : 0,
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1
      },
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const product = await productService.getById(req.params.id);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const getProductBySlug = async (req, res, next) => {
  try {
    const product = await productService.getBySlug(req.params.slug);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const product = await productService.create(req.body);
    return res.status(201).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const product = await productService.update(req.params.id, req.body);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const softDeleteProduct = async (req, res, next) => {
  try {
    const product = await productService.softDelete(req.params.id);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const updateProductIsActive = async (req, res, next) => {
  try {
    const product = await productService.updateIsActive(req.params.id, req.body.isActive);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const changeProductStatus = async (req, res, next) => {
  try {
    const product = await productService.changeStatus(req.params.id, req.body.status);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

const restoreDeletedProduct = async (req, res, next) => {
  try {
    const product = await productService.restoreDelete(req.params.id);
    return res.status(200).json({ success: true, data: product, error: null });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  softDeleteProduct,
  updateProductIsActive,
  changeProductStatus,
  restoreDeletedProduct
};
