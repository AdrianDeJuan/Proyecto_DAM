function errorHandler(error, _req, res, _next) {
  console.error('[ReVendia Gateway]', error);

  if (res.headersSent) {
    return res.destroy(error);
  }

  return res.status(500).json({
    success: false,
    data: null,
    error: {
      message: 'Error interno del API Gateway.',
      code: 'GATEWAY_INTERNAL_ERROR',
      details: []
    }
  });
}

module.exports = { errorHandler };
