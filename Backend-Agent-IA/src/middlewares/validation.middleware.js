const AppError = require('../utils/app-error');

const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.length ? issue.path.join('.') : source,
      message: issue.message
    }));

    return next(new AppError('Error de validación', 400, 'VALIDATION_ERROR', details));
  }

  if (source === 'query') {
    req.validatedQuery = result.data;
  } else if (source === 'params') {
    req.validatedParams = result.data;
  } else {
    req.validatedBody = result.data;
  }

  return next();
};

module.exports = validate;
