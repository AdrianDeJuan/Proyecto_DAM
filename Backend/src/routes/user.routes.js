const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/user.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const emailParams = z.object({ email: z.string().trim().email() });
const active = z.object({ isActive: z.boolean() });
const fields = {
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres').max(128),
  phone: z.string().trim().max(40).nullable(),
  roles: z.array(mongoId).min(1),
  status: z.enum(['active',
    'inactive',
    'suspended']),
  isActive: z.boolean()
};
const initialLocationSchema = z.object({
  city: z.string().trim().min(1).max(120),
  street: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(1).max(100).optional()
}).strict();
const createSchema = z.object({
  name: fields.name,
  email: fields.email,
  password: fields.password,
  phone: fields.phone.optional(),
  roles: fields.roles,
  locations: z.array(initialLocationSchema).min(1).max(10).optional(),
  status: fields.status.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  name: fields.name.optional(),
  email: fields.email.optional(),
  password: fields.password.optional(),
  phone: fields.phone.optional(),
  roles: fields.roles.optional(),
  status: fields.status.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/', controller.getAll);
// Papelera: esta ruta debe declararse antes de /:id.
router.get('/deleted', controller.getDeleted);
router.get('/email/:email',
  validate(emailParams, 'params'),
  controller.getByEmail);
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
