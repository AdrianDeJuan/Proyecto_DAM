const { ZodError } = require('zod');
const AppError = require('../utils/app-error');

const errorHandler = (err,
  _req,
  res,
  _next) => {
  if (
    err instanceof ZodError
  ) {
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

  if (
    err &&
    err.name === 'ValidationError'
  ) {
    return res.status(400).json({
      success: false,
      data: null,
      error: {
        message: 'Error de validación',
        code: 'VALIDATION_ERROR',
        details: Object.values(err.errors || {}).map((item) => ({
          field: item.path,
          message: item.message
        }))
      }
    });
  }

  if (
    err &&
    err.code === 11000
  ) {
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : 'unknown';

    return res.status(409).json({
      success: false,
      data: null,
      error: {
        message: 'Ya existe un registro con ese valor único',
        code: 'DUPLICATE_VALUE',
        details: [{
          field: duplicateField,
          value: err.keyValue ? err.keyValue[duplicateField] : undefined
        }]
      }
    });
  }

  if (
    err &&
    err.name === 'CastError'
  ) {
    return res.status(400).json({
      success: false,
      data: null,
      error: {
        message: 'Valor de identificador inválido',
        code: 'INVALID_ID',
        details: [{
          field: err.path,
          message: err.message
        }]
      }
    });
  }

  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    Object.prototype.hasOwnProperty.call(err, 'body')
  ) {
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

  if (
    err instanceof AppError ||
    (err &&
    Number.isInteger(err.statusCode))
  ) {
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

  console.error(err);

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
