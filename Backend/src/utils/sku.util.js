const { randomBytes } = require('crypto');
const { generateSlug } = require('./slug.util');

/**
 * Genera un candidato de SKU a partir del producto.
 * La unicidad real se comprueba en VariantService consultando MongoDB.
 */
const generateUniqueSku = (product) => {
  const source = product?.slug || product?.name || 'product';
  const prefix = generateSlug(String(source))
    .toUpperCase()
    .slice(0, 20)
    .replace(/-+$/g, '') || 'PRODUCT';
  const suffix = randomBytes(6)
    .toString('hex')
    .toUpperCase();

  return `${prefix}-${suffix}`;
};

module.exports = { generateUniqueSku };
