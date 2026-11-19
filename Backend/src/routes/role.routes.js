const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/role.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const nameParams = z.object({ name: z.string().trim().min(1) });
const active = z.object({ isActive: z.boolean() });
const fields = {
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500),
  permissions: z.array(z.string().trim()),
  isActive: z.boolean()
};
const createSchema = z.object({
  name: fields.name,
  description: fields.description.optional(),
  permissions: fields.permissions.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  name: fields.name.optional(),
  description: fields.description.optional(),
  permissions: fields.permissions.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/', controller.getAll);
// Papelera: esta ruta debe declararse antes de /:id.
router.get('/deleted', controller.getDeleted);
router.get('/name/:name',
  validate(nameParams, 'params'),
  controller.getByName);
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
