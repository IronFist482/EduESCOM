import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Carpeta local donde se guardan los videos cuando Cloudinary no está configurado.
export const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Guarda el buffer en disco local y devuelve el nombre de archivo generado.
export function saveBufferLocally(buffer, originalname) {
  const ext = (originalname.match(/\.(mp4|mov)$/i) || [".mp4"])[0].toLowerCase();
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, name), buffer);
  return name;
}

export const cloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// Guardamos el archivo en memoria (no en disco) y luego lo subimos a Cloudinary.
const ALLOWED = ['video/mp4', 'video/quicktime']; // .mp4 y .mov
export const uploadVideo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
  fileFilter: (_req, file, cb) => {
    const okMime = ALLOWED.includes(file.mimetype);
    const okExt = /\.(mp4|mov)$/i.test(file.originalname);
    if (okMime || okExt) cb(null, true);
    else cb(new Error('Solo se permiten archivos .mp4 o .mov'));
  },
});

// Sube un buffer de video a Cloudinary y devuelve la URL segura.
export function uploadBufferToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    if (!cloudinaryConfigured) {
      return reject(new Error('Cloudinary no está configurado en el servidor.'));
    }
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'video', folder: 'eduescom' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });
}
