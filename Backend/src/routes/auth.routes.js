const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/auth.controller');
const authentication = require('../middlewares/authentication');
const validate = require('../middlewares/validation.middleware');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(128)
}).strict();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  password: z.string().min(12).max(128),
  phone: z.string().trim().max(40).optional(),
  isSeller: z.boolean().optional().default(false)
}).strict();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags: [Authentication]
 *     summary: Registrar una cuenta compradora y opcionalmente vendedora
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 12
 *               phone:
 *                 type: string
 *               isSeller:
 *                 type: boolean
 *                 description: Si es true, asigna buyer y seller a la misma cuenta.
 *     responses:
 *       201:
 *         description: Cuenta creada y sesión iniciada con rol buyer y seller opcional
 *       409:
 *         description: El correo ya está registrado
 *       503:
 *         description: El rol buyer no está configurado
 */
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
router.post('/register', validate(registerSchema), controller.register);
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
