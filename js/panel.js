/* Panel del equipo: acceso, tableros y respuestas */
'use strict';

var pn = {
  pestana: 'actualizacion',
  subvista: { actualizacion: 'resumen', satisfaccion: 'resumen' },
  periodo: 'todo',
  tipoFiltro: '',
  filtros: {
    actualizacion: { texto: '', estado: '', tipo: '', nivel: '', vigentes: true },
    satisfaccion: { texto: '', estado: '', tipo: '', nivel: '', vigentes: false }
  }
};

var ESTILO_ESTADO = {
  'Pendiente': ['e-pendiente', '#9A6410'],
  'En revisión': ['e-revision', '#1F3D7A'],
  'Requiere ajustes': ['e-ajustes', '#5B3A8C'],
  'Aprobado': ['e-aprobado', '#367A1C'],
  'Rechazado': ['e-rechazado', '#B83227']
};
var ESTILO_NIVEL = { 'Alta': 'n-alta', 'Media': 'n-media', 'Baja': 'n-baja' };
var FIJAS = ['Radicado', 'Fecha de registro', 'Estado', 'Observaciones', 'Revisado por', 'Fecha de revisión', 'Carpeta de soportes', 'Documentos cargados'];

function chipEstado(e) {
  var s = ESTILO_ESTADO[e] || ['n-baja', '#59647A'];
  return el('span', { class: 'chip ' + s[0] }, el('span', { class: 'punto', style: 'background:' + s[1] }), e || 'Sin estado');
}
function chipNivel(n) { return el('span', { class: 'chip ' + ESTILO_NIVEL[n] }, n); }
function esSi(v) { return /^s[ií]/i.test(String(v || '').trim()); }


/* ============================== acceso ============================== */

function mostrarEquipo() {
  if (st.sesion) return vistaPanel();
  vistaAcceso();
}

function vistaAcceso() {
  var app = $('#app');
  app.innerHTML = '';
  var error = el('p', { class: 'mensaje-error', role: 'alert' });
  var boton = el('button', { type: 'submit', class: 'btn btn-primario btn-grande' }, 'Ingresar');

  agregar(app, el('div', { class: 'acceso' },
    el('section', { class: 'acceso-form' },
      el('img', { src: LOGO, alt: 'EPL', style: 'width:150px' }),
      el('form', { onsubmit: function (e) {
        e.preventDefault();
        error.textContent = '';
        boton.disabled = true;
        boton.textContent = 'Ingresando…';
        api('iniciarSesion', { correo: $('#correo').value, clave: $('#clave').value }).then(function (s) {
          st.sesion = s;
          guardarLocal(CLAVE_SESION, s, true);
          vistaPanel();
        }).catch(function (err) {
          error.textContent = err.message;
          boton.disabled = false;
          boton.textContent = 'Ingresar';
        });
      } },
        el('h1', null, 'Panel de encuestas'),
        el('p', { class: 'sub' }, 'Ingrese con el usuario que le asignó el administrador.'),
        el('div', { class: 'campo' }, el('label', { for: 'correo' }, 'Correo corporativo'),
          el('input', { id: 'correo', type: 'email', class: 'entrada', autocomplete: 'username', required: true })),
        el('div', { class: 'campo' }, el('label', { for: 'clave' }, 'Contraseña'),
          el('input', { id: 'clave', type: 'password', class: 'entrada', autocomplete: 'current-password', required: true })),
        error, boton,
        el('button', { type: 'button', class: 'enlace', style: 'align-self:flex-start', onclick: function () { irA('#/'); } }, 'Volver al inicio'))),
    el('aside', { class: 'acceso-lado', 'aria-hidden': 'true' }, mosaico([]))));
  $('#correo').focus();
}

function cerrarSesion() {
  if (st.sesion) api('cerrarSesion', { token: st.sesion.token }).catch(function () {});
  st.sesion = null;
  st.panel = null;
  guardarLocal(CLAVE_SESION, null, true);
  vistaAcceso();
}

function errorPanel(e) {
  if (/SESION_VENCIDA/.test(e.message)) {
    avisar('Su sesión terminó. Ingrese de nuevo.', 'error');
    return cerrarSesion();
  }
  avisar(e.message, 'error');
}


/* =============================== marco =============================== */

function pestanasPanel() {
  var admin = st.sesion.rol === 'admin';
  return [
    ['actualizacion', 'Actualización de datos'],
    ['satisfaccion', 'Satisfacción'],
    admin ? ['encuestas', 'Encuestas'] : null,
    admin ? ['pagina', 'Página pública'] : null,
    ['equipo', admin ? 'Equipo' : 'Mi cuenta']
  ].filter(Boolean);
}

function vistaPanel() {
  var app = $('#app');
  app.innerHTML = '';
  window.scrollTo(0, 0);
  var s = st.sesion;
  agregar(app, el('div', { class: 'panel' },
    el('header', { class: 'barra' },
      el('img', { src: LOGO_MARCA, alt: 'EPL', class: 'barra-logo' }),
      el('nav', { class: 'pestanas', role: 'tablist' }, pestanasPanel().map(function (p) {
        return el('button', { role: 'tab', 'aria-selected': pn.pestana === p[0] ? 'true' : 'false', onclick: function () {
          if (typeof hayCambiosSinGuardar === 'function' && hayCambiosSinGuardar() && !confirm('Tiene cambios sin guardar. ¿Salir de todas formas?')) return;
          pn.pestana = p[0];
          vistaPanel();
        } }, p[1]);
      })),
      el('div', { class: 'usuario empuje' },
        el('span', null, el('b', null, s.nombre), ' ', s.rol === 'admin' ? 'administrador' : 'analista'),
        el('button', { class: 'btn btn-secundario btn-chico', onclick: function () { window.open(location.pathname + '#/', '_blank'); } }, 'Ver página'),
        el('button', { class: 'btn btn-secundario btn-chico', onclick: cerrarSesion }, 'Salir'))),
    el('main', { class: 'lienzo', id: 'lienzo' },
      el('div', { class: 'cargando' }, el('div', { class: 'giro', html: ICONOS.estrella }), 'Cargando la información…'))));

  if (st.panel) return pintarPestana();
  cargarPanel();
}

function cargarPanel() {
  return apiPanel('datosPanel').then(function (d) {
    st.panel = d;
    aplicarColores(d.sitio.colores);
    Object.keys(d.encuestas).forEach(function (id) {
      d.encuestas[id].registros = prepararRegistros(d.encuestas[id]);
    });
    if (ruta().partes[0] === 'equipo') pintarPestana();
  }).catch(errorPanel);
}

function recargarPanel() {
  st.panel = null;
  vistaPanel();
}

function pintarPestana() {
  var lienzo = $('#lienzo');
  if (!lienzo) return;
  lienzo.innerHTML = '';
  var p = pn.pestana;
  if (p === 'encuestas') return pintarEncuestasAdmin(lienzo);
  if (p === 'pagina') return pintarEditorPagina(lienzo);
  if (p === 'equipo') return pintarEquipo(lienzo);
  if (pn.subvista[p] === 'respuestas') return pintarRespuestas(lienzo, p);
  if (p === 'satisfaccion') return pintarResumenSatisfaccion(lienzo);
  pintarResumenActualizacion(lienzo);
}

function cabecera(tituloTexto, extra, encId) {
  return el('div', { class: 'lienzo-cabecera' },
    el('div', null,
      el('h1', null, tituloTexto),
      st.panel ? el('p', { class: 'actualizado' }, 'Datos al ' + fechaCorta(st.panel.generado) + ', ' + st.panel.generado.slice(11) + '. ',
        el('button', { class: 'enlace', style: 'font-size:13.5px;padding:0', onclick: recargarPanel }, 'Actualizar')) : null),
    encId ? el('div', { class: 'subvistas', role: 'group' }, [['resumen', 'Resumen'], ['respuestas', 'Respuestas']].map(function (s) {
      return el('button', { 'aria-pressed': pn.subvista[encId] === s[0] ? 'true' : 'false', onclick: function () { pn.subvista[encId] = s[0]; pintarPestana(); } }, s[1]);
    })) : null,
    extra ? el('div', { class: 'filtros' }, extra) : null);
}


/* =========================== registros =========================== */

/** Convierte las filas de la hoja en registros con los datos por id de pregunta. */
function prepararRegistros(enc) {
  var def = enc.definicion;
  var campos = [];
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (esDato(c)) campos.push(c); }); });
  var idx = {};
  enc.encabezados.forEach(function (h, i) { idx[h] = i; });
  var porCol = {};
  campos.forEach(function (c) { porCol[c.col] = c; });

  var regs = enc.filas.map(function (f) {
    var r = { fila: f };
    var val = function (col) { return idx[col] == null ? '' : String(f[idx[col]] || ''); };
    var d = {};
    campos.forEach(function (c) {
      var v = val(c.col).trim();
      if (c.tipo === 'casillas') d[c.id] = v ? v.split(/,\s*/) : [];
      else d[c.id] = v;
    });
    r.d = d;
    r.vis = visibilidad(def, d);
    r.radicado = val('Radicado');
    r.fecha = fechaDe(val('Fecha de registro'));
    r.estado = val('Estado') || 'Pendiente';
    r.rev = { observaciones: val('Observaciones'), revisadoPor: val('Revisado por'), fechaRevision: val('Fecha de revisión') };
    r.carpeta = val('Carpeta de soportes');
    r.docs = Number(val('Documentos cargados')) || 0;
    var primerTexto = campos.filter(function (c) { return c.tipo === 'texto'; })[0];
    r.nombre = d.nombre || (primerTexto ? d[primerTexto.id] : '') || '(sin nombre)';
    r.idCliente = String(d.numeroId || r.nombre).replace(/[^0-9A-Za-z]/g, '').toLowerCase();

    r.archivos = {};
    campos.filter(function (c) { return c.tipo === 'archivo'; }).forEach(function (c) {
      r.archivos[c.id] = (val(c.col).match(/https?:\/\/[^\s,]+/g) || []);
    });
    r.faltantes = campos.filter(function (c) { return c.tipo === 'archivo' && c.req && r.vis[c.id] && !r.archivos[c.id].length; })
      .map(function (c) { return c.etiqueta; });
    r.completo = !r.faltantes.length;

    // Calificaciones (encuesta de satisfacción)
    var notas = campos.filter(function (c) { return c.tipo === 'escala' && c.mide !== 'importancia'; }).map(function (c) { return Number(d[c.id]); }).filter(function (n) { return n > 0; });
    r.promedio = notas.length ? notas.reduce(function (a, b) { return a + b; }, 0) / notas.length : null;
    var campoNps = campos.filter(function (c) { return c.tipo === 'nps'; })[0];
    r.nps = campoNps && d[campoNps.id] !== '' ? Number(d[campoNps.id]) : null;

    // Atención para debida diligencia (actualización de datos)
    r.tipo = /jur[ií]dica/i.test(d.tipoPersona || '') ? 'Persona jurídica' : (d.tipoPersona ? 'Persona natural' : '');
    r.ciudad = d.ciudad || '';
    r.ingresos = Number(String(d.ingresos || '').replace(/[^\d]/g, '')) || 0;
    r.pep = ['pepRecursos', 'pepCargo', 'pepReconocimiento', 'pepVinculo'].some(function (k) { return esSi(d[k]); });
    r.moneda = esSi(d.monedaExtranjera);
    r.motivos = [];
    if (def.id === 'satisfaccion') {
      if ((r.promedio != null && r.promedio < 3) || (r.nps != null && r.nps <= 6)) r.motivos.push('Calificación baja');
      r.nivel = r.motivos.length ? 'Alta' : (r.promedio != null && r.promedio < 4 ? 'Media' : 'Baja');
    } else {
      if (r.pep) r.motivos.push('Declaró condición PEP');
      if (r.moneda) r.motivos.push('Opera en moneda extranjera');
      if (!r.completo) r.motivos.push('Faltan documentos obligatorios');
      r.nivel = r.pep ? 'Alta' : (r.motivos.length ? 'Media' : 'Baja');
    }
    return r;
  });

  var grupos = {};
  regs.forEach(function (r) { var k = r.idCliente || r.radicado; (grupos[k] = grupos[k] || []).push(r); });
  Object.keys(grupos).forEach(function (k) {
    var g = grupos[k].sort(function (a, b) { return (b.fecha || 0) - (a.fecha || 0); });
    g.forEach(function (r, i) { r.vigente = i === 0; r.versiones = g.length; r.grupo = g; });
  });
  return regs.sort(function (a, b) { return (b.fecha || 0) - (a.fecha || 0); });
}

function filtrarPeriodo(regs) {
  var dias = { '30': 30, '90': 90, '365': 365 }[pn.periodo];
  var desde = dias ? Date.now() - dias * 864e5 : 0;
  return regs.filter(function (r) {
    return (!desde || (r.fecha && r.fecha.getTime() >= desde)) && (!pn.tipoFiltro || r.tipo === pn.tipoFiltro);
  });
}

function filtroPeriodo(conTipo) {
  return [
    el('div', { class: 'segmentos', role: 'group', 'aria-label': 'Periodo' },
      [['todo', 'Todo'], ['365', '12 meses'], ['90', '90 días'], ['30', '30 días']].map(function (p) {
        return el('button', { 'aria-pressed': pn.periodo === p[0] ? 'true' : 'false', onclick: function () { pn.periodo = p[0]; pintarPestana(); } }, p[1]);
      })),
    conTipo ? el('select', { class: 'entrada', 'aria-label': 'Tipo de persona', value: pn.tipoFiltro,
      onchange: function (e) { pn.tipoFiltro = e.target.value; pintarPestana(); } },
      el('option', { value: '' }, 'Todos los tipos'),
      el('option', { value: 'Persona natural' }, 'Persona natural'),
      el('option', { value: 'Persona jurídica' }, 'Persona jurídica')) : null
  ];
}


/* ------------------------------ gráficos ------------------------------ */

function indicador(valor, nombre, detalle, destacado) {
  return el('div', { class: 'indicador' + (destacado ? ' destacado' : '') },
    el('div', { class: 'valor' }, valor), el('div', { class: 'nombre' }, nombre), el('div', { class: 'detalle' }, detalle));
}

function bloque(tituloTexto, bajada, ancho, cuerpo) {
  return el('section', { class: 'bloque' + (ancho !== 4 ? ' ancho-' + ancho : '') },
    el('h2', null, tituloTexto), bajada ? el('p', { class: 'bajada' }, bajada) : null, el('div', { class: 'bloque-cuerpo' }, cuerpo));
}

function serieMensual(regs) {
  var hoy = new Date();
  var meses = [];
  for (var m = 11; m >= 0; m--) {
    var d = new Date(hoy.getFullYear(), hoy.getMonth() - m, 1);
    meses.push({ y: d.getFullYear(), m: d.getMonth(), valor: 0 });
  }
  regs.forEach(function (r) {
    if (!r.fecha) return;
    var b = meses.find(function (x) { return x.y === r.fecha.getFullYear() && x.m === r.fecha.getMonth(); });
    if (b) b.valor++;
  });
  return meses.map(function (x) { return { etiqueta: MESES[x.m], largo: MESES[x.m] + ' ' + x.y, valor: x.valor }; });
}

function graficoColumnas(datos) {
  var max = Math.max.apply(null, datos.map(function (d) { return d.valor; }).concat([1]));
  var tope = Math.max(2, Math.ceil(max / 2) * 2);
  var iMax = datos.findIndex(function (d) { return d.valor === max; });
  var caja = el('div', { class: 'columnas' });
  [0, .5, 1].forEach(function (f) {
    caja.appendChild(el('div', { class: 'guia', style: 'bottom:calc(26px + (100% - 44px) * ' + f + ')' }, el('span', null, numero(Math.round(tope * f)))));
  });
  datos.forEach(function (d, i) {
    var mostrarValor = d.valor && (i === iMax || i === datos.length - 1);
    caja.appendChild(el('div', { class: 'columna', 'data-tip': d.largo + ': ' + numero(d.valor) + (d.valor === 1 ? ' respuesta' : ' respuestas') },
      el('div', { class: 'columna-barra', style: 'height:' + (d.valor / tope * 100) + '%' }),
      mostrarValor ? el('span', { class: 'columna-valor', style: 'bottom:' + (d.valor / tope * 100) + '%' }, numero(d.valor)) : null,
      el('span', { class: 'columna-eje' }, d.etiqueta)));
  });
  return caja;
}

function graficoBarras(datos, total, opciones) {
  opciones = opciones || {};
  if (!datos.length || !total) return el('p', { class: 'vacio' }, 'Sin datos en este periodo.');
  var max = opciones.maximo || Math.max.apply(null, datos.map(function (d) { return d.valor; }).concat([1]));
  return el('div', { class: 'barras' }, datos.map(function (d) {
    var p = pct(d.valor, total);
    var ancho = opciones.porcentaje ? p : d.valor / max * 100;
    var texto = opciones.formato ? opciones.formato(d) : (opciones.porcentaje ? p + ' %' : numero(d.valor));
    return el('div', { class: 'barra-fila' + (d.accion ? ' accion' : ''), onclick: d.accion || null,
      'data-tip': d.tip || (d.etiqueta + ': ' + numero(d.valor) + ' de ' + numero(total) + ' (' + p + ' %)') },
      el('span', { class: 'etq' }, d.punto ? el('span', { class: 'punto', style: 'background:' + d.color }) : null, d.etiqueta),
      el('span', { class: 'num' }, texto, opciones.porcentaje ? el('small', null, numero(d.valor)) : null),
      el('div', { class: 'pista' }, el('div', { style: 'width:' + ancho + '%;background:' + (d.color || 'var(--azul)') + (d.valor ? '' : ';min-width:0') })));
  }));
}

function graficoDividido(partes, total) {
  if (!total) return el('p', { class: 'vacio' }, 'Sin datos en este periodo.');
  return el('div', null,
    el('div', { class: 'dividida' }, partes.filter(function (p) { return p.valor; }).map(function (p) {
      return el('div', { style: 'flex:' + p.valor + ';background:' + p.color, 'data-tip': p.etiqueta + ': ' + numero(p.valor) + ' (' + pct(p.valor, total) + ' %)' });
    })),
    el('div', { class: 'leyenda' }, partes.map(function (p) {
      return el('div', { class: 'leyenda-item' }, el('span', { class: 'muestra', style: 'background:' + p.color }), p.etiqueta,
        el('span', { class: 'num' }, numero(p.valor), el('small', null, pct(p.valor, total) + ' %')));
    })));
}

function topConteo(regs, clave, max) {
  var c = {};
  regs.forEach(function (r) {
    [].concat(clave(r)).forEach(function (k) { if (k) c[k] = (c[k] || 0) + 1; });
  });
  var lista = Object.keys(c).map(function (k) { return { etiqueta: k, valor: c[k] }; }).sort(function (a, b) { return b.valor - a.valor; });
  if (lista.length > max) {
    var resto = lista.slice(max - 1).reduce(function (s, x) { return s + x.valor; }, 0);
    lista = lista.slice(0, max - 1).concat([{ etiqueta: 'Otras', valor: resto, color: '#8C95A7' }]);
  }
  return lista;
}

function puntos(n) {
  var caja = el('span', { class: 'puntos', 'aria-label': decimal(n) + ' de 5' });
  for (var i = 1; i <= 5; i++) caja.appendChild(el('span', { class: i <= Math.round(n) ? '' : 'apagado', html: ICONOS.estrella }));
  return caja;
}

function vacioEncuesta(enc) {
  return el('div', { class: 'bloque', style: 'text-align:center;padding:56px 24px' },
    el('h2', { style: 'font-size:19px' }, 'Aún no hay respuestas'),
    el('p', { class: 'bajada', style: 'margin:8px auto 22px;max-width:46ch' },
      enc.definicion.activa ? 'Comparta el enlace de la encuesta. Cada respuesta aparecerá aquí.' : 'Esta encuesta está desactivada. Actívela en la pestaña Encuestas para empezar a recibir respuestas.'),
    botonCopiar('#/encuesta/' + enc.definicion.id, 'Copiar enlace de la encuesta'));
}

function botonCopiar(hash, texto) {
  return el('button', { class: 'btn btn-primario', onclick: function () {
    var enlace = location.origin + location.pathname + hash;
    (navigator.clipboard ? navigator.clipboard.writeText(enlace) : Promise.reject())
      .then(function () { avisar('Enlace copiado.'); })
      .catch(function () { window.prompt('Copie el enlace:', enlace); });
  } }, texto);
}


/* ===================== tablero: actualización de datos ===================== */

function pintarResumenActualizacion(lienzo) {
  var enc = st.panel.encuestas.actualizacion;
  var todos = enc.registros;
  lienzo.appendChild(cabecera('Actualización de datos', filtroPeriodo(true), 'actualizacion'));
  if (!todos.length) return lienzo.appendChild(vacioEncuesta(enc));

  var vigentes = filtrarPeriodo(todos.filter(function (r) { return r.vigente; }));
  var enPeriodo = filtrarPeriodo(todos);
  var n = vigentes.length;
  var contar = function (fn) { return vigentes.filter(fn).length; };
  var pendientes = contar(function (r) { return r.estado === 'Pendiente' || r.estado === 'En revisión'; });
  var completos = contar(function (r) { return r.completo; });
  var juridicas = contar(function (r) { return r.tipo === 'Persona jurídica'; });

  lienzo.appendChild(el('section', { class: 'indicadores' },
    indicador(numero(n), 'Clientes', numero(enPeriodo.length) + ' formularios recibidos', true),
    indicador(numero(pendientes), 'Por revisar', 'pendientes o en revisión'),
    indicador(pct(completos, n) + ' %', 'Expedientes completos', numero(completos) + ' de ' + numero(n)),
    indicador(pct(juridicas, n) + ' %', 'Personas jurídicas', numero(juridicas) + ' empresas'),
    indicador(numero(contar(function (r) { return r.nivel === 'Alta'; })), 'Atención alta', 'clientes con condición PEP')));

  var rejilla = el('div', { class: 'rejilla' });
  lienzo.appendChild(rejilla);

  rejilla.appendChild(bloque('Formularios recibidos por mes', 'Últimos 12 meses, incluye actualizaciones', 8,
    graficoColumnas(serieMensual(todos.filter(function (r) { return !pn.tipoFiltro || r.tipo === pn.tipoFiltro; })))));
  rejilla.appendChild(bloque('Tipo de persona', 'Clientes vigentes', 4, graficoDividido([
    { etiqueta: 'Persona jurídica', valor: juridicas, color: 'var(--azul)' },
    { etiqueta: 'Persona natural', valor: contar(function (r) { return r.tipo === 'Persona natural'; }), color: 'var(--verde-logo)' }
  ], n)));
  rejilla.appendChild(bloque('Estado de revisión', 'Toque un estado para ver los clientes', 4,
    graficoBarras(st.panel.estados.map(function (e) {
      return { etiqueta: e, valor: contar(function (r) { return r.estado === e; }), color: ESTILO_ESTADO[e][1], punto: true,
        accion: function () { irARespuestas('actualizacion', { estado: e }); } };
    }), n)));
  rejilla.appendChild(bloque('Ciudades principales', 'Según la dirección comercial', 4,
    graficoBarras(topConteo(vigentes, function (r) { return titulo(r.ciudad); }, 7), n)));

  var rangos = [['Menos de $10 M', 0, 1e7], ['$10 M a $50 M', 1e7, 5e7], ['$50 M a $200 M', 5e7, 2e8], ['$200 M a $1.000 M', 2e8, 1e9], ['Más de $1.000 M', 1e9, Infinity]];
  rejilla.appendChild(bloque('Ingresos operacionales mensuales', 'Distribución de clientes por rango', 4,
    graficoBarras(rangos.map(function (g) {
      return { etiqueta: g[0], valor: contar(function (r) { return r.ingresos && r.ingresos >= g[1] && r.ingresos < g[2]; }) };
    }), n)));

  var perfil = [['Responsable de IVA', 'responsableIva'], ['Gran contribuyente', 'granContribuyente'], ['Régimen Simple', 'regimenSimple'],
    ['Autorretenedor de renta', 'autorretenedor'], ['Autorretenedor de ICA', 'autorretenedorIca'], ['ICA en otros municipios', 'icaOtros']];
  rejilla.appendChild(bloque('Perfil tributario', 'Porcentaje de clientes que respondió sí', 6,
    graficoBarras(perfil.map(function (p) { return { etiqueta: p[0], valor: contar(function (r) { return esSi(r.d[p[1]]); }) }; }), n, { porcentaje: true })));

  var viejos = contar(function (r) { return r.estado === 'Pendiente' && r.fecha && Date.now() - r.fecha > 15 * 864e5; });
  rejilla.appendChild(bloque('Debida diligencia', 'Situaciones que piden una revisión más cuidadosa', 6, graficoBarras([
    { etiqueta: 'Declararon condición PEP', valor: contar(function (r) { return r.pep; }), color: '#B83227', accion: function () { irARespuestas('actualizacion', { nivel: 'Alta' }); } },
    { etiqueta: 'Operan en moneda extranjera', valor: contar(function (r) { return r.moneda; }), color: '#9A6410' },
    { etiqueta: 'Faltan documentos obligatorios', valor: n - completos, color: '#9A6410' },
    { etiqueta: 'Pendientes hace más de 15 días', valor: viejos, color: '#59647A', accion: function () { irARespuestas('actualizacion', { estado: 'Pendiente' }); } }
  ], n)));

  rejilla.appendChild(bloque('Actividades económicas más frecuentes', 'Por código CIIU', 6,
    graficoBarras(topConteo(vigentes, function (r) { return r.d.ciiu ? r.d.ciiu + '  ' + String(r.d.actividad || '').trim() : ''; }, 6), n)));

  var desactualizados = vigentes.filter(function (r) { return r.fecha && Date.now() - r.fecha > 365 * 864e5; });
  rejilla.appendChild(bloque('Actualización de datos', 'Clientes cuya última información tiene más de un año', 6,
    desactualizados.length
      ? el('div', { class: 'barras' }, desactualizados.slice(0, 6).map(function (r) {
          return el('div', { class: 'barra-fila accion', onclick: function () { abrirFicha('actualizacion', r); } },
            el('span', { class: 'etq' }, r.nombre), el('span', { class: 'num' }, fechaCorta(r.fecha)));
        }))
      : el('p', { class: 'vacio' }, 'Todos los clientes actualizaron su información en el último año.')));
}


/* ======================= tablero: satisfacción ======================= */

function pintarResumenSatisfaccion(lienzo) {
  var enc = st.panel.encuestas.satisfaccion;
  var def = enc.definicion;
  lienzo.appendChild(cabecera('Satisfacción de clientes', filtroPeriodo(false), 'satisfaccion'));
  if (!enc.registros.length) return lienzo.appendChild(vacioEncuesta(enc));

  var regs = filtrarPeriodo(enc.registros);
  var n = regs.length;
  var campos = [];
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (esDato(c)) campos.push(c); }); });
  var escalas = campos.filter(function (c) { return c.tipo === 'escala' && c.mide !== 'importancia'; });
  var importancias = campos.filter(function (c) { return c.tipo === 'escala' && c.mide === 'importancia'; });
  var campoNps = campos.filter(function (c) { return c.tipo === 'nps'; })[0];

  var conPromedio = regs.filter(function (r) { return r.promedio != null; });
  var promedio = conPromedio.length ? conPromedio.reduce(function (s, r) { return s + r.promedio; }, 0) / conPromedio.length : 0;
  var conNps = regs.filter(function (r) { return r.nps != null && !isNaN(r.nps); });
  var promotores = conNps.filter(function (r) { return r.nps >= 9; }).length;
  var detractores = conNps.filter(function (r) { return r.nps <= 6; }).length;
  var nps = conNps.length ? Math.round((promotores - detractores) / conNps.length * 100) : null;
  var seguimiento = regs.filter(function (r) { return r.nivel === 'Alta' && r.estado === 'Pendiente'; }).length;
  var ultimos30 = enc.registros.filter(function (r) { return r.fecha && Date.now() - r.fecha < 30 * 864e5; }).length;

  lienzo.appendChild(el('section', { class: 'indicadores' },
    indicador(numero(n), 'Respuestas', numero(ultimos30) + ' en los últimos 30 días', true),
    indicador(conPromedio.length ? decimal(promedio) : '–', 'Calificación promedio', 'sobre 5, preguntas de satisfacción'),
    indicador(nps == null ? '–' : (nps > 0 ? '+' : '') + nps, 'Índice de recomendación', 'NPS, de −100 a +100'),
    indicador(pct(regs.filter(function (r) { return r.promedio >= 4; }).length, conPromedio.length) + ' %', 'Clientes satisfechos', 'promedio de 4 o más'),
    indicador(numero(seguimiento), 'Para contactar', 'calificación baja sin gestionar')));

  var rejilla = el('div', { class: 'rejilla' });
  lienzo.appendChild(rejilla);
  rejilla.appendChild(bloque('Respuestas por mes', 'Últimos 12 meses', 8, graficoColumnas(serieMensual(enc.registros))));

  if (campoNps) {
    rejilla.appendChild(bloque('Recomendación', campoNps.etiqueta, 4, graficoDividido([
      { etiqueta: 'Promotores (9 y 10)', valor: promotores, color: 'var(--verde)' },
      { etiqueta: 'Pasivos (7 y 8)', valor: conNps.length - promotores - detractores, color: '#C98A1B' },
      { etiqueta: 'Detractores (0 a 6)', valor: detractores, color: '#B83227' }
    ], conNps.length)));
  }

  var promedioDe = function (lista, filtro) {
    var vals = [];
    regs.forEach(function (r) {
      if (filtro && !filtro(r)) return;
      lista.forEach(function (c) { var x = Number(r.d[c.id]); if (x > 0) vals.push(x); });
    });
    return { prom: vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : 0, n: vals.length };
  };
  var colorNota = function (x) { return x < 3 ? '#B83227' : (x < 4 ? '#C98A1B' : 'var(--azul)'); };
  var formatoNota = { maximo: 5, formato: function (d) { return decimal(d.valor); } };

  if (escalas.length) {
    // Satisfacción por sección de la encuesta
    var porSeccion = def.pasos.map(function (p) {
      var lista = p.campos.filter(function (c) { return escalas.indexOf(c) > -1; });
      if (!lista.length) return null;
      var r = promedioDe(lista);
      return { etiqueta: p.titulo, valor: r.prom, color: colorNota(r.prom), tip: p.titulo + ': ' + decimal(r.prom) + ' de 5 (' + lista.length + ' preguntas)' };
    }).filter(Boolean);
    rejilla.appendChild(bloque('Satisfacción por sección', 'Promedio sobre 5', 6, graficoBarras(porSeccion, 1, formatoNota)));

    if (importancias.length) {
      rejilla.appendChild(bloque('Importancia para el cliente', 'Promedio sobre 5. Compárela con la satisfacción de cada sección', 6,
        graficoBarras(importancias.map(function (c) {
          var r = promedioDe([c]);
          return { etiqueta: c.etiqueta, valor: r.prom, color: 'var(--verde)', tip: c.etiqueta + ': ' + decimal(r.prom) + ' de 5' };
        }), 1, formatoNota)));
    }

    var aspectos = escalas.map(function (c) {
      var r = promedioDe([c]);
      return { etiqueta: c.etiqueta, valor: r.prom, color: colorNota(r.prom), tip: c.etiqueta + ': ' + decimal(r.prom) + ' de 5 (' + r.n + ' respuestas)' };
    }).filter(function (a) { return a.valor > 0; }).sort(function (a, b) { return a.valor - b.valor; });
    rejilla.appendChild(bloque('Aspectos con menor calificación', 'Los seis puntos a mejorar primero', 6, graficoBarras(aspectos.slice(0, 6), 1, formatoNota)));

    var dist = [5, 4, 3, 2, 1].map(function (k) {
      var cuantos = 0;
      regs.forEach(function (r) { escalas.forEach(function (c) { if (Number(r.d[c.id]) === k) cuantos++; }); });
      return { etiqueta: k + (k === 1 ? ' estrella' : ' estrellas'), valor: cuantos, color: k <= 2 ? '#B83227' : (k === 3 ? '#C98A1B' : 'var(--verde)') };
    });
    rejilla.appendChild(bloque('Distribución de calificaciones', 'Todas las preguntas de satisfacción juntas', 6,
      graficoBarras(dist, dist.reduce(function (s, d) { return s + d.valor; }, 0))));

    // Calificación por representante comercial, si la encuesta lo pregunta
    var campoRep = campos.filter(function (c) { return c.id === 'representante'; })[0];
    if (campoRep) {
      var reps = {};
      regs.forEach(function (r) {
        var nombre = titulo(r.d.representante);
        if (!nombre || r.promedio == null) return;
        (reps[nombre] = reps[nombre] || []).push(r.promedio);
      });
      var listaRep = Object.keys(reps).map(function (k) {
        var v = reps[k];
        var prom = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
        return { etiqueta: k, valor: prom, color: colorNota(prom), tip: k + ': ' + decimal(prom) + ' de 5 en ' + v.length + (v.length === 1 ? ' respuesta' : ' respuestas') };
      }).sort(function (a, b) { return b.valor - a.valor; }).slice(0, 8);
      rejilla.appendChild(bloque('Satisfacción por representante comercial', 'Promedio general de sus clientes', 6, graficoBarras(listaRep, 1, formatoNota)));
    }
  }

  campos.filter(function (c) { return ['opciones', 'lista', 'casillas'].indexOf(c.tipo) > -1 && !/^(sí|si|no)$/i.test((c.opciones || [])[0] || ''); })
    .forEach(function (c) {
      var datos = topConteo(regs, function (r) { return r.d[c.id]; }, 8);
      rejilla.appendChild(bloque(c.col || c.etiqueta, c.tipo === 'casillas' ? 'Podían elegir varias opciones' : c.etiqueta, 6,
        graficoBarras(datos, n)));
    });

  var abiertas = campos.filter(function (c) { return c.tipo === 'parrafo'; });
  var comentarios = [];
  regs.forEach(function (r) { abiertas.forEach(function (c) { if (r.d[c.id]) comentarios.push({ r: r, texto: r.d[c.id], c: c }); }); });
  rejilla.appendChild(bloque('Comentarios recientes', 'Respuestas a las preguntas abiertas', 6,
    comentarios.length
      ? el('div', { class: 'comentarios' }, comentarios.slice(0, 6).map(function (x) {
          return el('div', { class: 'comentario', onclick: function () { abrirFicha('satisfaccion', x.r); } },
            x.texto,
            el('div', { class: 'quien' }, el('span', null, x.r.nombre + ', ' + fechaCorta(x.r.fecha)), x.r.promedio != null ? puntos(x.r.promedio) : null));
        }))
      : el('p', { class: 'vacio' }, 'Todavía no hay comentarios escritos.')));
}


/* ============================ respuestas ============================ */

function irARespuestas(encId, filtro) {
  pn.filtros[encId] = Object.assign({ texto: '', estado: '', tipo: pn.tipoFiltro, nivel: '', vigentes: encId === 'actualizacion' }, filtro);
  pn.pestana = encId;
  pn.subvista[encId] = 'respuestas';
  vistaPanel();
}

function registrosFiltrados(encId) {
  var f = pn.filtros[encId];
  var q = sinTildes(f.texto);
  return st.panel.encuestas[encId].registros.filter(function (r) {
    if (f.vigentes && !r.vigente) return false;
    if (f.estado && r.estado !== f.estado) return false;
    if (f.tipo && r.tipo !== f.tipo) return false;
    if (f.nivel && r.nivel !== f.nivel) return false;
    if (q && sinTildes([r.nombre, r.idCliente, r.radicado, r.ciudad, r.d.correo].join(' ')).indexOf(q) === -1) return false;
    return true;
  });
}

function columnasTabla(encId) {
  var def = st.panel.encuestas[encId].definicion;
  if (encId === 'actualizacion') {
    return [
      ['Cliente', function (r) {
        return [el('div', { class: 'principal' }, r.nombre, r.versiones > 1 ? el('span', { class: 'version' }, r.versiones + ' envíos') : null),
          el('div', { class: 'secundario' }, (r.d.tipoDocumento || '') + ' ' + (r.d.numeroId || ''))];
      }],
      ['Tipo', function (r) { return titulo(r.tipo.replace('Persona ', '')); }],
      ['Ciudad', function (r) { return titulo(r.ciudad); }],
      ['Recibido', function (r) { return [el('div', null, fechaCorta(r.fecha)), el('div', { class: 'secundario' }, r.radicado)]; }],
      ['Soportes', function (r) { return [numero(r.docs) + ' PDF', r.completo ? null : el('div', { class: 'incompleto' }, 'Incompleto')]; }],
      ['Atención', function (r) { return chipNivel(r.nivel); }],
      ['Estado', function (r) { return chipEstado(r.estado); }]
    ];
  }
  var opcion = null;
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (!opcion && c.tipo === 'opciones' && !/^(sí|si)$/i.test((c.opciones || [])[0] || '')) opcion = c; }); });
  return [
    ['Cliente', function (r) { return [el('div', { class: 'principal' }, r.nombre), el('div', { class: 'secundario' }, r.radicado)]; }],
    opcion ? [opcion.col, function (r) { return r.d[opcion.id]; }] : null,
    ['Promedio', function (r) { return r.promedio != null ? [puntos(r.promedio), ' ', el('b', null, decimal(r.promedio))] : '–'; }],
    ['Recomendación', function (r) { return r.nps != null && !isNaN(r.nps) ? el('b', { style: 'color:' + (r.nps <= 6 ? '#B83227' : (r.nps <= 8 ? '#9A6410' : 'var(--verde)')) }, r.nps + ' / 10') : '–'; }],
    ['Recibido', function (r) { return fechaCorta(r.fecha); }],
    ['Seguimiento', function (r) { return chipNivel(r.nivel); }],
    ['Estado', function (r) { return chipEstado(r.estado); }]
  ].filter(Boolean);
}

function pintarRespuestas(lienzo, encId) {
  var f = pn.filtros[encId];
  var cols = columnasTabla(encId);
  var cuerpo = el('tbody');
  var pie = el('div', { class: 'tabla-pie' });
  var def = st.panel.encuestas[encId].definicion;

  function refrescar() {
    var lista = registrosFiltrados(encId);
    cuerpo.innerHTML = '';
    if (!lista.length) cuerpo.appendChild(el('tr', null, el('td', { colspan: String(cols.length), class: 'vacio' }, 'No hay respuestas con estos filtros.')));
    lista.slice(0, 300).forEach(function (r) {
      cuerpo.appendChild(el('tr', { tabindex: '0', onclick: function () { abrirFicha(encId, r); }, onkeydown: function (e) { if (e.key === 'Enter') abrirFicha(encId, r); } },
        cols.map(function (c) { return el('td', null, c[1](r)); })));
    });
    pie.innerHTML = '';
    agregar(pie, [
      el('span', null, numero(lista.length) + (lista.length === 1 ? ' resultado' : ' resultados') + (lista.length > 300 ? ', se muestran los 300 más recientes' : '')),
      el('button', { class: 'btn btn-secundario btn-chico', onclick: function () { exportarCsv(encId, lista); } }, 'Descargar CSV')
    ]);
  }

  var sel = function (clave, todos, opciones) {
    return el('select', { class: 'entrada', 'aria-label': todos, value: f[clave], onchange: function (e) { f[clave] = e.target.value; refrescar(); } },
      el('option', { value: '' }, todos), opciones.map(function (o) { return el('option', { value: o }, o); }));
  };

  var controles = [
    el('input', { class: 'entrada buscar', type: 'search', placeholder: 'Buscar por nombre, identificación o radicado', value: f.texto,
      oninput: function (e) { f.texto = e.target.value; refrescar(); } }),
    sel('estado', 'Todos los estados', st.panel.estados),
    encId === 'actualizacion' ? sel('tipo', 'Todos los tipos', ['Persona natural', 'Persona jurídica']) : null,
    sel('nivel', encId === 'actualizacion' ? 'Toda atención' : 'Todo seguimiento', ['Alta', 'Media', 'Baja']),
    el('label', { class: 'segmentos', style: 'padding:6px 14px;gap:8px;align-items:center;font-size:14px;cursor:pointer' },
      el('input', { type: 'checkbox', checked: f.vigentes, onchange: function (e) { f.vigentes = e.target.checked; refrescar(); } }), 'Solo el último envío')
  ];

  agregar(lienzo, [
    cabecera(def.titulo, controles, encId),
    el('div', { class: 'tabla-caja' }, el('table', null,
      el('thead', null, el('tr', null, cols.map(function (c) { return el('th', null, c[0]); }))), cuerpo)),
    pie
  ]);
  refrescar();
}

function exportarCsv(encId, lista) {
  var enc = st.panel.encuestas[encId].encabezados;
  var lineas = [enc].concat(lista.map(function (r) { return r.fila; }));
  var texto = lineas.map(function (fila) {
    return fila.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';');
  }).join('\r\n');
  var url = URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }));
  var a = el('a', { href: url, download: encId + '-epl-' + new Date().toISOString().slice(0, 10) + '.csv' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
}


/* ============================ ficha ============================ */

function abrirFicha(encId, r) {
  var enc = st.panel.encuestas[encId];
  var def = enc.definicion;
  var previo = document.activeElement;
  var alTeclear = function (e) { if (e.key === 'Escape') cerrar(); };
  var cerrar = function () {
    velo.remove(); ficha.remove();
    document.removeEventListener('keydown', alTeclear);
    if (previo && previo.focus) previo.focus();
  };
  document.addEventListener('keydown', alTeclear);

  var selEstado = el('select', { class: 'entrada', 'aria-label': 'Estado', value: r.estado }, st.panel.estados.map(function (e) { return el('option', { value: e }, e); }));
  var obs = el('textarea', { class: 'entrada', placeholder: 'Observaciones de la revisión', value: r.rev.observaciones || '' });
  var huella = el('p', { class: 'pista-revision' }, r.rev.revisadoPor ? 'Última revisión: ' + r.rev.revisadoPor + ', ' + fechaCorta(r.rev.fechaRevision) : 'Aún sin revisar.');
  var guardar = el('button', { class: 'btn btn-primario', onclick: function () {
    guardar.disabled = true;
    guardar.textContent = 'Guardando…';
    apiPanel('actualizarEstado', { encuesta: encId, radicado: r.radicado, estado: selEstado.value, observaciones: obs.value }).then(function (res) {
      r.estado = res.estado;
      r.rev = { observaciones: obs.value, revisadoPor: res.revisadoPor, fechaRevision: res.fechaRevision };
      huella.textContent = 'Última revisión: ' + res.revisadoPor + ', ' + fechaCorta(res.fechaRevision);
      avisar('Revisión guardada.');
      if (pn.subvista[encId] === 'respuestas') pintarPestana();
    }).catch(errorPanel).then(function () { guardar.disabled = false; guardar.textContent = 'Guardar revisión'; });
  } }, 'Guardar revisión');

  var usadas = {};
  FIJAS.forEach(function (h) { usadas[h] = true; });
  var secciones = def.pasos.map(function (p) {
    var filas = p.campos.filter(function (c) { return esDato(c) && c.tipo !== 'archivo'; }).map(function (c) {
      usadas[c.col] = true;
      var v = r.d[c.id];
      if (Array.isArray(v)) v = v.join(', ');
      if (!v) return null;
      if (c.tipo === 'moneda') v = pesos(Number(String(v).replace(/[^\d]/g, '')));
      if (c.tipo === 'escala') v = [puntos(Number(v)), ' ', v + ' de 5'];
      if (c.tipo === 'nps') v = v + ' de 10';
      return [el('dt', null, c.etiqueta || c.texto || c.col), el('dd', null, v)];
    }).filter(Boolean);
    return filas.length ? el('section', { class: 'ficha-seccion' }, el('h3', null, p.titulo), el('dl', { class: 'datos' }, filas)) : null;
  });

  var archivos = [];
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (c.tipo === 'archivo') { usadas[c.col] = true; archivos.push(c); } }); });
  var docs = archivos.filter(function (c) { return r.archivos[c.id].length || (c.req && r.vis[c.id]); });

  // Columnas de preguntas que ya no existen en la encuesta (borradas o renombradas)
  var encabezados = enc.encabezados;
  var otras = encabezados.map(function (h, i) { return !usadas[h] && String(r.fila[i] || '').trim() ? [el('dt', null, h), el('dd', null, r.fila[i])] : null; }).filter(Boolean);

  var velo = el('div', { class: 'ficha-velo', onclick: function () { cerrar(); } });
  var ficha = el('aside', { class: 'ficha', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Respuesta de ' + r.nombre },
    el('div', { class: 'ficha-cabeza' },
      el('button', { class: 'cerrar', 'aria-label': 'Cerrar', onclick: function () { cerrar(); } }, '×'),
      el('h2', null, r.nombre),
      el('div', { class: 'meta' },
        chipEstado(r.estado), chipNivel(r.nivel),
        r.promedio != null ? el('span', null, puntos(r.promedio), ' ', decimal(r.promedio)) : null,
        el('span', null, r.radicado),
        r.fecha ? el('span', null, 'Recibido el ' + fechaCorta(r.fecha)) : null,
        r.carpeta ? el('a', { href: r.carpeta, target: '_blank', rel: 'noopener' }, 'Abrir carpeta en Drive') : null)),
    el('div', { class: 'ficha-cuerpo' },
      el('section', { class: 'ficha-seccion' },
        el('h3', null, 'Revisión'),
        el('div', { class: 'revision' }, selEstado, guardar, obs, huella),
        r.motivos.length ? el('p', { class: 'bajada', style: 'margin-top:12px' }, 'Motivos de atención: ' + r.motivos.join(', ').toLowerCase() + '.') : null),
      docs.length ? el('section', { class: 'ficha-seccion' }, el('h3', null, 'Documentos'),
        el('ul', { class: 'docs' }, docs.map(function (c) {
          var enlaces = r.archivos[c.id];
          return el('li', { class: enlaces.length ? '' : 'falta' }, el('span', null, c.etiqueta),
            enlaces.length ? el('span', { class: 'enlaces' }, enlaces.map(function (u, i) {
              return el('a', { href: u, target: '_blank', rel: 'noopener' }, enlaces.length > 1 ? 'PDF ' + (i + 1) : 'Ver PDF');
            })) : el('span', null, 'No adjuntado'));
        }))) : null,
      r.versiones > 1 && encId === 'actualizacion' ? el('section', { class: 'ficha-seccion' }, el('h3', null, 'Envíos de este cliente'),
        el('div', { class: 'barras' }, r.grupo.map(function (g) {
          return el('div', { class: 'barra-fila' + (g === r ? '' : ' accion'), onclick: g === r ? null : function () { cerrar(); abrirFicha(encId, g); } },
            el('span', { class: 'etq' }, g.radicado + (g.vigente ? ' (más reciente)' : '')), el('span', { class: 'num' }, fechaCorta(g.fecha)));
        }))) : null,
      secciones,
      otras.length ? el('section', { class: 'ficha-seccion' }, el('h3', null, 'Otras respuestas'), el('dl', { class: 'datos' }, otras)) : null));

  document.body.appendChild(velo);
  document.body.appendChild(ficha);
  $('.cerrar', ficha).focus();
}
