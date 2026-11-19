const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/profile.controller');
const authentication = require('../middlewares/authentication');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  location: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: 'Debes enviar al menos un campo para actualizar'
});

router.use(authentication);

/**
 * @swagger
 * /api/profile:
 *   get:
 *     tags: [Profile]
 *     summary: Obtener el perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario
 *       401:
 *         description: Sesión no válida
 */
router.get('/', controller.getMyProfile);

/**
 * @swagger
 * /api/profile:
 *   patch:
 *     tags: [Profile]
 *     summary: Actualizar el perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *       400:
 *         description: Datos inválidos
 */
router.patch('/', validate(updateSchema), controller.updateMyProfile);

module.exports = router;
