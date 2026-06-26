import { Router } from 'express';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { sendResetEmail, mailConfigured } from '../email.js';

const router = Router();
const FRONTEND = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');

// ─── Listar todos los usuarios (solo admin) ─────────────────────────────────────
router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, nombre, email, role, email_verified, created_at
       FROM users ORDER BY created_at DESC`
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error('list users', err);
    res.status(500).json({ error: 'Error al obtener los usuarios.' });
  }
});

// ─── Enviar proceso de recuperación a un usuario (solo admin) ────────────────────
router.post('/:id/recovery', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await query('SELECT id, nombre, email FROM users WHERE id = $1', [
      Number(req.params.id),
    ]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });
    const user = result.rows[0];

    const rToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1h
    await query('UPDATE users SET reset_token = $1, reset_expires = $2 WHERE id = $3', [
      rToken, expires, user.id,
    ]);
    const link = `${FRONTEND}/#/restablecer?token=${rToken}`;
    sendResetEmail(user.email, user.nombre, link).catch((e) => console.error('recovery mail:', e.message));
    res.json({
      message: `Proceso de recuperación enviado a ${user.email}.`,
      devResetLink: mailConfigured ? undefined : link,
    });
  } catch (err) {
    console.error('recovery', err);
    res.status(500).json({ error: 'Error al enviar la recuperación.' });
  }
});

export default router;
