const slugify = require('slugify');

/**
 * Convierte un texto en un slug normalizado.
 * La comprobación de unicidad se realiza en el service con el repositorio.
 */
const generateSlug = (value) => {
  if (typeof value !== 'string') {
    return '';
  }

  return slugify(value.trim(), {
    lower: true,
    strict: true,
    trim: true
  });
};

module.exports = { generateSlug };
