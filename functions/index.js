// Funciones de EUNNA en Firebase (plan Blaze).
// - cumpleanos: cada día a las 8:00 (hora de España) felicita a los clientes que cumplen años.
// - pruebaCumple: el botón "Prueba" del CRM manda el correo a la dirección que se indique.
// Los datos del servidor de correo están en el CRM (Clientes > Campaña); la contraseña,
// en el secreto SMTP_PASS:  firebase functions:secrets:set SMTP_PASS
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import nodemailer from 'nodemailer';
import { readFile } from 'node:fs/promises';
import { htmlCumple, asuntoCumple, hoyEspana, cumpleHoy } from './plantilla.js';

initializeApp();
const db = getFirestore();
const SMTP_PASS = defineSecret('SMTP_PASS');
const ADMINS = ['troiayo@gmail.com', 'carlosaraujo@e-unna.com']; // igual que js/firebase.js y las reglas
const REGION = 'us-central1';

const leerConfig = async () => (await db.doc('config/campana_cumple').get()).data() || {};
const datosPie = async () => (await db.doc('config/general').get()).data() || {};

function transporte(cfg) {
  cfg = {smtp_host: 'smtp.gmail.com', smtp_usuario: 'cesarsanchez@e-unna.com', ...Object.fromEntries(Object.entries(cfg).filter(([, v]) => v))};
  const puerto = Number(cfg.smtp_puerto) || 465;
  return nodemailer.createTransport({
    host: cfg.smtp_host, port: puerto, secure: puerto === 465,
    auth: {user: cfg.smtp_usuario, pass: SMTP_PASS.value()},
  });
}

// Imágenes incrustadas en el propio correo (no se cargan de ninguna web).
async function adjuntos(cfg) {
  const logo = await readFile(new URL('./logo.png', import.meta.url));
  let imagen, tipo = 'image/jpeg';
  if (cfg.imagen) {
    try {
      const f = getStorage().bucket().file('fotos/' + cfg.imagen);
      [imagen] = await f.download();
      tipo = (await f.getMetadata())[0].contentType || tipo;
    } catch (e) { logger.warn('No se pudo leer la imagen de Storage; uso la de por defecto', e); }
  }
  if (!imagen) imagen = await readFile(new URL('./cumpleanos.jpg', import.meta.url));
  return [
    {filename: 'logo.png', content: logo, cid: 'logo@eunna', contentType: 'image/png', contentDisposition: 'inline'},
    {filename: 'felicidades', content: imagen, cid: 'felicidades@eunna', contentType: tipo, contentDisposition: 'inline'},
  ];
}

async function enviar(cfg, pie, att, para, nombre) {
  const html = htmlCumple({nombre, texto: cfg.texto, logoSrc: 'cid:logo@eunna', imagenSrc: 'cid:felicidades@eunna',
    telefono: pie.telefono, email: pie.email});
  const remitente = cfg.remitente_email || cfg.smtp_usuario || 'cesarsanchez@e-unna.com';
  await transporte(cfg).sendMail({
    from: {name: cfg.remitente_nombre || 'E-UNNA', address: remitente},
    to: para, subject: asuntoCumple(cfg.asunto, nombre), html,
    text: `Hola ${nombre},\n\n${(cfg.texto || 'Desde E-UNNA te deseamos que pases un gran día en tu cumpleaños.').replace(/\{nombre\}/g, nombre)}\n\nE-UNNA`,
    attachments: att,
  });
}

export const cumpleanos = onSchedule({schedule: '0 8 * * *', timeZone: 'Europe/Madrid', region: REGION, secrets: [SMTP_PASS]}, async () => {
  const cfg = await leerConfig();
  if (cfg.activa === 0 || cfg.activa === false) return logger.info('Campaña de cumpleaños desactivada');
  const hoy = hoyEspana(), anio = hoy.slice(0, 4);
  const snap = await db.collection('clientes').where('fecha_nacimiento', '>', '').get();
  const lista = snap.docs.map(d => ({ref: d.ref, ...d.data()}))
    .filter(c => cumpleHoy(c.fecha_nacimiento, hoy) && /@/.test(c.email || '') && c.sin_felicitacion != 1 && c.cumple_enviado !== anio);
  logger.info(`${lista.length} cumpleaños hoy (${hoy})`);
  if (!lista.length) return;
  const pie = await datosPie(), att = await adjuntos(cfg);
  for (const c of lista) {
    const reg = {cliente_id: c.id ?? c.ref.id, nombre: c.nombre || '', email: c.email, fecha: new Date().toISOString(), tipo: 'cumpleaños'};
    try {
      await enviar(cfg, pie, att, c.email.trim(), (c.nombre || '').trim());
      await c.ref.set({cumple_enviado: anio}, {merge: true});
      await db.collection('campana_envios').add({...reg, estado: 'Enviado'});
    } catch (e) {
      logger.error('Error enviando a ' + c.email, e);
      await db.collection('campana_envios').add({...reg, estado: 'Error', error: String(e.message || e)});
    }
  }
});

export const pruebaCumple = onCall({region: REGION, secrets: [SMTP_PASS]}, async req => {
  const t = req.auth?.token;
  if (!t || !t.email_verified || !ADMINS.includes(t.email)) throw new HttpsError('permission-denied', 'Sin permiso');
  const para = String(req.data?.para || t.email).trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(para)) throw new HttpsError('invalid-argument', 'Correo no válido');
  const nombre = String(req.data?.nombre || 'ENCARNACION TORRES MARTÍ').slice(0, 120);
  const cfg = await leerConfig();
  try {
    await enviar(cfg, await datosPie(), await adjuntos(cfg), para, nombre);
  } catch (e) {
    logger.error('Prueba fallida', e);
    throw new HttpsError('internal', String(e.message || e));
  }
  await db.collection('campana_envios').add({nombre, email: para, fecha: new Date().toISOString(), tipo: 'prueba', estado: 'Enviado'});
  return {ok: true, para};
});
