# EduESCOM · Simulación de Códigos

Plataforma para practicar problemas de programación **clasificados por tipo de algoritmo**. Cada problema incluye su **código en C++**, la **parte teórica** y un **video explicativo**. Los administradores dan de alta y eliminan problemas, y gestionan a los usuarios.

El proyecto tiene dos partes:

- **Frontend** (`/`): aplicación React + Vite + Tailwind. Se publica gratis en **GitHub Pages**.
- **Backend** (`/backend`): API Node + Express con **PostgreSQL**. Se publica gratis en **Render**, con base de datos gratuita en **Neon** y correos por **Gmail**.

---

## 1. Qué incluye

**Autenticación y seguridad**

- Registro con **verificación de correo** (enlace enviado por email; la cuenta no inicia sesión hasta verificarse).
- Inicio de sesión con contraseñas cifradas con **bcrypt** y sesiones con **JWT**.
- Recuperación de cuenta por correo (auto-servicio y también iniciada por el admin).
- Protección contra **inyección SQL**: todas las consultas usan parámetros (`$1, $2, …`), nunca concatenación de strings.
- Ciberseguridad básica: `helmet` (cabeceras seguras), **CORS** restringido al frontend, **rate-limiting** contra fuerza bruta, y validación de entradas con `express-validator`.

**Roles** — solo dos: `admin` y `usuario`. El nombre y el rol aparecen arriba a la derecha.

**Sección de administración** (solo admin)

- Agregar problemas con: nombre, tipo de algoritmo, código C++, teoría y video (por **URL** o subiendo un archivo **.mp4 / .mov**).
- Eliminar problemas.
- Ver todos los usuarios y enviarles un **proceso de recuperación de cuenta**.

**Usuarios precargados** (ver el seed): un `admin` y un `usuario`.

**Problemas precargados**: los 6 que entregaste, ya convertidos a **C++** y clasificados:

| Problema | Tipo de algoritmo |
|---|---|
| Subsecuencia Común más Larga (LCS) | Programación Dinámica |
| Subsecuencia Creciente más Larga (LIS) | Programación Dinámica |
| Mezcla de colores con humo mínimo | Programación Dinámica |
| Generación recursiva de líneas | Divide y Vencerás |
| Selección de los K mayores candidatos | Ordenamiento |
| Cobertura mínima de un segmento | Algoritmos Voraces |

---

## 2. Probar en local

**Backend**

```bash
cd backend
cp .env.example .env        # edita los valores (ver más abajo)
npm install
npm run migrate             # crea las tablas
npm run seed                # crea usuarios y carga los 6 problemas
npm run dev                 # API en http://localhost:4000
```

**Frontend** (en otra terminal, desde la raíz)

```bash
cp .env.example .env        # VITE_API_URL=http://localhost:4000
npm install
npm run dev                 # app en http://localhost:5173
```

> Sin SMTP configurado, el backend funciona en "modo prueba": en lugar de enviar el correo, devuelve el enlace de verificación/recuperación en la respuesta para que puedas probar el flujo.

---

## 3. Desplegar gratis

### 3.1 Base de datos — Neon (gratis)

1. Crea una cuenta en https://neon.tech y un proyecto nuevo.
2. Copia la **cadena de conexión** (Connection string): `postgresql://user:pass@host.neon.tech/dbname?sslmode=require`.
3. La usarás como `DATABASE_URL`.

### 3.2 Correo — Gmail (gratis)

1. Activa la verificación en dos pasos en tu cuenta de Google.
2. Crea una **contraseña de aplicación** en https://myaccount.google.com/apppasswords (16 letras).
3. Úsala como `SMTP_PASS` y tu correo como `SMTP_USER`.

### 3.3 Videos — Cloudinary (gratis, opcional)

Solo si quieres permitir **subir archivos** .mp4/.mov (las URLs funcionan sin esto).

1. Crea una cuenta en https://cloudinary.com.
2. Copia `Cloud name`, `API Key` y `API Secret` en las variables `CLOUDINARY_*`.

### 3.4 Backend — Render (gratis)

1. Sube este repositorio a GitHub.
2. En https://render.com elige **New > Blueprint** y selecciona el repo (Render leerá `backend/render.yaml`).
3. Define las variables de entorno (las de `backend/.env.example`): `DATABASE_URL`, `FRONTEND_URL`, `SMTP_*`, `MAIL_FROM`, `CLOUDINARY_*` y los `SEED_*`.
4. En la primera ejecución, abre la consola (Shell) del servicio en Render y corre una sola vez:
   ```bash
   npm run migrate && npm run seed
   ```
5. Tu API quedará en algo como `https://eduescom-backend.onrender.com`.

> Nota: el plan gratuito de Render "duerme" tras inactividad; la primera petición tras un rato puede tardar ~30 s en despertar.

### 3.5 Frontend — GitHub Pages (gratis)

1. En el repo de GitHub: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
2. En **Settings > Secrets and variables > Actions > Variables**, crea la variable `VITE_API_URL` con la URL de tu backend en Render (sin slash final).
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml`, que compila y publica. La URL será `https://TU_USUARIO.github.io/EduESCOM/`.
4. Importante: en `vite.config.ts`, `base` es `/EduESCOM/` (coincide con el nombre del repo). Si tu repo se llama distinto, ajusta `base` o define la variable `VITE_BASE`.
5. Pon esa URL de Pages en la variable `FRONTEND_URL` del backend (Render) para que CORS y los enlaces de los correos apunten bien.

---

## 4. Alternativas gratuitas

- **Backend**: en lugar de Render puedes usar **Railway** o **Fly.io**. Vercel también sirve (serverless), pero la subida de archivos grandes es más limitada; por eso se eligió Render.
- **Base de datos**: **Supabase** o **Neon** (ambas Postgres gratis).

---

## 5. Estructura

```
EduESCOM/
├─ src/app/App.tsx        # toda la interfaz (auth, catálogo, detalle, admin)
├─ src/app/api.ts         # cliente HTTP hacia el backend
├─ .github/workflows/     # deploy automático a GitHub Pages
├─ backend/
│  ├─ src/index.js        # servidor Express + middlewares de seguridad
│  ├─ src/routes/         # auth, problems, users
│  ├─ src/seedData.js     # los 6 problemas en C++
│  ├─ schema.sql          # tablas users y problems
│  └─ render.yaml         # despliegue en Render
```

Los componentes de `src/app/components/ui/` provienen de la plantilla original (shadcn/ui) y no son necesarios para la app actual; puedes conservarlos o eliminarlos.
