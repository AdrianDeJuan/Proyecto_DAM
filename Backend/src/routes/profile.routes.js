const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/profile.controller');
const authentication = require('../middlewares/authentication');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

const avatarSchema = z.object({
  url: z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value), {
    message: 'La URL de la imagen debe utilizar HTTP o HTTPS'
  })
});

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
router.patch('/avatar', validate(avatarSchema), controller.updateMyAvatar);
router.delete('/avatar', controller.removeMyAvatar);

const sellerActivationSchema = z.object({
  displayName: z.string().trim().max(120).optional(),
  bio: z.string().max(2000).optional()
}).strict();

/**
 * @swagger
 * /api/profile/seller:
 *   post:
 *     tags: [Profile]
 *     summary: Activar el perfil de vendedor del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               displayName:
 *                 type: string
 *               bio:
 *                 type: string
 *     responses:
 *       201:
 *         description: Perfil de vendedor activado y rol seller añadido
 *       409:
 *         description: Ya existe un perfil de vendedor eliminado
 */
router.post('/seller', validate(sellerActivationSchema), controller.enableSellerProfile);

module.exports = router;
