const express = require('express');
const { z } = require('zod');
const shopController = require('../controllers/shop.controller');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();
const mongoIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const priceSchema = z.string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Debe ser un precio positivo con hasta dos decimales')
  .transform(Number);
const positiveIntegerSchema = (maximum = Number.MAX_SAFE_INTEGER) => z.string()
  .regex(/^\d+$/, 'Debe ser un número entero positivo')
  .transform(Number)
  .pipe(z.number().int().min(1).max(maximum));

const shopProductsQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  category: z.string().trim().min(1).max(160).optional(),
  sellerId: mongoIdSchema.optional(),
  locationId: mongoIdSchema.optional(),
  minPrice: priceSchema.optional(),
  maxPrice: priceSchema.optional(),
  sort: z.enum([
    'newest',
    'oldest',
    'name_asc',
    'name_desc',
    'price_asc',
    'price_desc'
  ]).default('newest'),
  page: positiveIntegerSchema().default('1'),
  limit: positiveIntegerSchema(50).default('12')
})
  .catchall(z.string().trim().min(1).max(120))
  .superRefine((query, context) => {
    const standardFields = new Set([
      'search',
      'category',
      'sellerId',
      'locationId',
      'minPrice',
      'maxPrice',
      'sort',
      'page',
      'limit'
    ]);

    Object.keys(query).forEach((key) => {
      if (standardFields.has(key)) return;
      if (!/^attribute_[a-zA-Z][a-zA-Z0-9_]*$/.test(key)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: 'Parámetro no permitido. Los atributos deben usar el formato attribute_<key>.'
        });
      }
    });

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPrice'],
        message: 'maxPrice no puede ser menor que minPrice'
      });
    }
  })
  .transform((query) => {
    const result = { ...query, variantAttributes: {} };

    Object.entries(query).forEach(([key, value]) => {
      if (key.startsWith('attribute_')) {
        result.variantAttributes[key.slice('attribute_'.length)] = value;
        delete result[key];
      }
    });

    return result;
  });

const slugParamsSchema = z.object({
  slug: z.string().trim().min(1, 'slug es obligatorio').max(180)
});

// Endpoints públicos de la tienda: no requieren JWT.
router.get('/home', shopController.getHome);
router.get(
  '/products',
  validate(shopProductsQuerySchema, 'query'),
  shopController.getProducts
);
router.get(
  '/products/:slug',
  validate(slugParamsSchema, 'params'),
  shopController.getProductDetails
);

module.exports = router;
