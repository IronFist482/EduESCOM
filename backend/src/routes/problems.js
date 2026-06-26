import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadVideo, uploadBufferToCloudinary, cloudinaryConfigured, saveBufferLocally } from '../storage.js';

const router = Router();

// Resuelve la URL del video: archivo subido (Cloudinary o disco local) o URL escrita.
async function resolveVideoUrl(req) {
  if (req.file) {
    if (cloudinaryConfigured) return uploadBufferToCloudinary(req.file.buffer);
    const name = saveBufferLocally(req.file.buffer, req.file.originalname);
    const base = (process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    return `${base}/uploads/${name}`;
  }
  return (req.body.video_url || '').trim() || null;
}

// ─── Listar problemas (cualquier usuario autenticado) ───────────────────────────
router.get('/', requireAuth, async (_req, res) => {
  try {
    const result = await query(
      `SELECT id, nombre, tipo, codigo, teoria, video_url, created_at
       FROM problems ORDER BY tipo, nombre`
    );
    res.json({ problems: result.rows });
  } catch (err) {
    console.error('list problems', err);
    res.status(500).json({ error: 'Error al obtener los problemas.' });
  }
});

// ─── Obtener un problema ────────────────────────────────────────────────────────
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const result = await query('SELECT * FROM problems WHERE id = $1', [Number(req.params.id)]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Problema no encontrado.' });
    res.json({ problem: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener el problema.' });
  }
});

// ─── Crear problema (solo admin) ────────────────────────────────────────────────
// Acepta multipart/form-data. El video puede venir como:
//   - campo "video_url" (texto), o
//   - archivo "video" (.mp4/.mov) que se sube a Cloudinary.
router.post(
  '/',
  requireAuth,
  requireAdmin,
  uploadVideo.single('video'),
  body('nombre').trim().notEmpty().withMessage('El nombre del problema es obligatorio.'),
  body('tipo').trim().notEmpty().withMessage('El tipo de algoritmo es obligatorio.'),
  body('codigo').trim().notEmpty().withMessage('El código del problema es obligatorio.'),
  body('teoria').trim().notEmpty().withMessage('La parte teórica es obligatoria.'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

    const { nombre, tipo, codigo, teoria } = req.body;

    try {
      const video_url = await resolveVideoUrl(req);
      const result = await query(
        `INSERT INTO problems (nombre, tipo, codigo, teoria, video_url, created_by)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [nombre, tipo, codigo, teoria, video_url, req.user.id]
      );
      res.status(201).json({ problem: result.rows[0] });
    } catch (err) {
      console.error('create problem', err);
      res.status(500).json({ error: 'Error al crear el problema.' });
    }
  }
);

// ─── Editar problema (solo admin) ────────────────────────────────────────────────
// Mismo formato que crear: multipart/form-data. Si llega un archivo "video" se sube
// a Cloudinary; si no, se usa "video_url" (que el formulario precarga con el actual).
router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  uploadVideo.single('video'),
  body('nombre').trim().notEmpty().withMessage('El nombre del problema es obligatorio.'),
  body('tipo').trim().notEmpty().withMessage('El tipo de algoritmo es obligatorio.'),
  body('codigo').trim().notEmpty().withMessage('El código del problema es obligatorio.'),
  body('teoria').trim().notEmpty().withMessage('La parte teórica es obligatoria.'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });

    const { nombre, tipo, codigo, teoria } = req.body;

    try {
      const video_url = await resolveVideoUrl(req);
      const result = await query(
        `UPDATE problems SET nombre = $1, tipo = $2, codigo = $3, teoria = $4, video_url = $5
         WHERE id = $6 RETURNING *`,
        [nombre, tipo, codigo, teoria, video_url, Number(req.params.id)]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Problema no encontrado.' });
      res.json({ problem: result.rows[0] });
    } catch (err) {
      console.error('update problem', err);
      res.status(500).json({ error: 'Error al actualizar el problema.' });
    }
  }
);

// ─── Eliminar problema (solo admin) ─────────────────────────────────────────────
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await query('DELETE FROM problems WHERE id = $1 RETURNING id', [
      Number(req.params.id),
    ]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Problema no encontrado.' });
    res.json({ message: 'Problema eliminado.' });
  } catch (err) {
    console.error('delete problem', err);
    res.status(500).json({ error: 'Error al eliminar el problema.' });
  }
});

export default router;
