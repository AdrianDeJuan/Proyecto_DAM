const shopService = require('../services/shop.service');

const getHome = async (_req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await shopService.getHome(),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const result = await shopService.getProducts(req.validatedQuery);
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

const getProductDetails = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: await shopService.getProductDetails(req.validatedParams.slug),
      error: null
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getHome,
  getProducts,
  getProductDetails
};
