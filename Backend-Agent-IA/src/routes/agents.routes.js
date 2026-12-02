const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const createProductDetailsController = require('../controllers/product-details.controller');
const validate = require('../middlewares/validation.middleware');

const attributeValueSchema = z.union([
  z.string().max(500),
  z.number().finite(),
  z.boolean(),
  z.null()
]);

const attributesSchema = z.record(
  z.string().trim().min(1).max(80),
  attributeValueSchema
).optional().default({});

const nullableTextSchema = z.string().max(5000).nullable().optional();
const nullablePriceSchema = z.number().finite().nonnegative().nullable().optional();

const categorySchema = z.object({
  name: z.string().max(160).nullable().optional(),
  slug: z.string().max(180).nullable().optional()
}).strict().nullable().optional();

const productSchema = z.object({
  id: z.string().max(80).nullable().optional(),
  slug: z.string().trim().min(1).max(180),
  name: z.string().trim().min(1).max(180),
  description: z.string().max(5000).optional().default(''),
  category: categorySchema,
  attributes: attributesSchema,
  variants: z.array(z.object({
    sku: z.string().max(100).nullable().optional(),
    attributes: attributesSchema,
    price: nullablePriceSchema,
    stock: z.number().finite().nonnegative().nullable().optional()
  }).strict()).max(30).optional().default([]),
  priceFrom: nullablePriceSchema,
  priceTo: nullablePriceSchema,
  availableVariantsCount: z.number().int().nonnegative().nullable().optional(),
  seller: z.object({
    displayName: z.string().max(180).nullable().optional(),
    bio: z.string().max(2000).nullable().optional(),
    isVerified: z.boolean().nullable().optional()
  }).strict().nullable().optional(),
  location: z.object({
    city: z.string().max(160).nullable().optional()
  }).strict().nullable().optional()
}).strict();

const recommendationSchema = z.object({
  id: z.string().max(80).nullable().optional(),
  slug: z.string().trim().min(1).max(180),
  name: z.string().trim().min(1).max(180),
  description: z.string().max(1500).nullable().optional(),
  category: z.string().max(160).nullable().optional(),
  priceFrom: nullablePriceSchema,
  priceTo: nullablePriceSchema,
  sellerName: z.string().max(180).nullable().optional(),
  city: z.string().max(160).nullable().optional()
}).strict();

const contextSchema = z.object({
  product: productSchema,
  recommendations: z.array(recommendationSchema).max(8).optional().default([])
}).strict();

const summaryBodySchema = contextSchema;

const chatBodySchema = contextSchema.extend({
  message: z.string().trim().min(1).max(1200),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().max(2500)
  }).strict()).max(12).optional().default([])
}).strict();

function createAgentsRouter({ productDetailsService }) {
  const router = express.Router();
  const controller = createProductDetailsController(productDetailsService);

  const agentLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      success: false,
      data: null,
      error: {
        message: 'Has enviado demasiadas peticiones al asistente. Espera un momento y vuelve a intentarlo.',
        code: 'AGENT_RATE_LIMIT',
        details: []
      }
    }
  });

  router.get('/', (_req, res) => res.status(200).json({
    success: true,
    data: [
      {
        id: 'product-details',
        name: 'Asistente de producto',
        description: 'Resume productos, comenta alternativas proporcionadas por la tienda y responde preguntas sobre la ficha.'
      }
    ],
    error: null
  }));

  router.post(
    '/product-details/summary',
    agentLimiter,
    validate(summaryBodySchema, 'body'),
    controller.summary
  );

  router.post(
    '/product-details/chat',
    agentLimiter,
    validate(chatBodySchema, 'body'),
    controller.chat
  );

  return router;
}

module.exports = createAgentsRouter;
