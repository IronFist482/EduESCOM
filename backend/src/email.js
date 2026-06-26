import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let transporter = null;

// True si hay credenciales SMTP configuradas (se decide al instante, sin enviar).
export const mailConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

// El transporte solo se crea si hay credenciales SMTP configuradas.
function getTransporter() {
  if (transporter) return transporter;
  if (!mailConfigured) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    // Timeouts para que nunca se quede colgado si el SMTP tarda/está bloqueado.
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return transporter;
}

const FROM = process.env.MAIL_FROM || process.env.SMTP_USER;

function wrapper(titulo, cuerpoHtml) {
  return `
  <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
    <div style="background:#025373;padding:22px 28px">
      <span style="color:#fff;font-size:20px;font-weight:700;letter-spacing:.5px">EduESCOM</span>
      <span style="color:#69A7BF;font-size:13px;display:block;margin-top:2px">Simulación de Códigos</span>
    </div>
    <div style="padding:28px;color:#1f2937;font-size:15px;line-height:1.6">
      <h2 style="margin:0 0 14px;color:#025373;font-size:18px">${titulo}</h2>
      ${cuerpoHtml}
    </div>
    <div style="background:#f1f5f9;padding:14px 28px;color:#64748b;font-size:12px">
      Si no solicitaste este correo, puedes ignorarlo.
    </div>
  </div>`;
}

function boton(url, texto) {
  return `<a href="${url}" style="display:inline-block;background:#025373;color:#fff;text-decoration:none;padding:12px 22px;border-radius:9px;font-weight:600;margin:8px 0">${texto}</a>`;
}

async function send(to, subject, html) {
  const t = getTransporter();
  if (!t) {
    // Sin SMTP configurado: registramos el contenido para no romper el flujo.
    console.log(`[email:DEV] (SMTP no configurado) Para ${to} — ${subject}`);
    return { dev: true };
  }
  await t.sendMail({ from: FROM, to, subject, html });
  return { sent: true };
}

export async function sendVerificationEmail(to, nombre, link) {
  const html = wrapper(
    `¡Bienvenido a EduESCOM, ${nombre}!`,
    `<p>Gracias por registrarte. Confirma tu correo electrónico para activar tu cuenta:</p>
     <p>${boton(link, 'Verificar mi correo')}</p>
     <p style="font-size:13px;color:#64748b">O copia este enlace en tu navegador:<br>${link}</p>
     <p style="font-size:13px;color:#64748b">El enlace expira en 24 horas.</p>`
  );
  return send(to, 'Verifica tu correo — EduESCOM', html);
}

export async function sendResetEmail(to, nombre, link) {
  const html = wrapper(
    `Recuperación de cuenta`,
    `<p>Hola ${nombre}, recibimos una solicitud para restablecer tu contraseña.</p>
     <p>${boton(link, 'Restablecer contraseña')}</p>
     <p style="font-size:13px;color:#64748b">O copia este enlace:<br>${link}</p>
     <p style="font-size:13px;color:#64748b">El enlace expira en 1 hora. Si no fuiste tú, ignora este mensaje.</p>`
  );
  return send(to, 'Recuperación de cuenta — EduESCOM', html);
}
