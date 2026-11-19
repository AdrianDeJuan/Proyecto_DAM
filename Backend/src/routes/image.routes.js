const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/image.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const entityType = z.enum(['User',
  'Seller',
  'Variant',
  'Product',
  'Category',
  'Location']);
const params = z.object({ id: mongoId });
const active = z.object({ isActive: z.boolean() });
const querySchema = z.object({
  entityId: mongoId.optional(),
  entityType: entityType.optional()
});
const fields = {
  url: z.string().url(),
  publicId: z.string().nullable(),
  entityId: mongoId,
  entityType,
  isMain: z.boolean(),
  order: z.number().int().min(0),
  isActive: z.boolean()
};
const createSchema = z.object({
  url: fields.url,
  publicId: fields.publicId.optional(),
  entityId: fields.entityId,
  entityType: fields.entityType,
  isMain: fields.isMain.optional(),
  order: fields.order.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  url: fields.url.optional(),
  publicId: fields.publicId.optional(),
  entityId: fields.entityId.optional(),
  entityType: fields.entityType.optional(),
  isMain: fields.isMain.optional(),
  order: fields.order.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/',
  validate(querySchema, 'query'),
  controller.getAll);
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
router.get('/:id',
  validate(params, 'params'),
  controller.getById);
router.patch('/:id',
  validate(params, 'params'),
  validate(updateSchema),
  controller.update);
module.exports = router;
