const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/location.controller');
const validate = require('../middlewares/validation.middleware');
const authentication = require('../middlewares/authentication');
const { authorizeRoles } = require('../middlewares/authorization');

const router = express.Router();

// Todas las operaciones de gestión y geocodificación están reservadas a administración.
router.use(authentication, authorizeRoles('admin'));

const mongoId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Debe ser un MongoId válido');
const params = z.object({ id: mongoId });
const active = z.object({ isActive: z.boolean() }).strict();
const addressFields = {
  city: z.string().trim().min(1).max(120),
  street: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(1).max(100).optional()
};
const coordinateFields = {
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional()
};
const createSchema = z.object({
  user: mongoId,
  ...addressFields,
  ...coordinateFields,
  isActive: z.boolean().optional()
}).strict().refine(
  (data) => (data.latitude === undefined) === (data.longitude === undefined),
  'latitude y longitude deben enviarse conjuntamente'
);
const updateSchema = z.object({
  ...addressFields,
  ...coordinateFields,
  isActive: z.boolean().optional()
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  'Debes enviar al menos un campo para actualizar'
).refine(
  (data) => (data.latitude === undefined) === (data.longitude === undefined),
  'latitude y longitude deben enviarse conjuntamente'
);
const geocodeSchema = z.object(addressFields).strict();

router.get('/', controller.getAll);
// Debe declararse antes de /:id.
router.get('/deleted', controller.getDeleted);
router.post('/geocode', validate(geocodeSchema), controller.geocode);
router.post('/', validate(createSchema), controller.create);
router.patch('/:id/soft-delete', validate(params, 'params'), controller.softDelete);
router.patch('/:id/restore-delete', validate(params, 'params'), controller.restoreDelete);
router.patch('/:id/is-active', validate(params, 'params'), validate(active), controller.updateIsActive);
router.get('/:id', validate(params, 'params'), controller.getById);
router.patch('/:id', validate(params, 'params'), validate(updateSchema), controller.update);

module.exports = router;
