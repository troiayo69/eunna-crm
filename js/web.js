// Web pública E-UNNA sobre Firebase (Firestore + Storage).
// Lee solo la colección web_inmuebles y el documento web/config (campos públicos).
import { db } from './firebase.js';
import { collection, doc, getDoc, getDocs, addDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const eur = n => (n === null || n === undefined || n === '') ? 'Consultar' : Number(n).toLocaleString('es-ES', {maximumFractionDigits: 0}) + ' €';
export const num = n => Number(n).toLocaleString('es-ES', {minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2});
export const qs = new URLSearchParams(location.search);

const BUCKET = 'eunna-crm.firebasestorage.app';
// Fotos en Storage (lectura pública). Acepta nombre de archivo o URL completa.
export const foto = f => /^(https?:|\/)/.test(String(f))
  ? f
  : `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent('fotos/' + f)}?alt=media`;

// Pone de fondo la imagen del repositorio (img/...) y solo la cambia por la de Firebase si esta carga.
export function fondo(el, cfgImg, defecto) {
  if (!el) return;
  if (defecto) el.style.backgroundImage = `url('${defecto}')`;
  if (cfgImg) { const u = foto(cfgImg), im = new Image(); im.onload = () => { el.style.backgroundImage = `url('${u}')`; }; im.src = u; }
}

const SVG = {
  m2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7M3 9V3h6M21 15v6h-6M3 3l7 7M21 21l-7-7"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 7h2v7h8V9h7a3 3 0 0 1 3 3v6h-2v-2H4v2H2zM7 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>',
  bath: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 12V5a2 2 0 0 1 4 0h-2v7h16v2a6 6 0 0 1-4 5.66V21h-2v-1H8v1H6v-1.34A6 6 0 0 1 2 14v-2z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z"/></svg>',
};

export function logoHTML(cls = '') {
  return `<a class="logo ${cls}" href="index.html"><span class="ln"></span><span class="w"><b>E</b>UNNA</span><span class="s">SERVICIOS INMOBILIARIOS</span><span class="ln"></span></a>`;
}

export let CFG = {};
export async function cargarConfig() {
  try {
    const s = await getDoc(doc(db, 'web', 'config'));
    CFG = s.exists() ? s.data() : {};
  } catch (e) {
    CFG = {};
  }
  return CFG;
}

export function cabecera(activo) {
  const items = [['index.html', 'Inicio', 'inicio'], ['quienes.html', 'Quiénes somos', 'quienes'], ['servicios.html', 'Servicios', 'servicios'], ['contacto.html', 'Contacto', 'contacto']];
  const tel = CFG.telefono || '';
  $('#site-header').outerHTML = `<header class="site-header"><div class="wrap">
    ${logoHTML()}
    <div class="hdr-right">
      <div class="hdr-top"><a href="tel:${tel.replace(/\s/g, '')}">${esc(tel)}</a><button class="burger" onclick="document.querySelector('.nav').classList.toggle('open')">☰</button></div>
      <nav class="nav">${items.map(([h, t, k]) => `<a href="${h}" class="${k === activo ? 'on' : ''}">${t}</a>`).join('')}</nav>
    </div></div></header>`;
}

export function pie() {
  const tel = CFG.telefono || '';
  $('#site-footer').outerHTML = `<footer class="site-footer">
    <div class="top">
      <div class="addr">${esc(CFG.direccion || '')}<br>${esc(CFG.cp_ciudad || '')}<br><a class="t" href="tel:${tel.replace(/\s/g, '')}">${esc(tel)}</a></div>
      ${logoHTML('sm')}
    </div>
    <div class="bot">© ${new Date().getFullYear()} ${esc(CFG.empresa || 'E-UNNA')}
      <div><a href="legal.html">Aviso legal</a>|<a href="legal.html#datos">Protección de datos</a>|<a href="legal.html#cookies">Cookies</a>|<a href="crm/index.html" title="Acceso al CRM">Área privada</a></div></div>
  </footer>`;
}

/* ---- inmuebles publicados (se carga una vez por página) ---- */
// El CRM no deja publicar más de 4 inmuebles; este tope es solo una segunda barrera.
const MAX_ANUNCIOS = 4;
let CACHE = null;
export async function anuncios() {
  if (!CACHE) {
    try { CACHE = (await getDocs(collection(db, 'web_inmuebles'))).docs.map(d => d.data()); } catch (e) { return []; }
    CACHE = CACHE.sort((a, b) => (Number(b.ref) || 0) - (Number(a.ref) || 0)).slice(0, MAX_ANUNCIOS);
    // Fotos guardadas en el propio GitHub (img/inmuebles) por referencia, mientras no haya Firebase Storage.
    const FOTOS_REPO = {'001': ['/img/inmuebles/001.png']};
    CACHE.forEach(i => { const r = FOTOS_REPO[String(i.ref ?? '').trim()]; if (r && !(i.fotos || []).length) i.fotos = r.slice(); });
  }
  return CACHE;
}

export async function inmueblePorRef(ref) {
  return (await anuncios()).find(i => String(i.ref) === String(ref)) || null;
}

/* ---- tarjeta de inmueble ---- */
function precioDe(i, op) {
  if (op === 'alquiler') return i.precio_alquiler ? eur(i.precio_alquiler) + '/mes' : 'Consultar';
  if (op === 'traspaso') return eur(i.precio_traspaso);
  return eur(i.precio_venta);
}

export function tarjeta(i, op = 'venta') {
  const fotos = i.fotos || [];
  const desc = (i.descripcion || '').split('\n').filter(Boolean);
  let corto = ''; let len = 0;
  for (const p of desc) {
    if (len > 200) break;
    const t = p.length + len > 210 ? p.slice(0, 210 - len) + '…' : p;
    corto += `<p>${esc(t)}</p>`; len += p.length;
  }
  return `<a class="pcard" href="inmueble.html?ref=${i.ref}" data-fotos='${esc(JSON.stringify(fotos))}' data-k="0">
    <div class="img">${fotos.length ? `<img src="${foto(fotos[0])}" alt="${esc(i.titulo || '')}" loading="lazy">` : '<div class="noimg">Fotografías próximamente</div>'}
      ${i.exclusiva ? `<div class="corner" title="Exclusiva">${SVG.star}</div>` : ''}
      ${etiquetaWeb(i)}
      ${fotos.length > 1 ? '<button class="arr l" data-d="-1">‹</button><button class="arr r" data-d="1">›</button>' : ''}
      <div class="strip"><span>Ref. ${i.ref}</span>${i.m2_construidos ? `<span>${SVG.m2}${num(i.m2_construidos)} m²</span>` : ''}${i.habitaciones ? `<span>${SVG.bed}${i.habitaciones}</span>` : ''}${i.banos ? `<span>${SVG.bath}${i.banos}</span>` : ''}</div></div>
    <div class="body"><h3>${esc(i.titulo || (i.tipo + ' en ' + i.poblacion))}</h3>${corto}<div class="price">${precioDe(i, op)}</div></div></a>`;
}

// Etiqueta promocional (VENDIDO, RESERVADO...) elegida en el CRM.
export const etiquetaWeb = i => i.etiqueta ? `<div class="etiq" style="background:${/^#[0-9a-f]{6}$/i.test(i.etiqueta_color || '') ? i.etiqueta_color : '#888'}">${esc(i.etiqueta)}</div>` : '';

export function activarCarruseles(root = document) {
  root.addEventListener('click', e => {
    const b = e.target.closest('.pcard .arr');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const card = b.closest('.pcard');
    const fotos = JSON.parse(card.dataset.fotos);
    const k = (Number(card.dataset.k) + Number(b.dataset.d) + fotos.length) % fotos.length;
    card.dataset.k = k;
    $('img', card).src = foto(fotos[k]);
  });
}

/* ---- reseñas de Google (resenas.json: nombre, estrellas, texto) ---- */
// Copiadas tal cual del perfil de Google de la agencia. Sin reseñas, el apartado no se ve.
export async function pintarResenas(sec) {
  let l = [];
  try { l = await (await fetch('resenas.json', {cache: 'no-cache'})).json(); } catch (e) {}
  if (!l.length) return;
  $('#res-lista', sec).innerHTML = l.map(r => `<figure class="resena">
    <div class="est" role="img" aria-label="${Number(r.estrellas)} de 5 estrellas">${'★'.repeat(r.estrellas)}${'☆'.repeat(5 - r.estrellas)}</div>
    <blockquote>${esc(r.texto)}</blockquote><button type="button" class="leer" hidden>Leer más</button>
    <figcaption>${esc(r.nombre)}<small>Reseña de Google</small></figcaption></figure>`).join('');
  sec.hidden = false;
  $$('.resena', sec).forEach(f => {
    const t = $('blockquote', f), b = $('.leer', f);
    b.hidden = t.scrollHeight <= t.clientHeight + 2;
    b.onclick = () => { b.textContent = f.classList.toggle('abierta') ? 'Leer menos' : 'Leer más'; };
  });
}

/* ---- formulario de contacto -> Firestore (colección solicitudes) ---- */
export async function enviarSolicitud(datos) {
  const d = { nombre: String(datos.nombre || '').trim(), estado: 'Nueva', alta: new Date().toISOString() };
  if (!d.nombre) throw new Error('Indica tu nombre.');
  for (const k of ['telefono', 'email', 'mensaje']) {
    if (datos[k]) d[k] = String(datos[k]).trim();
  }
  if (datos.inmueble_ref) d.inmueble_ref = Number(datos.inmueble_ref);
  await addDoc(collection(db, 'solicitudes'), d);
}

export function formContacto(form, ref) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (ref) d.inmueble_ref = ref;
    const ok = $('.ok', form), err = $('.err', form);
    ok.style.display = err.style.display = 'none';
    try {
      await enviarSolicitud(d);
      form.reset(); ok.style.display = 'block';
    } catch (ex) {
      err.textContent = ex.message && ex.message.startsWith('Indica') ? ex.message : 'No se ha podido enviar. Inténtalo de nuevo o llámanos.';
      err.style.display = 'block';
    }
  });
}

export function formHTML(textoDefecto = '') {
  return `<form class="form-web">
    <input name="nombre" placeholder="Nombre *" required>
    <input name="telefono" placeholder="Teléfono" inputmode="tel">
    <input name="email" type="email" placeholder="Email">
    <textarea name="mensaje" placeholder="Mensaje">${esc(textoDefecto)}</textarea>
    <label class="legal"><input type="checkbox" required> He leído y acepto la política de protección de datos.</label>
    <button class="btn-o" style="font-size:16px">Enviar</button>
    <div class="ok">¡Gracias! Hemos recibido tu mensaje y te contactaremos muy pronto.</div><div class="err"></div>
  </form>`;
}
