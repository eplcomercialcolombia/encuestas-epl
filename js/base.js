/* Utilidades compartidas: DOM, servidor, formato, rutas y estado general */
'use strict';

var LOGO = 'img/logo.png';
var LOGO_MARCA = 'img/logo-marca.png';
var CLAVE_SESION = 'epl-sesion';

var ICONOS = {
  estrella: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0C54 31 69 46 100 50C69 54 54 69 50 100C46 69 31 54 0 50C31 46 46 31 50 0Z" fill="currentColor"/></svg>',
  cheque: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  subir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0l-5 5m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  documento: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5zM14 3v5h5M9 13h6M9 17h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sonrisa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0M9 9.5h.01M15 9.5h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  arriba: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  abajo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m6-6l-6 6-6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lapiz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  papelera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

var st = {
  publico: null,
  sesion: null,
  panel: null
};


/* ------------------------------- DOM ------------------------------- */

function el(tag, props) {
  var n = document.createElement(tag);
  var valor;
  if (props) {
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'value') valor = v;
      else if (k === 'checked') n.checked = !!v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
  }
  agregar(n, Array.prototype.slice.call(arguments, 2));
  if (valor !== undefined) n.value = valor;
  return n;
}

function agregar(padre, hijos) {
  if (!Array.isArray(hijos)) hijos = [hijos];
  hijos.forEach(function (h) {
    if (h == null || h === false) return;
    if (Array.isArray(h)) return agregar(padre, h);
    padre.appendChild(h.nodeType ? h : document.createTextNode(String(h)));
  });
}

function $(sel, raiz) { return (raiz || document).querySelector(sel); }
function icono(nombre, clase) { return el('span', { class: clase || 'chispa', html: ICONOS[nombre] }); }
function chispa() { return icono('estrella'); }
function clonar(o) { return JSON.parse(JSON.stringify(o)); }


/* ----------------------------- servidor ----------------------------- */

// Se envía como text/plain para que Apps Script reciba la petición sin bloqueo de CORS
function api(accion, datos) {
  if (!API_URL || API_URL.indexOf('http') !== 0) {
    return Promise.reject(new Error('Falta configurar la dirección del servidor en js/config.js.'));
  }
  var cuerpo = Object.assign({ accion: accion }, datos || {});
  return fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(cuerpo)
  }).then(function (r) {
    if (!r.ok) throw new Error('El servidor respondió con error ' + r.status + '.');
    return r.json();
  }, function () {
    throw new Error('No hay conexión con el servidor. Revise su internet e intente de nuevo.');
  }).then(function (r) {
    if (!r.ok) throw new Error(r.error || 'Ocurrió un error en el servidor.');
    return r.datos;
  });
}

function apiPanel(accion, datos) {
  return api(accion, Object.assign({ token: st.sesion && st.sesion.token }, datos || {}));
}


/* ---------------------------- almacenamiento ---------------------------- */

function guardarLocal(llave, valor, temporal) {
  try {
    var almacen = temporal ? sessionStorage : localStorage;
    if (valor == null) almacen.removeItem(llave);
    else almacen.setItem(llave, JSON.stringify(valor));
  } catch (e) { /* sin almacenamiento disponible */ }
}

function leerLocal(llave, temporal) {
  try { return JSON.parse((temporal ? sessionStorage : localStorage).getItem(llave) || 'null'); }
  catch (e) { return null; }
}


/* ------------------------------ formato ------------------------------ */

var formatoNum = new Intl.NumberFormat('es-CO');
var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function numero(v) { return formatoNum.format(v || 0); }
function pesos(v) { return '$ ' + formatoNum.format(v || 0); }
function decimal(v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
function peso(b) { return b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
function sinTildes(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function fechaDe(t) { if (!t) return null; var d = new Date(String(t).replace(' ', 'T')); return isNaN(d) ? null : d; }
function fechaCorta(t) {
  var d = t instanceof Date ? t : fechaDe(t);
  return d ? d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear() : '';
}
function titulo(t) { return String(t || '').toLowerCase().replace(/(^|\s)\S/g, function (s) { return s.toUpperCase(); }).trim(); }


/* ------------------------------ avisos ------------------------------ */

function avisar(texto, tipo) {
  var n = el('div', { class: 'aviso' + (tipo === 'error' ? ' error' : ''), role: 'status' }, texto);
  $('#avisos').appendChild(n);
  setTimeout(function () { n.remove(); }, 4200);
}

var tip = document.getElementById('tip');
document.addEventListener('mousemove', function (e) {
  var t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.getAttribute('data-tip');
  tip.hidden = false;
  var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 10);
  var y = e.clientY - tip.offsetHeight - 12;
  tip.style.left = x + 'px';
  tip.style.top = (y < 8 ? e.clientY + 18 : y) + 'px';
});


/* ------------------------------ colores ------------------------------ */

function aplicarColores(colores, destino) {
  destino = destino || document.documentElement;
  if (!colores) return;
  if (/^#[0-9a-f]{6}$/i.test(colores.principal || '')) destino.style.setProperty('--azul', colores.principal);
  if (/^#[0-9a-f]{6}$/i.test(colores.acento || '')) destino.style.setProperty('--verde-logo', colores.acento);
}


/* --------------------- reglas de visibilidad --------------------- */

// Una sección o pregunta con "si" solo aparece cuando la condición se cumple.
// Las preguntas ocultas no cuentan para las condiciones de las siguientes.
function visibilidad(enc, resp) {
  var vis = {};
  (enc.pasos || []).forEach(function (paso) {
    var pv = cumple(paso.si, resp, vis);
    vis['paso:' + paso.id] = pv;
    paso.campos.forEach(function (c) { vis[c.id] = pv && cumple(c.si, resp, vis); });
  });
  return vis;
}

function cumple(si, resp, vis) {
  if (!si || !si.campos || !si.campos.length) return true;
  return si.campos.some(function (id) {
    if (!vis[id]) return false;
    var v = resp[id];
    if (Array.isArray(v)) return si.op === 'lleno' ? v.length > 0 : (si.op === 'distinto' ? v.indexOf(si.valor) === -1 : v.indexOf(si.valor) > -1);
    v = v == null ? '' : String(v).trim();
    if (si.op === 'lleno') return v !== '' && v !== '0';
    if (si.op === 'distinto') return v !== '' && v !== si.valor;
    return v === si.valor;
  });
}

var SIN_DATO = ['legal', 'subtitulo', 'nota'];
function esDato(c) { return SIN_DATO.indexOf(c.tipo) === -1; }


/* ------------------------------- rutas ------------------------------- */
// #/                       inicio
// #/encuesta/<id>          responder una encuesta
// #/encuesta/<id>?previa   vista previa desde el panel
// #/equipo                 acceso y panel

function ruta() {
  var h = location.hash.replace(/^#\/?/, '');
  var partes = h.split('?');
  return { partes: partes[0].split('/').filter(Boolean), consulta: partes[1] || '' };
}

function irA(destino) {
  if (location.hash === destino) enrutar();
  else location.hash = destino;
}

function cargarPublico() {
  if (st.publico) return Promise.resolve(st.publico);
  return api('publico').then(function (d) {
    st.publico = d;
    aplicarColores(d.sitio.colores);
    return d;
  });
}

function pantallaCargando(texto) {
  var app = $('#app');
  app.innerHTML = '';
  app.appendChild(el('div', { class: 'cargando-pagina' }, el('div', { class: 'giro', html: ICONOS.estrella }), texto || 'Cargando…'));
}

function pantallaError(texto, reintentar) {
  var app = $('#app');
  app.innerHTML = '';
  app.appendChild(el('div', { class: 'cargando-pagina' },
    el('img', { src: LOGO_MARCA, alt: 'EPL', style: 'height:46px' }),
    el('p', { style: 'max-width:44ch;text-align:center' }, texto),
    reintentar ? el('button', { class: 'btn btn-primario', onclick: reintentar }, 'Intentar de nuevo') : null));
}

function enrutar() {
  tip.hidden = true;
  var r = ruta();
  if (r.partes[0] === 'equipo') return mostrarEquipo();
  if (r.partes[0] === 'encuesta' && r.partes[1]) return mostrarEncuesta(r.partes[1], r.consulta.indexOf('previa') > -1);
  mostrarInicio();
}

window.addEventListener('hashchange', enrutar);
document.addEventListener('DOMContentLoaded', function () {
  st.sesion = leerLocal(CLAVE_SESION, true);
  enrutar();
});
