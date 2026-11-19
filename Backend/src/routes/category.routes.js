const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/category.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();
router.use(authentication, authorizeRoles('admin'));

const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const slugParams = z.object({ slug: z.string().trim().min(1) });
const active = z.object({ isActive: z.boolean() });
const attributeDefinition = z.object({
  key: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/),
  label: z.string().trim().min(1).max(80),
  type: z.enum(['text', 'textarea', 'number', 'select', 'boolean']),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1)).optional()
});
const fields = {
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000),
  productAttributes: z.array(attributeDefinition),
  variantAttributes: z.array(attributeDefinition),
  isActive: z.boolean()
};
const createSchema = z.object({
  name: fields.name,
  slug: fields.slug.optional(),
  description: fields.description.optional(),
  productAttributes: fields.productAttributes.optional(),
  variantAttributes: fields.variantAttributes.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  name: fields.name.optional(),
  slug: fields.slug.optional(),
  description: fields.description.optional(),
  productAttributes: fields.productAttributes.optional(),
  variantAttributes: fields.variantAttributes.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/', controller.getAll);
router.get('/deleted', controller.getDeleted);
router.get('/slug/:slug', validate(slugParams, 'params'), controller.getBySlug);
router.post('/', validate(createSchema), controller.create);
router.patch('/:id/soft-delete', validate(params, 'params'), controller.softDelete);
router.patch('/:id/restore-delete', validate(params, 'params'), controller.restoreDelete);
router.patch('/:id/is-active', validate(params, 'params'), validate(active), controller.updateIsActive);
router.get('/:id', validate(params, 'params'), controller.getById);
router.patch('/:id', validate(params, 'params'), validate(updateSchema), controller.update);

module.exports = router;
