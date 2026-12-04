/**
 * EPL - Servidor de encuestas (actualización de datos y satisfacción).
 *
 * La página pública vive en GitHub Pages y le habla a este script por POST.
 * - Respuestas y configuración: hoja de cálculo de Google.
 * - PDF: carpeta de Drive, una subcarpeta por cada respuesta.
 * - Copia de seguridad: copia diaria de la hoja en la carpeta "Copias de seguridad".
 */

const TZ = 'America/Bogota';
const HOJA_CONFIG = 'Configuracion';
const HOJA_USUARIOS = 'Usuarios';
const HOJA_BITACORA = 'Bitacora';

const ENCUESTAS = ['actualizacion', 'satisfaccion'];
const TIPOS = ['texto', 'parrafo', 'correo', 'telefono', 'fecha', 'numero', 'moneda', 'porcentaje',
  'opciones', 'lista', 'casillas', 'escala', 'nps', 'acepto', 'archivo', 'legal', 'subtitulo', 'nota'];
const SIN_DATO = ['legal', 'subtitulo', 'nota'];

const TAMANO_MAX_PDF = 100 * 1024 * 1024;
const DURACION_SESION = 6 * 60 * 60;
const COPIAS_A_CONSERVAR = 30;
const ESTADOS = ['Pendiente', 'En revisión', 'Requiere ajustes', 'Aprobado', 'Rechazado'];
const ROLES = ['admin', 'analista'];

const COLUMNAS_FIJAS = [
  'Radicado', 'Fecha de registro', 'Estado', 'Observaciones', 'Revisado por',
  'Fecha de revisión', 'Carpeta de soportes', 'Documentos cargados'
];


/* ------------------------------------------------------------------ */
/*  Entrada                                                            */
/* ------------------------------------------------------------------ */

function doGet() {
  return json_({ ok: true, servicio: 'EPL encuestas', configurado: !!PropertiesService.getScriptProperties().getProperty('ID_HOJA') });
}

function doPost(e) {
  let p;
  try {
    p = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Solicitud no válida.' });
  }

  const acciones = {
    publico: publico,
    abrirEnvio: abrirEnvio,
    iniciarSubida: iniciarSubida,
    subirFragmento: subirFragmento,
    enviarRespuesta: enviarRespuesta,
    iniciarSesion: iniciarSesion,
    cerrarSesion: cerrarSesion,
    datosPanel: datosPanel,
    actualizarEstado: actualizarEstado,
    guardarEncuesta: guardarEncuesta,
    restaurarEncuesta: restaurarEncuesta,
    guardarSitio: guardarSitio,
    listarUsuarios: listarUsuarios,
    guardarUsuario: guardarUsuario,
    cambiarActivoUsuario: cambiarActivoUsuario,
    cambiarMiClave: cambiarMiClave,
    copiaAhora: copiaAhora
  };

  const fn = acciones[p.accion];
  if (!fn) return json_({ ok: false, error: 'Acción desconocida.' });
  try {
    return json_({ ok: true, datos: fn(p) });
  } catch (err) {
    console.error(p.accion + ': ' + err.stack);
    return json_({ ok: false, error: err.message });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ------------------------------------------------------------------ */
/*  Instalación (una sola vez, desde el editor)                        */
/* ------------------------------------------------------------------ */

function instalar() {
  const props = PropertiesService.getScriptProperties();
  const yo = Session.getEffectiveUser().getEmail();

  let carpeta;
  if (props.getProperty('ID_CARPETA')) carpeta = DriveApp.getFolderById(props.getProperty('ID_CARPETA'));
  else {
    carpeta = DriveApp.createFolder('EPL - Encuestas de clientes');
    props.setProperty('ID_CARPETA', carpeta.getId());
  }

  let libro;
  if (props.getProperty('ID_HOJA')) libro = SpreadsheetApp.openById(props.getProperty('ID_HOJA'));
  else {
    libro = SpreadsheetApp.create('EPL - Base de datos de encuestas');
    props.setProperty('ID_HOJA', libro.getId());
    DriveApp.getFileById(libro.getId()).moveTo(carpeta);
  }

  prepararHoja_(libro, HOJA_CONFIG, ['Clave', 'Parte', 'Valor', 'Actualizado', 'Por']);
  prepararHoja_(libro, HOJA_USUARIOS, ['Correo', 'Nombre', 'Rol', 'Activo', 'Sal', 'Clave', 'Creado', 'Último acceso']);
  prepararHoja_(libro, HOJA_BITACORA, ['Fecha', 'Usuario', 'Acción', 'Detalle']);

  const predet = encuestasPredeterminadas_();
  ENCUESTAS.forEach(function (id) {
    prepararHoja_(libro, predet[id].hoja, COLUMNAS_FIJAS);
    if (!leerConfig_('encuesta_' + id)) guardarConfig_('encuesta_' + id, predet[id], 'instalación');
  });
  if (!leerConfig_('sitio')) guardarConfig_('sitio', sitioPredeterminado_(), 'instalación');

  libro.getSheets().forEach(function (h) {
    if (h.getLastRow() === 0 && libro.getSheets().length > 1) libro.deleteSheet(h);
  });

  if (!props.getProperty('CORREO_AVISOS')) props.setProperty('CORREO_AVISOS', yo);

  // Copia de seguridad diaria a las 2 a. m.
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'copiaDeSeguridad') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('copiaDeSeguridad').timeBased().everyDays(1).atHour(2).create();

  if (libro.getSheetByName(HOJA_USUARIOS).getLastRow() < 2) {
    const temporal = 'Epl-' + Utilities.getUuid().slice(0, 8);
    crearUsuario(yo, 'Administrador', 'admin', temporal);
    Logger.log('Usuario administrador: ' + yo);
    Logger.log('Contraseña temporal: ' + temporal + '  (cámbiela en Panel > Equipo)');
  }

  Logger.log('Hoja de cálculo: ' + libro.getUrl());
  Logger.log('Carpeta en Drive: ' + carpeta.getUrl());
}

/** crearUsuario('persona@eplglobal.com', 'Nombre', 'analista', 'Clave1234') desde el editor. */
function crearUsuario(correo, nombre, rol, clave) {
  correo = String(correo || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('Correo no válido.');
  if (ROLES.indexOf(rol) === -1) throw new Error('El rol debe ser admin o analista.');
  validarClave_(clave);
  if (buscarUsuario_(correo)) throw new Error('Ya existe un usuario con ese correo.');
  const sal = Utilities.getUuid();
  hoja_(HOJA_USUARIOS).appendRow([correo, nombre || correo, rol, 'Sí', sal, hashClave_(clave, sal), ahora_(), '']);
  return true;
}


/* ------------------------------------------------------------------ */
/*  Configuración guardada en la hoja (en partes, por el límite de     */
/*  50.000 caracteres por celda)                                       */
/* ------------------------------------------------------------------ */

function leerConfig_(clave) {
  const cache = CacheService.getScriptCache();
  const enCache = cache.get('cfg_' + clave);
  if (enCache) return JSON.parse(enCache);

  const hoja = hoja_(HOJA_CONFIG);
  if (hoja.getLastRow() < 2) return null;
  const partes = hoja.getRange(2, 1, hoja.getLastRow() - 1, 3).getValues()
    .filter(function (f) { return f[0] === clave; })
    .sort(function (a, b) { return a[1] - b[1]; });
  if (!partes.length) return null;

  const texto = partes.map(function (f) { return f[2]; }).join('');
  if (texto.length < 90000) cache.put('cfg_' + clave, texto, 3600);
  return JSON.parse(texto);
}

function guardarConfig_(clave, valor, quien) {
  const texto = JSON.stringify(valor);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hoja = hoja_(HOJA_CONFIG);
    if (hoja.getLastRow() > 1) {
      const claves = hoja.getRange(2, 1, hoja.getLastRow() - 1, 1).getValues();
      for (let i = claves.length - 1; i >= 0; i--) {
        if (claves[i][0] === clave) hoja.deleteRow(i + 2);
      }
    }
    const filas = [];
    for (let i = 0, n = 0; i < texto.length; i += 45000, n++) {
      filas.push([clave, n, texto.slice(i, i + 45000), ahora_(), quien || '']);
    }
    hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, 5).setValues(filas);
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('cfg_' + clave);
}

function encuesta_(id) {
  if (ENCUESTAS.indexOf(id) === -1) throw new Error('Encuesta no válida.');
  const enc = leerConfig_('encuesta_' + id);
  if (!enc) throw new Error('El servidor aún no está configurado. Ejecute instalar().');
  return enc;
}


/* ------------------------------------------------------------------ */
/*  Página pública                                                     */
/* ------------------------------------------------------------------ */

function publico() {
  return {
    sitio: leerConfig_('sitio') || sitioPredeterminado_(),
    encuestas: ENCUESTAS.map(function (id) {
      const e = encuesta_(id);
      if (e.activa) return e;
      return { id: e.id, titulo: e.titulo, descripcion: e.descripcion, tiempoEstimado: e.tiempoEstimado, boton: e.boton, activa: false, pasos: [] };
    })
  };
}

/** Abre la carpeta del envío cuando la respuesta trae archivos. */
function abrirEnvio(p) {
  const enc = encuesta_(p.encuesta);
  if (!enc.activa) throw new Error('Esta encuesta no está disponible en este momento.');

  const nombre = String(p.nombre || 'Sin nombre').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 90);
  const ident = String(p.identificacion || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 30);

  const raiz = DriveApp.getFolderById(config_().ID_CARPETA);
  const carpetaEnc = subcarpeta_(raiz, enc.titulo);
  const carpetaCliente = subcarpeta_(carpetaEnc, (ident ? ident + ' - ' : '') + nombre);
  const radicado = nuevoRadicado_();
  const carpeta = carpetaCliente.createFolder(radicado);
  const token = Utilities.getUuid();

  CacheService.getScriptCache().put('exp_' + radicado, JSON.stringify({
    token: token, carpetaId: carpeta.getId(), encuesta: enc.id
  }), DURACION_SESION);
  return { radicado: radicado, token: token };
}

function iniciarSubida(p) {
  const exp = expediente_(p.radicado, p.token);
  const tamano = Number(p.tamano);
  const original = String(p.nombre || 'documento.pdf');
  if (!/\.pdf$/i.test(original)) throw new Error('Solo se aceptan archivos PDF (' + original + ').');
  if (!(tamano > 0)) throw new Error('El archivo ' + original + ' está vacío.');
  if (tamano > TAMANO_MAX_PDF) throw new Error('El archivo ' + original + ' supera los 100 MB.');

  const campo = String(p.campo || 'doc').replace(/[^A-Za-z0-9]/g, '').slice(0, 30);
  const nombre = (campo + ' - ' + original.replace(/[\\/:*?"<>|]/g, ' ')).slice(0, 180);

  const resp = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': 'application/pdf',
      'X-Upload-Content-Length': String(tamano)
    },
    payload: JSON.stringify({ name: nombre, parents: [exp.carpetaId], mimeType: 'application/pdf', description: 'Radicado ' + p.radicado }),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) {
    console.error(resp.getContentText());
    throw new Error('Drive no aceptó la carga del archivo (código ' + resp.getResponseCode() + ').');
  }
  const cab = resp.getAllHeaders();
  const url = cab.Location || cab.location;
  if (!url) throw new Error('Drive no devolvió la dirección de carga.');

  const id = Utilities.getUuid();
  CacheService.getScriptCache().put('sub_' + id, JSON.stringify({ url: url, tamano: tamano, radicado: p.radicado }), DURACION_SESION);
  return id;
}

function subirFragmento(p) {
  expediente_(p.radicado, p.token);
  const cache = CacheService.getScriptCache();
  const subida = JSON.parse(cache.get('sub_' + p.subida) || 'null');
  if (!subida || subida.radicado !== p.radicado) throw new Error('La carga del archivo ya no está disponible. Intente de nuevo.');

  const bytes = Utilities.base64Decode(p.datos);
  const inicio = Number(p.inicio);
  if (inicio === 0 && !esPdf_(bytes)) throw new Error('El archivo no es un PDF válido.');

  const resp = UrlFetchApp.fetch(subida.url, {
    method: 'put',
    contentType: 'application/pdf',
    payload: bytes,
    headers: { 'Content-Range': 'bytes ' + inicio + '-' + (inicio + bytes.length - 1) + '/' + subida.tamano },
    muteHttpExceptions: true,
    followRedirects: false
  });
  const codigo = resp.getResponseCode();
  if (codigo === 308) return { completo: false };
  if (codigo === 200 || codigo === 201) {
    cache.remove('sub_' + p.subida);
    return { completo: true };
  }
  console.error(codigo + ' ' + resp.getContentText());
  throw new Error('No se pudo cargar una parte del archivo (código ' + codigo + ').');
}

function enviarRespuesta(p) {
  const enc = encuesta_(p.encuesta);
  if (!enc.activa) throw new Error('Esta encuesta no está disponible en este momento.');
  const resp = p.respuestas || {};

  let radicado = p.radicado;
  let carpeta = null;
  if (radicado) {
    const exp = expediente_(radicado, p.token);
    if (exp.encuesta !== enc.id) throw new Error('El envío no corresponde a esta encuesta.');
    carpeta = DriveApp.getFolderById(exp.carpetaId);
  } else {
    radicado = nuevoRadicado_();
  }

  // Enlaces de los PDF tomados de la carpeta, no de lo que diga el navegador
  const enlaces = {};
  let totalDocs = 0;
  if (carpeta) {
    const it = carpeta.getFiles();
    while (it.hasNext()) {
      const f = it.next();
      const campo = f.getName().split(' - ')[0];
      enlaces[campo] = (enlaces[campo] ? enlaces[campo] + '\n' : '') + f.getUrl();
      totalDocs++;
    }
  }

  const vis = visibilidad_(enc, resp);
  const fila = {
    'Radicado': radicado,
    'Fecha de registro': ahora_(),
    'Estado': 'Pendiente',
    'Observaciones': '',
    'Revisado por': '',
    'Fecha de revisión': '',
    'Carpeta de soportes': carpeta ? carpeta.getUrl() : '',
    'Documentos cargados': totalDocs
  };

  const faltan = [];
  enc.pasos.forEach(function (paso) {
    paso.campos.forEach(function (c) {
      if (!vis[c.id] || SIN_DATO.indexOf(c.tipo) > -1) return;
      let v = c.tipo === 'archivo' ? (enlaces[c.id] || '') : resp[c.id];
      if (Array.isArray(v)) v = v.join(', ');
      v = v == null ? '' : String(v).trim();
      if (c.tipo === 'acepto' && v && v !== 'Sí') v = '';
      if (c.req && !v) faltan.push(c.etiqueta || c.texto || c.col);
      if (!v) return;
      if (['moneda', 'numero', 'porcentaje', 'escala', 'nps'].indexOf(c.tipo) > -1 && isFinite(Number(v))) v = Number(v);
      fila[columna_(c)] = valorCelda_(v);
    });
  });
  if (faltan.length) throw new Error('Faltan respuestas obligatorias: ' + faltan.slice(0, 3).join('; ') + (faltan.length > 3 ? '…' : ''));

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const libro = libro_();
    const hoja = libro.getSheetByName(enc.hoja) || prepararHoja_(libro, enc.hoja, COLUMNAS_FIJAS);
    escribirFila_(hoja, fila);
  } finally {
    lock.releaseLock();
  }

  if (p.radicado) CacheService.getScriptCache().remove('exp_' + radicado);
  avisar_(enc, fila, resp);
  return { radicado: radicado, mensaje: enc.mensajeFinal || '' };
}

/** Qué secciones y campos aplican según las respuestas (misma regla que en la página). */
function visibilidad_(enc, resp) {
  const vis = {};
  enc.pasos.forEach(function (paso) {
    const pasoVisible = cumple_(paso.si, resp, vis);
    paso.campos.forEach(function (c) { vis[c.id] = pasoVisible && cumple_(c.si, resp, vis); });
  });
  return vis;
}

function cumple_(si, resp, vis) {
  if (!si || !si.campos || !si.campos.length) return true;
  return si.campos.some(function (id) {
    if (!vis[id]) return false;
    let v = resp[id];
    if (Array.isArray(v)) return si.op === 'lleno' ? v.length > 0 : (si.op === 'distinto' ? v.indexOf(si.valor) === -1 : v.indexOf(si.valor) > -1);
    v = v == null ? '' : String(v).trim();
    if (si.op === 'lleno') return v !== '' && v !== '0';
    if (si.op === 'distinto') return v !== '' && v !== si.valor;
    return v === si.valor;
  });
}

function columna_(c) {
  return String(c.col || c.etiqueta || c.id).slice(0, 90);
}


/* ------------------------------------------------------------------ */
/*  Sesiones                                                           */
/* ------------------------------------------------------------------ */

function iniciarSesion(p) {
  const correo = String(p.correo || '').trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const llave = 'int_' + correo;
  const intentos = Number(cache.get(llave) || 0);
  if (intentos >= 5) throw new Error('Demasiados intentos fallidos. Espere 15 minutos e intente de nuevo.');

  const u = buscarUsuario_(correo);
  if (!u || u.activo !== 'Sí' || hashClave_(String(p.clave || ''), u.sal) !== u.clave) {
    cache.put(llave, String(intentos + 1), 900);
    throw new Error('Correo o contraseña incorrectos.');
  }
  cache.remove(llave);

  const token = Utilities.getUuid() + Utilities.getUuid();
  const datos = { correo: u.correo, nombre: u.nombre, rol: u.rol };
  cache.put('ses_' + token, JSON.stringify(datos), DURACION_SESION);
  hoja_(HOJA_USUARIOS).getRange(u.fila, 8).setValue(ahora_());
  bitacora_(u.correo, 'Inicio de sesión', '');
  datos.token = token;
  return datos;
}

function cerrarSesion(p) {
  CacheService.getScriptCache().remove('ses_' + p.token);
  return true;
}

function sesion_(token) {
  const cache = CacheService.getScriptCache();
  const guardada = token && cache.get('ses_' + token);
  if (!guardada) throw new Error('SESION_VENCIDA');
  cache.put('ses_' + token, guardada, DURACION_SESION);
  return JSON.parse(guardada);
}

function soloAdmin_(token) {
  const u = sesion_(token);
  if (u.rol !== 'admin') throw new Error('Esta acción solo la puede hacer un administrador.');
  return u;
}


/* ------------------------------------------------------------------ */
/*  Panel                                                              */
/* ------------------------------------------------------------------ */

function datosPanel(p) {
  const u = sesion_(p.token);
  const libro = libro_();
  const encuestas = {};
  ENCUESTAS.forEach(function (id) {
    const def = encuesta_(id);
    const hoja = libro.getSheetByName(def.hoja);
    const valores = hoja && hoja.getLastRow() > 0 ? hoja.getDataRange().getDisplayValues() : [COLUMNAS_FIJAS];
    encuestas[id] = {
      definicion: def,
      encabezados: valores[0],
      filas: valores.slice(1).filter(function (f) { return f[0]; })
    };
  });

  const props = PropertiesService.getScriptProperties();
  return {
    usuario: u,
    encuestas: encuestas,
    sitio: leerConfig_('sitio') || sitioPredeterminado_(),
    estados: ESTADOS,
    hojaUrl: libro.getUrl(),
    carpetaUrl: DriveApp.getFolderById(config_().ID_CARPETA).getUrl(),
    ultimaCopia: props.getProperty('ULTIMA_COPIA') || '',
    generado: ahora_()
  };
}

function actualizarEstado(p) {
  const u = sesion_(p.token);
  if (ESTADOS.indexOf(p.estado) === -1) throw new Error('Estado no válido.');
  const enc = encuesta_(p.encuesta);
  const hoja = hoja_(enc.hoja);
  const enc_ = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
  const celda = hoja.getRange(2, 1, Math.max(hoja.getLastRow() - 1, 1), 1)
    .createTextFinder(p.radicado).matchEntireCell(true).findNext();
  if (!celda) throw new Error('No se encontró el radicado ' + p.radicado + '.');

  const fecha = ahora_();
  const poner = function (col, valor) {
    const i = enc_.indexOf(col);
    if (i > -1) hoja.getRange(celda.getRow(), i + 1).setValue(valor);
  };
  poner('Estado', p.estado);
  poner('Observaciones', valorCelda_(String(p.observaciones || '').slice(0, 2000)));
  poner('Revisado por', u.nombre);
  poner('Fecha de revisión', fecha);
  bitacora_(u.correo, 'Cambio de estado', enc.titulo + ': ' + p.radicado + ' > ' + p.estado);
  return { estado: p.estado, revisadoPor: u.nombre, fechaRevision: fecha };
}

function guardarEncuesta(p) {
  const u = soloAdmin_(p.token);
  const actual = encuesta_(p.encuesta);
  const nueva = limpiarEncuesta_(p.definicion, actual);
  guardarConfig_('respaldo_' + actual.id, actual, u.correo);
  guardarConfig_('encuesta_' + actual.id, nueva, u.correo);
  if (!libro_().getSheetByName(nueva.hoja)) prepararHoja_(libro_(), nueva.hoja, COLUMNAS_FIJAS);
  bitacora_(u.correo, 'Encuesta modificada', nueva.titulo + (nueva.activa ? ' (activa)' : ' (desactivada)'));
  return nueva;
}

function restaurarEncuesta(p) {
  const u = soloAdmin_(p.token);
  const actual = encuesta_(p.encuesta);
  const destino = p.cual === 'original'
    ? encuestasPredeterminadas_()[actual.id]
    : leerConfig_('respaldo_' + actual.id);
  if (!destino) throw new Error('No hay una versión anterior guardada.');
  destino.hoja = actual.hoja;   // las respuestas siguen en la misma pestaña
  guardarConfig_('respaldo_' + actual.id, actual, u.correo);
  guardarConfig_('encuesta_' + actual.id, destino, u.correo);
  bitacora_(u.correo, 'Encuesta restaurada', actual.titulo + ' > ' + (p.cual === 'original' ? 'original' : 'versión anterior'));
  return destino;
}

/** Revisa la estructura que llega del editor antes de guardarla. */
function limpiarEncuesta_(def, actual) {
  if (!def || !Array.isArray(def.pasos) || !def.pasos.length) throw new Error('La encuesta debe tener al menos una sección.');
  const txt = function (v, max) { return String(v == null ? '' : v).slice(0, max || 300); };
  const ids = {};
  const cols = {};
  const salida = {
    id: actual.id,
    hoja: actual.hoja,
    titulo: txt(def.titulo, 120) || actual.titulo,
    descripcion: txt(def.descripcion, 600),
    tiempoEstimado: txt(def.tiempoEstimado, 60),
    boton: txt(def.boton, 60) || 'Responder',
    mensajeFinal: txt(def.mensajeFinal, 600),
    activa: !!def.activa,
    pasos: []
  };

  def.pasos.forEach(function (paso, i) {
    const pid = txt(paso.id, 40) || 'p' + i;
    const nuevoPaso = { id: pid, titulo: txt(paso.titulo, 150) || 'Sección ' + (i + 1), intro: txt(paso.intro, 600), campos: [] };
    if (paso.si && paso.si.campos && paso.si.campos.length) nuevoPaso.si = limpiarSi_(paso.si);
    (paso.campos || []).forEach(function (c) {
      if (TIPOS.indexOf(c.tipo) === -1) throw new Error('Tipo de pregunta no válido: ' + c.tipo);
      let id = txt(c.id, 40).replace(/[^A-Za-z0-9]/g, '') || 'c' + Utilities.getUuid().slice(0, 6);
      while (ids[id]) id += 'x';
      ids[id] = true;
      const campo = { id: id, tipo: c.tipo };
      ['etiqueta', 'ayuda', 'placeholder', 'mensaje', 'minEtiqueta', 'maxEtiqueta', 'defecto', 'patron'].forEach(function (k) {
        if (c[k]) campo[k] = txt(c[k], 400);
      });
      if (c.texto) campo.texto = txt(c.texto, 20000);
      if (c.req) campo.req = true;
      if (c.multiple) campo.multiple = true;
      if (c.mide === 'importancia') campo.mide = 'importancia';
      if (Array.isArray(c.etiquetas) && c.etiquetas.length === 5) campo.etiquetas = c.etiquetas.map(function (x) { return txt(x, 60); });
      if (c.ancho === 'completo') campo.ancho = 'completo';
      if (Array.isArray(c.opciones)) campo.opciones = c.opciones.map(function (o) { return txt(o, 200); }).filter(String).slice(0, 60);
      if (c.si && c.si.campos && c.si.campos.length) campo.si = limpiarSi_(c.si);
      if (SIN_DATO.indexOf(c.tipo) === -1) {
        let col = txt(c.col || c.etiqueta || c.texto || id, 90);
        if (COLUMNAS_FIJAS.indexOf(col) > -1) col += ' (respuesta)';
        while (cols[col]) col += ' 2';
        cols[col] = true;
        campo.col = col;
      }
      nuevoPaso.campos.push(campo);
    });
    salida.pasos.push(nuevoPaso);
  });
  return salida;
}

function limpiarSi_(si) {
  return {
    campos: si.campos.map(String).slice(0, 10),
    op: ['igual', 'distinto', 'lleno'].indexOf(si.op) > -1 ? si.op : 'igual',
    valor: String(si.valor || '').slice(0, 200)
  };
}

function guardarSitio(p) {
  const u = soloAdmin_(p.token);
  const s = p.sitio;
  if (!s || typeof s !== 'object') throw new Error('Contenido no válido.');
  const texto = JSON.stringify(s);
  if (texto.length > 60000) throw new Error('El contenido de la página es demasiado largo.');
  guardarConfig_('respaldo_sitio', leerConfig_('sitio'), u.correo);
  guardarConfig_('sitio', s, u.correo);
  bitacora_(u.correo, 'Página pública modificada', '');
  return s;
}


/* ------------------------------------------------------------------ */
/*  Usuarios                                                           */
/* ------------------------------------------------------------------ */

function listarUsuarios(p) {
  soloAdmin_(p.token);
  return leerUsuarios_().map(function (u) {
    return { correo: u.correo, nombre: u.nombre, rol: u.rol, activo: u.activo, ultimo: u.ultimo };
  });
}

function guardarUsuario(p) {
  const admin = soloAdmin_(p.token);
  const d = p.usuario || {};
  const correo = String(d.correo || '').trim().toLowerCase();
  const existente = buscarUsuario_(correo);
  if (!existente) {
    crearUsuario(correo, String(d.nombre || '').slice(0, 80), d.rol, d.clave);
    bitacora_(admin.correo, 'Usuario creado', correo);
    return listarUsuarios(p);
  }
  if (ROLES.indexOf(d.rol) === -1) throw new Error('Rol no válido.');
  const hoja = hoja_(HOJA_USUARIOS);
  hoja.getRange(existente.fila, 2, 1, 2).setValues([[String(d.nombre || existente.nombre).slice(0, 80), d.rol]]);
  if (d.clave) {
    validarClave_(d.clave);
    const sal = Utilities.getUuid();
    hoja.getRange(existente.fila, 5, 1, 2).setValues([[sal, hashClave_(d.clave, sal)]]);
  }
  bitacora_(admin.correo, 'Usuario actualizado', correo);
  return listarUsuarios(p);
}

function cambiarActivoUsuario(p) {
  const admin = soloAdmin_(p.token);
  if (String(p.correo).toLowerCase() === admin.correo) throw new Error('No puede desactivar su propio usuario.');
  const u = buscarUsuario_(p.correo);
  if (!u) throw new Error('Usuario no encontrado.');
  hoja_(HOJA_USUARIOS).getRange(u.fila, 4).setValue(p.activo ? 'Sí' : 'No');
  bitacora_(admin.correo, p.activo ? 'Usuario activado' : 'Usuario desactivado', u.correo);
  return listarUsuarios(p);
}

function cambiarMiClave(p) {
  const s = sesion_(p.token);
  const u = buscarUsuario_(s.correo);
  if (!u || hashClave_(String(p.actual || ''), u.sal) !== u.clave) throw new Error('La contraseña actual no es correcta.');
  validarClave_(p.nueva);
  const sal = Utilities.getUuid();
  hoja_(HOJA_USUARIOS).getRange(u.fila, 5, 1, 2).setValues([[sal, hashClave_(p.nueva, sal)]]);
  bitacora_(s.correo, 'Cambio de contraseña', '');
  return true;
}


/* ------------------------------------------------------------------ */
/*  Copias de seguridad                                                */
/* ------------------------------------------------------------------ */

/** Se ejecuta sola cada día. Copia la hoja completa y conserva las últimas 30. */
function copiaDeSeguridad() {
  const props = PropertiesService.getScriptProperties();
  const raiz = DriveApp.getFolderById(config_().ID_CARPETA);
  const carpeta = subcarpeta_(raiz, 'Copias de seguridad');
  const nombre = 'Copia ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH.mm') + ' - EPL encuestas';
  const copia = DriveApp.getFileById(config_().ID_HOJA).makeCopy(nombre, carpeta);

  const copias = [];
  const it = carpeta.getFiles();
  while (it.hasNext()) copias.push(it.next());
  copias.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  copias.slice(COPIAS_A_CONSERVAR).forEach(function (f) { f.setTrashed(true); });

  props.setProperty('ULTIMA_COPIA', ahora_());
  return copia.getUrl();
}

function copiaAhora(p) {
  const u = soloAdmin_(p.token);
  const url = copiaDeSeguridad();
  bitacora_(u.correo, 'Copia de seguridad manual', '');
  return { url: url, fecha: ahora_() };
}


/* ------------------------------------------------------------------ */
/*  Apoyo                                                              */
/* ------------------------------------------------------------------ */

function config_() {
  const p = PropertiesService.getScriptProperties().getProperties();
  if (!p.ID_HOJA || !p.ID_CARPETA) throw new Error('El servidor aún no está configurado. Ejecute instalar() desde el editor.');
  return p;
}

function libro_() { return SpreadsheetApp.openById(config_().ID_HOJA); }

function hoja_(nombre) {
  const h = libro_().getSheetByName(nombre);
  if (!h) throw new Error('No existe la pestaña ' + nombre + '. Ejecute instalar() de nuevo.');
  return h;
}

function prepararHoja_(libro, nombre, encabezados) {
  let hoja = libro.getSheetByName(nombre);
  if (!hoja) hoja = libro.insertSheet(nombre);
  if (hoja.getLastRow() === 0) {
    hoja.getRange(1, 1, 1, encabezados.length).setValues([encabezados])
      .setFontWeight('bold').setBackground('#1F3D7A').setFontColor('#FFFFFF');
    hoja.setFrozenRows(1);
  }
  return hoja;
}

function subcarpeta_(padre, nombre) {
  nombre = String(nombre).replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 120) || 'Sin nombre';
  const it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}

function expediente_(radicado, token) {
  const exp = JSON.parse(CacheService.getScriptCache().get('exp_' + radicado) || 'null');
  if (!exp || exp.token !== token) throw new Error('EXPEDIENTE_VENCIDO');
  return exp;
}

function nuevoRadicado_() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += letras.charAt(Math.floor(Math.random() * letras.length));
  return 'EPL-' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + s;
}

function ahora_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }

/** Agrega las columnas que falten y escribe la fila en el orden de los encabezados. */
function escribirFila_(hoja, obj) {
  let enc = hoja.getRange(1, 1, 1, Math.max(hoja.getLastColumn(), 1)).getValues()[0].map(String);
  const faltan = Object.keys(obj).filter(function (k) { return enc.indexOf(k) === -1; });
  if (faltan.length) {
    const necesarias = enc.length + faltan.length;
    if (necesarias > hoja.getMaxColumns()) hoja.insertColumnsAfter(hoja.getMaxColumns(), necesarias - hoja.getMaxColumns());
    hoja.getRange(1, enc.length + 1, 1, faltan.length).setValues([faltan])
      .setFontWeight('bold').setBackground('#1F3D7A').setFontColor('#FFFFFF');
    enc = enc.concat(faltan);
  }
  hoja.appendRow(enc.map(function (k) { return Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : ''; }));
}

/** Textos que empiezan por =, +, -, @ o número van con apóstrofo para que Sheets no los convierta. */
function valorCelda_(v) {
  if (typeof v === 'number' && isFinite(v)) return v;
  const t = String(v == null ? '' : v).trim().slice(0, 5000);
  return /^[=+\-@0-9]/.test(t) ? "'" + t : t;
}

function esPdf_(bytes) {
  const lim = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i <= lim; i++) {
    if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) return true;
  }
  return false;
}

function hashClave_(clave, sal) {
  let h = sal + ':' + clave;
  for (let i = 0; i < 250; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + sal, Utilities.Charset.UTF_8));
  }
  return h;
}

function validarClave_(clave) {
  clave = String(clave || '');
  if (clave.length < 8 || !/[0-9]/.test(clave) || !/[A-Za-z]/.test(clave)) {
    throw new Error('La contraseña debe tener mínimo 8 caracteres, con letras y números.');
  }
}

function leerUsuarios_() {
  return hoja_(HOJA_USUARIOS).getDataRange().getValues().slice(1).map(function (f, i) {
    return {
      fila: i + 2, correo: String(f[0]).toLowerCase(), nombre: String(f[1]), rol: String(f[2]),
      activo: String(f[3]), sal: String(f[4]), clave: String(f[5]),
      ultimo: f[7] instanceof Date ? Utilities.formatDate(f[7], TZ, 'yyyy-MM-dd HH:mm') : String(f[7] || '')
    };
  }).filter(function (u) { return u.correo; });
}

function buscarUsuario_(correo) {
  correo = String(correo || '').trim().toLowerCase();
  return leerUsuarios_().filter(function (u) { return u.correo === correo; })[0] || null;
}

function bitacora_(usuario, accion, detalle) {
  try { hoja_(HOJA_BITACORA).appendRow([ahora_(), usuario, accion, detalle]); }
  catch (e) { console.warn('Bitácora: ' + e.message); }
}

function avisar_(enc, fila, resp) {
  const destino = PropertiesService.getScriptProperties().getProperty('CORREO_AVISOS');
  if (!destino) return;
  try {
    const nombre = String(resp.nombre || 'Sin nombre');
    MailApp.sendEmail({
      to: destino,
      subject: enc.titulo + ': ' + nombre + ' (' + fila['Radicado'] + ')',
      htmlBody: '<p>Llegó una respuesta nueva de <b>' + enc.titulo + '</b>.</p>' +
        '<p><b>Cliente:</b> ' + nombre + '<br><b>Radicado:</b> ' + fila['Radicado'] +
        (fila['Documentos cargados'] ? '<br><b>Documentos:</b> ' + fila['Documentos cargados'] : '') + '</p>' +
        (fila['Carpeta de soportes'] ? '<p><a href="' + fila['Carpeta de soportes'] + '">Abrir carpeta de soportes</a></p>' : '')
    });
  } catch (e) {
    console.warn('Aviso por correo: ' + e.message);
  }
}
