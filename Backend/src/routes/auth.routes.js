const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/auth.controller');
const authentication = require('../middlewares/authentication');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(128)
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Authentication]
 *     summary: Iniciar sesión
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token JWT generado
 *       401:
 *         description: Credenciales incorrectas
 */
router.post('/login', validate(loginSchema), controller.login);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     tags: [Authentication]
 *     summary: Cerrar sesión y revocar el token actual
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sesión cerrada
 */
router.post('/logout', authentication, controller.logout);

module.exports = router;
