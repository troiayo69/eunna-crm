// Plantilla del correo de cumpleaños. La usan el CRM (vista previa) y la función que envía.
// Sin dependencias: funciona en el navegador y en Node.

export const ASUNTO_DEF = '¡Feliz cumpleaños, {nombre}!';
export const TEXTO_DEF = 'Desde E-UNNA te deseamos que pases un gran día en tu cumpleaños.';
export const PIE_DEF = {telefono: '963 814 456', email: 'info@e-unna.com', web: 'https://www.e-unna.com'};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const asuntoCumple = (asunto, nombre) => (asunto || ASUNTO_DEF).replace(/\{nombre\}/g, nombre || '');

// logoSrc e imagenSrc: "cid:..." al enviar, o una URL en la vista previa.
export function htmlCumple({nombre, texto, logoSrc, imagenSrc, telefono, email, web}) {
  const tel = telefono || PIE_DEF.telefono, mail = email || PIE_DEF.email, url = web || PIE_DEF.web;
  const cuerpo = esc(texto || TEXTO_DEF).replace(/\{nombre\}/g, esc(nombre)).replace(/E-UNNA/g, '<b>E-UNNA</b>').replace(/\n/g, '<br>');
  const azul = 'color:#1a56c4;text-decoration:none';
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#333333">
  <tr><td align="center" style="padding:6px 0 26px"><a href="${esc(url)}" style="text-decoration:none"><img src="${esc(logoSrc)}" width="260" alt="EUNNA Servicios Inmobiliarios" style="display:block;border:0;width:260px;max-width:70%;height:auto"></a></td></tr>
  <tr><td style="padding:0 10px 14px">Hola <b>${esc(nombre)}</b>,</td></tr>
  <tr><td style="padding:0 10px 26px;line-height:1.5">${cuerpo}</td></tr>
  <tr><td align="center" style="padding:0 0 26px"><a href="${esc(url)}" style="text-decoration:none"><img src="${esc(imagenSrc)}" width="600" alt="¡Felicidades!" style="display:block;border:0;width:100%;max-width:600px;height:auto;border-radius:10px"></a></td></tr>
  <tr><td align="center" style="padding:0 0 22px;line-height:1.5;font-size:15px">
    <a href="tel:${esc(tel.replace(/\s/g, ''))}" style="${azul}">Tel: ${esc(tel)}</a> - <a href="mailto:${esc(mail)}" style="${azul}">${esc(mail)}</a><br>
    <a href="${esc(url)}" style="${azul}">${esc(url)}</a></td></tr>
  <tr><td align="center" style="padding:0 0 10px;font-size:11px"><a href="mailto:${esc(mail)}?subject=${encodeURIComponent('Baja de notificaciones automáticas')}" style="color:#666666;text-decoration:none">Darme de baja de cualquier notificación automática</a></td></tr>
</table></td></tr></table></body></html>`;
}

// "AAAA-MM-DD" de hoy en España.
export function hoyEspana(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
}

// ¿Cumple años el día "AAAA-MM-DD"? Los nacidos el 29-feb lo celebran el 28 en años no bisiestos.
export function cumpleHoy(fechaNac, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fechaNac || '')) return false;
  const md = fechaNac.slice(5, 10), y = +hoy.slice(0, 4), hmd = hoy.slice(5, 10);
  const bisiesto = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return md === hmd || (md === '02-29' && !bisiesto && hmd === '02-28');
}
