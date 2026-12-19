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
  search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="3"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5"/></svg>',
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
  const items = [['index.html', 'Inicio', 'inicio'], ['quienes.html', 'Quiénes somos', 'quienes'], ['venta.html', 'Venta', 'venta'], ['servicios.html', 'Servicios', 'servicios'], ['contacto.html', 'Contacto', 'contacto']];
  const tel = CFG.telefono || '';
  $('#site-header').outerHTML = `<header class="site-header"><div class="wrap">
    ${logoHTML()}
    <div class="hdr-right">
      <div class="hdr-top"><a href="tel:${tel.replace(/\s/g, '')}">${esc(tel)}</a><span class="lang">ES ▾</span><button class="burger" onclick="document.querySelector('.nav').classList.toggle('open')">☰</button></div>
      <nav class="nav">${items.map(([h, t, k]) => `<a href="${h}" class="${k === activo ? 'on' : ''}">${t}</a>`).join('')}</nav>
    </div></div></header>`;
}

export function pie() {
  const tel = CFG.telefono || '';
  $('#site-footer').outerHTML = `<footer class="site-footer">
    <div class="top">
      <div class="addr"><a class="n" href="index.html">${esc(CFG.empresa || 'E-UNNA')}</a><br>${esc(CFG.direccion || '')}<br>${esc(CFG.cp_ciudad || '')}<br><a class="t" href="tel:${tel.replace(/\s/g, '')}">${esc(tel)}</a></div>
      ${logoHTML('sm')}
    </div>
    <div class="bot">© ${new Date().getFullYear()} ${esc(CFG.empresa || 'E-UNNA')}
      <div><a href="legal.html">Aviso legal</a>|<a href="legal.html#datos">Protección de datos</a>|<a href="legal.html#cookies">Cookies</a>|<a href="crm/index.html" title="Acceso al CRM">Área privada</a></div></div>
  </footer>`;
}

/* ---- inmuebles publicados (se carga una vez por página) ---- */
let CACHE = null;
async function publicados() {
  if (!CACHE) {
    let fb = [];
    try { fb = (await getDocs(collection(db, 'web_inmuebles'))).docs.map(d => d.data()); } catch (e) {}
    // Pisos reales destacados guardados en el propio GitHub (destacados.json), con fotos
    // enlazadas, mientras no se migran los inmuebles reales a Firebase. Si un ref ya está
    // en Firebase, manda el de Firebase.
    let fijos = [];
    try { fijos = await (await fetch('destacados.json', {cache: 'no-cache'})).json(); } catch (e) {}
    const refs = new Set(fb.map(i => String(i.ref)));
    CACHE = [...fb, ...fijos.filter(i => !refs.has(String(i.ref))).map(i => ({...i, _fijo: 1}))];
    // Fotos guardadas en el propio GitHub (img/inmuebles) por referencia, mientras no haya Firebase Storage.
    const FOTOS_REPO = {'001': ['/img/inmuebles/001.png']};
    CACHE.forEach(i => { const r = FOTOS_REPO[String(i.ref ?? '').trim()]; if (r && !(i.fotos || []).length) i.fotos = r.slice(); });
    // SOLO PARA PRUEBAS: los inmuebles sin fotos (los ficticios) toman fotos de muestra de los destacados.
    const muestras = fijos.filter(i => (i.fotos || []).length);
    let k = 0;
    if (muestras.length) CACHE.forEach(i => { if (!(i.fotos || []).length) i.fotos = muestras[k++ % muestras.length].fotos.slice(0, 6); });
  }
  return CACHE;
}

export async function filtros() {
  const l = await publicados();
  const uniq = k => [...new Set(l.map(i => i[k]).filter(Boolean))].sort();
  return { tipos: uniq('tipo'), poblaciones: uniq('poblacion') };
}

export async function buscar(params) {
  const op = params.get('op') || 'venta';
  const campo = {venta: 'precio_venta', alquiler: 'precio_alquiler', traspaso: 'precio_traspaso'}[op] || 'precio_venta';
  const flag = {venta: 'en_venta', alquiler: 'en_alquiler', traspaso: 'en_traspaso'}[op] || 'en_venta';
  let l = (await publicados()).filter(i => i[flag] === 1);

  if (params.get('ref')) l = l.filter(i => String(i.ref) === params.get('ref').trim());
  if (params.get('tipo')) l = l.filter(i => i.tipo === params.get('tipo'));
  if (params.get('poblacion')) l = l.filter(i => i.poblacion === params.get('poblacion'));
  if (params.get('zona')) l = l.filter(i => i.zona === params.get('zona'));
  if (params.get('hab')) l = l.filter(i => (i.habitaciones || 0) >= Number(params.get('hab')));
  if (params.get('banos')) l = l.filter(i => (i.banos || 0) >= Number(params.get('banos')));
  for (const c of ['ascensor', 'garaje', 'terraza', 'piscina', 'aire', 'trastero']) {
    if (params.get(c) === '1') l = l.filter(i => i[c] === 1);
  }
  if (params.get('min')) l = l.filter(i => (i[campo] || 0) >= Number(params.get('min')));
  if (params.get('max')) l = l.filter(i => (i[campo] || 0) <= Number(params.get('max')));
  // Portada: casilla "Salir en portada". Los inmuebles guardados antes de existir siguen usando "Destacado".
  if (params.get('portada') === '1') l = l.filter(i => (i.portada ?? i.destacado) === 1);

  const precio = i => i[campo] || 0;
  const orden = params.get('orden');
  if (orden === 'precio_asc') l.sort((a, b) => precio(a) - precio(b));
  else if (orden === 'precio_desc') l.sort((a, b) => precio(b) - precio(a));
  else if (orden === 'm2') l.sort((a, b) => (b.m2_construidos || 0) - (a.m2_construidos || 0));
  // Por defecto, primero los inmuebles del CRM y después los fijos de destacados.json.
  else l.sort((a, b) => (a._fijo || 0) - (b._fijo || 0) || (b.ref || 0) - (a.ref || 0));
  return l;
}

export async function inmueblePorRef(ref) {
  return (await publicados()).find(i => String(i.ref) === String(ref)) || null;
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
      ${i.exclusiva || i.destacado ? `<div class="corner" title="${i.exclusiva ? 'Exclusiva' : 'Destacado'}">${SVG.star}</div>` : ''}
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

/* ---- buscador horizontal (portada) ---- */
export async function buscadorHorizontal(contenedor) {
  const f = await filtros();
  contenedor.innerHTML = `<form class="searchbar" action="venta.html">
    <div class="fld ref"><label>Ref</label><input name="ref" placeholder="Ref."></div>
    <div class="fld"><label>Busco</label><select name="op"><option value="venta">Compra</option><option value="alquiler">Alquiler</option><option value="traspaso">Traspaso</option></select></div>
    <div class="fld"><label>Tipo</label><select name="tipo"><option value="">Elija tipos</option>${f.tipos.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
    <div class="fld"><label>En</label><select name="poblacion"><option value="">Elija ubicaciones</option>${f.poblaciones.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
    <div class="fld"><label>Habitaciones</label><select name="hab"><option value="">Elegir habitaciones</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}">${n}${n === 5 ? ' o más' : '+'}</option>`).join('')}</select></div>
    <div class="fld"><label>Precio</label><div class="precio"><input name="min" placeholder="Desde €" inputmode="numeric"><input name="max" placeholder="Hasta €" inputmode="numeric"></div></div>
    <button class="go" title="Buscar">${SVG.search}</button></form>`;
  limpiarVacios($('form', contenedor));
}

export function limpiarVacios(form) {
  form.addEventListener('submit', () => $$('[name]', form).forEach(el => { if (!el.value) el.disabled = true; }));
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
