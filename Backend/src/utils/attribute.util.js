const AppError = require('./app-error');

const ATTRIBUTE_TYPES = ['text', 'textarea', 'number', 'select', 'boolean'];
const ATTRIBUTE_KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;

function validateAttributeDefinitions(definitions, fieldName = 'attributes') {
  if (!Array.isArray(definitions)) {
    throw new AppError(`${fieldName} debe ser una lista`, 400, 'VALIDATION_ERROR');
  }

  const keys = new Set();

  return definitions.map((definition, index) => {
    if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
      throw new AppError(`${fieldName}[${index}] no es válido`, 400, 'VALIDATION_ERROR');
    }

    const key = typeof definition.key === 'string' ? definition.key.trim() : '';
    const label = typeof definition.label === 'string' ? definition.label.trim() : '';
    const type = definition.type || 'text';
    const required = definition.required === true;
    const options = Array.isArray(definition.options)
      ? [...new Set(definition.options.map((option) => String(option).trim()).filter(Boolean))]
      : [];

    if (!ATTRIBUTE_KEY_PATTERN.test(key)) {
      throw new AppError(
        `${fieldName}[${index}].key debe empezar por una letra y solo puede contener letras, números y guion bajo`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (keys.has(key)) {
      throw new AppError(`La clave de atributo "${key}" está duplicada en ${fieldName}`, 400, 'VALIDATION_ERROR');
    }
    keys.add(key);

    if (!label || label.length > 80) {
      throw new AppError(`${fieldName}[${index}].label es obligatorio y no puede superar 80 caracteres`, 400, 'VALIDATION_ERROR');
    }

    if (!ATTRIBUTE_TYPES.includes(type)) {
      throw new AppError(`${fieldName}[${index}].type no es válido`, 400, 'VALIDATION_ERROR');
    }

    if (type === 'select' && options.length === 0) {
      throw new AppError(`El atributo "${label}" necesita al menos una opción`, 400, 'VALIDATION_ERROR');
    }

    if (type !== 'select' && options.length > 0) {
      throw new AppError(`El atributo "${label}" solo puede tener opciones si es de tipo select`, 400, 'VALIDATION_ERROR');
    }

    return { key, label, type, required, options };
  });
}

function validateAttributeValues(values, definitions, fieldName = 'attributes') {
  const source = values === undefined || values === null ? {} : values;

  if (typeof source !== 'object' || Array.isArray(source) || source instanceof Date) {
    throw new AppError(`${fieldName} debe ser un objeto`, 400, 'VALIDATION_ERROR');
  }

  const configured = Array.isArray(definitions) ? definitions : [];
  const allowedKeys = new Set(configured.map((definition) => definition.key));
  const unknownKeys = Object.keys(source).filter((key) => !allowedKeys.has(key));

  if (unknownKeys.length) {
    throw new AppError(
      `Atributos no permitidos en ${fieldName}: ${unknownKeys.join(', ')}`,
      400,
      'VALIDATION_ERROR'
    );
  }

  const normalized = {};

  for (const definition of configured) {
    const value = source[definition.key];
    const isEmpty = value === undefined || value === null || value === '';

    if (isEmpty) {
      if (definition.required) {
        throw new AppError(`El atributo "${definition.label}" es obligatorio`, 400, 'VALIDATION_ERROR');
      }
      continue;
    }

    switch (definition.type) {
      case 'text':
      case 'textarea':
        if (typeof value !== 'string' || !value.trim()) {
          throw new AppError(`El atributo "${definition.label}" debe ser texto`, 400, 'VALIDATION_ERROR');
        }
        normalized[definition.key] = value.trim();
        break;
      case 'number':
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          throw new AppError(`El atributo "${definition.label}" debe ser numérico`, 400, 'VALIDATION_ERROR');
        }
        normalized[definition.key] = value;
        break;
      case 'select':
        if (typeof value !== 'string' || !definition.options.includes(value)) {
          throw new AppError(`El valor del atributo "${definition.label}" no está entre las opciones permitidas`, 400, 'VALIDATION_ERROR');
        }
        normalized[definition.key] = value;
        break;
      case 'boolean':
        if (typeof value !== 'boolean') {
          throw new AppError(`El atributo "${definition.label}" debe ser verdadero o falso`, 400, 'VALIDATION_ERROR');
        }
        normalized[definition.key] = value;
        break;
      default:
        throw new AppError(`Tipo de atributo no soportado: ${definition.type}`, 400, 'VALIDATION_ERROR');
    }
  }

  return normalized;
}

module.exports = {
  ATTRIBUTE_TYPES,
  validateAttributeDefinitions,
  validateAttributeValues
};
