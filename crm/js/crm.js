// EUNNA CRM sobre Firebase: acceso con correo y contraseña, datos en Firestore, fotos en Storage.
import { db, auth, storage, ADMINS } from '../../js/firebase.js';
import {
  collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, orderBy, limit, runTransaction,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut, sendEmailVerification,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { ref as sref, uploadBytes, deleteObject } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js';
import { htmlCumple, asuntoCumple, ASUNTO_DEF, TEXTO_DEF, hoyEspana, cumpleHoy } from '../../functions/plantilla.js';

/* ---------- constantes ---------- */
const TIPOS = ['Piso', 'Ático', 'Bajo', 'Dúplex', 'Estudio', 'Casa / Chalet', 'Adosado', 'Local comercial', 'Oficina', 'Nave', 'Plaza de garaje', 'Trastero', 'Terreno', 'Edificio'];
const ESTADOS = ['Disponible', 'Captación', 'Reservado', 'Suspendido', 'Vendido', 'Alquilado', 'Vendido (otros)', 'Alquilado (otros)', 'Fin contrato', 'Retirado'];
const GRUPOS = ['Comprador', 'Inquilino', 'Inversor', 'Vendedor', 'Arrendador', 'Propietario', 'Noticia', 'Colaborador', 'Profesional', 'Promotor', 'Prescriptor', 'Informante', 'Prospecto', 'Avalista', 'Otro'];
const IDIOMAS = ['', 'Español', 'Inglés', 'Francés', 'Alemán', 'Italiano', 'Portugués', 'Neerlandés', 'Ruso', 'Árabe', 'Chino', 'Otro'];
const ORIGENES = ['', 'Web', 'Idealista', 'Fotocasa', 'Teléfono', 'Oficina', 'Cartel', 'Referido', 'Otro'];
const CERTS = ['', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'En trámite', 'Exento'];
const EST_DEM = ['En proceso', 'Visitando', 'Negociando', 'Cerrada', 'Descartada'];
const CAMPOS_WEB = ['ref', 'titulo', 'tipo', 'estado', 'en_venta', 'en_alquiler', 'en_traspaso', 'precio_venta', 'precio_alquiler', 'precio_traspaso', 'exclusiva', 'etiqueta', 'etiqueta_color', 'provincia', 'poblacion', 'zona', 'planta', 'm2_construidos', 'm2_utiles', 'habitaciones', 'banos', 'anio', 'ascensor', 'garaje', 'terraza', 'piscina', 'aire', 'trastero', 'balcon', 'cert_energetica', 'num_plaza', 'descripcion'];
const CLAVES_WEB = ['empresa', 'telefono', 'email', 'direccion', 'cp_ciudad', 'equipo', 'equipo_centrado', 'servicios', 'hero_imagen', 'hero_titulo', 'hero_subtitulo', 'banner_venta', 'banner_nosotros', 'banner_servicios', 'banner_contacto'];
const NOMBRES = {'troiayo@gmail.com': 'César', 'carlosaraujo@e-unna.com': 'Carlos'}; // nombre que aparece en los comentarios; si falta, se usa el correo

/* ---------- iconos ---------- */
const ICONS = {
  build: '<path d="M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M2 21h20M8 7h3M8 11h3M8 15h3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  save: '<path d="M20 6 9 17l-5-5"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  wa: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.2-5.4A8.4 8.4 0 1 1 21 11.5z"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  cols: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  disk: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
const ico = n => `<i data-ico="${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg></i>`;
const pintarIconos = (root = document) => root.querySelectorAll('i[data-ico]:empty').forEach(i => i.outerHTML = ico(i.dataset.ico));

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const eur = n => (n === null || n === undefined || n === '') ? '' : Number(n).toLocaleString('es-ES', {maximumFractionDigits: 0}) + ' €';
const num = n => (n === null || n === undefined || n === '') ? '' : Number(n).toLocaleString('es-ES', {maximumFractionDigits: 2});
const fotoUrl = f => !f ? '' : /^(https?:|\/)/.test(String(f)) ? f : `https://firebasestorage.googleapis.com/v0/b/${storage.app.options.storageBucket}/o/${encodeURIComponent('fotos/' + f)}?alt=media`;
// SOLO PARA PRUEBAS: fotos de muestra (las de los destacados de la web) para los inmuebles que no tienen fotos.
let MUESTRAS = [];
fetch('../destacados.json', {cache: 'no-cache'}).then(r => r.json()).then(l => { MUESTRAS = l.map(i => (i.fotos || [])[0]).filter(Boolean); }).catch(() => {});
const fotoMuestra = i => MUESTRAS.length ? MUESTRAS[Math.abs(parseInt(String(i.id).replace(/\D/g, '') || '0', 10)) % MUESTRAS.length] : '';
// Fotos guardadas en el propio GitHub (img/inmuebles) por referencia, mientras no haya Firebase Storage (plan Blaze).
const FOTOS_REPO = {'001': ['/img/inmuebles/001.png']};
const fotosRepo = i => FOTOS_REPO[String(i.ref ?? '').trim()] || [];
const fotoPrincipal = i => (i.fotos && i.fotos[0]) || fotosRepo(i)[0] || fotoMuestra(i);
const parseFecha = s => { if (!s) return null; const d = new Date(String(s).replace(' ', 'T')); return isNaN(d) ? null : d; };
const fechaTxt = (s, hora = true) => { const d = parseFecha(s); return d ? d.toLocaleDateString('es-ES') + (hora ? ' ' + d.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}) : '') : ''; };
const hace = s => { const d = parseFecha(s); if (!d) return ''; const dias = Math.floor((Date.now() - d) / 864e5); return dias < 1 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`; };
const diasDesde = s => { const d = parseFecha(s); return d ? Math.floor((Date.now() - d) / 864e5) : null; };
const ahora = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
const iniciales = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const estrellas = (n, editable) => `<span class="stars" ${editable ? 'data-stars' : ''}>${[1, 2, 3, 4, 5].map(i => `<span data-v="${i}" class="${i <= (n || 0) ? '' : 'off'}">★</span>`).join('')}</span>`;
const telLimpio = t => (t || '').replace(/[^\d+]/g, '');
const waLink = t => { let n = telLimpio(t).replace(/^\+/, ''); if (n.length === 9) n = '34' + n; return 'https://wa.me/' + n; };
const opts = (arr, sel) => (sel && !arr.includes(sel) ? [...arr, sel] : arr).map(o => `<option>${esc(o)}</option>`).join('');
const grupoCls = g => g === 'Vendedor' ? 'badge grupo-vend' : g === 'Comprador' ? 'badge grupo-comp' : 'badge blue';
const estadoBadge = e => `<span class="badge ${({Disponible: 'ok', Captación: 'org', Reservado: 'warn', Suspendido: 'warn', Vendido: 'blue', Alquilado: 'blue', Retirado: 'bad'})[e] || 'grey'}">${esc(e || '')}</span>`;
const estDemBadge = e => `<span class="badge ${({'En proceso': 'warn', Visitando: 'blue', Negociando: 'org', Cerrada: 'ok', Descartada: 'grey'})[e] || 'grey'}">${esc(e || '')}</span>`;
const waTexto = t => encodeURIComponent(t);

function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), err ? 5000 : 2600);
}
function modal(html, onReady) {
  $('#modal .modal').classList.remove('wide'); $('#modal-body').innerHTML = html; $('#modal').classList.add('on'); pintarIconos($('#modal'));
  onReady && onReady($('#modal-body'));
}
const cerrarModal = () => $('#modal').classList.remove('on');
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') cerrarModal(); });
function confirmar(texto, okTxt = 'Eliminar') {
  return new Promise(res => modal(`<h3>¿Seguro?</h3><p>${esc(texto)}</p><div class="acts"><button class="btn" data-no>Cancelar</button><button class="btn pri" data-si>${okTxt}</button></div>`, b => {
    b.querySelector('[data-no]').onclick = () => { cerrarModal(); res(false); };
    b.querySelector('[data-si]').onclick = () => { cerrarModal(); res(true); };
  }));
}
async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); toast('Copiado ✓'); } catch (e) { toast('No se pudo copiar', 1); }
}

/* formulario: name="campo"; checkbox -> 1/0; data-num -> número o null */
function recoger(root) {
  const d = {};
  $$('[name]', root).forEach(el => {
    if (el.type === 'checkbox') d[el.name] = el.checked ? 1 : 0;
    else if (el.dataset.num !== undefined) d[el.name] = el.value === '' ? null : Number(String(el.value).replace(',', '.'));
    else d[el.name] = el.value;
  });
  $$('[data-stars-field]', root).forEach(el => d[el.dataset.starsField] = Number(el.dataset.value || 0));
  return d;
}
function rellenar(root, obj) {
  $$('[name]', root).forEach(el => {
    const v = obj[el.name];
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? '';
  });
  $$('[data-stars-field]', root).forEach(box => { box.dataset.value = obj[box.dataset.starsField] || 0; pintarEstrellas(box); });
}
function pintarEstrellas(box) { box.innerHTML = estrellas(Number(box.dataset.value || 0), true); }
function activarEstrellas(root, onChange) {
  $$('[data-stars-field]', root).forEach(box => {
    pintarEstrellas(box);
    box.addEventListener('click', e => { const s = e.target.closest('[data-v]'); if (s) { box.dataset.value = s.dataset.v; pintarEstrellas(box); onChange && onChange(); } });
  });
}

/* ======================================================================
   DATOS (Firestore). Todos los documentos usan como ID el número del registro.
   ====================================================================== */
const colRef = name => collection(db, name);
const docRef = (name, id) => doc(db, name, String(id));
const nid = s => /^\d+$/.test(s) ? Number(s) : s;
const aObjeto = d => ({...d.data(), id: nid(d.id)});
const agente = () => NOMBRES[auth.currentUser?.email] || auth.currentUser?.email || '';

async function leer(name, ...restricciones) {
  const s = await getDocs(query(colRef(name), ...restricciones));
  return s.docs.map(aObjeto);
}
async function leerUno(name, id) {
  if (id === null || id === undefined || id === '') return null;
  const s = await getDoc(docRef(name, id));
  return s.exists() ? aObjeto(s) : null;
}
async function nextId(tabla) {
  const cref = docRef('contadores', tabla);
  const maximo = async () => { const s = await getDocs(query(colRef(tabla), orderBy('id', 'desc'), limit(1))); return s.empty ? 0 : Number(s.docs[0].data().id) || 0; };
  const base = await maximo();
  return runTransaction(db, async tx => {
    const s = await tx.get(cref);
    const n = Math.max(s.exists() ? s.data().ultimo : 0, base) + 1;
    tx.set(cref, {ultimo: n});
    return n;
  });
}
/* Copia pública de un inmueble: solo si está publicado y disponible o reservado */
const MAX_WEB = 4; // anuncios publicados a la vez, como máximo
const saleEnWeb = i => !!i.publicar_web && ['Disponible', 'Reservado'].includes(i.estado);
// Si publicar este inmueble pasaría del máximo, devuelve los que ya están publicados; si cabe, null.
async function sinHuecoWeb(i) {
  if (!saleEnWeb(i)) return null;
  const pub = await leer('web_inmuebles');
  return pub.length < MAX_WEB || pub.some(p => String(p.id) === String(i.id)) ? null : pub;
}
function avisoCupoWeb(pub) {
  modal(`<h3>Ya hay ${pub.length} anuncios publicados</h3><p>En la web caben ${MAX_WEB} como máximo. Para publicar este, abre antes uno de estos, desmarca «Publicar en la web» y guárdalo. Los cambios de esta ficha no se han guardado todavía.</p>
    <ul>${pub.map(p => `<li><a href="#/inmueble/${p.id}/web" target="_blank">Ref. ${esc(p.ref)}</a> · ${esc(p.titulo || p.tipo || '')}</li>`).join('')}</ul>
    <div class="acts"><button class="btn pri" data-ok>Entendido</button></div>`, b => { b.querySelector('[data-ok]').onclick = cerrarModal; });
}
async function sincronizarWeb(i) {
  const r = docRef('web_inmuebles', i.id);
  if (saleEnWeb(i)) {
    const pub = {id: i.id, fotos: i.fotos || []};
    CAMPOS_WEB.forEach(k => pub[k] = i[k] ?? null);
    if (i.tipo !== 'Plaza de garaje') pub.num_plaza = null;
    await setDoc(r, pub);
  } else await deleteDoc(r);
}
async function borrarComentarios(entidad, id) {
  const lista = await leer('comentarios', where('entidad', '==', entidad), where('entidad_id', '==', Number(id)));
  await Promise.all(lista.map(c => deleteDoc(docRef('comentarios', c.id))));
}
// Quién creó y quién modificó por última vez una ficha (se muestra junto al título).
const auditoria = o => {
  const cre = o.creado_por || o.agente_alta, t = [];
  if (cre || o.alta) t.push(`Creado${cre ? ' por <b>' + esc(cre) + '</b>' : ''}${o.alta ? ' el ' + fechaTxt(o.alta, false) : ''}`);
  if (o.modificado) t.push(`Modificado${o.modificado_por ? ' por <b>' + esc(o.modificado_por) + '</b>' : ''} el ${fechaTxt(o.modificado)}`);
  return t.length ? `<span class="muted" style="font-size:12px">${t.join(' · ')}</span>` : '';
};
async function nuevoCliente(datos) {
  const id = await nextId('clientes');
  const c = {id, alta: ahora(), modificado: ahora(), calificacion: 1, agente_alta: agente(), creado_por: agente(), modificado_por: agente(), ...datos};
  await setDoc(docRef('clientes', id), c);
  return c;
}

/* ======================================================================
   ACCESO
   ====================================================================== */
let saliendo = null; // función que indica si hay cambios sin guardar
window.addEventListener('beforeunload', e => { if (saliendo && saliendo()) { e.preventDefault(); e.returnValue = ''; } });

onAuthStateChanged(auth, async u => {
  if (u && ADMINS.includes(u.email)) {
    await u.reload().catch(() => {}); // pedir el estado real de verificación al servidor
    if (!u.emailVerified) {
      sendEmailVerification(u).catch(() => {});
      mostrarLogin('Revisa tu correo: te hemos enviado un enlace para verificar la cuenta. Luego vuelve a entrar.');
      return;
    }
    $('#login').hidden = true; $('#shell').hidden = false; arrancar();
  } else {
    if (u) signOut(auth);
    mostrarLogin(u ? 'Esta cuenta no tiene acceso al CRM.' : '');
  }
});
function mostrarLogin(msg) {
  $('#shell').hidden = true; $('#login').hidden = false; $('#l-err').textContent = msg || '';
}
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  try { await signInWithEmailAndPassword(auth, $('#l-mail').value.trim(), $('#l-pass').value); }
  catch (err) { $('#l-err').textContent = 'Correo o contraseña incorrectos.'; }
});
$('#logout').onclick = () => signOut(auth);

/* ======================================================================
   TEMA, BÚSQUEDA GLOBAL, ROUTER
   ====================================================================== */
function aplicarTema(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('eunna-theme', t); } catch (e) {}
  $('#themeBtn').innerHTML = ico(t === 'dark' ? 'sun' : 'moon');
}
$('#themeBtn').onclick = () => aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

(() => {
  const inp = $('#gsearch'), res = $('#gsearch-res'); let tmr;
  inp.addEventListener('input', () => {
    clearTimeout(tmr);
    tmr = setTimeout(async () => {
      const q = inp.value.trim(); if (q.length < 2) { res.classList.remove('on'); return; }
      const [inms, clis] = await Promise.all([
        leer('inmuebles', where('ref', '==', q)).catch(() => []),
        buscarClientes(q),
      ]);
      let h = '';
      if (inms.length) h += '<h6>Inmuebles</h6>' + inms.map(i => `<a href="#/inmueble/${i.id}"><span class="ref">${esc(i.ref)}</span> ${esc(i.titulo || i.alias || '')} <span class="muted">· ${esc(i.poblacion || '')}</span></a>`).join('');
      if (clis.length) h += '<h6>Clientes</h6>' + clis.map(c => `<a href="#/cliente/${c.id}">${esc(c.nombre)} <span class="muted">${esc(c.telefono || '')}</span></a>`).join('');
      res.innerHTML = h || '<div class="empty">Sin resultados</div>'; res.classList.add('on');
    }, 250);
  });
  res.addEventListener('click', () => { res.classList.remove('on'); inp.value = ''; });
  document.addEventListener('click', e => { if (!e.target.closest('.gsearch')) res.classList.remove('on'); });
})();

/* Búsqueda de clientes por inicio de nombre (con la primera letra en mayúscula o minúscula) o por teléfono */
async function buscarClientes(q) {
  const rango = (campo, v) => [where(campo, '>=', v), where(campo, '<=', v + '\uf8ff')];
  const cap = q.charAt(0).toUpperCase() + q.slice(1), low = q.charAt(0).toLowerCase() + q.slice(1);
  const consultas = [
    leer('clientes', ...rango('nombre', q), orderBy('nombre'), limit(20)),
    leer('clientes', ...rango('nombre', cap), orderBy('nombre'), limit(20)),
    leer('clientes', ...rango('nombre', low), orderBy('nombre'), limit(20)),
  ];
  if (/^\d+$/.test(q)) consultas.push(leer('clientes', ...rango('telefono', q), limit(20)));
  const listas = await Promise.all(consultas.map(p => p.catch(() => [])));
  const mapa = new Map(); listas.flat().forEach(c => mapa.set(c.id, c));
  return [...mapa.values()].slice(0, 25);
}

const rutas = [
  [/^#\/inmuebles$/, vInmuebles],
  [/^#\/inmueble\/nuevo$/, () => vInmueble(null)],
  [/^#\/inmueble\/(\d+)(?:\/(\w+))?$/, m => vInmueble(+m[1], m[2])],
  [/^#\/clientes$/, vClientes],
  [/^#\/clientes\/campana$/, vCampana],
  [/^#\/cliente\/nuevo$/, () => vCliente(null)],
  [/^#\/cliente\/(\d+)(?:\/(\w+))?$/, m => vCliente(+m[1], m[2])],
  [/^#\/demandas$/, vDemandas],
  [/^#\/demanda\/nuevo(?:\/(\d+))?(?:\/(\d+))?$/, m => vDemanda(null, m[1] ? +m[1] : null, m[2] ? +m[2] : null)],
  [/^#\/demanda\/(\d+)(?:\/(\w+))?$/, m => vDemanda(+m[1], null, null, m[2])],
  [/^#\/solicitudes$/, vSolicitudes],
  [/^#\/config$/, vConfig],
];
let rutaPrev = '';
async function router() {
  const h = location.hash || '#/inmuebles';
  if (saliendo && saliendo() && h !== rutaPrev) {
    if (!(await confirmar('Hay cambios sin guardar. ¿Salir sin guardar?', 'Salir sin guardar'))) { history.replaceState(null, '', rutaPrev); return; }
  }
  saliendo = null; rutaPrev = h;
  const sec = h.split('/')[1] || 'inmuebles';
  const mapa = {inmueble: 'inmuebles', cliente: 'clientes', demanda: 'demandas'};
  $$('#mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (mapa[sec] || sec)));
  for (const [re, fn] of rutas) {
    const m = h.match(re);
    if (m) {
      app.innerHTML = '<div class="empty">Cargando…</div>';
      try { await fn(m); } catch (e) { console.error(e); app.innerHTML = `<div class="card card-b">Error: ${esc(e.message)}</div>`; }
      pintarIconos(app); window.scrollTo(0, 0); return;
    }
  }
  location.hash = '#/inmuebles';
}
async function refrescarSolicitudes() {
  try { const s = await leer('solicitudes', where('estado', '==', 'Nueva')); $('#nav-sol').textContent = s.length || ''; } catch (e) {}
}
function arrancar() {
  aplicarTema(document.documentElement.dataset.theme || 'light');
  pintarIconos();
  refrescarSolicitudes();
  if (!window._arrancado) { window.addEventListener('hashchange', router); window._arrancado = true; }
  router();
}

/* Comentarios de una ficha (inmueble, cliente o demanda) */
async function bloqueComentarios(box, entidad, id, onCount) {
  const lista = (await leer('comentarios', where('entidad', '==', entidad), where('entidad_id', '==', Number(id))))
    .sort((a, b) => (b.fecha || '') > (a.fecha || '') ? 1 : -1);
  onCount && onCount(lista.length);
  box.innerHTML = `<div style="display:flex;gap:10px;align-items:flex-start"><textarea id="c-txt" rows="2" placeholder="Escribe un comentario (llamada, visita, correo…)" style="min-height:60px"></textarea><button class="btn pri" id="c-add">${ico('plus')} Añadir</button></div>
    <div style="margin-top:10px">${lista.length ? lista.map(c => `<div class="com"><div class="av">${iniciales(c.agente)}</div><div style="flex:1"><div class="meta"><b style="color:var(--text)">${esc(c.agente || '')}</b> · ${fechaTxt(c.fecha)}</div><div class="txt">${esc(c.texto)}</div></div>
      <button class="btn sm ghost danger x" data-cdel="${c.id}" title="Eliminar">${ico('trash')}</button></div>`).join('') : '<div class="empty">Sin comentarios</div>'}</div>`;
  pintarIconos(box);
  const add = async () => {
    const t = $('#c-txt', box).value.trim(); if (!t) return;
    const cid = await nextId('comentarios');
    await setDoc(docRef('comentarios', cid), {id: cid, entidad, entidad_id: Number(id), texto: t, agente: agente(), fecha: ahora()});
    if (entidad === 'cliente') await setDoc(docRef('clientes', id), {ultimo_contacto: ahora()}, {merge: true});
    toast('Comentario añadido'); bloqueComentarios(box, entidad, id, onCount);
  };
  $('#c-add', box).onclick = add;
  $('#c-txt', box).onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); };
  $$('[data-cdel]', box).forEach(b => b.onclick = async () => {
    if (await confirmar('Eliminar este comentario')) { await deleteDoc(docRef('comentarios', b.dataset.cdel)); bloqueComentarios(box, entidad, id, onCount); }
  });
}

/* Selector de cliente reutilizable (propietario de un inmueble o demandante) */
function selectorCliente(box, claveId, onPick) {
  box.innerHTML = `<label class="f">Buscar cliente<input class="sel-q" placeholder="Nombre o teléfono" autocomplete="off"></label><div class="sel-res"></div>`;
  let t;
  $('.sel-q', box).oninput = () => { clearTimeout(t); t = setTimeout(async () => {
    const q = $('.sel-q', box).value.trim(), res = $('.sel-res', box);
    if (q.length < 2) { res.innerHTML = ''; return; }
    const lista = await buscarClientes(q);
    res.innerHTML = lista.map(c => `<div class="match" data-cli="${c.id}" style="cursor:pointer"><b style="flex:1">${esc(c.nombre)}</b><span class="muted">${esc(c.telefono || '')}</span></div>`).join('') || '<div class="muted">Sin resultados</div>';
    $$('[data-cli]', res).forEach(a => a.onclick = () => { res.innerHTML = ''; $('.sel-q', box).value = ''; onPick(lista.find(c => String(c.id) === a.dataset.cli)); });
  }, 250); };
}

/* ======================================================================
   INMUEBLES
   ====================================================================== */
// Etiquetas promocionales (VENDIDO, RESERVADO...): lista editable en config/etiquetas.
const ETIQ_DEF = [{texto: 'VENDIDO', color: '#e60000'}, {texto: 'RESERVADO', color: '#4cae3c'}, {texto: 'OPORTUNIDAD', color: '#3a87ad'}, {texto: 'NEGOCIANDO', color: '#d4c61a'}];
const colorOk = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888';
let etiquetas = null;
async function cargarEtiquetas() {
  if (etiquetas) return etiquetas;
  try { const d = (await getDoc(docRef('config', 'etiquetas'))).data(); etiquetas = Array.isArray(d?.lista) ? d.lista : null; } catch (e) {}
  if (!etiquetas) etiquetas = ETIQ_DEF.map(x => ({...x}));
  return etiquetas;
}
const guardarEtiquetas = () => setDoc(docRef('config', 'etiquetas'), {lista: etiquetas, modificado: ahora()});
// Ventana para gestionar la lista. onCambio se llama al cerrarla.
function gestionarEtiquetas(onCambio) {
  const pintar = b => {
    b.innerHTML = `<h3>Listado de textos promocionales</h3>
      <table class="tbl etiq"><thead><tr><th>Cartel</th><th>Color</th><th style="width:90px;text-align:right"><button class="btn sm" data-add title="Añadir">${ico('plus')}</button></th></tr></thead><tbody>
      ${etiquetas.map((e, k) => `<tr data-k="${k}"><td><input data-f="texto" value="${esc(e.texto)}" maxlength="30"></td><td><input type="color" data-f="color" value="${colorOk(e.color)}"></td>
        <td style="text-align:right"><button class="btn sm danger" data-del="${k}" title="Eliminar">${ico('trash')}</button></td></tr>`).join('') || '<tr><td colspan="3" class="muted">Sin etiquetas</td></tr>'}
      </tbody></table>
      <div class="acts"><button class="btn" data-cerrar>Cerrar</button><button class="btn pri" data-ok>${ico('save')} Guardar</button></div>`;
    pintarIconos(b);
    const leerFilas = () => $$('tr[data-k]', b).forEach(tr => { const e = etiquetas[tr.dataset.k]; e.texto = $('[data-f=texto]', tr).value.trim().toUpperCase(); e.color = colorOk($('[data-f=color]', tr).value); });
    $('[data-add]', b).onclick = () => { leerFilas(); etiquetas.push({texto: '', color: '#3a87ad'}); pintar(b); $$('[data-f=texto]', b).pop().focus(); };
    $$('[data-del]', b).forEach(x => x.onclick = () => { leerFilas(); etiquetas.splice(Number(x.dataset.del), 1); pintar(b); });
    $('[data-cerrar]', b).onclick = async () => { etiquetas = null; await cargarEtiquetas(); cerrarModal(); onCambio && onCambio(); };
    $('[data-ok]', b).onclick = async () => {
      leerFilas(); etiquetas = etiquetas.filter(e => e.texto);
      try { await guardarEtiquetas(); toast('Etiquetas guardadas'); cerrarModal(); onCambio && onCambio(); } catch (e) { toast(e.message, 1); }
    };
  };
  modal('', b => { $('#modal .modal').classList.add('wide'); pintar(b); });
}
// Tablas auxiliares: listas editables en Configuración (config/<clave>), con el campo del cliente que las usa.
const LISTAS = {
  grupos: {titulo: 'Grupos de clientes', def: GRUPOS, campo: 'grupo'},
  campanas: {titulo: 'Campañas de captación', def: ['Ninguna', 'FACEBOOK', 'Fotocasa', 'Idealista', 'MilAnuncios', 'Web'], campo: 'origen'},
  provincias: {titulo: 'Provincias', def: ['Valencia', 'Alicante', 'Castellón'], campo: 'provincia', col: 'demandas'},
  poblaciones: {titulo: 'Poblaciones', def: ['Valencia', 'Alboraya', 'Burjassot', 'Paterna', 'Mislata', 'Torrent', 'Xirivella', 'Tavernes Blanques', 'Almàssera', 'Meliana', 'Puçol', 'Sagunto'], campo: 'poblacion', col: 'demandas'},
  zonas: {titulo: 'Zonas', def: [], campo: 'zona', col: 'demandas'},
  subzonas: {titulo: 'Subzonas', def: [], campo: 'subzona', col: 'demandas'},
  vistas: {titulo: 'Vistas', def: ['Mar', 'Montaña', 'Ciudad', 'Despejadas', 'Jardín', 'Piscina'], campo: 'vistas', col: 'demandas'},
  fases: {titulo: 'Fases de demanda', def: ['Sin fase definida', 'EN ESPERA', 'PRIMER CONTACTO', 'VISITANDO', 'NEGOCIANDO', 'FIRMA CONTRATO', 'NOTARIO'], campo: 'fase', col: 'demandas'},
};
const listas = {};
async function cargarLista(k) {
  if (listas[k]) return listas[k];
  try { const d = (await getDoc(docRef('config', k))).data(); listas[k] = Array.isArray(d?.lista) ? d.lista : null; } catch (e) {}
  if (!listas[k]) listas[k] = [...LISTAS[k].def];
  return listas[k];
}
// Ventana para añadir, renombrar y quitar opciones. Al renombrar, se cambia también en los clientes que la tienen.
function gestionarLista(k, onCambio) {
  const {titulo, campo, col = 'clientes'} = LISTAS[k];
  const filas = listas[k].map(g => ({nombre: g, antes: g}));
  const pintar = b => {
    b.innerHTML = `<h3>${esc(titulo)}</h3>
      <table class="tbl"><thead><tr><th>Nombre</th><th style="width:90px;text-align:right"><button class="btn sm" data-add title="Añadir">${ico('plus')}</button></th></tr></thead><tbody>
      ${filas.map((g, i) => `<tr data-k="${i}"><td><input data-f="nombre" value="${esc(g.nombre)}" maxlength="40" style="width:100%"></td>
        <td style="text-align:right"><button class="btn sm danger" data-del="${i}" title="Quitar">${ico('trash')}</button></td></tr>`).join('') || '<tr><td colspan="2" class="muted">Lista vacía</td></tr>'}
      </tbody></table>
      <p class="muted" style="font-size:12px">Si cambias un nombre, se cambia también en las fichas que lo tienen. Quitar uno no lo borra de los clientes que ya lo tienen.</p>
      <div class="acts"><button class="btn" data-cerrar>Cerrar</button><button class="btn pri" data-ok>${ico('save')} Guardar</button></div>`;
    pintarIconos(b);
    const leerFilas = () => $$('tr[data-k]', b).forEach(tr => { filas[tr.dataset.k].nombre = $('[data-f=nombre]', tr).value.trim(); });
    $('[data-add]', b).onclick = () => { leerFilas(); filas.push({nombre: '', antes: ''}); pintar(b); $$('[data-f=nombre]', b).pop().focus(); };
    $$('[data-del]', b).forEach(x => x.onclick = () => { leerFilas(); filas.splice(Number(x.dataset.del), 1); pintar(b); });
    $('[data-cerrar]', b).onclick = () => cerrarModal();
    $('[data-ok]', b).onclick = async () => {
      leerFilas();
      const lista = [...new Set(filas.map(g => g.nombre).filter(Boolean))];
      try {
        await setDoc(docRef('config', k), {lista, modificado: ahora()});
        let n = 0;
        for (const g of filas.filter(g => g.antes && g.nombre && g.antes !== g.nombre)) {
          for (const c of await leer(col, where(campo, '==', g.antes))) {
            await setDoc(docRef(col, c.id), {[campo]: g.nombre, modificado: ahora()}, {merge: true}); n++;
          }
        }
        listas[k] = lista; toast('Guardado' + (n ? ` (${n} cliente${n > 1 ? 's' : ''} actualizado${n > 1 ? 's' : ''})` : '')); cerrarModal(); onCambio && onCambio();
      } catch (e) { toast(e.message, 1); }
    };
  };
  modal('', pintar);
}
// Agentes: el equipo de Configuración (Nuestro equipo) y los usuarios con nombre en NOMBRES.
async function cargarAgentes() {
  let eq = [];
  try { const g = (await getDoc(docRef('config', 'general'))).data() || {}; eq = (g.equipo || []).map(p => (p.nombre || '').trim()); } catch (e) {}
  return [...new Set([...Object.values(NOMBRES), ...eq].filter(Boolean))];
}
const etiqBadge = (t, c) => t ? `<span class="etiq-badge" style="background:${colorOk(c)}">${esc(t)}</span>` : '';

// Columnas del listado de inmuebles. "def" = visible por defecto.
const si = v => v ? '<span class="badge ok">Sí</span>' : '';
const m2 = v => v ? num(v) + ' m²' : '';
const COLS_INM = [
  {k: 'foto', l: 'Foto', def: 1, s: i => fotoPrincipal(i) ? 1 : 0, td: i => fotoPrincipal(i) ? `<img class="thumb" loading="lazy" src="${fotoUrl(fotoPrincipal(i))}">` : '<div class="nophoto">Sin foto</div>'},
  {k: 'modif', l: 'Modif.', def: 1, s: i => parseFecha(i.modificado)?.getTime(), td: i => hace(i.modificado)},
  {k: 'alta', l: 'Alta', s: i => parseFecha(i.alta)?.getTime(), td: i => fechaTxt(i.alta, false)},
  {k: 'ref', l: 'Ref.', def: 1, td: i => esc(i.ref)},
  {k: 'tipo', l: 'Tipo', def: 1, td: i => esc(i.tipo || '')},
  {k: 'provincia', l: 'Provincia', td: i => esc(i.provincia || '')},
  {k: 'poblacion', l: 'Población', def: 1, td: i => esc(i.poblacion || '')},
  {k: 'zona', l: 'Zona', td: i => esc(i.zona || '')},
  {k: 'direccion', l: 'Dirección', def: 1, td: i => esc(i.direccion || '')},
  {k: 'alias', l: 'Alias', def: 1, td: i => esc(i.alias || '')},
  {k: 'agente', l: 'Agente', td: i => esc(i.agente || '')},
  {k: 'propietario', l: 'Propietario', def: 1, td: i => { const c = cacheCli.get(i.propietario_id); return c ? `<a href="#/cliente/${c.id}">${esc(c.nombre)}</a>` : ''; }},
  {k: 'calificacion', l: 'Calificación', def: 1, s: i => i.calificacion || 5, td: i => estrellas(i.calificacion || 5)},
  {k: 'ref_catastral', l: 'Ref. catastral', td: i => esc(i.ref_catastral || '')},
  {k: 'planta', l: 'Planta', td: i => esc(i.planta ?? '')},
  {k: 'orientacion', l: 'Orientación', td: i => esc(i.orientacion || '')},
  {k: 'hab', l: 'Hab.', def: 1, td: i => i.habitaciones ?? ''},
  {k: 'wc', l: 'WC', def: 1, td: i => i.banos ?? ''},
  {k: 'asc', l: 'Asc.', td: i => si(i.ascensor)},
  {k: 'm2c', l: 'M. Cons', def: 1, num: 1, s: i => Number(i.m2_construidos) || null, td: i => m2(i.m2_construidos)},
  {k: 'venta', l: 'Venta', def: 1, num: 1, s: i => i.en_venta ? Number(i.precio_venta) || null : null, td: i => i.en_venta ? eur(i.precio_venta) : ''},
  {k: 'anio', l: 'Año', td: i => i.anio ?? ''},
  {k: 'cert', l: 'Cert. energ.', td: i => esc(i.cert_energetica || '')},
  {k: 'garaje', l: 'Garaje', td: i => si(i.garaje)},
  {k: 'terraza', l: 'Terraza', td: i => si(i.terraza)},
  {k: 'piscina', l: 'Piscina', td: i => si(i.piscina)},
  {k: 'trastero', l: 'Trastero', td: i => si(i.trastero)},
  {k: 'aire', l: 'Aire', td: i => si(i.aire)},
  {k: 'amueblado', l: 'Amueblado', td: i => si(i.amueblado)},
  {k: 'planos', l: 'Planos', td: i => si(i.planos)},
  {k: 'estado', l: 'Estado', def: 1, td: i => estadoBadge(i.estado)},
  {k: 'exclusiva', l: 'Exclusiva', td: i => si(i.exclusiva)},
  {k: 'etiqueta', l: 'Etiqueta', td: i => etiqBadge(i.etiqueta, i.etiqueta_color)},
  {k: 'web', l: 'Web', td: i => i.publicar_web ? '<span class="badge ok">Sí</span>' : '<span class="badge grey">No</span>'},
];
// ---- Listados con columnas configurables (Inmuebles, Clientes) y orden al pulsar la cabecera ----
// La selección se guarda por usuario en Firestore (config/<prefijo><uid>) y en este navegador.
function columnasConfig(COLS, docPrefijo, localPrefijo) {
  const def = COLS.filter(c => c.def).map(c => c.k);
  const uid = () => auth.currentUser?.uid || 'x';
  const cfg = {COLS, def, actual: null, docId: () => docPrefijo + uid(), local: () => localPrefijo + uid(),
    async cargar() {
      if (cfg.actual) return cfg.actual;
      let guardadas = null;
      try { guardadas = JSON.parse(localStorage.getItem(cfg.local()) || 'null'); } catch (e) {}
      try { const d = (await getDoc(docRef('config', cfg.docId()))).data(); if (d?.columnas) guardadas = d.columnas; } catch (e) {}
      const validas = Array.isArray(guardadas) ? guardadas.filter(k => COLS.some(c => c.k === k)) : [];
      cfg.actual = validas.length ? validas : [...def];
      return cfg.actual;
    }};
  return cfg;
}
const colsInmCfg = columnasConfig(COLS_INM, 'columnas_inmuebles_v2_', 'eunna-cols-inm-v2-');
const botoneraCols = () => `<div class="btngroup">
      <div class="dd" id="cols-dd"><button type="button" class="btn" id="cols-btn" aria-haspopup="true" aria-expanded="false">${ico('cols')} Columnas</button>
        <div class="dd-menu cols-menu" id="cols-menu" hidden></div></div>
      <button type="button" class="btn" id="cols-save" data-tip="Guardar configuración columnas">${ico('disk')} Guardar columnas</button>
      <button type="button" class="btn tip-r" id="cols-reset" data-tip="Reestablecer configuración columnas" aria-label="Reestablecer configuración columnas">${ico('reset')}</button>
    </div>`;
// Conecta los botones Columnas, Guardar columnas y Reestablecer. est.visibles se actualiza y alCambiar(k) repinta.
function activarColumnas(cfg, est, alCambiar) {
  const menu = $('#cols-menu'), btn = $('#cols-btn');
  const pintarMenu = () => {
    menu.innerHTML = cfg.COLS.map(c => `<button type="button" class="dd-item${est.visibles.includes(c.k) ? ' on' : ''}" data-col="${c.k}"><span>${c.l}</span>${est.visibles.includes(c.k) ? ico('check') : ''}</button>`).join('');
  };
  const abrir = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); btn.classList.toggle('on', on); if (on) pintarMenu(); };
  btn.onclick = e => { e.stopPropagation(); abrir(menu.hidden); };
  menu.onclick = async e => {
    e.stopPropagation();
    const b = e.target.closest('[data-col]'); if (!b) return;
    const k = b.dataset.col;
    if (est.visibles.includes(k)) { if (est.visibles.length === 1) return toast('Debe quedar al menos una columna', true); est.visibles = est.visibles.filter(x => x !== k); }
    else est.visibles = cfg.COLS.map(c => c.k).filter(x => x === k || est.visibles.includes(x));
    cfg.actual = [...est.visibles];
    pintarMenu();
    await alCambiar(k);
  };
  const cerrarFuera = e => { if (!document.body.contains(menu)) return document.removeEventListener('click', cerrarFuera); if (!e.target.closest('#cols-dd')) abrir(false); };
  document.addEventListener('click', cerrarFuera);
  $('#cols-save').onclick = async () => {
    try { localStorage.setItem(cfg.local(), JSON.stringify(est.visibles)); } catch (e) {}
    try { await setDoc(docRef('config', cfg.docId()), {columnas: est.visibles, modificado: ahora()}); toast('Configuración de columnas guardada'); }
    catch (e) { toast('Guardado solo en este navegador: ' + (e.message || e), true); }
  };
  $('#cols-reset').onclick = async () => {
    est.visibles = [...cfg.def]; cfg.actual = [...est.visibles];
    try { localStorage.removeItem(cfg.local()); } catch (e) {}
    try { await deleteDoc(docRef('config', cfg.docId())); } catch (e) {}
    if (!menu.hidden) pintarMenu();
    await alCambiar(null); toast('Columnas reestablecidas');
  };
}
// Orden: c.s(x) da el valor a comparar; si la columna no lo tiene, se usa el texto que se ve en la celda.
const txtPlano = h => String(h ?? '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const cmpTxt = new Intl.Collator('es', {numeric: true, sensitivity: 'base'}).compare;
function ordenarLista(lista, COLS, orden) {
  const c = COLS.find(x => x.k === orden.k); if (!c) return lista;
  const val = x => { const v = c.s ? c.s(x) : txtPlano(c.td(x)); return v === undefined || v === null || v === '' || Number.isNaN(v) ? null : v; };
  return lista.map(x => [x, val(x)]).sort(([, a], [, b]) => {
    if (a === null) return b === null ? 0 : 1; // los vacíos siempre al final
    if (b === null) return -1;
    return (typeof a === 'number' && typeof b === 'number' ? a - b : cmpTxt(String(a), String(b))) * orden.dir;
  }).map(([x]) => x);
}
const thOrden = (c, orden) => `<th data-sort="${c.k}" class="sortable${c.num ? ' num' : ''}${orden.k === c.k ? ' sorted' : ''}" title="Ordenar por ${esc(c.l)}">${c.l}<span class="sort-ico">${orden.k === c.k ? (orden.dir > 0 ? '↑' : '↓') : '⇅'}</span></th>`;
// Pulsar una cabecera ordena de la A a la Z (o de menor a mayor); pulsarla otra vez, al revés.
function enlazarOrden(root, orden, repintar) {
  $$('th[data-sort]', root).forEach(th => th.onclick = () => {
    if (orden.k === th.dataset.sort) orden.dir = -orden.dir; else { orden.k = th.dataset.sort; orden.dir = 1; }
    repintar();
  });
}

const filtrosInm = {q: '', op: '', estado: 'Disponible', tipo: '', orden: {k: 'modif', dir: -1}};
async function vInmuebles() {
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('build')} Inmuebles</h1><span class="sub" id="inm-count"></span><span class="sp"></span>
    <a class="btn pri" href="#/inmueble/nuevo">${ico('plus')} Nuevo</a></div>
  <div class="card"><div class="toolbar">
    <input id="f-q" placeholder="Ref., alias, población, dirección…" style="width:280px" value="${esc(filtrosInm.q)}">
    <select id="f-op"><option value="">En venta o no</option><option value="en_venta">En venta</option></select>
    <select id="f-estado"><option value="">Todos los estados</option>${opts(ESTADOS)}</select>
    <select id="f-tipo"><option value="">Todos los tipos</option>${opts(TIPOS)}</select>
    <span class="sp"></span><span class="muted">Muestra hasta 500 inmuebles</span>
    ${botoneraCols()}</div>
    <div id="inm-list"></div></div>`;
  $('#f-op').value = filtrosInm.op; $('#f-estado').value = filtrosInm.estado; $('#f-tipo').value = filtrosInm.tipo;
  let todos = [];
  const est = {visibles: [...await colsInmCfg.cargar()]};
  const cargarPropietarios = async () => {
    if (!est.visibles.includes('propietario')) return;
    await Promise.all([...new Set(todos.map(i => i.propietario_id).filter(Boolean))].map(id => clientePorId(id).catch(() => null)));
  };
  const cargar = async () => {
    todos = await leer('inmuebles', ...(filtrosInm.estado ? [where('estado', '==', filtrosInm.estado)] : []), limit(500));
    await cargarPropietarios();
    pintar();
  };
  const pintar = () => {
    const q = filtrosInm.q.toLowerCase();
    const lista = todos.filter(i => (!filtrosInm.op || i[filtrosInm.op] == 1) && (!filtrosInm.tipo || i.tipo === filtrosInm.tipo) &&
      (!q || [i.ref, i.alias, i.titulo, i.poblacion, i.direccion, i.zona].some(v => String(v || '').toLowerCase().includes(q))))
      .sort((a, b) => String(b.modificado || '').localeCompare(String(a.modificado || '')));
    const cols = COLS_INM.filter(c => est.visibles.includes(c.k));
    const ordenada = ordenarLista(lista, COLS_INM, filtrosInm.orden);
    $('#inm-count').textContent = `${lista.length} inmueble${lista.length === 1 ? '' : 's'}`;
    $('#inm-list').innerHTML = !lista.length ? '<div class="empty">No hay inmuebles con estos filtros</div>' : `<div style="overflow-x:auto"><table class="tbl"><thead><tr>${cols.map(c => thOrden(c, filtrosInm.orden)).join('')}</tr></thead><tbody>
      ${ordenada.map(i => `<tr data-go="#/inmueble/${i.id}">${cols.map(c => `<td${c.num ? ' class="num"' : ''}>${c.td(i)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
    enlazarFilas($('#inm-list'));
    enlazarOrden($('#inm-list'), filtrosInm.orden, pintar);
  };
  // ---- selector de columnas ----
  activarColumnas(colsInmCfg, est, async k => {
    if (k === 'propietario' && est.visibles.includes(k)) await cargarPropietarios();
    pintar();
  });

  $('#f-q').oninput = e => { filtrosInm.q = e.target.value; pintar(); };
  $('#f-op').onchange = e => { filtrosInm.op = e.target.value; pintar(); };
  $('#f-tipo').onchange = e => { filtrosInm.tipo = e.target.value; pintar(); };
  $('#f-estado').onchange = e => { filtrosInm.estado = e.target.value; cargar(); };
  await cargar();
}
function enlazarFilas(root) { $$('[data-go]', root).forEach(tr => tr.onclick = e => { if (!e.target.closest('a,button,input')) location.hash = tr.dataset.go; }); }

const INM_TABS = [['principal', 'Principal'], ['datos', 'Características'], ['localizacion', 'Localización'], ['fotos', 'Fotos'], ['comentarios', 'Comentarios'], ['web', 'Web']];
async function vInmueble(id, tabIni) {
  const nuevo = !id;
  const i = nuevo ? {tipo: 'Piso', estado: 'Disponible', en_venta: 1, provincia: 'Valencia', poblacion: 'Valencia', fotos: []} : await leerUno('inmuebles', id);
  if (!i) throw new Error('No existe el inmueble ' + id);
  i.fotos = i.fotos || [];
  i.calificacion = i.calificacion || 5; // sin calificar = máxima
  i.mapa_web = i.mapa_web || 'ocultar';
  const prop = await leerUno('clientes', i.propietario_id);
  const ncom = nuevo ? 0 : (await leer('comentarios', where('entidad', '==', 'inmueble'), where('entidad_id', '==', id))).length;
  const f = {
    txt: (n, l, c = '') => `<label class="f ${c}">${l}<input name="${n}"></label>`,
    num: (n, l, c = '') => `<label class="f ${c}">${l}<input name="${n}" data-num inputmode="decimal"></label>`,
    eur: (n, l) => `<label class="f euro">${l}<input name="${n}" data-num inputmode="decimal"></label>`,
    sel: (n, l, a, c = '') => `<label class="f ${c}">${l}<select name="${n}">${opts(a)}</select></label>`,
    area: (n, l, c = 'c4') => `<label class="f ${c}">${l}<textarea name="${n}" rows="3"></textarea></label>`,
    chk: (n, l) => `<label class="chk"><input type="checkbox" name="${n}"> ${l}</label>`,
  };
  const titulo = `${i.tipo || 'Inmueble'} en ${i.poblacion || ''}${i.alias || i.titulo ? ', ' + (i.alias || i.titulo) : ''}`;
  const foto = fotoPrincipal(i);
  app.innerHTML = `
  <div class="pagehead"><a class="btn" href="#/inmuebles">${ico('back')} Volver</a><h1>${ico('build')} ${nuevo ? 'Nuevo inmueble' : esc(titulo)}</h1>${nuevo ? '' : auditoria(i)}<span class="sp"></span>
    ${nuevo ? '' : `${i.publicar_web ? `<a class="btn" target="_blank" href="../inmueble.html?ref=${esc(i.ref)}">${ico('eye')} Ver en la web</a>` : ''}
    <button class="btn danger" id="del">${ico('trash')} Eliminar</button>`}
    <button class="btn pri" id="save">${ico('save')} Guardar</button></div>
  ${nuevo ? '' : `<div class="card hero">
    <div class="hero-img">${foto ? `<img src="${fotoUrl(foto)}">` : `<div class="ph">${ico('img')}&nbsp;Sin fotos</div>`}
      <div style="margin-top:8px;text-align:center"><span class="ref ok" style="font-size:15px;padding:5px 20px">${esc(i.ref)}</span></div></div>
    <div style="flex:1;min-width:0"><h2>${esc(titulo)}</h2><div class="sub">Última modificación ${hace(i.modificado)}</div>
      <div class="facts" style="margin-top:10px"><span><b>${i.habitaciones ?? '-'}</b> hab.</span><span><b>${i.banos ?? '-'}</b> baños</span><span><b>${num(i.m2_construidos) || '-'}</b> m² construidos</span>
        ${prop ? `<span>${ico('user')} <a href="#/cliente/${prop.id}">${esc(prop.nombre)}</a> ${prop.telefono ? `· <a href="tel:${telLimpio(prop.telefono)}">${esc(prop.telefono)}</a>` : ''}</span>` : ''}</div>
      <div class="prices">${i.en_venta ? `<div class="price"><b>En venta ${eur(i.precio_venta)}</b></div>` : ''}${i.en_alquiler ? `<div class="price alq"><b>Alquiler ${eur(i.precio_alquiler)}/mes</b></div>` : ''}${i.en_traspaso ? `<div class="price tra"><b>Traspaso ${eur(i.precio_traspaso)}</b></div>` : ''}
        <div style="display:flex;flex-direction:column;gap:6px;justify-content:center">${estadoBadge(i.estado)}${i.publicar_web ? '<span class="badge ok">Publicado en web</span>' : '<span class="badge grey">No publicado</span>'}</div></div>
    </div></div>`}
  <div class="tabs" id="tabs">${INM_TABS.filter(([k]) => !nuevo || !['fotos', 'comentarios'].includes(k))
    .map(([k, l]) => `<button data-t="${k}">${l}${k === 'fotos' ? ` <span class="n" id="n-fotos">${i.fotos.length}</span>` : ''}${k === 'comentarios' ? ` <span class="n" id="n-com">${ncom}</span>` : ''}</button>`).join('')}</div>

  <div class="tabpanel" id="tp-principal">
    <div class="sec">Disponibilidad y operación</div>
    <div class="form">
      ${f.txt('ref', 'Referencia', '')}
      ${f.sel('estado', 'Estado', ESTADOS)}
      ${f.sel('tipo', 'Tipo', TIPOS)}
      <label class="f" id="plaza-box" hidden>Número de plaza<input name="num_plaza" autocomplete="off"></label>
      <div class="c4 inline"><small class="muted">Si no está en venta, no aparece en la web ni en las búsquedas de demandas.</small></div>
      <div class="opbox" data-op="en_venta"><label class="chk" style="margin-bottom:8px"><input type="checkbox" name="en_venta"> <b>Venta</b></label><label class="f euro">Precio venta<input name="precio_venta" data-num></label></div>
      ${f.eur('gastos_comunidad', 'Gastos de comunidad / mes')}
      ${f.eur('ibi', 'I.B.I. / año')}
      <div class="f c2 fgroup"><span>Basuras</span><div class="joined"><label class="euro"><input name="basuras" data-num inputmode="decimal" aria-label="Basuras"></label><input name="basuras_obs" placeholder="Observaciones" aria-label="Observaciones basuras"></div></div>
      ${f.area('cargas', 'Cargas')}
      ${f.area('gastos', 'Gastos')}
    </div>
    <div class="sec">Datos internos</div>
    <div class="form">
      ${f.txt('alias', 'Alias interno (no se publica)', 'c2')}
      <div class="f c2">Propietario
        <input type="hidden" name="propietario_id" data-num value="${i.propietario_id ?? ''}">
        <div id="prop-box"></div>
        <div id="prop-sel" hidden></div>
        <button type="button" class="btn sm" id="prop-cambiar">${prop ? 'Cambiar' : 'Elegir propietario'}</button>
      </div>
      <div class="f">Calificación<div data-stars-field="calificacion" data-value="${i.calificacion}" style="padding-top:5px"></div></div>
      ${f.area('notas_internas', 'Notas internas (no se publican)')}
    </div>
    <div class="sec">Agentes actuales del inmueble</div>
    <div class="form"><label class="f c2">Agente<select name="agente" id="agente-sel"></select></label></div>
  </div>
  <div class="tabpanel" id="tp-web" hidden>
    <div class="sec">Publicación</div>
    <div class="form">
      <div class="c4 inline">${f.chk('publicar_web', 'Publicar en la web')} <span class="muted" id="web-cupo"></span> ${f.chk('exclusiva', 'Exclusiva (estrella)')}</div>
      <div class="f c2 fgroup"><span>Etiqueta promocional</span><div class="joined"><select name="etiqueta" id="etiq-sel" class="jsel"></select><button type="button" class="btn jbtn" id="etiq-gest" data-tip="Gestionar etiquetas" aria-label="Gestionar etiquetas">${ico('gear')}</button></div></div>
      ${f.txt('titulo', 'Título del anuncio (web)', 'c4')}
      ${f.area('descripcion', 'Descripción que verá el cliente en la web', 'c4')}
    </div>
  </div>
  <div class="tabpanel" id="tp-datos" hidden>
    <div class="sec">Características</div>
    <div class="form">
      ${f.num('m2_construidos', 'm² construidos')}
      ${f.num('m2_utiles', 'm² útiles')}
      <div class="f c2 fgroup"><span>m² terrazas</span><div class="joined"><label class="euro msq"><input name="m2_terrazas" data-num inputmode="decimal" aria-label="m² terrazas"></label><input name="m2_terrazas_obs" placeholder="Observaciones" aria-label="Observaciones terrazas"></div></div>
      ${f.num('habitaciones', 'Habitaciones')}
      <div class="f c2 fgroup"><span>Baños</span><div class="joined"><input name="banos" data-num inputmode="numeric" aria-label="Baños" class="jl"><input name="banos_obs" placeholder="Observaciones" aria-label="Observaciones baños"></div></div>
      <div class="f c2 fgroup"><span>Nº aseos</span><div class="joined"><input name="aseos" data-num inputmode="numeric" aria-label="Nº aseos" class="jl"><input name="aseos_obs" placeholder="Observaciones" aria-label="Observaciones nº aseos"></div></div>
      ${f.num('anio', 'Año construcción')}
      ${f.txt('orientacion', 'Orientación')}
      ${f.sel('cert_energetica', 'Certificado energético', CERTS)}
      <div class="c4 inline">${['ascensor|Ascensor', 'garaje|Garaje', 'terraza|Terraza', 'balcon|Balcón', 'piscina|Piscina', 'calefaccion|Calefacción', 'trastero|Trastero', 'planos|Tiene planos'].map(s => { const [k, l] = s.split('|'); return f.chk(k, l); }).join('')}</div>
    </div>
    <div class="sec">Estancias y equipamiento</div>
    <div class="form">
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="interior"> <b>Interior</b></label><input name="interior_obs" placeholder="Observaciones" aria-label="Observaciones interior"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="exterior"> <b>Exterior</b></label><input name="exterior_obs" placeholder="Observaciones" aria-label="Observaciones exterior"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="comedor"> <b>Comedor</b></label><input name="comedor_obs" placeholder="Observaciones" aria-label="Observaciones comedor"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="cocina"> <b>Cocina</b></label><input name="cocina_obs" placeholder="Observaciones" aria-label="Observaciones cocina"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="cocina_amueblada"> <b>Cocina amueblada</b></label><input name="cocina_amueblada_obs" placeholder="Observaciones" aria-label="Observaciones cocina amueblada"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="aire"> <b>Aire acondicionado</b></label><input name="aire_obs" placeholder="Observaciones" aria-label="Observaciones aire acondicionado"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="amueblado"> <b>Amueblado</b></label><input name="amueblado_obs" placeholder="Observaciones" aria-label="Observaciones amueblado"></div>
    </div>
    <div class="sec">Suministros</div>
    <div class="form">
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="luz"> <b>Luz</b></label><input name="luz_obs" placeholder="Observaciones" aria-label="Observaciones luz"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="gas"> <b>Gas</b></label><input name="gas_obs" placeholder="Observaciones" aria-label="Observaciones gas"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="agua"> <b>Agua</b></label><input name="agua_obs" placeholder="Observaciones" aria-label="Observaciones agua"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="telefono"> <b>Teléfono</b></label><input name="telefono_obs" placeholder="Observaciones" aria-label="Observaciones teléfono"></div>
      <div class="f c2 chkobs"><label class="chk"><input type="checkbox" name="internet"> <b>Internet</b></label><input name="internet_obs" placeholder="Observaciones" aria-label="Observaciones internet"></div>
    </div>
  </div>
  <div class="tabpanel" id="tp-localizacion" hidden>
    <div class="sec">Localización</div>
    <div class="form">
      ${f.txt('provincia', 'Provincia')}
      <label class="f">Población<input name="poblacion" list="dl-pob"></label>
      ${f.txt('zona', 'Zona / barrio')}
      ${f.txt('direccion', 'Dirección (no se publica en la web)', 'c2')}
      ${f.txt('numero', 'Número')}
      ${f.txt('letra', 'Letra')}
      ${f.txt('cp', 'Código postal')}
      ${f.txt('planta', 'Planta')}
      ${f.txt('bloque', 'Bloque')}
      ${f.txt('escalera', 'Escalera')}
      ${f.txt('parcela', 'Parcela')}
      ${f.txt('ref_catastral', 'Referencia catastral', 'c2')}
      <label class="f"><span>Mapa web <span class="muted" style="font-weight:400;cursor:help" title="Qué se enseña en la web pública: nada, la zona aproximada o la ubicación exacta. De momento la web no muestra mapa; queda guardado para cuando lo tenga.">ⓘ</span></span><select name="mapa_web"><option value="ocultar">Ocultar mapa</option><option value="zona">Zona aproximada</option><option value="exacta">Ubicación exacta</option></select></label>
      <div class="f" style="justify-content:flex-end"><a class="btn" id="maps" target="_blank">${ico('globe')} Ver en Google Maps</a></div>
    </div>
  </div>
  <div class="tabpanel" id="tp-fotos" hidden>
    ${nuevo ? '<div class="empty">Guarda el inmueble primero para poder subir fotos.</div>' : `
    <div class="drop" id="drop">${ico('upload')}<div style="margin-top:6px"><b>Arrastra aquí las fotos</b> o haz clic para elegirlas</div><div class="muted" style="font-size:12px;margin-top:4px">La primera foto es la principal en la web. Usa las flechas para ordenarlas.</div>
      <input type="file" id="file" accept="image/*" multiple hidden></div>
    <div class="progress" id="prog"><div></div></div>
    <div class="photos" id="photos"></div>`}
  </div>
  <div class="tabpanel" id="tp-comentarios" hidden>${nuevo ? '' : ''}</div>
  <datalist id="dl-pob-x"></datalist>
  <div class="savebar" id="savebar"><span class="dirty-dot"></span><span class="muted" id="savemsg">${nuevo ? 'Rellena los datos y guarda' : 'Sin cambios'}</span><span class="sp"></span><button class="btn pri" id="save2">${ico('save')} Guardar</button></div>`;

  const formEl = app;
  const etiqOpts = () => { const sel = $('#etiq-sel'), v = sel.value || i.etiqueta || '';
    const lista = etiquetas.some(e => e.texto === v) || !v ? etiquetas : [...etiquetas, {texto: v, color: i.etiqueta_color}];
    sel.innerHTML = '<option value="">Ninguna</option>' + lista.map(e => `<option>${esc(e.texto)}</option>`).join(''); sel.value = v; };
  await cargarEtiquetas(); etiqOpts();
  { const ags = await cargarAgentes(); if (nuevo && !i.agente) i.agente = agente(); if (i.agente && !ags.includes(i.agente)) ags.push(i.agente);
    $('#agente-sel').innerHTML = '<option value="">Sin asignar</option>' + ags.map(a => `<option>${esc(a)}</option>`).join(''); }
  $('#etiq-gest').onclick = () => gestionarEtiquetas(etiqOpts);
  rellenar(app, i);
  let dirty = false, propId = i.propietario_id ?? null;
  const marcar = () => { dirty = true; $('#savebar').classList.add('dirty'); $('#savemsg').textContent = 'Cambios sin guardar'; };
  app.addEventListener('input', e => { if (!e.target.closest('#gsearch')) marcar(); });
  app.addEventListener('change', e => { marcar(); opbox(); });
  activarEstrellas($('#tp-principal'), marcar);
  saliendo = () => dirty;
  const opbox = () => $$('[data-op]', app).forEach(b => b.classList.toggle('on', $(`[name=${b.dataset.op}]`, app).checked));
  opbox();
  // el número de plaza solo se pide cuando el tipo es plaza de garaje
  const plaza = () => { $('#plaza-box').hidden = $('[name=tipo]', app).value !== 'Plaza de garaje'; };
  plaza(); $('[name=tipo]', app).addEventListener('change', plaza);
  const maps = () => { const d = recoger(app); $('#maps').href = 'https://www.google.com/maps/search/' + encodeURIComponent([[d.direccion, d.numero].filter(Boolean).join(' '), d.cp, d.poblacion, d.provincia].filter(Boolean).join(', ')); };
  maps(); app.addEventListener('input', maps);

  // propietario: tabla con nombre, email (editable, se guarda en la ficha del cliente), teléfonos y contactos
  let propCli = prop;
  const pintarProp = () => {
    const c = propCli;
    $('#prop-box').innerHTML = !c ? '<div class="muted">Sin propietario</div>' : `<table class="tbl prop-tbl"><thead><tr><th>Nombre</th><th>Email</th><th>Teléfonos</th><th>Contactos</th><th></th></tr></thead><tbody><tr>
      <td><a href="#/cliente/${c.id}">${esc(c.nombre)}</a></td>
      <td><input type="email" id="prop-email" value="${esc(c.email || '')}" placeholder="Email del propietario" autocomplete="off"></td>
      <td>${[c.telefono, c.telefono2].filter(Boolean).map(t => `<div><a href="tel:${telLimpio(t)}">${ico('phone')} ${esc(t)}</a></div>`).join('')}</td>
      <td>${esc(c.contactos || c.contacto || '')}</td>
      <td style="text-align:right"><button type="button" class="btn sm ghost danger" id="prop-quitar" title="Quitar propietario" aria-label="Quitar propietario">${ico('trash')}</button></td></tr></tbody></table>`;
    pintarIconos($('#prop-box'));
    $('#prop-cambiar').textContent = c ? 'Cambiar' : 'Elegir propietario';
    if ($('#prop-quitar')) $('#prop-quitar').onclick = () => { propId = null; propCli = null; $('[name=propietario_id]', app).value = ''; pintarProp(); marcar(); };
  };
  pintarProp();
  $('#prop-cambiar').onclick = () => {
    const box = $('#prop-sel'); box.hidden = false;
    selectorCliente(box, 'propietario', c => { propId = c.id; propCli = c; $('[name=propietario_id]', app).value = c.id; pintarProp(); box.hidden = true; marcar(); });
  };

  async function guardar() {
    const d = recoger(app);
    if (!d.ref || !String(d.ref).trim()) return toast('Pon la referencia del inmueble', 1);
    d.ref = String(d.ref).trim();
    d.propietario_id = propId;
    d.etiqueta_color = d.etiqueta ? colorOk((etiquetas.find(e => e.texto === d.etiqueta) || {}).color || i.etiqueta_color) : null;
    d.modificado = ahora(); d.modificado_por = agente();
    try {
      const llenos = await sinHuecoWeb({...d, id});
      if (llenos) return avisoCupoWeb(llenos);
      let id_ = id;
      if (nuevo) { id_ = await nextId('inmuebles'); d.id = id_; d.alta = ahora(); d.fotos = []; d.creado_por = agente(); }
      const datos = {...d, id: id_, fotos: nuevo ? [] : i.fotos};
      await setDoc(docRef('inmuebles', id_), datos, {merge: true});
      const em = $('#prop-email')?.value.trim();
      if (propCli && em !== undefined && em !== (propCli.email || '')) { await setDoc(docRef('clientes', propCli.id), {email: em, modificado: ahora()}, {merge: true}); propCli.email = em; cacheCli.delete(propCli.id); }
      await sincronizarWeb(datos);
      dirty = false; saliendo = null;
      if (nuevo) { toast('Inmueble creado. Ya puedes subir fotos.'); location.hash = `#/inmueble/${id_}/fotos`; }
      else { toast('Guardado ✓'); vInmueble(id_, tabActual).then(() => pintarIconos(app)); }
    } catch (e) { toast(e.message, 1); }
  }
  $('#save').onclick = guardar; $('#save2').onclick = guardar;
  leer('web_inmuebles').then(p => { const c = $('#web-cupo'); if (c) c.textContent = `(${p.length} de ${MAX_WEB} publicados)`; }).catch(() => {});
  if (!nuevo) $('#del').onclick = async () => {
    if (!(await confirmar(`Eliminar el inmueble ${i.ref} con sus fotos y comentarios. No se puede deshacer.`))) return;
    await deleteDoc(docRef('inmuebles', id)); await deleteDoc(docRef('web_inmuebles', id));
    await borrarComentarios('inmueble', id);
    await Promise.all(i.fotos.map(n => deleteObject(sref(storage, 'fotos/' + n)).catch(() => {})));
    dirty = false; saliendo = null; toast('Inmueble eliminado'); location.hash = '#/inmuebles';
  };

  // pestañas
  let tabActual = 'principal';
  const abrir = t => {
    tabActual = t;
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $$('.tabpanel').forEach(p => p.hidden = p.id !== 'tp-' + t);
    $('#savebar').style.display = ['principal', 'web', 'datos', 'localizacion'].includes(t) ? '' : 'none';
    if (t === 'comentarios' && !nuevo) bloqueComentarios($('#tp-comentarios'), 'inmueble', id, n => $('#n-com').textContent = n);
  };
  $$('#tabs button').forEach(b => b.onclick = () => abrir(b.dataset.t));
  abrir(tabIni && $(`#tabs [data-t=${tabIni}]`) ? tabIni : 'principal');
  if (!nuevo) fotosUI(i);
}

/* Mensajes claros para los fallos de Firebase Storage */
const errorStorage = e => ({
  'storage/unauthorized': 'sin permiso para subir. Revisa las reglas de Storage o que tu correo esté verificado',
  'storage/unauthenticated': 'la sesión ha caducado. Vuelve a entrar',
  'storage/quota-exceeded': 'se ha superado la cuota de Storage',
  'storage/retry-limit-exceeded': 'la conexión ha fallado. Inténtalo otra vez',
  'storage/unknown': 'Storage no responde. ¿Está activado en la consola de Firebase?',
}[e && e.code] || (e && e.message) || 'error desconocido');

/* Fotos: se suben a Storage con su nombre original (sin reducir) y se guarda el orden en el inmueble */
function fotosUI(i) {
  const grid = $('#photos'), drop = $('#drop'), file = $('#file'), prog = $('#prog');
  const persistir = async () => {
    await setDoc(docRef('inmuebles', i.id), {fotos: i.fotos, modificado: ahora(), modificado_por: agente()}, {merge: true});
    if (!(await sinHuecoWeb(i))) await sincronizarWeb({...i, modificado: ahora()});
    $('#n-fotos').textContent = i.fotos.length; pintar();
    const heroImg = $('.hero-img img'), fp = fotoPrincipal(i);
    if (heroImg && fp) heroImg.src = fotoUrl(fp);
  };
  const pintar = () => {
    grid.innerHTML = i.fotos.length ? i.fotos.map((n, k) => `<div class="ph-item" data-k="${k}">
      ${k === 0 ? '<span class="lbl">Principal</span>' : ''}<img src="${fotoUrl(n)}" loading="lazy">
      <div class="acts"><span><button data-mv="-1" title="Izquierda">◀</button><button data-mv="1" title="Derecha">▶</button></span>
      ${k ? '<button data-main>★ Principal</button>' : ''}<button class="del" data-del title="Eliminar">${ico('trash')}</button></div></div>`).join('') : '<div class="empty" style="grid-column:1/-1">Todavía no hay fotos</div>';
    pintarIconos(grid);
  };
  grid.addEventListener('click', async e => {
    const it = e.target.closest('.ph-item'); if (!it) return;
    const k = +it.dataset.k, n = i.fotos[k];
    if (e.target.closest('[data-del]')) {
      if (!(await confirmar('Eliminar esta foto'))) return;
      i.fotos.splice(k, 1); await deleteObject(sref(storage, 'fotos/' + n)).catch(() => {}); await persistir(); toast('Foto eliminada');
    } else if (e.target.closest('[data-main]')) { i.fotos.splice(k, 1); i.fotos.unshift(n); await persistir(); }
    else if (e.target.closest('[data-mv]')) {
      const j = k + Number(e.target.closest('[data-mv]').dataset.mv); if (j < 0 || j >= i.fotos.length) return;
      [i.fotos[k], i.fotos[j]] = [i.fotos[j], i.fotos[k]]; await persistir();
    }
  });
  const subir = async files => {
    files = [...files].filter(f => f.type.startsWith('image/')); if (!files.length) return;
    prog.style.display = 'block'; let n = 0;
    for (const f of files) {
      try {
        const limpio = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const nombre = `${i.ref}_${Date.now().toString(36)}_${limpio}`;
        await uploadBytes(sref(storage, 'fotos/' + nombre), f, {contentType: f.type});
        i.fotos.push(nombre);
      } catch (e) { toast(`${f.name}: ${errorStorage(e)}`, 1); }
      n++; prog.firstElementChild.style.width = (n / files.length * 100) + '%';
    }
    await persistir();
    setTimeout(() => { prog.style.display = 'none'; prog.firstElementChild.style.width = 0; }, 600);
    toast(`${n} foto${n > 1 ? 's' : ''} subida${n > 1 ? 's' : ''} ✓`);
  };
  drop.onclick = () => file.click();
  file.onchange = () => { subir(file.files); file.value = ''; };
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', e => { e.preventDefault(); subir(e.dataTransfer.files); });
  pintar();
}

/* ======================================================================
   CLIENTES (incluye propietarios: se filtran con la casilla "Tipo")
   ====================================================================== */
const fechaS = campo => x => parseFecha(x[campo])?.getTime();
const nContactos = new Map(); // id cliente -> nº de comentarios/contactos
const COLS_CLI = [
  {k: 'cod', l: 'Cód.', def: 1, s: c => c.codigo_mobilia || c.id, td: c => esc(c.codigo_mobilia || c.id)},
  {k: 'modif', l: 'Modif.', def: 1, s: fechaS('modificado'), td: c => hace(c.modificado)},
  {k: 'nombre', l: 'Nombre', def: 1, s: c => c.nombre, td: c => `<b>${esc(c.nombre)}</b>`},
  {k: 'dni', l: 'DNI', def: 1, td: c => esc(c.dni || '')},
  {k: 'telefonos', l: 'Teléfonos', def: 1, td: c => [c.telefono, c.telefono2].filter(Boolean).map(esc).join('<br>')},
  {k: 'email', l: 'E-mail', def: 1, td: c => esc(c.email || '')},
  {k: 'direccion', l: 'Dirección', def: 1, td: c => esc(c.direccion || '')},
  {k: 'provincia', l: 'Provincia', def: 1, td: c => esc(c.provincia || '')},
  {k: 'poblacion', l: 'Población', def: 1, td: c => esc(c.poblacion || '')},
  {k: 'cp', l: 'Código Postal', def: 1, td: c => esc(c.cp || '')},
  {k: 'contactos', l: 'Contactos', def: 1, num: 1, s: c => nContactos.get(Number(c.id)) || null, td: c => nContactos.get(Number(c.id)) || ''},
  {k: 'ultimo', l: 'Último contacto', s: fechaS('ultimo_contacto'), td: c => { const d = diasDesde(c.ultimo_contacto);
    return d === null ? '<span class="muted">Sin contactos</span>' : d > 7 ? `<span class="warn-txt">⚠ hace ${d} días</span>` : `<span class="muted">hace ${d} días</span>`; }},
  {k: 'calificacion', l: 'Calificación', def: 1, s: c => c.calificacion || 0, td: c => estrellas(c.calificacion || 0)},
  {k: 'idioma', l: 'Idioma', def: 1, td: c => esc(c.idioma || '')},
  {k: 'grupo', l: 'Grupos', def: 1, s: c => c.grupo, td: c => c.grupo ? `<span class="${grupoCls(c.grupo)}">${esc(c.grupo)}</span>` : ''},
  {k: 'tipo', l: 'Tipo', td: c => [c.es_propietario == 1 ? 'Propietario' : '', c.es_demandante == 1 ? 'Demandante' : ''].filter(Boolean).join(' · ')},
  {k: 'origen', l: 'Campaña', def: 1, td: c => esc(c.origen || '')},
  {k: 'alta', l: 'Alta', def: 1, s: fechaS('alta'), td: c => fechaTxt(c.alta, false)},
  {k: 'agente', l: 'Agente creación', def: 1, td: c => esc(c.agente_alta || '')},
  {k: 'proximo', l: 'Próximo seguimiento', def: 1, s: fechaS('proximo_seguimiento'), td: c => fechaTxt(c.proximo_seguimiento, false)},
];
const colsCliCfg = columnasConfig(COLS_CLI, 'columnas_clientes_v2_', 'eunna-cols-cli-v2-');
// Cuenta los comentarios (contactos) de los clientes que se ven, de 30 en 30.
async function contarContactos(lista) {
  const ids = [...new Set(lista.map(c => Number(c.id)).filter(id => id && !nContactos.has(id)))];
  for (let i = 0; i < ids.length; i += 30) {
    const trozo = ids.slice(i, i + 30);
    try {
      const coms = await leer('comentarios', where('entidad', '==', 'cliente'), where('entidad_id', 'in', trozo));
      trozo.forEach(id => nContactos.set(id, 0));
      coms.forEach(x => nContactos.set(Number(x.entidad_id), (nContactos.get(Number(x.entidad_id)) || 0) + 1));
    } catch (e) { console.warn('contactos', e); }
  }
}

/* ======================================================================
   CLIENTES (incluye propietarios: se filtran con la casilla "Tipo")
   ====================================================================== */
const filtrosCli = {q: '', tipo: '', orden: {k: 'nombre', dir: 1}};
async function vClientes() {
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('users')} Clientes</h1><span class="sub" id="cli-count"></span><span class="sp"></span>
    <a class="btn pri" href="#/cliente/nuevo">${ico('plus')} Nuevo</a></div>
  ${tabsClientes('lista')}
  <div class="card" style="border-top-left-radius:0"><div class="toolbar">
    <input id="f-q" placeholder="Nombre o teléfono (escribe al menos 2 letras)…" style="width:320px" value="${esc(filtrosCli.q)}">
    <select id="f-tipo"><option value="">Todos</option><option value="prop">Propietarios</option><option value="dem">Demandantes</option></select>
    <span class="sp"></span><span class="muted">Muestra los 100 primeros (busca para ver otros)</span>
    ${botoneraCols()}</div><div id="cli-list"></div></div>`;
  $('#f-tipo').value = filtrosCli.tipo;
  nContactos.clear();
  const est = {visibles: [...await colsCliCfg.cargar()]};
  let actual = [];
  const pintar = () => {
    const f = filtrosCli.tipo;
    const filtrada = actual.filter(c => !f || (f === 'prop' ? c.es_propietario == 1 : c.es_demandante == 1));
    const cols = COLS_CLI.filter(c => est.visibles.includes(c.k));
    $('#cli-count').textContent = `${filtrada.length} cliente${filtrada.length === 1 ? '' : 's'}`;
    $('#cli-list').innerHTML = !filtrada.length ? '<div class="empty">No hay clientes</div>' : `<div style="overflow-x:auto"><table class="tbl"><thead><tr>${cols.map(c => thOrden(c, filtrosCli.orden)).join('')}</tr></thead><tbody>
      ${ordenarLista(filtrada, COLS_CLI, filtrosCli.orden).map(c => `<tr data-go="#/cliente/${c.id}">${cols.map(k => `<td${k.num ? ' class="num"' : ''}>${k.td(c)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
    enlazarFilas($('#cli-list'));
    enlazarOrden($('#cli-list'), filtrosCli.orden, pintar);
  };
  const mostrar = async lista => {
    actual = lista;
    if (est.visibles.includes('contactos')) await contarContactos(actual);
    pintar();
  };
  let ultimos = [];
  let t;
  $('#f-q').oninput = e => { clearTimeout(t); filtrosCli.q = e.target.value; t = setTimeout(async () => {
    const q = filtrosCli.q.trim();
    if (q.length < 2) return mostrar(ultimos);
    mostrar(await buscarClientes(q));
  }, 300); };
  $('#f-tipo').onchange = e => { filtrosCli.tipo = e.target.value; pintar(); };
  activarColumnas(colsCliCfg, est, async k => {
    if (k === 'contactos' && est.visibles.includes(k)) await contarContactos(actual);
    pintar();
  });
  ultimos = await leer('clientes', orderBy('nombre'), limit(100));
  const q = filtrosCli.q.trim();
  await mostrar(q.length >= 2 ? await buscarClientes(q) : ultimos);
}

/* ======================================================================
   CAMPAÑA (felicitación de cumpleaños por correo, se envía sola a las 8:00)
   ====================================================================== */
const tabsClientes = on => `<div class="tabs" style="margin-top:0">
  <button class="${on === 'lista' ? 'on' : ''}" onclick="location.hash='#/clientes'">${ico('users')} Clientes</button>
  <button class="${on === 'campana' ? 'on' : ''}" onclick="location.hash='#/clientes/campana'">${ico('mail')} Campaña</button></div>`;
const IMG_CUMPLE_DEF = new URL('../img/campana/cumpleanos.jpg', location.href).href;
const LOGO_CORREO = new URL('../img/campana/logo.png', location.href).href;
// Próximo cumpleaños (fecha "AAAA-MM-DD") a partir de hoy, en días.
function diasHastaCumple(fechaNac, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fechaNac || '')) return null;
  const h = new Date(hoy + 'T12:00:00');
  for (let i = 0; i < 367; i++) {
    const d = new Date(h.getTime() + i * 864e5), p = n => String(n).padStart(2, '0');
    if (cumpleHoy(fechaNac, `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)) return i;
  }
  return null;
}
async function vCampana() {
  const cfg = (await getDoc(docRef('config', 'campana_cumple'))).data() || {};
  if (cfg.activa === undefined) cfg.activa = 1;
  // Correo de e-unna.com en Google Workspace; de momento se envía desde la cuenta de César.
  cfg.smtp_host ||= 'smtp.gmail.com'; cfg.smtp_puerto ||= '465'; cfg.smtp_usuario ||= 'cesarsanchez@e-unna.com';
  const pie = (await getDoc(docRef('config', 'general'))).data() || {};
  const hoy = hoyEspana(), anio = hoy.slice(0, 4);
  let clientes = [];
  try { clientes = await leer('clientes', where('fecha_nacimiento', '>', '')); } catch (e) { console.warn(e); }
  const proximos = clientes.map(c => ({...c, dias: diasHastaCumple(c.fecha_nacimiento, hoy)}))
    .filter(c => c.dias !== null && c.dias <= 30).sort((a, b) => a.dias - b.dias);
  let envios = [];
  try { envios = await leer('campana_envios', orderBy('fecha', 'desc'), limit(15)); } catch (e) {}
  const estadoCli = c => c.sin_felicitacion == 1 ? '<span class="badge grey">No quiere</span>'
    : !/@/.test(c.email || '') ? '<span class="badge warn">Sin email</span>'
    : c.cumple_enviado === anio && c.dias === 0 ? '<span class="badge ok">Enviada ✓</span>'
    : c.dias === 0 ? '<span class="badge org">Hoy a las 8:00</span>' : '<span class="badge">Pendiente</span>';
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('users')} Clientes</h1><span class="sub">Campañas por correo</span><span class="sp"></span>
    <button class="btn pri" id="save">${ico('save')} Guardar</button></div>
  ${tabsClientes('campana')}
  <div class="card card-b" id="camp" style="border-top-left-radius:0">
    <div class="sec" style="margin-top:4px">🎂 Cumpleaños</div>
    <p class="muted" style="margin:-4px 0 14px">Cada día a las <b>8:00</b> (hora de España) se envía este correo a los clientes que cumplen años y tienen email. La fecha de nacimiento se pone en la ficha de cada cliente.</p>
    <label class="chk" style="margin-bottom:14px"><input type="checkbox" name="activa"> Envío automático activado</label>
    <div style="display:grid;grid-template-columns:minmax(260px,1fr) minmax(300px,1.2fr);gap:22px;align-items:start">
      <div>
        <div class="form" style="grid-template-columns:1fr">
          <label class="f">Asunto<input name="asunto" placeholder="${esc(ASUNTO_DEF)}"></label>
          <label class="f">Mensaje <span class="muted" style="font-weight:400">({nombre} pone el nombre del cliente)</span><textarea name="texto" rows="3" placeholder="${esc(TEXTO_DEF)}"></textarea></label>
          <div class="f" style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;font-weight:600">Imagen
            <div class="imgpick"><img id="c-img" src="${cfg.imagen ? fotoUrl(cfg.imagen) : IMG_CUMPLE_DEF}" alt="" style="width:220px;height:auto;border-radius:6px">
              <span><button class="btn" id="c-up">${ico('upload')} Cambiar imagen</button> ${cfg.imagen ? `<button class="btn ghost" id="c-def">${ico('reset')} Volver a la de por defecto</button>` : ''}</span></div></div>
        </div>
        <div class="sec">Prueba</div>
        <div class="inline" style="gap:8px;flex-wrap:wrap"><input id="c-para" type="email" placeholder="Correo para la prueba" value="${esc(cfg.prueba_email || auth.currentUser?.email || '')}" style="flex:1;min-width:200px">
          <input id="c-nom" placeholder="Nombre" value="${esc(cfg.prueba_nombre || NOMBRES[auth.currentUser?.email] || '')}" style="flex:1;min-width:160px">
          <button class="btn pri" id="c-prueba">${ico('mail')} Prueba</button></div>
        <p class="muted" style="font-size:12px">Guarda los cambios y envía ahora el correo a esa dirección. Si el correo es de un cliente, se pone su nombre; si no, el que escribas.</p>
        <div class="sec">Envío (servidor de correo)</div>
        <div class="form" style="grid-template-columns:1fr 110px">
          <label class="f">Servidor SMTP<input name="smtp_host" placeholder="p. ej. smtp.gmail.com"></label>
          <label class="f">Puerto<input name="smtp_puerto" placeholder="465"></label>
          <label class="f">Usuario (cuenta de correo)<input name="smtp_usuario" placeholder="info@e-unna.com"></label><span></span>
          <label class="f">Nombre del remitente<input name="remitente_nombre" placeholder="E-UNNA"></label><span></span>
        </div>
        <p class="muted" style="font-size:12px">La contraseña no se guarda aquí: va guardada aparte en Firebase, por seguridad.</p>
      </div>
      <div><div class="muted" style="font-size:12px;margin-bottom:6px">Vista previa · <span id="c-asunto"></span></div>
        <iframe id="c-prev" style="width:100%;height:760px;border:1px solid var(--line);border-radius:8px;background:#fff"></iframe></div>
    </div>
    <div class="sec">Próximos cumpleaños (30 días)</div>
    ${proximos.length ? `<table class="tbl"><thead><tr><th>Cliente</th><th>Fecha</th><th>Email</th><th>Estado</th></tr></thead><tbody>
      ${proximos.map(c => `<tr data-go="#/cliente/${c.id}"><td>${esc(c.nombre)}</td><td>${c.dias === 0 ? '<b>Hoy</b>' : c.dias === 1 ? 'Mañana' : `en ${c.dias} días`} · ${fechaTxt(c.fecha_nacimiento, false).slice(0, -5)}</td><td>${esc(c.email || '')}</td><td>${estadoCli(c)}</td></tr>`).join('')}
      </tbody></table>` : `<div class="empty">Ningún cliente cumple años en los próximos 30 días${clientes.length ? '' : ' (aún no hay clientes con fecha de nacimiento)'}</div>`}
    <div class="sec">Últimos envíos</div>
    ${envios.length ? `<table class="tbl"><thead><tr><th>Fecha</th><th>Para</th><th>Tipo</th><th>Estado</th></tr></thead><tbody>
      ${envios.map(e => `<tr><td>${fechaTxt(e.fecha)}</td><td>${esc(e.nombre || '')} &lt;${esc(e.email || '')}&gt;</td><td>${esc(e.tipo || '')}</td><td>${e.estado === 'Enviado' ? '<span class="badge ok">Enviado</span>' : `<span class="badge bad" title="${esc(e.error || '')}">Error</span>`}</td></tr>`).join('')}
      </tbody></table>` : '<div class="empty">Todavía no se ha enviado ninguno</div>'}
    <input type="file" id="c-file" accept="image/*" hidden>
  </div>`;
  const box = $('#camp');
  rellenar(box, cfg);
  enlazarFilas(box);
  let dirty = false;
  const prev = () => {
    const d = recoger(box), nombre = $('#c-nom').value.trim() || 'ENCARNACION TORRES MARTÍ';
    $('#c-asunto').textContent = 'Asunto: ' + asuntoCumple(d.asunto, nombre);
    $('#c-prev').srcdoc = htmlCumple({nombre, texto: d.texto, logoSrc: LOGO_CORREO, imagenSrc: cfg.imagen ? fotoUrl(cfg.imagen) : IMG_CUMPLE_DEF, telefono: pie.telefono, email: pie.email});
  };
  prev();
  box.addEventListener('input', e => { if (e.target.name) { dirty = true; prev(); } });
  $('#c-nom').addEventListener('input', prev);
  // Si el correo de la prueba es de un cliente, se usa su nombre.
  $('#c-para').addEventListener('change', async () => {
    const para = $('#c-para').value.trim();
    if (!para) return;
    try {
      const [cli] = await leer('clientes', where('email', '==', para), limit(1));
      if (cli && cli.nombre) { $('#c-nom').value = cli.nombre; prev(); }
    } catch (e) {}
  });
  if (!cfg.prueba_nombre) $('#c-para').dispatchEvent(new Event('change'));
  box.addEventListener('change', e => { if (e.target.name) dirty = true; });
  saliendo = () => dirty;
  const guardar = async () => {
    const d = recoger(box);
    await setDoc(docRef('config', 'campana_cumple'), {...d, imagen: cfg.imagen || '', prueba_email: $('#c-para').value.trim(), prueba_nombre: $('#c-nom').value.trim(), modificado: ahora()}, {merge: true});
    dirty = false;
  };
  $('#save').onclick = async () => { try { await guardar(); toast('Campaña guardada ✓'); } catch (e) { toast(e.message, 1); } };
  const file = $('#c-file');
  $('#c-up').onclick = () => file.click();
  if ($('#c-def')) $('#c-def').onclick = async () => { cfg.imagen = ''; await guardar(); toast('Imagen por defecto'); vCampana().then(() => pintarIconos(app)); };
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    const nombre = 'campana_' + Date.now().toString(36) + '_' + f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    try { await uploadBytes(sref(storage, 'fotos/' + nombre), f, {contentType: f.type}); }
    catch (e) { return toast(`No se pudo subir la imagen: ${errorStorage(e)}`, 1); }
    cfg.imagen = nombre; await guardar(); toast('Imagen cambiada ✓');
    vCampana().then(() => pintarIconos(app));
  };
  $('#c-prueba').onclick = async e => {
    const para = $('#c-para').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(para)) return toast('Escribe un correo válido para la prueba', 1);
    const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = ' Enviando…';
    try {
      await guardar();
      const nombre = $('#c-nom').value.trim();
      await httpsCallable(getFunctions(undefined, 'us-central1'), 'pruebaCumple')(nombre ? {para, nombre} : {para});
      toast('Prueba enviada a ' + para + ' ✓');
    } catch (err) {
      const m = err.code === 'functions/not-found' || err.message === 'internal' ? 'el envío aún no está activado en Firebase' : err.message;
      toast('No se pudo enviar: ' + m, 1);
    } finally { b.disabled = false; b.lastChild.textContent = ' Prueba'; }
  };
}

async function vCliente(id, tabIni) {
  const nuevo = !id;
  const c = nuevo ? {grupo: 'Comprador', es_demandante: 1, calificacion: 1} : await leerUno('clientes', id);
  if (!c) throw new Error('No existe el cliente ' + id);
  const ncom = nuevo ? 0 : (await leer('comentarios', where('entidad', '==', 'cliente'), where('entidad_id', '==', id))).length;
  const demandas = nuevo ? [] : await leer('demandas', where('cliente_id', '==', id));
  const inmuebles = nuevo ? [] : await leer('inmuebles', where('propietario_id', '==', id));
  const dd = diasDesde(c.ultimo_contacto);
  app.innerHTML = `
  <div class="pagehead"><a class="btn" href="#/clientes">${ico('back')} Volver</a><h1>${ico('users')} ${nuevo ? 'Nuevo cliente' : esc(c.nombre)}</h1>${nuevo ? '' : auditoria(c)}<span class="sp"></span>
    ${nuevo ? '' : `<a class="btn" href="#/inmueble/nuevo">${ico('build')} Captar inmueble</a><button class="btn danger" id="del">${ico('trash')} Eliminar</button>`}
    <button class="btn pri" id="save">${ico('save')} Guardar</button></div>
  ${nuevo ? '' : `<div class="card hero" style="align-items:center">
    <div style="text-align:center;width:110px"><div class="avatar" id="cli-foto" title="Pulsa para ${c.foto ? 'cambiar' : 'poner'} la foto" style="width:72px;height:72px;font-size:24px;margin:0 auto 6px;cursor:pointer;overflow:hidden">${c.foto ? `<img src="${esc(c.foto)}" alt="" style="width:100%;height:100%;object-fit:cover">` : iniciales(c.nombre)}</div><input type="file" id="cli-foto-file" accept="image/*" hidden><span class="badge grey">${esc(c.codigo_mobilia || c.id)}</span></div>
    <div style="flex:1"><div class="facts" style="margin:6px 0 10px">${c.ultimo_contacto ? `<span>Último contacto <b>${fechaTxt(c.ultimo_contacto)}</b></span>` : ''}
      ${dd !== null && dd > 7 ? `<span class="warn-txt">⚠ ${dd} días sin contacto</span>` : ''}</div>
      <span class="${grupoCls(c.grupo)}">${esc((c.grupo || '').toUpperCase())}</span></div>
    <div class="quick">${c.telefono ? `<a class="btn" href="${waLink(c.telefono)}" target="_blank">${ico('wa')} WhatsApp</a><a class="btn" href="tel:${telLimpio(c.telefono)}">${ico('phone')} Llamar</a>` : ''}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">${ico('mail')} Email</a><button class="btn" id="cumple-prueba" title="Envía ahora a este cliente el correo de cumpleaños">🎂 Prueba felicitación</button>` : ''}</div>
  </div>`}
  <div class="tabs" id="tabs">
    <button data-t="general">${ico('info')} Datos</button>
    ${nuevo ? '' : `<button data-t="demandas">${ico('target')} Demandas <span class="n">${demandas.filter(x => x.activa == 1).length}</span></button>
    <button data-t="inmuebles">${ico('build')} Inmuebles <span class="n">${inmuebles.length}</span></button>
    <button data-t="comentarios">${ico('chat')} Comentarios <span class="n" id="n-com">${ncom}</span></button>`}
  </div>
  <div class="tabpanel" id="tp-general">
    <div class="sec">Datos del cliente</div>
    <div class="form">
      <div class="f c2 fgroup"><span>Nombre y apellidos</span><div class="joined"><select name="tratamiento" style="flex:0 0 90px;border-radius:6px 0 0 6px;font-weight:400">${opts(['', 'Don', 'Doña', 'Sr.', 'Sra.', 'Srta.'], c.tratamiento)}</select><input name="nombre" required></div></div>
      <label class="f">DNI / NIE<input name="dni"></label>
      <div class="f">Calificación<div data-stars-field="calificacion" data-value="${c.calificacion || 0}" style="padding-top:5px"></div></div>
      <label class="f">Teléfono móvil<input name="telefono"></label>
      <label class="f">Teléfono 2<input name="telefono2"></label>
      <label class="f c2">Email<input name="email" type="email"></label>
      <label class="f">Grupo<select name="grupo" id="grupo-sel"></select></label>
      <label class="f">Campaña captación<select name="origen" id="camp-sel"></select></label>
      <label class="f">Idioma de comunicación<select name="idioma">${opts(IDIOMAS)}</select></label>
      <label class="f">Próximo seguimiento<input name="proximo_seguimiento" type="date"></label>
      <label class="f">Fecha de nacimiento<input name="fecha_nacimiento" type="date"></label>
      <div class="c2 inline" style="align-self:end;padding-bottom:8px"><b style="font-size:12.5px">Acepta recibir notificaciones:</b>
        <label class="chk" title="Correos automáticos, como la felicitación de cumpleaños"><input type="checkbox" name="notif_automaticas"> Automáticas</label>
        <label class="chk"><input type="checkbox" name="notif_manuales"> Manuales</label></div>
      <div class="c4 inline"><b style="font-size:12.5px">Tipo de cliente:</b>
        <label class="chk"><input type="checkbox" name="es_propietario"> Propietario</label>
        <label class="chk"><input type="checkbox" name="es_demandante"> Demandante</label>
        <label class="chk"><input type="checkbox" name="es_captador"> Captador</label>
        <label class="chk"><input type="checkbox" name="newsletter"> Newsletter</label></div>
    </div>
    <div class="sec">Dirección</div>
    <div class="form">
      <label class="f c2">Dirección<input name="direccion"></label>
      <label class="f">Población<input name="poblacion"></label>
      <label class="f">C. postal<input name="cp"></label>
      <label class="f">Provincia<input name="provincia"></label>
    </div>
    <div class="sec">Observaciones</div>
    <label class="f"><textarea name="notas" rows="4"></textarea></label>
  </div>
  ${nuevo ? '' : `
  <div class="tabpanel" id="tp-demandas" hidden>
    <div class="inline" style="margin-bottom:12px"><a class="btn pri" href="#/demanda/nuevo/${c.id}">${ico('plus')} Nueva demanda</a></div>
    ${demandas.map(x => `<a class="match" href="#/demanda/${x.id}" style="color:inherit;text-decoration:none"><div style="flex:1"><b>Demanda ${x.id} · ${esc(x.operacion || '')}</b> ${estDemBadge(x.estado)} ${x.activa == 1 ? '<span class="badge ok">Activa</span>' : '<span class="badge grey">Inactiva</span>'}
      <div class="muted">${esc([x.tipo, x.poblacion, x.zona].filter(Boolean).join(' · ') || 'Sin criterios')}${x.precio ? ' · aprox. ' + eur(x.precio) : ''}</div></div></a>`).join('') || '<div class="empty">Este cliente no tiene demandas</div>'}
  </div>
  <div class="tabpanel" id="tp-inmuebles" hidden>
    ${inmuebles.map(x => `<div class="task"><div class="t"><a href="#/inmueble/${x.id}"><span class="ref">${esc(x.ref)}</span></a> ${esc(x.alias || x.titulo || '')}<div class="muted">${esc(x.estado || '')}${x.precio_venta ? ' · venta ' + eur(x.precio_venta) : ''}${x.precio_alquiler ? ' · alquiler ' + eur(x.precio_alquiler) : ''}</div></div></div>`).join('') || '<div class="empty">Este cliente no tiene inmuebles como propietario</div>'}
  </div>
  <div class="tabpanel" id="tp-comentarios" hidden></div>`}
  <div class="savebar" id="savebar"><span class="dirty-dot"></span><span class="muted" id="savemsg">Sin cambios</span><span class="sp"></span><button class="btn pri" id="save2">${ico('save')} Guardar</button></div>`;

  const panel = $('#tp-general');
  const selLista = async (sel, k, v) => { const l = await cargarLista(k); v = v || ''; $(sel).innerHTML = opts(v && !l.includes(v) ? ['', ...l] : l, v); };
  await selLista('#grupo-sel', 'grupos', c.grupo);
  await selLista('#camp-sel', 'campanas', c.origen);
  // Notificaciones: por defecto acepta las dos. "Automáticas" desmarcada = no recibe la felicitación (sin_felicitacion).
  c.notif_automaticas = c.sin_felicitacion == 1 ? 0 : (c.notif_automaticas ?? 1);
  c.notif_manuales = c.notif_manuales ?? 1;
  rellenar(panel, c);
  let dirty = false;
  const marcar = () => { dirty = true; $('#savebar').classList.add('dirty'); $('#savemsg').textContent = 'Cambios sin guardar'; };
  activarEstrellas(panel, marcar);
  panel.addEventListener('input', marcar); panel.addEventListener('change', marcar);
  saliendo = () => dirty;
  async function guardar() {
    const d = recoger(panel);
    if (!d.nombre.trim()) return toast('El nombre es obligatorio', 1);
    d.sin_felicitacion = d.notif_automaticas ? 0 : 1;
    try {
      if (nuevo) {
        const r = await nuevoCliente({...d, alta: ahora(), modificado: ahora()});
        dirty = false; saliendo = null; toast('Cliente creado'); location.hash = '#/cliente/' + r.id;
      } else {
        await setDoc(docRef('clientes', id), {...d, modificado: ahora(), modificado_por: agente()}, {merge: true});
        dirty = false; toast('Guardado ✓'); await vCliente(id, tabActual); pintarIconos(app);
      }
    } catch (e) { toast(e.message, 1); }
  }
  $('#save').onclick = guardar; $('#save2').onclick = guardar;
  // Foto del cliente: se reduce a 300 px y se guarda dentro de su ficha (privada, solo CRM).
  if ($('#cli-foto')) {
    const ff = $('#cli-foto-file');
    $('#cli-foto').onclick = () => ff.click();
    ff.onchange = async () => {
      const f = ff.files[0]; ff.value = ''; if (!f) return;
      try {
        const img = await createImageBitmap(f);
        const lado = Math.min(img.width, img.height), T = 300, cv = document.createElement('canvas');
        cv.width = cv.height = T;
        cv.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, T, T);
        const foto = cv.toDataURL('image/jpeg', 0.85);
        await setDoc(docRef('clientes', id), {foto, modificado: ahora(), modificado_por: agente()}, {merge: true});
        $('#cli-foto').innerHTML = `<img src="${foto}" alt="" style="width:100%;height:100%;object-fit:cover">`;
        toast('Foto guardada ✓');
      } catch (e) { toast('No se pudo guardar la foto: ' + e.message, 1); }
    };
  }
  if ($('#cumple-prueba')) $('#cumple-prueba').onclick = async e => {
    const b = e.currentTarget;
    if (!(await confirmar(`Enviar ahora la felicitación de cumpleaños a ${c.nombre} (${c.email})`, 'Enviar'))) return;
    b.disabled = true;
    try {
      await httpsCallable(getFunctions(undefined, 'us-central1'), 'pruebaCumple')({para: c.email.trim(), nombre: (c.nombre || '').trim()});
      toast('Felicitación enviada a ' + c.email + ' ✓');
    } catch (err) {
      toast('No se pudo enviar: ' + (err.code === 'functions/not-found' || err.message === 'internal' ? 'el envío no está activado en Firebase' : err.message), 1);
    } finally { b.disabled = false; }
  };
  if (!nuevo) $('#del').onclick = async () => {
    if (!(await confirmar(`Eliminar a ${c.nombre} y sus comentarios`))) return;
    await deleteDoc(docRef('clientes', id)); await borrarComentarios('cliente', id);
    dirty = false; saliendo = null; toast('Cliente eliminado'); location.hash = '#/clientes';
  };
  let tabActual = 'general';
  const abrir = t => {
    tabActual = t;
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $$('.tabpanel').forEach(p => p.hidden = p.id !== 'tp-' + t);
    $('#savebar').style.display = t === 'general' ? '' : 'none';
    if (t === 'comentarios') bloqueComentarios($('#tp-comentarios'), 'cliente', id, n => $('#n-com').textContent = n);
  };
  $$('#tabs button').forEach(b => b.onclick = () => abrir(b.dataset.t));
  abrir(tabIni && $(`#tabs [data-t=${tabIni}]`) ? tabIni : 'general');
}

/* ======================================================================
   DEMANDAS (ficha de lo que busca cada cliente)
   ====================================================================== */
const activaTxt = a => a ? '<span class="badge ok">Activa</span>' : '<span class="badge grey">Inactiva</span>';
const cacheCli = new Map();
async function clientePorId(id) {
  if (!id) return null;
  if (!cacheCli.has(id)) cacheCli.set(id, await leerUno('clientes', id));
  return cacheCli.get(id);
}
const filtrosDem = {soloActivas: true};
async function vDemandas() {
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('target')} Demandas</h1><span class="sub" id="dem-count"></span><span class="sp"></span>
    <label class="chk"><input type="checkbox" id="f-act" ${filtrosDem.soloActivas ? 'checked' : ''}> Solo activas</label>
    <a class="btn pri" href="#/demanda/nuevo">${ico('plus')} Nueva demanda</a></div>
  <div class="card"><div id="dem-list"></div></div>`;
  const lista = (await leer('demandas')).sort((a, b) => String(b.modificado || '').localeCompare(String(a.modificado || '')));
  await Promise.all([...new Set(lista.map(d => d.cliente_id))].map(clientePorId));
  const pintar = () => {
    const f = lista.filter(d => !filtrosDem.soloActivas || d.activa == 1);
    $('#dem-count').textContent = `${f.length} demanda${f.length === 1 ? '' : 's'}`;
    $('#dem-list').innerHTML = !f.length ? '<div class="empty">No hay demandas</div>' : `<table class="tbl"><thead><tr><th>Activa</th><th>Estado</th><th>Ref.</th><th>Demandante</th><th>Teléfono</th><th>Operación</th><th>Busca</th><th class="num">Precio aprox.</th></tr></thead><tbody>
      ${f.map(d => { const c = cacheCli.get(d.cliente_id);
        return `<tr data-go="#/demanda/${d.id}"><td>${activaTxt(d.activa == 1)}</td><td>${estDemBadge(d.estado)}</td><td><a href="#/demanda/${d.id}">${d.id}</a></td>
        <td>${c ? `<a href="#/cliente/${c.id}">${esc(c.nombre)}</a>` : '<span class="muted">Sin cliente</span>'}</td>
        <td>${c && c.telefono ? esc(c.telefono) : ''}</td><td>${esc(d.operacion || '')}</td>
        <td>${esc([d.tipo, d.poblacion, d.zona].filter(Boolean).join(' · '))}</td><td class="num">${eur(d.precio)}</td></tr>`; }).join('')}</tbody></table>`;
    enlazarFilas($('#dem-list'));
  };
  $('#f-act').onchange = e => { filtrosDem.soloActivas = e.target.checked; pintar(); };
  pintar();
}

/* Inmuebles que encajan con una demanda: disponibles, misma operación, tipo, zona y precio ±30 % */
async function coincidencias(d) {
  const campoOp = d.operacion === 'Alquiler' ? 'en_alquiler' : 'en_venta';
  const precioOp = i => d.operacion === 'Alquiler' ? i.precio_alquiler : i.precio_venta;
  const inms = await leer('inmuebles', where('estado', '==', 'Disponible'), where(campoOp, '==', 1), limit(500));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return inms.filter(i => {
    const p = precioOp(i);
    if (d.tipo && i.tipo !== d.tipo) return false;
    if (d.provincia && i.provincia && norm(i.provincia) !== norm(d.provincia)) return false;
    if (d.poblacion && !norm(i.poblacion).includes(norm(d.poblacion))) return false;
    if (d.zona && !norm(i.zona).includes(norm(d.zona))) return false;
    if (d.subzona && !norm(i.subzona || i.zona).includes(norm(d.subzona))) return false;
    // Distribución: solo descarta si el inmueble tiene el dato y no llega
    const fuera = (val, min, max) => { val = Number(val); return !!val && ((min && val < min) || (max && val > max)); };
    if (fuera(i.m2_construidos, d.m2c_desde, d.m2c_hasta) || fuera(i.m2_utiles, d.m2u_desde, d.m2u_hasta)) return false;
    if (fuera(i.habitaciones, d.hab_desde, d.hab_hasta) || fuera(i.banos, d.banos_desde, null)) return false;
    if (d.ascensor_req === 'Sí' && i.ascensor === 0) return false;
    // Por repercusión se compara el precio por m² construido
    const m2 = Number(i.m2_construidos) || 0, v = d.tipo_cruce === 'repercusion' ? (p && m2 ? p / m2 : null) : p;
    if (d.importes_manual == 1 && (d.precio_min || d.precio_max)) {
      if (v && d.precio_min && v < d.precio_min) return false;
      if (v && d.precio_max && v > d.precio_max) return false;
    } else if (d.precio && v && (v < d.precio * 0.7 || v > d.precio * 1.3)) return false;
    return true;
  }).map(i => ({...i, _precio: precioOp(i)}));
}

// Pestaña Distribución de la demanda (como en Mobilia): rangos, mínimos y casillas.
const dRango = (l, k, ud = '') => `<div class="f">${l}<div style="display:flex;gap:8px"><input name="${k}_desde" data-num placeholder="Desde${ud}"><input name="${k}_hasta" data-num placeholder="Hasta${ud}"></div></div>`;
const dMin = (l, k, ud = '') => `<label class="f">${l}<input name="${k}_desde" data-num placeholder="Desde${ud}"></label>`;
const dChk = (l, k) => `<label class="chk"><input type="checkbox" name="${k}"> ${l}</label>`;
const OTRAS_CARAC = [['Interior', 'interior'], ['Exterior', 'exterior'], ['Cocina', 'cocina'], ['Cocina amueblada', 'cocina_amueblada'], ['Amueblado', 'amueblado'], ['Comedor', 'comedor'], ['Vestuarios', 'vestuarios'], ['Sala de descanso', 'sala_descanso'], ['Divisiones', 'divisiones'], ['Escaparate', 'escaparate'], ['Buhardilla', 'buhardilla'], ['Altillo', 'altillo'], ['Zona comercial', 'zona_comercial']];
const panelDistribucion = () => `
    <div class="sec" style="margin-top:4px">Superficies</div>
    <div class="form" style="grid-template-columns:1fr 1fr">
      ${dRango('Metros construidos', 'm2c', ' m²')}${dRango('Metros parcela', 'm2p', ' m²')}
      ${dRango('Metros útiles', 'm2u', ' m²')}
      <label class="f">Calificación del suelo<select name="calif_suelo"><option value="">Cualquier calificación de suelo</option>${opts(['Urbano', 'Urbanizable', 'Rústico', 'Industrial'])}</select></label>
      ${dMin('Metros terraza', 'm2_terraza', ' m²')}${dMin('Metros jardín', 'm2_jardin', ' m²')}
      ${dMin('Metros parking', 'm2_parking', ' m²')}${dMin('Metros garaje', 'm2_garaje', ' m²')}
      ${dMin('Metros planta baja', 'm2_pb', ' m²')}${dMin('Metros fachada', 'm2_fachada', ' m²')}
    </div>
    <div class="sec">Distribución</div>
    <div class="form" style="grid-template-columns:1fr 1fr">
      ${dRango('Nº habitaciones', 'hab')}<div class="f" style="justify-content:flex-end;padding-bottom:8px">${dChk('Habitación en planta baja', 'hab_pb')}</div>
      ${dMin('Nº baños', 'banos')}${dMin('Nº aseos', 'aseos')}
      ${dMin('Nº plazas garaje', 'plazas_garaje')}${dMin('Nº plazas parking', 'plazas_parking')}
      ${dMin('Nº chimeneas', 'chimeneas')}${dMin('Nº trasteros', 'trasteros')}
      ${dMin('Nº terrazas/balcones', 'terrazas')}${dRango('Altura planta', 'planta')}
      ${dMin('Altura techo', 'techo', ' m')}
      <label class="f">Ascensor<select name="ascensor_req">${opts(['', 'Sí', 'No'])}</select></label>
      <label class="f">Estado del inmueble<select name="estado_conservacion"><option value="">Cualquier estado de conservación</option>${opts(['A estrenar', 'Buen estado', 'Reformado', 'A reformar'])}</select></label>
    </div>
    <div class="sec">Ubicación</div>
    <div class="form" style="grid-template-columns:1fr 1fr">
      ${dChk('Primera línea de playa', 'playa_1')}${dChk('Segunda línea de playa', 'playa_2')}
      <label class="f">Vistas<select name="vistas" data-lista="vistas" data-vacio="Seleccione vistas"></select></label>
    </div>
    <div class="sec">Otras características</div>
    <div class="form" style="grid-template-columns:1fr 1fr;gap:10px 16px">${OTRAS_CARAC.map(([l, k]) => dChk(l, k)).join('')}</div>`;

// Pestaña Equipamiento de la demanda: bloques de casillas (campo eq_<clave>).
const EQUIPAMIENTO = [
  ['Vivienda', [['Piscina (comunitaria o privada)', 'piscina'], ['Piscina privada', 'piscina_privada'], ['Piscina comunitaria', 'piscina_comunitaria'], ['Zonas comunes', 'zonas_comunes'], ['Zonas verdes', 'zonas_verdes'], ['Zonas infantiles', 'zonas_infantiles'], ['Admite mascotas', 'mascotas'], ['Bodega', 'bodega'], ['Aire acondicionado', 'aire'], ['Barbacoa', 'barbacoa'], ['Solarium', 'solarium'], ['Gimnasio', 'gimnasio'], ['Pistas de pádel', 'padel'], ['Pista multiusos', 'multiusos'], ['Pista de tenis', 'tenis']]],
  ['Locales / Naves', [['Cámara frigorífica', 'camara_frigorifica'], ['Asfaltado', 'asfaltado'], ['Alumbrado', 'alumbrado'], ['Urbanizado', 'urbanizado'], ['Patio', 'patio'], ['Muelle de carga', 'muelle_carga'], ['Puente grúa', 'puente_grua'], ['Grúa montacargas', 'grua_montacargas'], ['Báscula', 'bascula'], ['Cubierta', 'cubierta'], ['Porches', 'porches'], ['Cerrado', 'cerrado'], ['Vallado', 'vallado'], ['Pozo', 'pozo'], ['Montacargas', 'montacargas'], ['Vado', 'vado'], ['Acometidas', 'acometidas'], ['Tiene oficinas', 'tiene_oficinas'], ['Aislada', 'aislada']], () => `<div class="form" style="grid-template-columns:1fr 1fr;margin-bottom:12px">
      ${dRango('Aforo', 'aforo')}${dRango('Metros oficinas', 'm2_oficinas', ' m²')}
      ${dMin('Nº oficinas', 'oficinas')}<span></span>
      ${dMin('Nº entradas', 'entradas')}${dMin('Nº entradas TIR', 'entradas_tir')}
      <label class="f">Salida de humos<select name="salida_humos">${opts(['No valorable', 'Sí', 'No'])}</select></label></div>`],
  ['Servicios básicos', [['Internet', 'internet'], ['Intranet', 'intranet'], ['Agua', 'agua'], ['Luz', 'luz'], ['Gas', 'gas'], ['Teléfono', 'telefono'], ['Calefacción', 'calefaccion']]],
  ['Seguridad', [['Caja fuerte', 'caja_fuerte'], ['Alarma interior', 'alarma_interior'], ['Alarma perimetral', 'alarma_perimetral'], ['Puerta blindada', 'puerta_blindada'], ['Puerta anti-okupa', 'puerta_antiokupa'], ['Salida de emergencia', 'salida_emergencia'], ['Tratamiento ignífugo', 'ignifugo'], ['Sistema anti-incendios', 'antiincendios'], ['Vigilancia', 'vigilancia']]],
  ['Accesibilidad', [['Adaptado', 'adaptado'], ['Acceso minusválidos', 'acceso_minusvalidos']]],
];
const panelEquipamiento = () => EQUIPAMIENTO.map(([t, l, extra], n) => `<div class="sec"${n ? '' : ' style="margin-top:4px"'}>${t}</div>${extra ? extra() : ''}
    <div class="form" style="grid-template-columns:1fr 1fr;gap:10px 16px">${l.map(([x, k]) => dChk(x, 'eq_' + k)).join('')}</div>`).join('');

async function vDemanda(id, clienteIni, solicitudIni, tabIni) {
  const nuevo = !id;
  let d;
  if (nuevo) {
    d = {activa: 1, estado: 'En proceso', operacion: 'Venta', cliente_id: clienteIni || null, solicitud_id: solicitudIni || null};
    if (solicitudIni) {
      const s = await leerUno('solicitudes', solicitudIni);
      if (s) {
        d.notas = s.mensaje || '';
        if (s.inmueble_ref) {
          const hit = (await leer('inmuebles', where('ref', '==', String(s.inmueble_ref))))[0];
          if (hit) Object.assign(d, {operacion: hit.en_alquiler == 1 && !hit.en_venta ? 'Alquiler' : 'Venta', tipo: hit.tipo || '', poblacion: hit.poblacion || '', precio: (hit.en_alquiler == 1 && !hit.en_venta ? hit.precio_alquiler : hit.precio_venta) || null});
        }
      }
    }
  } else {
    d = await leerUno('demandas', id);
    if (!d) throw new Error('No existe la demanda ' + id);
  }
  let cli = await clientePorId(d.cliente_id);
  const coin = nuevo ? [] : await coincidencias(d);
  const ncom = nuevo ? 0 : (await leer('comentarios', where('entidad', '==', 'demanda'), where('entidad_id', '==', id))).length;

  app.innerHTML = `
  <div class="pagehead"><a class="btn" href="#/demandas">${ico('back')} Volver</a>
    <h1>${ico('target')} ${nuevo ? 'Nueva demanda' : `Demanda ${d.id} · ${esc(d.operacion || '')}`}</h1>
    ${nuevo ? '' : estDemBadge(d.estado) + auditoria(d)}<span class="sp"></span>
    ${nuevo ? '' : `<button class="btn" id="wa">${ico('wa')} Enviar por WhatsApp</button><button class="btn danger" id="del">${ico('trash')} Eliminar</button>`}
    <button class="btn pri" id="save">${ico('save')} Guardar</button></div>
  <div class="grid2" style="align-items:start">
    <div class="card card-b" id="dem-resumen"></div>
    <div class="card card-b" id="cli-box"></div>
  </div>
  <div class="card" style="margin-top:16px">
    <div class="tabs" id="dtabs" style="margin-top:0"><button data-t="datos" class="on">Qué busca</button><button data-t="dist">${ico('dash')} Distribución</button><button data-t="equip">${ico('info')} Equipamiento</button>${nuevo ? '' : `<button data-t="coin">${ico('build')} Inmuebles que encajan <span class="n">${coin.length}</span></button><button data-t="comentarios">${ico('chat')} Comentarios <span class="n" id="n-com">${ncom}</span></button>`}</div>
    <div class="card-b tabpanel" id="dp-datos"><div class="form">
      <div class="f" style="justify-content:flex-end"><label class="chk"><input type="checkbox" name="activa"> Activa</label></div>
      <label class="f">Estado<select name="estado">${opts(EST_DEM)}</select></label>
      <label class="f">Fase<select name="fase" id="fase-sel"></select></label>
      <label class="f">Agente<select name="agente" id="dem-agente"></select></label>
      <div class="f">Calificación<div data-stars-field="calificacion" data-value="${d.calificacion || 0}" style="padding-top:5px"></div></div>
      <label class="f">Notificar por email a<select name="notificar_a">${opts(['Email del demandante', 'Email del agente', 'No notificar'], d.notificar_a)}</select></label>
      <label class="f">Origen<select name="origen">${opts(ORIGENES)}</select></label>
      <div class="f">Operación<select name="operacion"><option>Venta</option><option>Alquiler</option></select></div>
      <label class="f">Tipo de inmueble<select name="tipo"><option value="">Cualquiera</option>${opts(TIPOS)}</select></label>
    </div>
    <div class="sec">Datos económicos</div>
    <div class="form">
      <div class="f">Tipo de cruce<input type="hidden" name="tipo_cruce"><div class="seg" id="cruce-seg"><button type="button" data-v="precio">Por precio</button><button type="button" data-v="repercusion" title="Precio por m² construido">Por repercusión</button></div></div>
      <div class="f" style="justify-content:flex-end"><label class="chk"><input type="checkbox" name="importes_manual"> Quiero establecer los importes manualmente</label></div>
      <label class="f euro" id="precio-lbl"><span>Precio orientativo</span><input name="precio" data-num placeholder="Precio orientativo"></label>
      <label class="f euro imp-man">Precio mínimo<input name="precio_min" data-num></label>
      <label class="f euro imp-man">Precio máximo<input name="precio_max" data-num></label>
    </div>
    <div class="sec">Localización</div>
    <label class="chk" style="margin-bottom:10px" title="Pendiente: búsqueda dibujando en el mapa"><input type="checkbox" name="filtrar_mapa"> Filtrar por mapa</label>
    <div class="form">
      <label class="f">Provincias<select name="provincia" data-lista="provincias" data-vacio="Cualquier provincia"></select></label>
      <label class="f">Poblaciones<select name="poblacion" data-lista="poblaciones" data-vacio="Cualquier población"></select></label>
      <label class="f">Zona<select name="zona" data-lista="zonas" data-vacio="Cualquier zona"></select></label>
      <label class="f">Subzona<select name="subzona" data-lista="subzonas" data-vacio="Cualquier subzona"></select></label>
    </div>
    <div class="sec">Notas</div>
    <label class="f"><textarea name="notas" rows="3"></textarea></label></div>
    <div class="card-b tabpanel" id="dp-dist" hidden>${panelDistribucion()}</div>
    <div class="card-b tabpanel" id="dp-equip" hidden>${panelEquipamiento()}</div>
    ${nuevo ? '' : `<div class="card-b tabpanel" id="dp-coin" hidden>
      <p class="muted" style="margin-top:0">Inmuebles disponibles que encajan con la operación, el tipo, la localización y el precio (entre el 70 % y el 130 % del orientativo, o los importes manuales). Marca los que quieras enviar.</p>
      <div id="coin-list"></div><div class="inline" style="margin-top:10px"><button class="btn" id="copiar">Copiar selección</button></div></div>
      <div class="card-b tabpanel" id="dp-comentarios" hidden></div>`}
  </div>
  <div class="savebar" id="savebar"><span class="dirty-dot"></span><span class="muted" id="savemsg">Sin cambios</span><span class="sp"></span><button class="btn pri" id="save2">${ico('save')} Guardar</button></div>`;

  const form = $('#dp-datos');
  { const l = await cargarLista('fases'), v = d.fase || ''; $('#fase-sel').innerHTML = opts(v && !l.includes(v) ? [...l, v] : l, v); }
  d.notificar_a = d.notificar_a || 'Email del demandante';
  { const ags = await cargarAgentes(); if (nuevo && !d.agente) d.agente = agente(); if (d.agente && !ags.includes(d.agente)) ags.push(d.agente);
    $('#dem-agente').innerHTML = '<option value="">Sin asignar</option>' + ags.map(a => `<option>${esc(a)}</option>`).join(''); }
  d.tipo_cruce = d.tipo_cruce || 'precio';
  const dist = $('#dp-dist');
  for (const sel of [...$$('select[data-lista]', form), ...$$('select[data-lista]', dist)]) {
    const l = await cargarLista(sel.dataset.lista), v = d[sel.name] || '';
    sel.innerHTML = `<option value="">${esc(sel.dataset.vacio)}</option>` + opts(v && !l.includes(v) ? [...l, v] : l);
  }
  const equip = $('#dp-equip');
  rellenar(form, d); rellenar(dist, d); rellenar(equip, d);
  [dist, equip].forEach(x => { x.addEventListener('input', () => marcar()); x.addEventListener('change', () => marcar()); });
  // Tipo de cruce (botones) e importes manuales
  const pintarCruce = () => {
    const v = form.querySelector('[name=tipo_cruce]').value;
    $$('#cruce-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#precio-lbl span').textContent = v === 'repercusion' ? 'Precio orientativo (€/m²)' : 'Precio orientativo';
    const man = form.querySelector('[name=importes_manual]').checked;
    $$('.imp-man', form).forEach(x => x.style.display = man ? '' : 'none');
  };
  $$('#cruce-seg button').forEach(b => b.onclick = () => { form.querySelector('[name=tipo_cruce]').value = b.dataset.v; pintarCruce(); marcar(); });
  form.querySelector('[name=importes_manual]').addEventListener('change', pintarCruce);
  pintarCruce();
  activarEstrellas(form, () => marcar());
  if (!d.operacion) form.querySelector('[name=operacion]').value = 'Venta';
  let dirty = false, clienteId = d.cliente_id ?? null, nuevoCli = null;
  const marcar = () => { dirty = true; $('#savebar').classList.add('dirty'); $('#savemsg').textContent = 'Cambios sin guardar'; resumen(); };
  form.addEventListener('input', marcar); form.addEventListener('change', marcar);
  app.addEventListener('change', e => { if (e.target.closest('#dp-datos')) marcar(); });
  saliendo = () => dirty;

  function resumen() {
    const f = recoger(form);
    $('#dem-resumen').innerHTML = `<p style="margin-top:0">Demanda de <b>${esc(f.operacion || '')}</b>${f.precio ? ` por un valor aproximado de <b>${eur(f.precio)}</b>` : ''}</p>
      <p>Busca <b>${esc(f.tipo || 'cualquier tipo de inmueble')}</b> en ${f.poblacion ? `<b>${esc(f.poblacion)}</b>` : '<b>cualquier población</b>'}${f.zona ? `, zona <b>${esc(f.zona)}</b>` : ''}</p>
      <div class="muted">${f.solicitud_id ? `Solicitud web nº ${f.solicitud_id} · ` : ''}${nuevo ? 'Sin guardar todavía' : `Última modificación ${fechaTxt(d.modificado)}`}</div>`;
  }
  resumen();

  function pintarCli() {
    const b = $('#cli-box');
    if (clienteId && cli) {
      const dd = diasDesde(cli.ultimo_contacto);
      b.innerHTML = `<div style="display:flex;gap:14px;align-items:flex-start">
        <div class="avatar" style="width:56px;height:56px;font-size:20px;flex:none">${iniciales(cli.nombre)}</div>
        <div style="flex:1;min-width:0"><h3 style="margin:0 0 4px"><a href="#/cliente/${cli.id}">${esc(cli.nombre)}</a></h3>
          ${cli.email ? `<div>${ico('mail')} ${esc(cli.email)}</div>` : ''}
          ${cli.telefono ? `<div>${ico('phone')} <a href="tel:${telLimpio(cli.telefono)}">${esc(cli.telefono)}</a></div>` : ''}
          ${dd !== null && dd > 7 ? `<div class="warn-txt">⚠ No se ha contactado en ${dd} días</div>` : ''}</div>
        <div class="quick">${cli.telefono ? `<a class="btn sm" href="${waLink(cli.telefono)}" target="_blank">${ico('wa')}</a>` : ''}<button class="btn sm" id="cli-cambiar">Cambiar</button></div></div>`;
      $('#cli-cambiar').onclick = () => { clienteId = null; cli = null; marcar(); pintarCli(); };
    } else {
      b.innerHTML = `<div class="sec" style="margin-top:0">Demandante</div><div id="cli-sel"></div>
        <div class="muted" style="margin:12px 0 6px">…o crea uno nuevo:</div>
        <div class="form" style="grid-template-columns:1fr 1fr"><label class="f c2">Nombre<input data-nc="nombre" value="${esc(nuevoCli?.nombre || '')}"></label><label class="f">Teléfono<input data-nc="telefono" value="${esc(nuevoCli?.telefono || '')}"></label><label class="f">Email<input data-nc="email" value="${esc(nuevoCli?.email || '')}"></label></div>`;
      selectorCliente($('#cli-sel'), 'demandante', c => { clienteId = c.id; cli = c; marcar(); pintarCli(); });
    }
    pintarIconos(b);
  }
  pintarCli();

  if (!nuevo) {
    const pintarCoin = () => {
      $('#coin-list').innerHTML = !coin.length ? '<div class="empty">Ahora mismo no hay inmuebles disponibles que encajen.</div>' : coin.map(i => `<label class="match" style="cursor:pointer"><input type="checkbox" data-sel="${i.id}">
        ${i.fotos && i.fotos[0] ? `<img class="thumb" src="${fotoUrl(i.fotos[0])}">` : '<div class="nophoto">Sin foto</div>'}
        <div style="flex:1;min-width:0"><a href="#/inmueble/${i.id}"><span class="ref">${esc(i.ref)}</span></a> <b>${esc(i.titulo || i.alias || i.tipo || '')}</b>
          <div class="muted">${esc([i.tipo, i.poblacion, i.habitaciones ? i.habitaciones + ' hab.' : '', i.m2_construidos ? num(i.m2_construidos) + ' m²' : ''].filter(Boolean).join(' · '))}</div></div>
        <b style="color:var(--primary);white-space:nowrap">${eur(i._precio)}</b></label>`).join('');
    };
    pintarCoin();
    const seleccion = () => coin.filter(i => $(`[data-sel="${i.id}"]`)?.checked);
    const texto = l => `Hola ${(cli?.nombre || '').split(' ')[0]}, te paso inmuebles que encajan con lo que buscas:\n\n` +
      l.map(i => `• Ref. ${i.ref} – ${i.titulo || i.alias || i.tipo || ''}${i.poblacion ? ' (' + i.poblacion + ')' : ''} – ${eur(i._precio)}`).join('\n') + '\n\n¿Te gustaría ver alguno?';
    $('#copiar').onclick = () => { const l = seleccion(); if (!l.length) return toast('Nada seleccionado', 1); copiar(texto(l)); };
    $('#wa').onclick = async () => {
      const l = seleccion();
      if (!l.length) return toast('No hay inmuebles seleccionados', 1);
      if (!cli?.telefono) { await copiar(texto(l)); return toast('El cliente no tiene teléfono. He copiado el texto.', 1); }
      window.open(waLink(cli.telefono) + '?text=' + waTexto(texto(l)), '_blank');
      const cid = await nextId('comentarios');
      await setDoc(docRef('comentarios', cid), {id: cid, entidad: 'cliente', entidad_id: Number(clienteId), texto: `Enviados por WhatsApp (demanda ${d.id}): Ref. ${l.map(i => i.ref).join(', ')}`, agente: agente(), fecha: ahora()});
      toast('Envío anotado en los comentarios del cliente');
    };
    $('#del').onclick = async () => {
      if (!(await confirmar(`Eliminar la demanda ${d.id}`))) return;
      await deleteDoc(docRef('demandas', id)); await borrarComentarios('demanda', id);
      dirty = false; saliendo = null; toast('Demanda eliminada'); location.hash = '#/demandas';
    };
  }

  async function guardar() {
    const f = {...recoger(form), ...recoger(dist), ...recoger(equip)};
    try {
      if (!clienteId) {
        const nc = {}; $$('[data-nc]').forEach(i => nc[i.dataset.nc] = i.value.trim());
        if (!nc.nombre) return toast('Elige un demandante o escribe el nombre de uno nuevo', 1);
        const c = await nuevoCliente({...nc, grupo: f.operacion === 'Alquiler' ? 'Inquilino' : 'Comprador', es_demandante: 1, origen: f.origen || null});
        clienteId = c.id; cli = c;
      }
      f.cliente_id = clienteId;
      f.modificado = ahora(); f.modificado_por = agente();
      if (nuevo) f.creado_por = agente();
      if (nuevo) {
        const did = await nextId('demandas');
        await setDoc(docRef('demandas', did), {...f, id: did, alta: ahora(), solicitud_id: solicitudIni ? Number(solicitudIni) : (f.solicitud_id ? Number(f.solicitud_id) : null)});
        if (solicitudIni) await setDoc(docRef('solicitudes', solicitudIni), {estado: 'Atendida', cliente_id: clienteId}, {merge: true});
        dirty = false; saliendo = null; toast('Demanda creada'); location.hash = '#/demanda/' + did;
      } else {
        await setDoc(docRef('demandas', id), f, {merge: true});
        dirty = false; toast('Guardado ✓'); await vDemanda(id, null, null, tabActual);
      }
    } catch (e) { toast(e.message, 1); }
  }
  $('#save').onclick = guardar; $('#save2').onclick = guardar;

  let tabActual = 'datos';
  const abrir = t => {
    if (!$('#dp-' + t)) t = 'datos';
    tabActual = t;
    $$('#dtabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $$('[id^=dp-]').forEach(p => p.hidden = p.id !== 'dp-' + t);
    if (t === 'comentarios') bloqueComentarios($('#dp-comentarios'), 'demanda', id, n => $('#n-com').textContent = n);
  };
  $$('#dtabs button').forEach(b => b.onclick = () => abrir(b.dataset.t));
  abrir(tabIni || 'datos');
}

/* ======================================================================
   SOLICITUDES DE LA WEB
   ====================================================================== */
async function vSolicitudes() {
  const lista = (await leer('solicitudes')).sort((a, b) => String(b.alta || '').localeCompare(String(a.alta || '')));
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('inbox')} Solicitudes de la web</h1><span class="sub">Mensajes enviados desde los formularios de la web pública</span></div>
  <div class="card">${lista.length ? `<table class="tbl"><thead><tr><th>Fecha</th><th>Estado</th><th>Nombre</th><th>Contacto</th><th>Inmueble</th><th>Mensaje</th><th></th></tr></thead><tbody>
    ${lista.map(s => `<tr style="cursor:default"><td style="white-space:nowrap">${fechaTxt(s.alta)}</td><td>${s.estado === 'Nueva' ? '<span class="badge org">Nueva</span>' : '<span class="badge ok">Atendida</span>'}</td>
      <td><b>${esc(s.nombre)}</b>${s.cliente_id ? `<div><a href="#/cliente/${s.cliente_id}">Ver cliente</a></div>` : ''}</td>
      <td>${s.telefono ? `<div><a href="tel:${telLimpio(s.telefono)}">${esc(s.telefono)}</a></div>` : ''}${s.email ? `<div><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></div>` : ''}</td>
      <td>${s.inmueble_ref ? `<a href="../inmueble.html?ref=${esc(s.inmueble_ref)}" target="_blank"><span class="ref">${esc(s.inmueble_ref)}</span></a>` : ''}</td>
      <td style="max-width:380px">${esc(s.mensaje || '')}</td>
      <td style="white-space:nowrap"><button class="btn sm pri" data-dem="${s.id}">${ico('target')} Crear demanda</button>${!s.cliente_id ? `<button class="btn sm" data-conv="${s.id}">${ico('user')} Solo cliente</button>` : ''}
        ${s.estado === 'Nueva' ? `<button class="btn sm" data-ok="${s.id}">${ico('save')} Atendida</button>` : ''}
        <button class="btn sm ghost danger" data-del="${s.id}">${ico('trash')}</button></td></tr>`).join('')}</tbody></table>`
    : '<div class="empty">No hay solicitudes todavía. Cuando alguien rellene el formulario de la web aparecerá aquí.</div>'}</div>`;
  const aCliente = async s => {
    if (s.cliente_id) return s.cliente_id;
    const c = await nuevoCliente({nombre: s.nombre || 'Sin nombre', telefono: s.telefono || '', email: s.email || '', grupo: 'Comprador', es_demandante: 1, origen: 'Web'});
    await setDoc(docRef('solicitudes', s.id), {cliente_id: c.id}, {merge: true});
    return c.id;
  };
  $$('[data-conv]').forEach(b => b.onclick = async () => { const s = lista.find(x => String(x.id) === b.dataset.conv); await aCliente(s); toast('Cliente creado'); location.hash = '#/cliente/' + s.cliente_id; });
  $$('[data-dem]').forEach(b => b.onclick = async () => {
    const s = lista.find(x => String(x.id) === b.dataset.dem);
    const cid = await aCliente(s);
    location.hash = `#/demanda/nuevo/${cid}/${s.id}`;
  });
  $$('[data-ok]').forEach(b => b.onclick = async () => { await setDoc(docRef('solicitudes', b.dataset.ok), {estado: 'Atendida'}, {merge: true}); refrescarSolicitudes(); vSolicitudes().then(() => pintarIconos(app)); });
  $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmar('Eliminar esta solicitud')) { await deleteDoc(docRef('solicitudes', b.dataset.del)); refrescarSolicitudes(); vSolicitudes().then(() => pintarIconos(app)); } });
  refrescarSolicitudes();
}

/* ======================================================================
   CONFIGURACIÓN (empresa y contenido de la web pública)
   ====================================================================== */
async function vConfig() {
  const general = (await getDoc(docRef('config', 'general'))).data() || {};
  const c = {...general};
  if (!c.banner_nosotros && c.banner_equipo) c.banner_nosotros = c.banner_equipo; // el banner único de antes pasa a Quiénes somos
  let equipo = Array.isArray(c.equipo) ? c.equipo : [], servicios = Array.isArray(c.servicios) ? c.servicios : [];
  // Imágenes guardadas en el propio GitHub, por si Firebase Storage no responde (sin plan Blaze)
  const IMG_REPO = {hero_imagen: '../img/portada.jpg', banner_venta: '../img/banner_venta.jpg', banner_nosotros: '../img/banner_nosotros.jpg', banner_servicios: '../img/banner_servicios.jpg', banner_contacto: '../img/banner_contacto.jpg'};
  const imgPick = (k, label) => `<div class="f" style="gap:8px">${label}<div class="imgpick"><img id="img-${k}" src="${c[k] ? fotoUrl(c[k]) : IMG_REPO[k]}" data-def="${IMG_REPO[k]}" onerror="if(this.src.indexOf(this.dataset.def)<0)this.src=this.dataset.def" alt=""><button class="btn" data-up="${k}">${ico('upload')} Cambiar imagen</button></div></div>`;
  app.innerHTML = `
  <div class="pagehead"><h1>${ico('gear')} Configuración</h1><span class="sub">Datos de la empresa y contenido de la web pública</span><span class="sp"></span><a class="btn" href="../" target="_blank">${ico('globe')} Ver la web</a><button class="btn pri" id="save">${ico('save')} Guardar</button></div>
  <div class="card card-b" id="cfg">
    <div class="sec">Empresa</div>
    <div class="form">
      <label class="f">Nombre comercial<input name="empresa"></label>
      <label class="f">Teléfono<input name="telefono"></label>
      <label class="f">Email de contacto<input name="email"></label>
      <label class="f c2">Dirección<input name="direccion"></label>
      <label class="f">C.P. y ciudad<input name="cp_ciudad"></label>
    </div>
    <div class="sec">Portada de la web</div>
    <div class="form">
      <label class="f c2">Título grande<input name="hero_titulo"></label>
      <label class="f">Subtítulo (naranja)<input name="hero_subtitulo"></label>
      <div class="c2">${imgPick('hero_imagen', 'Imagen de portada')}</div>
      <div class="c2"></div>
      <div class="c2">${imgPick('banner_nosotros', 'Banner Quiénes somos')}</div>
      <div class="c2">${imgPick('banner_servicios', 'Banner Servicios')}</div>
      <div class="c2">${imgPick('banner_contacto', 'Banner Contacto')}</div>
    </div>
    <div class="sec">Tablas auxiliares</div>
    <p class="muted" style="margin:-4px 0 10px">Listas de opciones que se usan en las fichas.</p>
    ${Object.entries(LISTAS).map(([k, l]) => `<div class="inline" style="margin-bottom:8px"><b style="min-width:180px">${esc(l.titulo)}</b><span class="muted" id="lres-${k}" style="flex:1"></span><button class="btn" data-lista="${k}">${ico('cols')} Editar</button></div>`).join('')}
    <div class="sec">Nuestro equipo</div>
    <label class="chk" style="margin-bottom:10px"><input type="checkbox" name="equipo_centrado"> Que salga en el centro de la página en la web</label>
    <div id="equipo"></div><button class="btn sm" id="eq-add">${ico('plus')} Añadir persona</button>
    <input type="file" id="cfg-file" accept="image/*" hidden>
  </div>`;
  const box = $('#cfg'); rellenar(box, c);
  for (const k of Object.keys(LISTAS)) {
    const res = () => { $('#lres-' + k).textContent = listas[k].join(' · '); };
    await cargarLista(k); res();
    $(`[data-lista=${k}]`).onclick = () => gestionarLista(k, res);
  }
  const file = $('#cfg-file'); let destino = null;
  file.onchange = async () => {
    if (!file.files[0]) return;
    const nombre = 'web_' + Date.now().toString(36) + '_' + file.files[0].name.replace(/[^a-zA-Z0-9._-]/g, '_');
    try { await uploadBytes(sref(storage, 'fotos/' + nombre), file.files[0], {contentType: file.files[0].type}); }
    catch (e) { file.value = ''; return toast(`No se pudo subir la imagen: ${errorStorage(e)}`, 1); }
    file.value = ''; destino(nombre); toast('Imagen subida. Pulsa Guardar para aplicarla.');
  };
  $$('[data-up]', box).forEach(b => b.onclick = () => { destino = n => { c[b.dataset.up] = n; $('#img-' + b.dataset.up).src = fotoUrl(n); }; file.click(); });
  const pintarEquipo = () => {
    $('#equipo').innerHTML = equipo.map((p, k) => `<div class="team-row" data-k="${k}">
      ${p.foto ? `<img src="${fotoUrl(p.foto)}" data-foto title="Cambiar foto">` : `<div class="avatar" data-foto title="Subir foto">${iniciales(p.nombre)}</div>`}
      <input data-f="nombre" value="${esc(p.nombre)}" placeholder="Nombre"><input data-f="cargo" value="${esc(p.cargo)}" placeholder="Cargo"><input data-f="ciudad" value="${esc(p.ciudad)}" placeholder="Ciudad">
      <button class="btn sm ghost danger" data-x>${ico('trash')}</button></div>`).join('');
    pintarIconos($('#equipo'));
  };
  pintarEquipo();
  const enlazarLista = (sel, arr, repintar) => {
    $(sel).addEventListener('input', e => { const r = e.target.closest('[data-k]'); if (r && e.target.dataset.f) arr[r.dataset.k][e.target.dataset.f] = e.target.value; });
    $(sel).addEventListener('click', e => {
      const r = e.target.closest('[data-k]'); if (!r) return;
      if (e.target.closest('[data-x]')) { arr.splice(+r.dataset.k, 1); repintar(); }
      if (e.target.closest('[data-foto]')) { destino = n => { arr[r.dataset.k].foto = n; repintar(); }; file.click(); }
    });
  };
  enlazarLista('#equipo', equipo, pintarEquipo);
  $('#eq-add').onclick = () => { equipo.push({nombre: '', cargo: 'Agente Inmobiliario', ciudad: 'Valencia', foto: ''}); pintarEquipo(); };
  $('#save').onclick = async () => {
    const d = recoger(box);
    for (const k of ['hero_imagen', 'banner_venta', 'banner_nosotros', 'banner_servicios', 'banner_contacto']) d[k] = c[k] || '';
    d.equipo = equipo.filter(p => (p.nombre || '').trim()); d.servicios = servicios.filter(s => (s.titulo || '').trim());
    try {
      await setDoc(docRef('config', 'general'), d, {merge: true});
      const publica = {}; CLAVES_WEB.forEach(k => { if (k in d) publica[k] = d[k]; });
      await setDoc(docRef('web', 'config'), publica, {merge: true});
      toast('Configuración guardada ✓');
    } catch (e) { toast(e.message, 1); }
  };
}
