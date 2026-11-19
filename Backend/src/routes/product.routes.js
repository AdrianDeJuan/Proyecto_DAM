const express = require('express');
const { z } = require('zod');
const productController = require('../controllers/product.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const allowedStatuses = ['available',
  'reserved',
  'sold',
  'draft'];
const mongoIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');

const productFields = {
  name: z.string().trim().min(2, 'name debe tener al menos 2 caracteres').max(120, 'name no puede superar 120 caracteres'),
  description: z
    .string()
    .trim()
    .min(5, 'description debe tener al menos 5 caracteres')
    .max(2000, 'description no puede superar 2000 caracteres'),
  category: mongoIdSchema,
  seller: mongoIdSchema,
  location: mongoIdSchema,
  status: z.enum(allowedStatuses, { message: 'status debe ser available, reserved, sold o draft' }),
  slug: z.string().trim().min(1, 'slug no puede estar vacío').max(160),
  attributes: z.record(z.unknown())
};

const createProductSchema = z.object({
  name: productFields.name,
  description: productFields.description,
  category: productFields.category,
  seller: productFields.seller,
  location: productFields.location,
  status: productFields.status.optional(),
  slug: productFields.slug.optional(),
  attributes: productFields.attributes.optional()
});

const updateProductSchema = z.object({
  name: productFields.name.optional(),
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  seller: productFields.seller.optional(),
  location: productFields.location.optional(),
  status: productFields.status.optional(),
  slug: productFields.slug.optional(),
  attributes: productFields.attributes.optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: 'Debes enviar al menos un campo para actualizar'
});

const isActiveSchema = z.object({ isActive: z.boolean({ invalid_type_error: 'isActive debe ser booleano' }) });
const changeStatusSchema = z.object({ status: productFields.status });
const idParamsSchema = z.object({ id: mongoIdSchema });
const slugParamsSchema = z.object({ slug: z.string().trim().min(1, 'slug es obligatorio') });

/**
 * @swagger
 * /api/products:
 *   get:
 *     tags: [Products]
 *     summary: Obtener todos los productos no eliminados
 *     responses:
 *       200:
 *         description: Lista completa de productos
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
router.get('/', productController.getAll);
/**
 * @swagger
 * /api/products/deleted:
 *   get:
 *     tags: [Products]
 *     summary: Obtener productos eliminados lógicamente (papelera)
 *     responses:
 *       200:
 *         description: Lista de productos eliminados
 */
// Endpoint de la papelera: debe ir antes de /:id para que 'deleted' no se interprete como un ID.
router.get('/deleted', productController.getDeleted);
router.post('/',
  validate(createProductSchema),
  productController.createProduct);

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
router.get('/slug/:slug',
  validate(slugParamsSchema, 'params'),
  productController.getProductBySlug);

/**
 * @swagger
 * /api/products/{id}/soft-delete:
 *   patch:
 *     tags: [Products]
 *     summary: Eliminar producto lógicamente
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     responses:
 *       200:
 *         description: Producto marcado como eliminado
 *       404:
 *         description: Producto no encontrado
 */
router.patch('/:id/soft-delete',
  validate(idParamsSchema, 'params'),
  productController.softDeleteProduct);
/**
 * @swagger
 * /api/products/{id}/is-active:
 *   patch:
 *     tags: [Products]
 *     summary: Activar o desactivar producto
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
 *         description: Estado de actividad actualizado
 */
router.patch('/:id/is-active',
  validate(idParamsSchema, 'params'),
  validate(isActiveSchema),
  productController.updateProductIsActive);
/**
 * @swagger
 * /api/products/{id}/change-status:
 *   patch:
 *     tags: [Products]
 *     summary: Cambiar estado del producto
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
 *         description: Estado del producto actualizado
 */
router.patch('/:id/change-status',
  validate(idParamsSchema, 'params'),
  validate(changeStatusSchema),
  productController.changeProductStatus);
/**
 * @swagger
 * /api/products/{id}/restore-delete:
 *   patch:
 *     tags: [Products]
 *     summary: Restaurar producto eliminado
 *     parameters:
 *       - $ref: '#/components/parameters/ProductId'
 *     responses:
 *       200:
 *         description: Producto restaurado
 *       404:
 *         description: Producto eliminado no encontrado
 */
router.patch('/:id/restore-delete',
  validate(idParamsSchema, 'params'),
  productController.restoreDeletedProduct);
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
 *         description: Datos inválidos
 */
router.get('/:id',
  validate(idParamsSchema, 'params'),
  productController.getProductById);
router.patch('/:id',
  validate(idParamsSchema, 'params'),
  validate(updateProductSchema),
  productController.updateProduct);

module.exports = router;
