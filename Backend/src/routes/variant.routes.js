const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/variant.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const skuParams = z.object({ sku: z.string().trim().min(1).max(100) });
const productParams = z.object({ productId: mongoId });
const active = z.object({ isActive: z.boolean() });
const status = z.object({
  status: z.enum(['available',
    'reserved',
    'sold'])
});
const fields = {
  product: mongoId,
  sku: z.string().trim().min(1).max(100),
  model: z.string().trim().max(120),
  color: z.string().trim().max(80),
  price: z.number().finite().min(0),
  stock: z.number().int().min(0),
  status: z.enum(['available',
    'reserved',
    'sold']),
  extraAttributes: z.record(z.string()),
  isActive: z.boolean()
};
const createSchema = z.object({
  product: fields.product,
  sku: fields.sku.optional(),
  model: fields.model.optional(),
  color: fields.color.optional(),
  price: fields.price,
  stock: fields.stock.optional(),
  status: fields.status.optional(),
  extraAttributes: fields.extraAttributes.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  product: fields.product.optional(),
  sku: fields.sku.optional(),
  model: fields.model.optional(),
  color: fields.color.optional(),
  price: fields.price.optional(),
  stock: fields.stock.optional(),
  status: fields.status.optional(),
  extraAttributes: fields.extraAttributes.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/', controller.getAll);
// Papelera: esta ruta debe declararse antes de /:id.
router.get('/deleted', controller.getDeleted);
router.get('/sku/:sku',
  validate(skuParams, 'params'),
  controller.getBySku);
router.get('/product/:productId',
  validate(productParams, 'params'),
  controller.getByProductId);
router.post('/',
  validate(createSchema),
  controller.create);
router.patch('/:id/soft-delete',
  validate(params, 'params'),
  controller.softDelete);
router.patch('/:id/restore-delete',
  validate(params, 'params'),
  controller.restoreDelete);
router.patch('/:id/is-active',
  validate(params, 'params'),
  validate(active),
  controller.updateIsActive);
router.patch('/:id/change-status',
  validate(params, 'params'),
  validate(status),
  controller.changeStatus);
router.get('/:id',
  validate(params, 'params'),
  controller.getById);
router.patch('/:id',
  validate(params, 'params'),
  validate(updateSchema),
  controller.update);
module.exports = router;
