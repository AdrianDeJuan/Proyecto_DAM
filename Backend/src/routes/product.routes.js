const express = require('express');
const { z } = require('zod');

const productController = require('../controllers/product.controller');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

const allowedStatuses = ['available', 'reserved', 'sold'];

const productFields = {
  name: z.string().trim()
    .min(2, 'name debe tener al menos 2 caracteres')
    .max(120, 'name no puede superar 120 caracteres'),
  description: z.string().trim()
    .min(5, 'description debe tener al menos 5 caracteres')
    .max(2000, 'description no puede superar 2000 caracteres'),
  price: z.coerce.number().finite('price debe ser un número válido')
    .min(0, 'price no puede ser negativo'),
  category: z.string().trim()
    .min(2, 'category debe tener al menos 2 caracteres')
    .max(80, 'category no puede superar 80 caracteres'),
  status: z.enum(allowedStatuses),
  seller: z.string().trim()
    .min(2, 'seller debe tener al menos 2 caracteres')
    .max(120, 'seller no puede superar 120 caracteres'),
  images: z.array(z.string().url('cada imagen debe ser una URL válida'))
    .max(10, 'images no puede contener más de 10 elementos'),
  slug: z.string().trim().min(1, 'slug no puede estar vacío').max(160)
};

const createProductSchema = z.object({
  name: productFields.name,
  description: productFields.description,
  price: productFields.price,
  category: productFields.category,
  status: productFields.status.optional(),
  seller: productFields.seller,
  images: productFields.images.optional(),
  slug: productFields.slug.optional()
});

const updateProductSchema = z.object({
  name: productFields.name.optional(),
  description: productFields.description.optional(),
  price: productFields.price.optional(),
  category: productFields.category.optional(),
  status: productFields.status.optional(),
  seller: productFields.seller.optional(),
  images: productFields.images.optional(),
  slug: productFields.slug.optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: 'Debes enviar al menos un campo para actualizar'
});

const isActiveSchema = z.object({
  isActive: z.boolean({ invalid_type_error: 'isActive debe ser booleano' })
});

const changeStatusSchema = z.object({
  status: productFields.status
});

const idParamsSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'id debe ser un MongoId válido')
});

const slugParamsSchema = z.object({
  slug: z.string().trim().min(1, 'slug es obligatorio')
});

const queryNumber = (defaultValue, minimum, maximum) => z.preprocess(
  (value) => {
    if (value === undefined || value === '') return defaultValue;
    return typeof value === 'string' ? Number(value) : value;
  },
  z.number().int().min(minimum).max(maximum)
);

const optionalQueryNumber = z.preprocess(
  (value) => {
    if (value === undefined || value === '') return undefined;
    return typeof value === 'string' ? Number(value) : value;
  },
  z.number().finite().min(0).optional()
);

const listQuerySchema = z.object({
  page: queryNumber(1, 1, Number.MAX_SAFE_INTEGER),
  limit: queryNumber(10, 1, 100),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  status: productFields.status.optional(),
  seller: z.string().trim().optional(),
  minPrice: optionalQueryNumber,
  maxPrice: optionalQueryNumber,
  sortBy: z.enum(['createdAt', 'updatedAt', 'price', 'name']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc')
}).superRefine((query, context) => {
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['maxPrice'],
      message: 'maxPrice debe ser mayor o igual que minPrice'
    });
  }
});

/**
 * @swagger
 * /api/products:
 *   get:
 *     tags: [Products]
 *     summary: Listar productos no eliminados
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - $ref: '#/components/parameters/Search'
 *       - $ref: '#/components/parameters/Category'
 *       - $ref: '#/components/parameters/Status'
 *       - $ref: '#/components/parameters/Seller'
 *       - $ref: '#/components/parameters/MinPrice'
 *       - $ref: '#/components/parameters/MaxPrice'
 *       - $ref: '#/components/parameters/SortBy'
 *       - $ref: '#/components/parameters/Order'
 *     responses:
 *       200:
 *         description: Lista paginada de productos
 *       400:
 *         description: Parámetros inválidos
 *   post:
 *     tags: [Products]
 *     summary: Crear producto
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       201:
 *         description: Producto creado
 *       400:
 *         description: Datos inválidos
 */
router.get('/', validate(listQuerySchema, 'query'), productController.getProducts);
router.post('/', validate(createProductSchema), productController.createProduct);

/**
 * @swagger
 * /api/products/slug/{slug}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener producto por slug
 *     parameters:
 *       - name: slug
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Producto encontrado
 *       404:
 *         description: Producto no encontrado
 */
router.get('/slug/:slug', validate(slugParamsSchema, 'params'), productController.getProductBySlug);

/**
 * @swagger
 * /api/products/{id}/soft-delete:
 *   patch:
 *     tags: [Products]
 *     summary: Soft delete del producto
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     responses:
 *       200:
 *         description: Producto marcado como eliminado
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Producto no encontrado
 */
router.patch('/:id/soft-delete', validate(idParamsSchema, 'params'), productController.softDeleteProduct);

/**
 * @swagger
 * /api/products/{id}/is-active:
 *   patch:
 *     tags: [Products]
 *     summary: Actualizar isActive
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/IsActiveInput'
 *     responses:
 *       200:
 *         description: isActive actualizado
 *       400:
 *         description: ID o datos inválidos
 *       404:
 *         description: Producto no encontrado
 */
router.patch(
  '/:id/is-active',
  validate(idParamsSchema, 'params'),
  validate(isActiveSchema),
  productController.updateProductIsActive
);

/**
 * @swagger
 * /api/products/{id}/change-status:
 *   patch:
 *     tags: [Products]
 *     summary: Cambiar el estado del producto
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/StatusInput'
 *     responses:
 *       200:
 *         description: Estado actualizado
 *       400:
 *         description: ID o status inválido
 *       404:
 *         description: Producto no encontrado
 */
router.patch(
  '/:id/change-status',
  validate(idParamsSchema, 'params'),
  validate(changeStatusSchema),
  productController.changeProductStatus
);

/**
 * @swagger
 * /api/products/{id}/restore-delete:
 *   patch:
 *     tags: [Products]
 *     summary: Restaurar un producto eliminado lógicamente
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     responses:
 *       200:
 *         description: Producto restaurado
 *       404:
 *         description: Producto eliminado no encontrado
 */
router.patch('/:id/restore-delete', validate(idParamsSchema, 'params'), productController.restoreDeletedProduct);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener producto por ID
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     responses:
 *       200:
 *         description: Producto encontrado
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Producto no encontrado
 *   patch:
 *     tags: [Products]
 *     summary: Actualizar producto
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductUpdate'
 *     responses:
 *       200:
 *         description: Producto actualizado
 *       400:
 *         description: ID o datos inválidos
 *       404:
 *         description: Producto no encontrado
 */
router.get('/:id', validate(idParamsSchema, 'params'), productController.getProductById);
router.patch(
  '/:id',
  validate(idParamsSchema, 'params'),
  validate(updateProductSchema),
  productController.updateProduct
);

module.exports = router;
