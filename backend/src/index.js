import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import problemRoutes from './routes/problems.js';
import userRoutes from './routes/users.js';
import { uploadsDir } from './storage.js';

dotenv.config();

const app = express();

// ─── Seguridad básica ───────────────────────────────────────────────────────────
app.set('trust proxy', 1); // necesario en Render para rate-limit por IP
app.use(helmet());

// CORS: solo permitimos el frontend configurado (y localhost para desarrollo).
// Comparamos por ORIGEN (esquema+host), no por la ruta, porque el navegador
// envía solo el origen (ej. https://usuario.github.io) aunque FRONTEND_URL
// incluya una subruta (ej. https://usuario.github.io/EduESCOM).
const toOrigin = (u) => { try { return new URL(u).origin; } catch { return (u || '').replace(/\/$/, ''); } };
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:4173',
].filter(Boolean).map(toOrigin);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error('Origen no permitido por CORS'));
    },
  })
);

app.use(express.json({ limit: '1mb' }));

// Límite de peticiones para frenar abusos / fuerza bruta.
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40 });

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

// Videos subidos localmente (cuando no se usa Cloudinary). Se permiten desde
// otros orígenes (el frontend) con Cross-Origin-Resource-Policy.
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
}));

// ─── Rutas ──────────────────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.json({ name: 'EduESCOM API', status: 'ok' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/users', userRoutes);

// Manejo de errores (incluye errores de multer/upload).
app.use((err, _req, res, _next) => {
  console.error('[error]', err.message);
  res.status(err.status || 400).json({ error: err.message || 'Error inesperado.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`[EduESCOM] API escuchando en el puerto ${PORT}`));
