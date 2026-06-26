// Crea los usuarios semilla (admin y usuario) y carga los 6 problemas en C++.
// Uso: npm run seed   (ejecuta primero `npm run migrate`)
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { pool, query } from './db.js';
import { PROBLEMS } from './seedData.js';

dotenv.config();

async function upsertUser(nombre, email, password, role) {
  const hash = await bcrypt.hash(password, 12);
  await query(
    `INSERT INTO users (nombre, email, password_hash, role, email_verified)
     VALUES ($1, $2, $3, $4, TRUE)
     ON CONFLICT (email) DO UPDATE
       SET nombre = EXCLUDED.nombre,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           email_verified = TRUE`,
    [nombre, email, hash, role]
  );
  console.log(`  ✓ Usuario ${role}: ${email}`);
}

async function main() {
  console.log('[seed] Creando usuarios...');
  await upsertUser(
    'Administrador EduESCOM',
    process.env.SEED_ADMIN_EMAIL || 'admin@eduescom.mx',
    process.env.SEED_ADMIN_PASSWORD || 'Admin#2026',
    'admin'
  );
  await upsertUser(
    'Usuario Demo',
    process.env.SEED_USER_EMAIL || 'usuario@eduescom.mx',
    process.env.SEED_USER_PASSWORD || 'Usuario#2026',
    'usuario'
  );

  const admin = await query('SELECT id FROM users WHERE role = $1 LIMIT 1', ['admin']);
  const adminId = admin.rows[0]?.id ?? null;

  console.log('[seed] Cargando problemas...');
  for (const p of PROBLEMS) {
    // Evita duplicar si ya existe un problema con el mismo nombre.
    const exists = await query('SELECT id FROM problems WHERE nombre = $1', [p.nombre]);
    if (exists.rowCount > 0) {
      console.log(`  • Ya existe: ${p.nombre}`);
      continue;
    }
    await query(
      `INSERT INTO problems (nombre, tipo, codigo, teoria, video_url, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [p.nombre, p.tipo, p.codigo, p.teoria, p.video_url, adminId]
    );
    console.log(`  ✓ ${p.tipo} — ${p.nombre}`);
  }

  console.log('[seed] Listo.');
  await pool.end();
}

main().catch((err) => {
  console.error('[seed] Error:', err);
  process.exit(1);
});
