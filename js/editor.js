/* Panel: encuestas (activar y editar), página pública y equipo */
'use strict';

var ed = {
  editando: null,   // { id, def, sucio }
  sitio: null,      // copia del contenido de la página mientras se edita
  sitioSucio: false
};

var TIPOS_PREGUNTA = [
  ['texto', 'Texto corto', 'Una línea', 'Aa'],
  ['parrafo', 'Párrafo', 'Respuesta larga', '¶'],
  ['opciones', 'Una opción', 'Botones, se elige una', '◉'],
  ['casillas', 'Varias opciones', 'Se pueden elegir varias', '☑'],
  ['lista', 'Lista desplegable', 'Muchas opciones', '▾'],
  ['escala', 'Estrellas 1 a 5', 'Calificación', '★'],
  ['nps', 'Recomendación 0 a 10', 'Índice NPS', '10'],
  ['correo', 'Correo', 'Valida el formato', '@'],
  ['telefono', 'Teléfono', 'Números y +', '☏'],
  ['fecha', 'Fecha', 'Calendario', '31'],
  ['numero', 'Número', 'Cantidad', '#'],
  ['moneda', 'Valor en pesos', 'Con separador de miles', '$'],
  ['porcentaje', 'Porcentaje', '0 a 100', '%'],
  ['archivo', 'Archivo PDF', 'Se guarda en Drive', 'PDF'],
  ['acepto', 'Casilla de aceptación', 'Autorizaciones', '✓'],
  ['legal', 'Texto legal', 'Solo lectura, sin respuesta', '§'],
  ['subtitulo', 'Subtítulo', 'Separa grupos', 'H'],
  ['nota', 'Nota destacada', 'Aviso dentro de la sección', 'i']
];
var NOMBRE_TIPO = {};
TIPOS_PREGUNTA.forEach(function (t) { NOMBRE_TIPO[t[0]] = t; });

function hayCambiosSinGuardar() {
  return (ed.editando && ed.editando.sucio) || ed.sitioSucio;
}
window.addEventListener('beforeunload', function (e) {
  if (hayCambiosSinGuardar()) { e.preventDefault(); e.returnValue = ''; }
});

function interruptor(texto, valor, alCambiar, etiquetaAccesible) {
  return el('label', { class: 'interruptor' },
    el('input', { type: 'checkbox', checked: valor, 'aria-label': etiquetaAccesible || texto, onchange: function (e) { alCambiar(e.target.checked, e.target); } }),
    el('span', { class: 'riel-sw' }),
    texto ? el('span', null, texto) : null);
}

function icoBtn(nombre, etiqueta, accion, deshabilitado, peligro) {
  return el('button', { type: 'button', class: 'ico-btn' + (peligro ? ' peligro' : ''), 'aria-label': etiqueta, title: etiqueta,
    disabled: !!deshabilitado, html: ICONOS[nombre], onclick: accion });
}

function campoForm(etiqueta, control, ayuda) {
  var id = 'f' + Math.random().toString(36).slice(2, 8);
  control.id = control.id || id;
  return el('div', { class: 'campo' }, el('label', { for: control.id }, etiqueta), control, ayuda ? el('span', { class: 'ayuda' }, ayuda) : null);
}

function entrada(valor, alCambiar, props) {
  return el('input', Object.assign({ class: 'entrada', value: valor || '', oninput: function (e) { alCambiar(e.target.value); } }, props || {}));
}
function areaTexto(valor, alCambiar, props) {
  return el('textarea', Object.assign({ class: 'entrada', value: valor || '', oninput: function (e) { alCambiar(e.target.value); } }, props || {}));
}


/* ========================= lista de encuestas ========================= */

function pintarEncuestasAdmin(lienzo) {
  if (ed.editando) return pintarEditorEncuesta(lienzo);

  lienzo.appendChild(cabecera('Encuestas'));
  lienzo.appendChild(el('p', { class: 'bajada', style: 'margin:-12px 0 22px' },
    'Active o desactive cada encuesta y edite sus preguntas. Los cambios se ven en la página pública apenas los guarda.'));

  lienzo.appendChild(el('div', { class: 'encuestas-admin' }, ['actualizacion', 'satisfaccion'].map(function (id) {
    var enc = st.panel.encuestas[id];
    var def = enc.definicion;
    var preguntas = 0, obligatorias = 0;
    def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (esDato(c)) { preguntas++; if (c.req) obligatorias++; } }); });
    var ultima = enc.registros[0];

    return el('article', { class: 'encuesta-admin' },
      el('div', { style: 'display:flex;justify-content:space-between;gap:12px;align-items:flex-start' },
        el('h2', null, def.titulo),
        interruptor(def.activa ? 'Activa' : 'Desactivada', def.activa, function (valor, input) {
          input.disabled = true;
          var copia = clonar(def);
          copia.activa = valor;
          apiPanel('guardarEncuesta', { encuesta: id, definicion: copia }).then(function (nueva) {
            enc.definicion = nueva;
            st.publico = null;
            avisar(valor ? 'La encuesta ya está disponible para los clientes.' : 'La encuesta quedó desactivada.');
            pintarPestana();
          }).catch(function (e) { input.checked = !valor; input.disabled = false; errorPanel(e); });
        }, 'Encuesta activa')),
      el('p', { class: 'bajada' }, def.descripcion),
      el('div', { class: 'cifras' },
        el('div', null, el('b', null, numero(enc.registros.length)), el('span', null, 'respuestas')),
        el('div', null, el('b', null, String(def.pasos.length)), el('span', null, 'secciones')),
        el('div', null, el('b', null, preguntas), el('span', null, obligatorias + ' obligatorias')),
        el('div', null, el('b', null, ultima ? fechaCorta(ultima.fecha) : '–'), el('span', null, 'última respuesta'))),
      el('div', { class: 'acciones' },
        el('button', { class: 'btn btn-primario', onclick: function () { ed.editando = { id: id, def: clonar(def), sucio: false }; pintarPestana(); } }, 'Editar preguntas'),
        el('button', { class: 'btn btn-secundario', onclick: function () { verPrevia(def); } }, 'Vista previa'),
        botonCopiarSecundario('#/encuesta/' + id)));
  })));
}

function botonCopiarSecundario(hash) {
  var b = botonCopiar(hash, 'Copiar enlace');
  b.className = 'btn btn-secundario';
  return b;
}

function verPrevia(def) {
  guardarLocal('epl-previa-' + def.id, def, true);
  window.open(location.pathname + '#/encuesta/' + def.id + '?previa', '_blank');
}


/* ======================== editor de una encuesta ======================== */

function marcarSucio() {
  ed.editando.sucio = true;
  var e = $('#estado-cambios');
  if (e) e.textContent = 'Cambios sin guardar';
}

function nuevoId(def) {
  var usados = {};
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { usados[c.id] = true; }); });
  var id;
  do { id = 'c' + Math.random().toString(36).slice(2, 7); } while (usados[id]);
  return id;
}

function pintarEditorEncuesta(lienzo) {
  var E = ed.editando;
  var def = E.def;

  var guardar = el('button', { class: 'btn btn-primario', onclick: function () {
    guardar.disabled = true;
    guardar.textContent = 'Guardando…';
    apiPanel('guardarEncuesta', { encuesta: E.id, definicion: def }).then(function (nueva) {
      st.panel.encuestas[E.id].definicion = nueva;
      st.panel.encuestas[E.id].registros = prepararRegistros(st.panel.encuestas[E.id]);
      st.publico = null;
      E.def = clonar(nueva);
      E.sucio = false;
      avisar('Encuesta guardada. Los clientes ya ven la nueva versión.');
      pintarPestana();
    }).catch(function (e) { errorPanel(e); guardar.disabled = false; guardar.textContent = 'Guardar cambios'; });
  } }, 'Guardar cambios');

  lienzo.appendChild(el('div', { class: 'editor-barra' },
    el('button', { class: 'enlace', onclick: function () {
      if (E.sucio && !confirm('Tiene cambios sin guardar. ¿Salir sin guardar?')) return;
      ed.editando = null;
      pintarPestana();
    } }, 'Encuestas'),
    el('h1', null, def.titulo),
    el('span', { class: 'estado-cambios', id: 'estado-cambios' }, E.sucio ? 'Cambios sin guardar' : ''),
    el('div', { class: 'empuje' },
      el('button', { class: 'btn btn-secundario', onclick: function () { verPrevia(def); } }, 'Vista previa'),
      el('button', { class: 'btn btn-secundario', onclick: function () { menuRestaurar(E); } }, 'Restaurar'),
      guardar)));

  var columnaPreguntas = el('div');
  def.pasos.forEach(function (paso, i) { columnaPreguntas.appendChild(tarjetaSeccion(def, paso, i)); });
  columnaPreguntas.appendChild(el('button', { class: 'btn-fantasma', onclick: function () {
    def.pasos.push({ id: 's' + Math.random().toString(36).slice(2, 7), titulo: 'Nueva sección', intro: '', campos: [] });
    marcarSucio();
    pintarPestana();
    editarSeccion(def, def.pasos[def.pasos.length - 1]);
  } }, 'Agregar sección'));

  lienzo.appendChild(el('div', { class: 'editor-grid' }, columnaPreguntas, ajustesEncuesta(def)));
}

function ajustesEncuesta(def) {
  return el('aside', { class: 'bloque ajustes', style: 'grid-column:auto' },
    el('h2', null, 'Datos de la encuesta'),
    el('form', { class: 'bloque-cuerpo', onsubmit: function (e) { e.preventDefault(); } },
      interruptor('Recibiendo respuestas', def.activa, function (v) { def.activa = v; marcarSucio(); }),
      campoForm('Título', entrada(def.titulo, function (v) { def.titulo = v; marcarSucio(); })),
      campoForm('Descripción en la tarjeta', areaTexto(def.descripcion, function (v) { def.descripcion = v; marcarSucio(); })),
      campoForm('Tiempo estimado', entrada(def.tiempoEstimado, function (v) { def.tiempoEstimado = v; marcarSucio(); }, { placeholder: 'Ej. 3 minutos' })),
      campoForm('Texto del botón', entrada(def.boton, function (v) { def.boton = v; marcarSucio(); })),
      campoForm('Mensaje al terminar', areaTexto(def.mensajeFinal, function (v) { def.mensajeFinal = v; marcarSucio(); })),
      el('p', { class: 'ayuda' }, 'Las respuestas se guardan en la pestaña “' + def.hoja + '” de la hoja de cálculo.')));
}

function resumenCondicion(def, si) {
  if (!si || !si.campos || !si.campos.length) return '';
  var nombres = si.campos.map(function (id) {
    var c = buscarCampo(def, id);
    return c ? '“' + (c.etiqueta || c.col || id) + '”' : id;
  });
  var op = si.op === 'lleno' ? 'tiene respuesta' : (si.op === 'distinto' ? 'es distinta de “' + si.valor + '”' : 'es “' + si.valor + '”');
  return 'Aparece si ' + (nombres.length > 1 ? 'alguna de ' + nombres.join(', ') : nombres[0]) + ' ' + op;
}

function buscarCampo(def, id) {
  var r = null;
  def.pasos.forEach(function (p) { p.campos.forEach(function (c) { if (c.id === id) r = c; }); });
  return r;
}

function mover(lista, i, delta) {
  var j = i + delta;
  if (j < 0 || j >= lista.length) return;
  var x = lista[i];
  lista[i] = lista[j];
  lista[j] = x;
  marcarSucio();
  pintarPestana();
}

function tarjetaSeccion(def, paso, i) {
  var cond = resumenCondicion(def, paso.si);
  return el('section', { class: 'seccion-ed' },
    el('div', { class: 'seccion-ed-cabeza' },
      el('span', { class: 'num' }, String(i + 1)),
      el('h3', null, paso.titulo, el('span', { class: 'sub' }, cond ? el('span', { class: 'condicional' }, cond) : (paso.intro || paso.campos.length + ' elementos'))),
      el('div', { class: 'iconos' },
        icoBtn('arriba', 'Subir sección', function () { mover(def.pasos, i, -1); }, i === 0),
        icoBtn('abajo', 'Bajar sección', function () { mover(def.pasos, i, 1); }, i === def.pasos.length - 1),
        icoBtn('lapiz', 'Editar sección', function () { editarSeccion(def, paso); }),
        icoBtn('papelera', 'Eliminar sección', function () {
          if (def.pasos.length === 1) return avisar('La encuesta debe tener al menos una sección.', 'error');
          if (!confirm('¿Eliminar la sección “' + paso.titulo + '” con sus ' + paso.campos.length + ' elementos?')) return;
          paso.campos.forEach(function (c) { quitarReferencias(def, c.id); });
          def.pasos.splice(i, 1);
          marcarSucio();
          pintarPestana();
        }, false, true))),
    el('ul', { class: 'preguntas-ed' }, paso.campos.map(function (c, k) { return filaPregunta(def, paso, c, k); })),
    el('div', { class: 'agregar-fila' },
      el('button', { class: 'btn-fantasma', onclick: function () { elegirTipo(def, paso); } }, 'Agregar pregunta')));
}

function filaPregunta(def, paso, c, k) {
  var t = NOMBRE_TIPO[c.tipo] || [c.tipo, c.tipo, '', '?'];
  var cond = resumenCondicion(def, c.si);
  return el('li', { class: 'pregunta-ed' },
    el('span', { class: 'tipo-ico', 'aria-hidden': 'true' }, t[3]),
    el('div', { class: 'texto', onclick: function () { editarPregunta(def, paso, c); } },
      el('b', null, c.etiqueta || c.texto || '(sin texto)'),
      el('small', null, t[1], cond ? [', ', el('span', { class: 'condicional' }, 'condicional')] : null)),
    esDato(c)
      ? interruptor('Obligatoria', !!c.req, function (v) { c.req = v; marcarSucio(); }, 'Obligatoria: ' + (c.etiqueta || c.texto))
      : el('span', { class: 'secundario', style: 'font-size:12.5px;color:var(--gris-claro)' }, 'Solo lectura'),
    el('div', { class: 'iconos' },
      icoBtn('arriba', 'Subir', function () { mover(paso.campos, k, -1); }, k === 0),
      icoBtn('abajo', 'Bajar', function () { mover(paso.campos, k, 1); }, k === paso.campos.length - 1),
      icoBtn('lapiz', 'Editar', function () { editarPregunta(def, paso, c); }),
      icoBtn('papelera', 'Eliminar', function () {
        if (!confirm('¿Eliminar “' + (c.etiqueta || c.texto || 'este elemento') + '”? Las respuestas ya recibidas no se borran de la hoja.')) return;
        quitarReferencias(def, c.id);
        paso.campos.splice(k, 1);
        marcarSucio();
        pintarPestana();
      }, false, true)));
}

function quitarReferencias(def, id) {
  var limpiar = function (obj) {
    if (!obj.si) return;
    obj.si.campos = obj.si.campos.filter(function (x) { return x !== id; });
    if (!obj.si.campos.length) delete obj.si;
  };
  def.pasos.forEach(function (p) { limpiar(p); p.campos.forEach(limpiar); });
}


/* ----------------------------- diálogos ----------------------------- */

function panelLateral(tituloTexto, contenido, alListo) {
  var previo = document.activeElement;
  var alTeclear = function (e) { if (e.key === 'Escape') cerrar(); };
  var cerrar = function () {
    velo.remove(); caja.remove();
    document.removeEventListener('keydown', alTeclear);
    if (previo && previo.focus) previo.focus();
  };
  document.addEventListener('keydown', alTeclear);
  var velo = el('div', { class: 'ficha-velo', onclick: function () { cerrar(); } });
  var caja = el('aside', { class: 'ficha', role: 'dialog', 'aria-modal': 'true', 'aria-label': tituloTexto },
    el('div', { class: 'ficha-cabeza' },
      el('button', { class: 'cerrar', 'aria-label': 'Cerrar', onclick: function () { cerrar(); } }, '×'),
      el('h2', null, tituloTexto)),
    el('div', { class: 'ficha-cuerpo', style: 'padding-top:22px' }, contenido),
    alListo ? el('div', { style: 'padding:16px 30px;border-top:1px solid var(--linea);display:flex;justify-content:flex-end;gap:10px' },
      el('button', { class: 'btn btn-primario', onclick: function () { alListo(); cerrar(); } }, 'Listo')) : null);
  document.body.appendChild(velo);
  document.body.appendChild(caja);
  var foco = $('input, select, textarea, button:not(.cerrar)', caja);
  if (foco) foco.focus();
  return cerrar;
}

function menuRestaurar(E) {
  var cerrar = panelLateral('Restaurar la encuesta', el('div', { class: 'ficha-form' },
    el('p', { class: 'bajada' }, 'Las respuestas ya recibidas no se modifican. Solo cambian las preguntas que ven los clientes.'),
    el('button', { class: 'btn btn-secundario', onclick: function () { restaurar('anterior'); } }, 'Volver a la versión guardada anterior'),
    el('button', { class: 'btn btn-secundario', onclick: function () { restaurar('original'); } }, 'Volver a la versión original del sistema'),
    E.sucio ? el('button', { class: 'btn btn-secundario', onclick: function () {
      E.def = clonar(st.panel.encuestas[E.id].definicion); E.sucio = false; cerrar(); pintarPestana();
    } }, 'Descartar los cambios sin guardar') : null));

  function restaurar(cual) {
    if (!confirm(cual === 'original' ? '¿Restaurar las preguntas originales del sistema?' : '¿Volver a la versión guardada anterior?')) return;
    apiPanel('restaurarEncuesta', { encuesta: E.id, cual: cual }).then(function (def) {
      st.panel.encuestas[E.id].definicion = def;
      st.panel.encuestas[E.id].registros = prepararRegistros(st.panel.encuestas[E.id]);
      st.publico = null;
      E.def = clonar(def);
      E.sucio = false;
      cerrar();
      avisar('Encuesta restaurada.');
      pintarPestana();
    }).catch(errorPanel);
  }
}

function elegirTipo(def, paso) {
  var cerrar = panelLateral('¿Qué quiere agregar?', el('div', { class: 'selector-tipos' }, TIPOS_PREGUNTA.map(function (t) {
    return el('button', { type: 'button', onclick: function () {
      var c = { id: nuevoId(def), tipo: t[0] };
      if (['legal', 'nota'].indexOf(t[0]) > -1) c.texto = 'Escriba aquí el texto.';
      else if (t[0] === 'acepto') { c.texto = 'Acepto.'; c.req = true; }
      else c.etiqueta = 'Nueva pregunta';
      if (['opciones', 'casillas', 'lista'].indexOf(t[0]) > -1) c.opciones = ['Opción 1', 'Opción 2'];
      if (t[0] === 'escala') c.etiquetas = ['Muy insatisfecho', 'Insatisfecho', 'Neutral', 'Satisfecho', 'Muy satisfecho'];
      if (['opciones', 'casillas', 'escala', 'nps', 'parrafo', 'legal', 'nota', 'acepto', 'subtitulo'].indexOf(t[0]) > -1) c.ancho = 'completo';
      paso.campos.push(c);
      marcarSucio();
      cerrar();
      pintarPestana();
      editarPregunta(def, paso, c);
    } }, el('b', null, t[3] + '  ' + t[1]), el('span', null, t[2]));
  })));
}

function editarSeccion(def, paso) {
  panelLateral('Editar sección', el('form', { class: 'ficha-form', onsubmit: function (e) { e.preventDefault(); } },
    campoForm('Título de la sección', entrada(paso.titulo, function (v) { paso.titulo = v; marcarSucio(); })),
    campoForm('Texto de introducción', areaTexto(paso.intro, function (v) { paso.intro = v; marcarSucio(); })),
    editorCondicion(def, paso, paso.campos[0] ? paso.campos[0].id : null, 'Mostrar esta sección solo si…')), function () { pintarPestana(); });
}

function editarPregunta(def, paso, c) {
  var cuerpo = el('form', { class: 'ficha-form', onsubmit: function (e) { e.preventDefault(); } });
  var colOriginal = c.col;
  var dato = esDato(c);

  cuerpo.appendChild(campoForm('Tipo', el('select', { class: 'entrada', value: c.tipo, onchange: function (e) {
    c.tipo = e.target.value;
    if (['opciones', 'casillas', 'lista'].indexOf(c.tipo) > -1 && !c.opciones) c.opciones = ['Opción 1', 'Opción 2'];
    if (['legal', 'nota', 'acepto'].indexOf(c.tipo) > -1 && !c.texto) c.texto = c.etiqueta || 'Escriba aquí el texto.';
    marcarSucio();
    cerrar();
    editarPregunta(def, paso, c);
  } }, TIPOS_PREGUNTA.map(function (t) { return el('option', { value: t[0] }, t[1]); }))));

  if (['legal', 'nota', 'acepto'].indexOf(c.tipo) > -1) {
    cuerpo.appendChild(campoForm(c.tipo === 'acepto' ? 'Texto junto a la casilla' : 'Texto',
      areaTexto(c.texto, function (v) { c.texto = v; marcarSucio(); }, { style: c.tipo === 'legal' ? 'min-height:260px' : null }),
      c.tipo === 'legal' ? 'Deje una línea en blanco entre párrafos. Las líneas que empiezan con “- ” se muestran como lista.' : null));
  } else {
    cuerpo.appendChild(campoForm(c.tipo === 'subtitulo' ? 'Subtítulo' : 'Pregunta', entrada(c.etiqueta, function (v) {
      c.etiqueta = v;
      marcarSucio();
    })));
  }

  if (dato) {
    cuerpo.appendChild(interruptor('Respuesta obligatoria', !!c.req, function (v) { c.req = v; marcarSucio(); }));
    if (c.tipo === 'acepto') cuerpo.appendChild(campoForm('Mensaje si no la marca', entrada(c.mensaje, function (v) { c.mensaje = v; marcarSucio(); })));
  }

  if (['opciones', 'casillas', 'lista'].indexOf(c.tipo) > -1) {
    cuerpo.appendChild(campoForm('Opciones', areaTexto((c.opciones || []).join('\n'), function (v) {
      c.opciones = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      marcarSucio();
    }, { style: 'min-height:130px' }), 'Una opción por línea.'));
  }

  if (c.tipo === 'escala') {
    var actuales = textosEscala(c);
    cuerpo.appendChild(campoForm('Texto de cada nivel, de 1 a 5 estrellas', areaTexto(actuales.join('\n'), function (v) {
      var l = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (l.length === 5) { c.etiquetas = l; marcarSucio(); }
    }, { style: 'min-height:130px' }), 'Cinco líneas: la primera es 1 estrella y la última 5 estrellas.'));
    cuerpo.appendChild(interruptor('Mide importancia, no satisfacción', c.mide === 'importancia', function (v) {
      if (v) c.mide = 'importancia'; else delete c.mide;
      marcarSucio();
    }));
    cuerpo.appendChild(el('span', { class: 'ayuda', style: 'margin-top:-8px' }, 'Las preguntas de importancia no cuentan en el promedio de satisfacción; se muestran aparte en el tablero.'));
  }

  if (c.tipo === 'archivo') {
    cuerpo.appendChild(interruptor('Permitir varios PDF', !!c.multiple, function (v) { c.multiple = v; marcarSucio(); }));
  }

  if (dato || c.tipo === 'subtitulo') {
    if (c.tipo !== 'subtitulo' && c.tipo !== 'acepto') {
      cuerpo.appendChild(campoForm('Texto de ayuda', entrada(c.ayuda, function (v) { c.ayuda = v; marcarSucio(); }), 'Aparece debajo de la respuesta.'));
    }
    if (['texto', 'parrafo', 'correo', 'telefono', 'numero'].indexOf(c.tipo) > -1) {
      cuerpo.appendChild(campoForm('Texto de ejemplo dentro del campo', entrada(c.placeholder, function (v) { c.placeholder = v; marcarSucio(); })));
    }
    if (['texto', 'opciones', 'lista', 'escala', 'nps', 'correo', 'telefono', 'fecha', 'numero', 'moneda', 'porcentaje', 'casillas', 'parrafo'].indexOf(c.tipo) > -1 && c.tipo !== 'subtitulo') {
      cuerpo.appendChild(el('label', { class: 'interruptor' },
        el('input', { type: 'checkbox', checked: c.ancho === 'completo', onchange: function (e) { c.ancho = e.target.checked ? 'completo' : ''; marcarSucio(); } }),
        el('span', { class: 'riel-sw' }), el('span', null, 'Ocupar todo el ancho')));
    }
  }

  if (dato) {
    var aviso = el('span', { class: 'aviso-mini' });
    cuerpo.appendChild(campoForm('Nombre de la columna en la hoja', entrada(c.col, function (v) {
      c.col = v;
      aviso.textContent = colOriginal && v !== colOriginal ? 'Las respuestas nuevas irán a otra columna; las anteriores se conservan en la columna “' + colOriginal + '”.' : '';
      marcarSucio();
    }, { placeholder: c.etiqueta }), 'Si lo deja vacío se usa el texto de la pregunta.'));
    cuerpo.appendChild(aviso);
    if (c.tipo === 'texto') {
      cuerpo.appendChild(campoForm('Formato exigido (opcional)', entrada(c.patron, function (v) { c.patron = v; marcarSucio(); }, { placeholder: 'Ej. ^\\d{4}$ para 4 dígitos' }),
        'Expresión regular. Déjelo vacío si no necesita validar el formato.'));
      cuerpo.appendChild(campoForm('Mensaje si el formato no coincide', entrada(c.mensaje, function (v) { c.mensaje = v; marcarSucio(); })));
    }
  }

  cuerpo.appendChild(editorCondicion(def, c, c.id, 'Mostrar solo si…'));
  var cerrar = panelLateral('Editar ' + (NOMBRE_TIPO[c.tipo] ? NOMBRE_TIPO[c.tipo][1].toLowerCase() : 'pregunta'), cuerpo, function () { pintarPestana(); });
}

/** Condición de visibilidad: una o varias preguntas anteriores, operador y valor. */
function editorCondicion(def, objeto, idHasta, tituloTexto) {
  var candidatos = [];
  var parar = false;
  def.pasos.forEach(function (p) {
    p.campos.forEach(function (c) {
      if (c.id === idHasta || p === objeto) parar = true;
      if (!parar && ['opciones', 'lista', 'casillas', 'texto', 'moneda', 'numero', 'acepto', 'escala', 'nps'].indexOf(c.tipo) > -1) candidatos.push(c);
    });
    if (p === objeto) parar = true;
  });

  var si = objeto.si ? clonar(objeto.si) : { campos: [], op: 'igual', valor: '' };
  var caja = el('div', { class: 'condicion' });

  function aplicar() {
    if (si.campos.length) objeto.si = clonar(si);
    else delete objeto.si;
    marcarSucio();
  }

  function pintar() {
    caja.innerHTML = '';
    caja.appendChild(el('b', { style: 'font-size:14px' }, tituloTexto));
    if (!candidatos.length) {
      caja.appendChild(el('p', { class: 'ayuda' }, 'No hay preguntas anteriores que se puedan usar como condición.'));
      return;
    }
    caja.appendChild(el('div', { class: 'lista-campos' }, candidatos.map(function (c) {
      return el('label', null,
        el('input', { type: 'checkbox', checked: si.campos.indexOf(c.id) > -1, onchange: function (e) {
          si.campos = si.campos.filter(function (x) { return x !== c.id; });
          if (e.target.checked) si.campos.push(c.id);
          aplicar();
          pintar();
        } }),
        el('span', null, c.etiqueta || c.texto || c.col));
    })));
    if (!si.campos.length) {
      caja.appendChild(el('p', { class: 'ayuda' }, 'Sin condición: siempre se muestra.'));
      return;
    }
    var opciones = [];
    si.campos.forEach(function (id) {
      var c = buscarCampo(def, id);
      if (c && c.opciones) c.opciones.forEach(function (o) { if (opciones.indexOf(o) === -1) opciones.push(o); });
      if (c && c.tipo === 'acepto' && opciones.indexOf('Sí') === -1) opciones.push('Sí');
    });
    caja.appendChild(el('select', { class: 'entrada', 'aria-label': 'Condición', value: si.op, onchange: function (e) { si.op = e.target.value; aplicar(); pintar(); } },
      el('option', { value: 'igual' }, si.campos.length > 1 ? 'alguna respuesta es igual a' : 'la respuesta es igual a'),
      el('option', { value: 'distinto' }, 'la respuesta es distinta de'),
      el('option', { value: 'lleno' }, 'tiene cualquier respuesta')));
    if (si.op !== 'lleno') {
      caja.appendChild(opciones.length
        ? el('select', { class: 'entrada', 'aria-label': 'Valor', value: si.valor, onchange: function (e) { si.valor = e.target.value; aplicar(); } },
            el('option', { value: '' }, 'Elija una respuesta'), opciones.map(function (o) { return el('option', { value: o }, o); }))
        : entrada(si.valor, function (v) { si.valor = v; aplicar(); }, { placeholder: 'Respuesta exacta', 'aria-label': 'Valor' }));
    }
  }
  pintar();
  return caja;
}


/* ========================== página pública ========================== */

function pintarEditorPagina(lienzo) {
  if (!ed.sitio) { ed.sitio = clonar(st.panel.sitio); ed.sitioSucio = false; }
  var s = ed.sitio;
  ['colores', 'aviso', 'portada', 'mosaico', 'encuestas', 'requisitos', 'pie'].forEach(function (k) { s[k] = s[k] || {}; });
  s.mosaico.piezas = s.mosaico.piezas || [{}, {}, {}, {}];
  while (s.mosaico.piezas.length < 4) s.mosaico.piezas.push({ titulo: '', texto: '' });

  var marco = el('div', { class: 'vista-escala' });
  var temporizador;
  function refrescarVista() {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () {
      marco.innerHTML = '';
      var lienzoPrevia = el('div', { class: 'lienzo-previa' });
      aplicarColores(s.colores, lienzoPrevia);
      var encuestas = ['actualizacion', 'satisfaccion'].map(function (id) { return st.panel.encuestas[id].definicion; });
      renderInicio(lienzoPrevia, s, encuestas, true);
      marco.appendChild(lienzoPrevia);
      lienzoPrevia.style.zoom = Math.max(.3, marco.clientWidth / 1440);
    }, 120);
  }
  function cambio() {
    ed.sitioSucio = true;
    estado.textContent = 'Cambios sin guardar';
    refrescarVista();
  }

  var estado = el('span', { class: 'estado-cambios' }, ed.sitioSucio ? 'Cambios sin guardar' : '');
  var guardar = el('button', { class: 'btn btn-primario', onclick: function () {
    guardar.disabled = true;
    guardar.textContent = 'Guardando…';
    apiPanel('guardarSitio', { sitio: s }).then(function (nuevo) {
      st.panel.sitio = nuevo;
      st.publico = null;
      ed.sitioSucio = false;
      estado.textContent = '';
      aplicarColores(nuevo.colores);
      avisar('Página actualizada.');
    }).catch(errorPanel).then(function () { guardar.disabled = false; guardar.textContent = 'Guardar cambios'; });
  } }, 'Guardar cambios');

  var texto = function (obj, clave, etiqueta, largo) {
    return campoForm(etiqueta, (largo ? areaTexto : entrada)(obj[clave], function (v) { obj[clave] = v; cambio(); }));
  };
  var visible = function (obj, etiqueta) {
    return interruptor(etiqueta || 'Mostrar esta sección', obj.visible !== false, function (v) { obj.visible = v; cambio(); });
  };
  var grupo = function (tituloTexto, abierto, hijos) {
    return el('details', { class: 'grupo', open: abierto || null }, el('summary', null, tituloTexto), el('div', { class: 'cuerpo' }, hijos));
  };
  var color = function (clave, etiqueta) {
    return el('label', { class: 'color' },
      el('input', { type: 'color', value: s.colores[clave] || (clave === 'principal' ? '#1F3D7A' : '#6CB33F'), oninput: function (e) { s.colores[clave] = e.target.value; cambio(); } }),
      el('span', null, etiqueta));
  };

  var form = el('div', { class: 'pagina-form' },
    grupo('Colores', true, [
      el('div', { class: 'colores' }, color('principal', 'Color principal'), color('acento', 'Color de acento')),
      el('button', { class: 'enlace', style: 'align-self:flex-start;font-size:14px', onclick: function () {
        s.colores = { principal: '#1F3D7A', acento: '#6CB33F' }; cambio(); pintarPestana();
      } }, 'Volver a los colores de EPL')]),
    grupo('Aviso superior', false, [visible(s.aviso, 'Mostrar aviso'), texto(s.aviso, 'texto', 'Texto del aviso')]),
    grupo('Portada', true, [visible(s.portada), texto(s.portada, 'titulo', 'Título'), texto(s.portada, 'texto', 'Texto', true), texto(s.portada, 'nota', 'Nota pequeña')]),
    grupo('Mosaico de la portada', false, [visible(s.mosaico, 'Mostrar mosaico')].concat(s.mosaico.piezas.map(function (pz, i) {
      return el('div', { style: 'display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--linea)' },
        el('b', { style: 'font-size:13.5px' }, 'Pieza ' + (i + 1)),
        entrada(pz.titulo, function (v) { pz.titulo = v; cambio(); }, { 'aria-label': 'Título pieza ' + (i + 1) }),
        areaTexto(pz.texto, function (v) { pz.texto = v; cambio(); }, { 'aria-label': 'Texto pieza ' + (i + 1), style: 'min-height:56px' }));
    }))),
    grupo('Sección de encuestas', false, [
      texto(s.encuestas, 'titulo', 'Título'), texto(s.encuestas, 'texto', 'Texto', true),
      el('p', { class: 'ayuda' }, 'El texto de cada tarjeta se edita en la pestaña Encuestas, en “Datos de la encuesta”.')]),
    grupo('Lista de requisitos', false, [
      visible(s.requisitos), texto(s.requisitos, 'titulo', 'Título'), texto(s.requisitos, 'texto', 'Texto', true),
      campoForm('Elementos de la lista', areaTexto((s.requisitos.items || []).join('\n'), function (v) {
        s.requisitos.items = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); cambio();
      }, { style: 'min-height:150px' }), 'Uno por línea.')]),
    grupo('Pie de página', false, [visible(s.pie), texto(s.pie, 'izquierda', 'Texto izquierdo', true), texto(s.pie, 'derecha', 'Texto derecho', true)]));

  agregar(lienzo, [
    el('div', { class: 'editor-barra' },
      el('h1', null, 'Página pública'),
      estado,
      el('div', { class: 'empuje' },
        el('button', { class: 'btn btn-secundario', onclick: function () {
          if (!confirm('¿Descartar los cambios sin guardar?')) return;
          ed.sitio = null; ed.sitioSucio = false; pintarPestana();
        } }, 'Descartar'),
        guardar)),
    el('div', { class: 'pagina-grid' }, form,
      el('div', { class: 'vista-marco' },
        el('div', { class: 'barra-navegador' }, el('i'), el('i'), el('i'), el('span', { style: 'margin-left:8px' }, 'Vista previa, se actualiza mientras escribe')),
        marco))
  ]);
  refrescarVista();
}


/* =============================== equipo =============================== */

function pintarEquipo(lienzo) {
  var esAdmin = st.sesion.rol === 'admin';
  var lista = el('div', { class: 'tabla-caja' }, el('p', { class: 'vacio' }, 'Cargando usuarios…'));

  var campoSimple = function (id, etiqueta, tipo, auto, ayuda, requerido) {
    return el('div', { class: 'campo' }, el('label', { for: id }, etiqueta),
      el('input', { id: id, type: tipo, class: 'entrada', autocomplete: auto, required: requerido !== false }),
      ayuda ? el('span', { class: 'ayuda' }, ayuda) : null);
  };

  var miClave = el('form', { class: 'ficha-form', onsubmit: function (e) {
    e.preventDefault();
    if ($('#clave-nueva').value !== $('#clave-repetir').value) return avisar('Las contraseñas nuevas no coinciden.', 'error');
    apiPanel('cambiarMiClave', { actual: $('#clave-actual').value, nueva: $('#clave-nueva').value }).then(function () {
      avisar('Contraseña actualizada.');
      e.target.reset();
    }).catch(errorPanel);
  } },
    campoSimple('clave-actual', 'Contraseña actual', 'password', 'current-password'),
    campoSimple('clave-nueva', 'Nueva contraseña', 'password', 'new-password', 'Mínimo 8 caracteres, con letras y números.'),
    campoSimple('clave-repetir', 'Repita la nueva contraseña', 'password', 'new-password'),
    el('button', { class: 'btn btn-secundario', type: 'submit' }, 'Cambiar contraseña'));

  var nuevo = el('form', { class: 'ficha-form', onsubmit: function (e) {
    e.preventDefault();
    apiPanel('guardarUsuario', { usuario: { correo: $('#u-correo').value, nombre: $('#u-nombre').value, rol: $('#u-rol').value, clave: $('#u-clave').value } })
      .then(function (usuarios) { avisar('Usuario guardado.'); e.target.reset(); pintarUsuarios(usuarios); })
      .catch(errorPanel);
  } },
    campoSimple('u-correo', 'Correo', 'email', 'off'),
    campoSimple('u-nombre', 'Nombre', 'text', 'off'),
    el('div', { class: 'campo' }, el('label', { for: 'u-rol' }, 'Rol'),
      el('select', { id: 'u-rol', class: 'entrada' },
        el('option', { value: 'analista' }, 'Analista: consulta y revisa respuestas'),
        el('option', { value: 'admin' }, 'Administrador: además edita encuestas, página y equipo'))),
    campoSimple('u-clave', 'Contraseña temporal', 'text', 'off', 'Si el usuario ya existe, déjela vacía para no cambiarla.', false),
    el('button', { class: 'btn btn-primario', type: 'submit' }, 'Guardar usuario'));

  function pintarUsuarios(usuarios) {
    lista.innerHTML = '';
    lista.appendChild(el('table', null,
      el('thead', null, el('tr', null, ['Usuario', 'Rol', 'Último acceso', 'Estado', ''].map(function (t) { return el('th', null, t); }))),
      el('tbody', null, usuarios.map(function (u) {
        var activo = u.activo === 'Sí';
        return el('tr', { style: 'cursor:default' },
          el('td', null, el('div', { class: 'principal' }, u.nombre), el('div', { class: 'secundario' }, u.correo)),
          el('td', null, u.rol === 'admin' ? 'Administrador' : 'Analista'),
          el('td', null, u.ultimo ? fechaCorta(u.ultimo) : 'Nunca'),
          el('td', null, el('span', { class: 'chip ' + (activo ? 'e-aprobado' : 'n-baja') }, activo ? 'Activo' : 'Inactivo')),
          el('td', { style: 'text-align:right' }, u.correo === st.sesion.correo ? el('span', { class: 'secundario' }, 'Usted')
            : el('button', { class: 'btn btn-secundario btn-chico', onclick: function () {
                apiPanel('cambiarActivoUsuario', { correo: u.correo, activo: !activo }).then(pintarUsuarios).catch(errorPanel);
              } }, activo ? 'Desactivar' : 'Activar')));
      }))));
  }

  var copia = el('span', null, st.panel.ultimaCopia ? fechaCorta(st.panel.ultimaCopia) + ', ' + st.panel.ultimaCopia.slice(11) : 'Aún no se ha hecho ninguna');
  var botonCopia = el('button', { class: 'btn btn-secundario', onclick: function () {
    botonCopia.disabled = true;
    botonCopia.textContent = 'Copiando…';
    apiPanel('copiaAhora').then(function (r) {
      st.panel.ultimaCopia = r.fecha;
      copia.textContent = fechaCorta(r.fecha) + ', ' + r.fecha.slice(11);
      avisar('Copia de seguridad creada.');
    }).catch(errorPanel).then(function () { botonCopia.disabled = false; botonCopia.textContent = 'Hacer copia ahora'; });
  } }, 'Hacer copia ahora');

  var filaEnlace = function (texto, hash) {
    var boton = botonCopiar(hash, 'Copiar enlace');
    boton.className = 'btn btn-secundario btn-chico';
    return el('div', { class: 'barra-fila', style: 'grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:6px 0;border-bottom:1px solid var(--linea)' },
      el('span', { class: 'etq' }, texto), boton);
  };
  var enlaces = el('section', { class: 'bloque', style: 'grid-column:auto' },
    el('h2', null, 'Enlaces para compartir'),
    el('div', { class: 'bloque-cuerpo barras' },
      filaEnlace('Página de inicio', '#/'),
      filaEnlace('Actualización de datos', '#/encuesta/actualizacion'),
      filaEnlace('Encuesta de satisfacción', '#/encuesta/satisfaccion')));

  agregar(lienzo, [
    cabecera(esAdmin ? 'Equipo, accesos y copias' : 'Mi cuenta'),
    el('div', { class: 'equipo' },
      el('div', { style: 'display:flex;flex-direction:column;gap:20px' },
        esAdmin ? lista : null,
        esAdmin ? el('section', { class: 'bloque', style: 'grid-column:auto' },
          el('h2', null, 'Copia de seguridad'),
          el('p', { class: 'bajada' }, 'Cada día a las 2 a. m. se guarda una copia completa de la hoja de cálculo en Drive. Se conservan las últimas 30.'),
          el('div', { class: 'bloque-cuerpo', style: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' },
            el('span', null, 'Última copia: ', el('b', null, copia)),
            botonCopia,
            el('a', { href: st.panel.carpetaUrl, target: '_blank', rel: 'noopener' }, 'Abrir carpeta en Drive'),
            el('a', { href: st.panel.hojaUrl, target: '_blank', rel: 'noopener' }, 'Abrir hoja de cálculo'))) : null,
        enlaces),
      el('div', { style: 'display:flex;flex-direction:column;gap:20px' },
        esAdmin ? el('section', { class: 'bloque', style: 'grid-column:auto' }, el('h2', null, 'Agregar o editar usuario'), el('div', { class: 'bloque-cuerpo' }, nuevo)) : null,
        el('section', { class: 'bloque', style: 'grid-column:auto' }, el('h2', null, 'Cambiar mi contraseña'), el('div', { class: 'bloque-cuerpo' }, miClave))))
  ]);

  if (esAdmin) apiPanel('listarUsuarios').then(pintarUsuarios).catch(errorPanel);
}
