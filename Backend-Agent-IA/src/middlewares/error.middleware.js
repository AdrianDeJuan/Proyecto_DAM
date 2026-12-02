const { ZodError } = require('zod');
const AppError = require('../utils/app-error');

const errorHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      data: null,
      error: {
        message: 'Error de validación',
        code: 'VALIDATION_ERROR',
        details: err.issues.map((issue) => ({
          field: issue.path.length ? issue.path.join('.') : 'request',
          message: issue.message
        }))
      }
    });
  }

  if (err instanceof AppError || Number.isInteger(err?.statusCode)) {
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      data: null,
      error: {
        message: err.message,
        code: err.code || (statusCode === 404 ? 'NOT_FOUND' : 'REQUEST_ERROR'),
        details: Array.isArray(err.details) ? err.details : []
      }
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && Object.hasOwn(err, 'body')) {
    return res.status(400).json({
      success: false,
      data: null,
      error: {
        message: 'El cuerpo JSON no es válido',
        code: 'INVALID_JSON',
        details: []
      }
    });
  }

  console.error('[ReVendia Agent API]', err);
  return res.status(500).json({
    success: false,
    data: null,
    error: {
      message: process.env.NODE_ENV === 'development'
        ? (err.message || 'Error interno del servidor')
        : 'Error interno del servidor',
      code: 'INTERNAL_SERVER_ERROR',
      details: []
    }
  });
};

module.exports = { errorHandler };
