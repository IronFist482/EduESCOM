import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn('[db] DATABASE_URL no está definida. Revisa tu archivo .env');
}

// SSL solo cuando la BD lo necesita (Neon/Render/Supabase). Una BD Postgres
// local normalmente no usa SSL, así que se desactiva automáticamente.
const conn = process.env.DATABASE_URL || '';
const needsSsl =
  process.env.PGSSL === 'true' ||
  /sslmode=require|neon\.tech|render\.com|supabase|\.cloud/.test(conn);

// El pool gestiona y reutiliza conexiones.
export const pool = new Pool({
  connectionString: conn,
  ssl: needsSsl ? { rejectUnauthorized: false } : false,
});

// Helper: todas las consultas pasan por aquí y SIEMPRE usan parámetros
// ($1, $2, ...) en lugar de concatenar strings → previene inyección SQL.
export function query(text, params) {
  return pool.query(text, params);
}
