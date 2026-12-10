const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/seller.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Las rutas de gestión pertenecen al panel de administración.
router.use(authentication, authorizeRoles('admin'));
const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const active = z.object({ isActive: z.boolean() });
const initialLocationSchema = z.object({
  city: z.string().trim().min(1).max(120),
  street: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(1).max(100).optional()
}).strict();
const fields = {
  user: mongoId,
  displayName: z.string().trim().max(120).nullable(),
  bio: z.string().trim().max(2000),
  trustScore: z.number().min(0).max(100),
  trustLevel: z.enum(['nuevo',
    'verificado',
    'vendedor_confiable',
    'top_vendedor']),
  totalSales: z.number().int().min(0),
  isVerified: z.boolean(),
  isActive: z.boolean()
};
const createSchema = z.object({
  user: fields.user,
  initialLocation: initialLocationSchema,
  displayName: fields.displayName.optional(),
  bio: fields.bio.optional(),
  trustScore: fields.trustScore.optional(),
  trustLevel: fields.trustLevel.optional(),
  totalSales: fields.totalSales.optional(),
  isVerified: fields.isVerified.optional(),
  isActive: fields.isActive.optional()
});
const updateSchema = z.object({
  user: fields.user.optional(),
  displayName: fields.displayName.optional(),
  bio: fields.bio.optional(),
  trustScore: fields.trustScore.optional(),
  trustLevel: fields.trustLevel.optional(),
  totalSales: fields.totalSales.optional(),
  isVerified: fields.isVerified.optional(),
  isActive: fields.isActive.optional()
}).refine((data) => Object.keys(data).length > 0, 'Debes enviar al menos un campo para actualizar');

router.get('/', controller.getAll);
// Papelera: esta ruta debe declararse antes de /:id.
router.get('/deleted', controller.getDeleted);
router.get('/user/:userId',
  validate(z.object({ userId: mongoId }), 'params'),
  controller.getByUserId);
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
