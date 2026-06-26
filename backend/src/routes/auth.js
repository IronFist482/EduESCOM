import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { body, validationResult } from 'express-validator';
import { query } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { sendVerificationEmail, sendResetEmail, mailConfigured } from '../email.js';

const router = Router();

const FRONTEND = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
const token = () => crypto.randomBytes(32).toString('hex');

function checkValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: errors.array()[0].msg });
    return false;
  }
  return true;
}

// ─── Registro ─────────────────────────────────────────────────────────────────
router.post(
  '/register',
  body('nombre').trim().isLength({ min: 2, max: 80 }).withMessage('El nombre es obligatorio.'),
  body('email').isEmail().withMessage('Correo electrónico inválido.').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres.'),
  async (req, res) => {
    if (!checkValidation(req, res)) return;
    const { nombre, email, password } = req.body;
    try {
      const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (exists.rowCount > 0) {
        return res.status(409).json({ error: 'Ya existe una cuenta con este correo.' });
      }
      const hash = await bcrypt.hash(password, 12);
      const vToken = token();
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h
      await query(
        `INSERT INTO users (nombre, email, password_hash, role, verify_token, verify_expires)
         VALUES ($1, $2, $3, 'usuario', $4, $5)`,
        [nombre, email, hash, vToken, expires]
      );
      const link = `${FRONTEND}/#/verificar?token=${vToken}`;
      // Envío en segundo plano: no bloquea la respuesta aunque el SMTP tarde.
      sendVerificationEmail(email, nombre, link).catch((e) => console.error('verify mail:', e.message));
      res.status(201).json({
        message: 'Cuenta creada. Revisa tu correo para verificarla.',
        // Sin SMTP configurado devolvemos el enlace para poder probar.
        devVerifyLink: mailConfigured ? undefined : link,
      });
    } catch (err) {
      console.error('register', err);
      res.status(500).json({ error: 'Error al crear la cuenta.' });
    }
  }
);

// ─── Verificación de correo ─────────────────────────────────────────────────────
router.get('/verify', async (req, res) => {
  const { token: t } = req.query;
  if (!t) return res.status(400).json({ error: 'Token faltante.' });
  try {
    const result = await query(
      `UPDATE users SET email_verified = TRUE, verify_token = NULL, verify_expires = NULL
       WHERE verify_token = $1 AND verify_expires > NOW()
       RETURNING id`,
      [t]
    );
    if (result.rowCount === 0) {
      return res.status(400).json({ error: 'El enlace de verificación es inválido o expiró.' });
    }
    res.json({ message: 'Correo verificado. Ya puedes iniciar sesión.' });
  } catch (err) {
    console.error('verify', err);
    res.status(500).json({ error: 'Error al verificar el correo.' });
  }
});

// ─── Inicio de sesión ───────────────────────────────────────────────────────────
router.post(
  '/login',
  body('email').isEmail().withMessage('Correo inválido.').normalizeEmail(),
  body('password').notEmpty().withMessage('La contraseña es obligatoria.'),
  async (req, res) => {
    if (!checkValidation(req, res)) return;
    const { email, password } = req.body;
    try {
      const result = await query(
        'SELECT id, nombre, email, password_hash, role, email_verified FROM users WHERE email = $1',
        [email]
      );
      const user = result.rows[0];
      // Mensaje genérico para no revelar si el correo existe.
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      }
      if (!user.email_verified) {
        return res.status(403).json({ error: 'Debes verificar tu correo antes de iniciar sesión.' });
      }
      const jwtToken = signToken(user);
      res.json({
        token: jwtToken,
        user: { id: user.id, nombre: user.nombre, email: user.email, role: user.role },
      });
    } catch (err) {
      console.error('login', err);
      res.status(500).json({ error: 'Error al iniciar sesión.' });
    }
  }
);

// ─── Usuario actual ───────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { id: req.user.id, nombre: req.user.nombre, email: req.user.email, role: req.user.role } });
});

// ─── Solicitud de recuperación ──────────────────────────────────────────────────
router.post(
  '/forgot',
  body('email').isEmail().withMessage('Correo inválido.').normalizeEmail(),
  async (req, res) => {
    if (!checkValidation(req, res)) return;
    const { email } = req.body;
    try {
      const result = await query('SELECT id, nombre FROM users WHERE email = $1', [email]);
      const user = result.rows[0];
      // Respondemos igual exista o no, para no filtrar correos registrados.
      if (user) {
        const rToken = token();
        const expires = new Date(Date.now() + 60 * 60 * 1000); // 1h
        await query('UPDATE users SET reset_token = $1, reset_expires = $2 WHERE id = $3', [
          rToken, expires, user.id,
        ]);
        const link = `${FRONTEND}/#/restablecer?token=${rToken}`;
        sendResetEmail(email, user.nombre, link).catch((e) => console.error('reset mail:', e.message));
      }
      res.json({ message: 'Si el correo existe, recibirás instrucciones para recuperar tu cuenta.' });
    } catch (err) {
      console.error('forgot', err);
      res.status(500).json({ error: 'Error al procesar la solicitud.' });
    }
  }
);

// ─── Restablecer contraseña ─────────────────────────────────────────────────────
router.post(
  '/reset',
  body('token').notEmpty().withMessage('Token faltante.'),
  body('password').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres.'),
  async (req, res) => {
    if (!checkValidation(req, res)) return;
    const { token: t, password } = req.body;
    try {
      const result = await query(
        'SELECT id FROM users WHERE reset_token = $1 AND reset_expires > NOW()',
        [t]
      );
      if (result.rowCount === 0) {
        return res.status(400).json({ error: 'El enlace es inválido o expiró.' });
      }
      const hash = await bcrypt.hash(password, 12);
      await query(
        `UPDATE users SET password_hash = $1, reset_token = NULL, reset_expires = NULL,
         email_verified = TRUE WHERE id = $2`,
        [hash, result.rows[0].id]
      );
      res.json({ message: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
    } catch (err) {
      console.error('reset', err);
      res.status(500).json({ error: 'Error al restablecer la contraseña.' });
    }
  }
);

export default router;
