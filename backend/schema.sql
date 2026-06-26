-- ─── Esquema de la base de datos EduESCOM ────────────────────────────────────
-- Postgres. Todas las consultas en la app usan parámetros ($1, $2, ...) para
-- prevenir inyección SQL.

CREATE TABLE IF NOT EXISTS users (
    id                 SERIAL PRIMARY KEY,
    nombre             TEXT NOT NULL,
    email              TEXT NOT NULL UNIQUE,
    password_hash      TEXT NOT NULL,
    role               TEXT NOT NULL DEFAULT 'usuario'
                       CHECK (role IN ('admin', 'usuario')),
    email_verified     BOOLEAN NOT NULL DEFAULT FALSE,
    verify_token       TEXT,
    verify_expires     TIMESTAMPTZ,
    reset_token        TEXT,
    reset_expires      TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE TABLE IF NOT EXISTS problems (
    id            SERIAL PRIMARY KEY,
    nombre        TEXT NOT NULL,
    tipo          TEXT NOT NULL,          -- tipo de algoritmo (categoría)
    codigo        TEXT NOT NULL,          -- código C++ del problema
    teoria        TEXT NOT NULL,          -- explicación teórica
    video_url     TEXT,                   -- URL del video (YouTube, Drive, Cloudinary, etc.)
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_problems_tipo ON problems (tipo);
