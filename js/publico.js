/* Página pública: inicio y respuesta de encuestas */
'use strict';

var FRAGMENTO = 4 * 1024 * 1024;   // múltiplo de 256 KB, como lo exige Drive
var MAX_PDF = 100 * 1024 * 1024;

var fx = {          // estado de la encuesta que se está respondiendo
  enc: null,
  previa: false,
  resp: {},
  archivos: {},
  pasoId: null,
  visitados: {},
  envio: null
};


/* ============================== inicio ============================== */

function mostrarInicio() {
  pantallaCargando('Cargando…');
  cargarPublico().then(function (d) {
    var app = $('#app');
    app.innerHTML = '';
    renderInicio(app, d.sitio, d.encuestas, false);
    window.scrollTo(0, 0);
  }).catch(function (e) { pantallaError(e.message, mostrarInicio); });
}

/** Dibuja el inicio. También lo usa la vista previa del editor de la página. */
function renderInicio(cont, sitio, encuestas, previa) {
  var activas = encuestas.filter(function (e) { return e.activa; });
  var ir = function (destino) { return previa ? null : function () { irA(destino); }; };

  if (sitio.aviso && sitio.aviso.visible && sitio.aviso.texto) {
    cont.appendChild(el('div', { class: 'aviso-barra' }, chispa(), sitio.aviso.texto));
  }

  cont.appendChild(el('header', { class: 'barra' },
    el('img', { src: LOGO_MARCA, alt: 'EPL', class: 'barra-logo' }),
    el('button', { class: 'enlace empuje', onclick: ir('#/equipo') }, st.sesion ? 'Ir al panel' : 'Acceso del equipo EPL')));

  var p = sitio.portada || {};
  if (p.visible !== false) {
    cont.appendChild(el('main', { class: 'inicio' },
      el('section', null,
        el('h1', null, p.titulo),
        p.texto ? el('p', { class: 'inicio-lead' }, p.texto) : null,
        el('div', { class: 'inicio-acciones' },
          activas.map(function (e, i) {
            return el('button', { class: 'btn btn-grande ' + (i === 0 ? 'btn-primario' : 'btn-secundario'), onclick: ir('#/encuesta/' + e.id) }, e.boton || e.titulo);
          }),
          !activas.length ? el('span', { class: 'inicio-nota' }, 'En este momento no hay encuestas disponibles.') : null),
        p.nota ? el('p', { class: 'inicio-nota', style: 'margin-top:18px' }, p.nota) : null),
      sitio.mosaico && sitio.mosaico.visible !== false ? mosaico(sitio.mosaico.piezas || []) : el('div')));
  }

  var b = sitio.encuestas || {};
  cont.appendChild(el('section', { class: 'bloque-encuestas', id: 'encuestas' },
    b.titulo ? el('h2', null, b.titulo) : null,
    b.texto ? el('p', null, b.texto) : null,
    el('div', { class: 'tarjetas' }, encuestas.map(function (e, i) { return tarjetaEncuesta(e, i, previa); }))));

  var r = sitio.requisitos || {};
  if (r.visible !== false && (r.items || []).length) {
    cont.appendChild(el('section', { class: 'requisitos' },
      el('div', null, el('h2', null, r.titulo), r.texto ? el('p', null, r.texto) : null),
      el('ul', null, r.items.map(function (t) { return el('li', null, chispa(), el('span', null, t)); }))));
  }

  var pie = sitio.pie || {};
  if (pie.visible !== false) {
    cont.appendChild(el('footer', { class: 'pie' }, el('span', null, pie.izquierda), el('span', null, pie.derecha)));
  }
}

function mosaico(piezas) {
  return el('div', { class: 'mosaico' },
    [0, 1, 2, 3].map(function (i) {
      var pz = piezas[i] || {};
      return el('div', { class: 'tesela t' + i },
        el('span', { class: 'tesela-n' }, String(i + 1)),
        el('strong', null, pz.titulo || ''),
        el('span', null, pz.texto || ''));
    }),
    el('div', { class: 'mosaico-estrella', html: ICONOS.estrella.replace('currentColor', '#fff') }));
}

function tarjetaEncuesta(e, i, previa) {
  var t = el('article', { class: 'tarjeta' + (i === 0 ? ' oscura' : '') + (e.activa ? '' : ' apagada') },
    el('span', { class: 'icono', html: e.id === 'satisfaccion' ? ICONOS.sonrisa : ICONOS.documento }),
    e.activa ? null : el('span', { class: 'etiqueta-estado' }, 'No disponible por ahora'),
    el('h3', null, e.titulo),
    el('p', null, e.descripcion),
    el('div', { class: 'meta-tarjeta' },
      e.tiempoEstimado ? el('span', null, 'Toma ' + e.tiempoEstimado) : null,
      e.activa && e.pasos.length ? el('span', null, e.pasos.length + (e.pasos.length === 1 ? ' sección' : ' secciones')) : null),
    el('button', { class: 'btn btn-primario', disabled: !e.activa, onclick: previa || !e.activa ? null : function () { irA('#/encuesta/' + e.id); } },
      e.activa ? (e.boton || 'Responder') : 'No disponible'));

  // El brillo sigue el puntero
  t.addEventListener('mousemove', function (ev) {
    var r = t.getBoundingClientRect();
    t.style.setProperty('--x', (ev.clientX - r.left) + 'px');
    t.style.setProperty('--y', (ev.clientY - r.top) + 'px');
  });
  return t;
}


/* ============================== encuesta ============================== */

function claveBorrador() { return 'epl-borrador-' + fx.enc.id; }

function mostrarEncuesta(id, previa) {
  pantallaCargando('Preparando la encuesta…');
  var definicion = previa ? leerLocal('epl-previa-' + id, true) : null;

  cargarPublico().then(function (d) {
    var enc = definicion || d.encuestas.filter(function (e) { return e.id === id; })[0];
    if (!enc) return pantallaError('No encontramos esa encuesta.', function () { irA('#/'); });
    if (!enc.activa && !definicion) return pantallaError('La encuesta “' + enc.titulo + '” no está disponible en este momento.', function () { irA('#/'); });

    if (!fx.enc || fx.enc.id !== enc.id || fx.previa !== !!definicion) {
      fx.enc = enc;
      fx.previa = !!definicion;
      fx.archivos = {};
      fx.envio = null;
      var b = fx.previa ? null : leerLocal(claveBorrador());
      fx.resp = b ? b.resp || {} : {};
      fx.pasoId = b ? b.pasoId : null;
      fx.visitados = b ? b.visitados || {} : {};
      fx.retomado = !!b;
    }
    enc.pasos.forEach(function (p) {
      p.campos.forEach(function (c) { if (c.defecto && fx.resp[c.id] == null) fx.resp[c.id] = c.defecto; });
    });
    vistaEncuesta();
  }).catch(function (e) { pantallaError(e.message, function () { mostrarEncuesta(id, previa); }); });
}

function vistaEncuesta() {
  var app = $('#app');
  app.innerHTML = '';
  window.scrollTo(0, 0);
  agregar(app, [
    fx.previa ? el('div', { class: 'cinta-previa' }, 'Vista previa: así verá la encuesta el cliente. El envío está desactivado.') : null,
    el('header', { class: 'barra barra-form' },
      el('img', { src: LOGO_MARCA, alt: 'EPL', class: 'barra-logo' }),
      el('span', { class: 'barra-titulo' }, fx.enc.titulo),
      el('span', { class: 'guardado', id: 'guardado' }, fx.retomado ? 'Retomando su avance guardado' : ''),
      el('button', { class: 'enlace', onclick: function () { fx.previa ? window.close() : irA('#/'); } }, fx.previa ? 'Cerrar' : 'Salir')),
    el('div', { class: 'form-layout' },
      el('nav', { class: 'riel', id: 'riel', 'aria-label': 'Secciones de la encuesta' }),
      el('main', { class: 'paso', id: 'paso' }))
  ]);
  pintarPaso();
}

function vis() { return visibilidad(fx.enc, fx.resp); }
function pasosVisibles() { var v = vis(); return fx.enc.pasos.filter(function (p) { return v['paso:' + p.id]; }); }

var temporizadorBorrador;
function guardarBorrador() {
  if (fx.previa) return;
  clearTimeout(temporizadorBorrador);
  var clave = claveBorrador();
  var datos = { resp: fx.resp, pasoId: fx.pasoId, visitados: fx.visitados };
  temporizadorBorrador = setTimeout(function () {
    guardarLocal(clave, datos);
    var g = $('#guardado');
    if (g) g.textContent = 'Avance guardado en este equipo';
  }, 400);
}

function indiceActual() {
  var pasos = pasosVisibles();
  var i = pasos.findIndex(function (p) { return p.id === fx.pasoId; });
  if (i < 0) { i = 0; fx.pasoId = pasos[0].id; }
  return i;
}

function pintarRiel() {
  var pasos = pasosVisibles();
  var i = indiceActual();
  var riel = $('#riel');
  riel.innerHTML = '';
  agregar(riel, [
    el('ol', null, pasos.map(function (p, k) {
      var hecho = fx.visitados[p.id] && k !== i;
      return el('li', { class: k === i ? 'actual' : (hecho ? 'hecho' : '') },
        el('button', { type: 'button', 'data-ir': hecho ? p.id : null, 'aria-current': k === i ? 'step' : null,
          onclick: hecho ? function () { irPaso(p.id); } : null },
          el('span', { class: 'marca-paso', html: hecho ? ICONOS.cheque : String(k + 1) }),
          p.titulo));
    })),
    el('div', { class: 'riel-avance' },
      el('span', null, 'Paso ' + (i + 1) + ' de ' + pasos.length),
      el('div', { class: 'progreso' }, el('div', { style: 'width:' + Math.round((i + 1) / pasos.length * 100) + '%' })))
  ]);
}

function irPaso(id) {
  fx.pasoId = id;
  guardarBorrador();
  pintarPaso();
  window.scrollTo({ top: 0 });
}

function pintarPaso(enfocar) {
  var pasos = pasosVisibles();
  var i = indiceActual();
  var paso = pasos[i];
  var ultimo = i === pasos.length - 1;
  var v = vis();
  fx.visitados[paso.id] = true;
  pintarRiel();

  var cont = $('#paso');
  cont.innerHTML = '';
  var form = el('form', { class: 'campos', id: 'campos', novalidate: true, onsubmit: function (e) { e.preventDefault(); avanzar(); } });
  if (ultimo) form.appendChild(resumenEnvio());
  agregar(form, paso.campos.filter(function (c) { return v[c.id]; }).map(campo));

  agregar(cont, [
    el('div', null,
      el('span', { class: 'paso-contador' }, 'Paso ' + (i + 1) + ' de ' + pasos.length),
      el('h1', null, paso.titulo),
      paso.intro ? el('p', { class: 'paso-intro' }, paso.intro) : null),
    form,
    el('div', { class: 'paso-acciones' },
      i > 0 ? el('button', { type: 'button', class: 'btn btn-secundario', onclick: function () { irPaso(pasos[i - 1].id); } }, 'Anterior') : null,
      el('button', { type: 'submit', form: 'campos', class: 'btn btn-primario' }, ultimo ? 'Enviar respuestas' : 'Continuar'))
  ]);

  if (enfocar) {
    var o = $(enfocar, cont);
    if (o) o.focus({ preventScroll: true });
  }
}

function repintar(selector) {
  var y = window.scrollY;
  pintarPaso(selector);
  window.scrollTo(0, y);
}

function cambiar(c, valor, repintarAlFinal, selector) {
  var antes = visibilidadFirma();
  fx.resp[c.id] = valor;
  limpiarError(c.id);
  guardarBorrador();
  // Solo se repinta si la respuesta muestra u oculta otras preguntas
  if (repintarAlFinal || antes !== visibilidadFirma()) repintar(selector);
}

function visibilidadFirma() {
  var v = vis();
  return Object.keys(v).filter(function (k) { return v[k]; }).join('|');
}


/* ------------------------------- campos ------------------------------- */

function textoLegal(texto) {
  var bloques = String(texto || '').split(/\n\s*\n/);
  return bloques.map(function (b) {
    var lineas = b.split('\n');
    var items = lineas.filter(function (l) { return /^\s*-\s+/.test(l); });
    var parrafo = lineas.filter(function (l) { return !/^\s*-\s+/.test(l); }).join(' ').trim();
    return [
      parrafo ? el('p', null, parrafo) : null,
      items.length ? el('ol', null, items.map(function (l) { return el('li', null, l.replace(/^\s*-\s+/, '')); })) : null
    ];
  });
}

function etiquetaCampo(c, idHtml, comoTexto) {
  var opcional = c.req ? null : el('span', { class: 'opcional' }, 'opcional');
  return comoTexto
    ? el('span', { class: 'etiqueta', id: idHtml }, c.etiqueta, opcional)
    : el('label', { for: idHtml }, c.etiqueta, opcional);
}

function campo(c) {
  if (c.tipo === 'subtitulo') return el('h3', { class: 'campos-sub' }, c.etiqueta);
  if (c.tipo === 'nota') return el('p', { class: 'nota' }, c.texto);
  if (c.tipo === 'legal') return el('div', { class: 'legal', tabindex: '0' }, textoLegal(c.texto));
  if (c.tipo === 'archivo') return campoArchivo(c);

  if (c.tipo === 'acepto') {
    var marcado = fx.resp[c.id] === 'Sí';
    return el('label', { class: 'acepto' + (marcado ? ' marcado' : ''), 'data-campo': c.id },
      el('input', { type: 'checkbox', name: c.id, checked: marcado, onchange: function (e) {
        e.target.parentNode.classList.toggle('marcado', e.target.checked);
        cambiar(c, e.target.checked ? 'Sí' : '');
      } }),
      el('span', null, el('span', { class: 'acepto-texto' }, c.texto || c.etiqueta), el('span', { class: 'campo-error', style: 'display:block' })));
  }

  var idHtml = 'c-' + c.id;
  var valor = fx.resp[c.id] == null ? '' : fx.resp[c.id];
  var control;
  var grupo = false;

  switch (c.tipo) {
    case 'opciones':
      grupo = true;
      control = el('div', { class: 'pildoras', role: 'radiogroup', 'aria-labelledby': idHtml },
        (c.opciones || []).map(function (o) {
          return el('label', { class: 'pildora' },
            el('input', { type: 'radio', name: c.id, value: o, checked: valor === o, onchange: function () {
              cambiar(c, o, false, 'input[name="' + c.id + '"][value="' + o.replace(/"/g, '\\"') + '"]');
            } }),
            el('span', null, o));
        }));
      break;

    case 'casillas':
      grupo = true;
      var marcadas = Array.isArray(valor) ? valor : [];
      control = el('div', { class: 'pildoras', role: 'group', 'aria-labelledby': idHtml },
        (c.opciones || []).map(function (o) {
          return el('label', { class: 'pildora multiple' },
            el('input', { type: 'checkbox', value: o, checked: marcadas.indexOf(o) > -1, onchange: function (e) {
              var lista = (Array.isArray(fx.resp[c.id]) ? fx.resp[c.id] : []).filter(function (x) { return x !== o; });
              if (e.target.checked) lista.push(o);
              cambiar(c, lista);
            } }),
            el('span', null, o));
        }));
      break;

    case 'escala':
      grupo = true;
      control = escala(c, Number(valor) || 0, idHtml);
      break;

    case 'nps':
      grupo = true;
      control = nps(c, valor === '' ? null : Number(valor), idHtml);
      break;

    case 'lista':
      control = el('select', { id: idHtml, class: 'entrada', value: valor, onchange: function (e) { cambiar(c, e.target.value); } },
        el('option', { value: '' }, 'Seleccione'), (c.opciones || []).map(function (o) { return el('option', { value: o }, o); }));
      break;

    case 'parrafo':
      control = el('textarea', { id: idHtml, class: 'entrada', value: valor, maxlength: '3000', placeholder: c.placeholder || null,
        oninput: function (e) { cambiar(c, e.target.value); } });
      break;

    case 'moneda':
      control = el('div', { class: 'moneda' },
        el('input', { id: idHtml, class: 'entrada', inputmode: 'numeric', autocomplete: 'off', value: valor ? numero(Number(valor)) : '',
          oninput: function (e) {
            var d = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
            e.target.value = d ? numero(Number(d)) : '';
            cambiar(c, d, false, '#' + idHtml);
          } }));
      break;

    default:
      var tipos = { correo: 'email', telefono: 'tel', fecha: 'date', porcentaje: 'number', numero: 'number' };
      var num = c.tipo === 'porcentaje' || c.tipo === 'numero';
      control = el('input', {
        id: idHtml, class: 'entrada', type: tipos[c.tipo] || 'text', value: valor, placeholder: c.placeholder || null,
        inputmode: num ? 'decimal' : null, step: num ? 'any' : null,
        min: c.tipo === 'porcentaje' ? '0' : null, max: c.tipo === 'porcentaje' ? '100' : null,
        autocomplete: c.tipo === 'correo' ? 'email' : (c.tipo === 'telefono' ? 'tel' : null),
        maxlength: c.tipo === 'fecha' || num ? null : '250',
        oninput: function (e) { cambiar(c, e.target.value); }
      });
  }

  return el('div', { class: 'campo' + (c.ancho === 'completo' || grupo ? ' completo' : ''), 'data-campo': c.id },
    etiquetaCampo(c, idHtml, grupo),
    control,
    c.ayuda ? el('span', { class: 'ayuda' }, c.ayuda) : null,
    el('span', { class: 'campo-error' }));
}

function textosEscala(c) {
  if (Array.isArray(c.etiquetas) && c.etiquetas.length === 5) return c.etiquetas;
  return [c.minEtiqueta || 'Muy malo', 'Malo', 'Regular', 'Bueno', c.maxEtiqueta || 'Excelente'];
}

function escala(c, valor, idHtml) {
  var textos = textosEscala(c);
  var leyenda = el('span', { class: 'escala-texto' });
  var botones = [];
  var pintar = function (n, fijo) {
    botones.forEach(function (b, k) { b.classList.toggle('encendida', k < n); });
    leyenda.innerHTML = '';
    if (n) agregar(leyenda, [el('b', null, n + ' de 5'), ', ' + textos[n - 1].toLowerCase()]);
    else leyenda.textContent = fijo ? '' : 'Toque una estrella para calificar';
  };
  for (var n = 1; n <= 5; n++) {
    (function (n) {
      var b = el('button', { type: 'button', class: 'estrella-btn', role: 'radio', 'aria-checked': valor === n ? 'true' : 'false',
        'aria-label': n + ' de 5, ' + textos[n - 1], html: ICONOS.estrella,
        onclick: function () { cambiar(c, String(n)); pintar(n); valor = n; },
        onmouseenter: function () { pintar(n); },
        onfocus: function () { pintar(n); } });
      botones.push(b);
    })(n);
  }
  var caja = el('div', { class: 'estrellas', role: 'radiogroup', 'aria-labelledby': idHtml, onmouseleave: function () { pintar(valor); } }, botones);
  pintar(valor);
  return el('div', { class: 'escala' }, caja, leyenda);
}

function nps(c, valor, idHtml) {
  var botones = [];
  var marcar = function (v) {
    botones.forEach(function (b, k) {
      b.className = k === v ? (k <= 6 ? 'sel-bajo' : (k <= 8 ? 'sel-medio' : 'sel-alto')) : '';
      b.setAttribute('aria-checked', k === v ? 'true' : 'false');
    });
  };
  for (var n = 0; n <= 10; n++) {
    (function (n) {
      botones.push(el('button', { type: 'button', role: 'radio', 'aria-label': String(n), onclick: function () { marcar(n); cambiar(c, String(n)); } }, String(n)));
    })(n);
  }
  marcar(valor);
  return el('div', null,
    el('div', { class: 'nps', role: 'radiogroup', 'aria-labelledby': idHtml }, botones),
    el('div', { class: 'nps-extremos', style: 'margin-top:6px' }, el('span', null, 'Nada probable'), el('span', null, 'Muy probable')));
}

function campoArchivo(c) {
  var lista = fx.archivos[c.id] || [];
  var idInput = 'f-' + c.id;
  var zona = el('label', { class: 'soltar', for: idInput, html: ICONOS.subir },
    lista.length && c.multiple ? 'Agregar otro PDF' : (lista.length ? 'Reemplazar PDF' : 'Adjuntar PDF'));
  zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('encima'); });
  zona.addEventListener('dragleave', function () { zona.classList.remove('encima'); });
  zona.addEventListener('drop', function (e) { e.preventDefault(); zona.classList.remove('encima'); agregarArchivos(c, e.dataTransfer.files); });

  return el('div', { class: 'campo-archivo' },
    el('div', { class: 'anexo', 'data-campo': c.id },
      el('div', null, el('h3', null, c.etiqueta, c.req ? el('span', { class: 'marca-req' }, 'Obligatorio') : el('span', { class: 'marca-opc' }, 'Si aplica'))),
      c.ayuda ? el('span', { class: 'ayuda' }, c.ayuda) : null,
      zona,
      el('input', { type: 'file', id: idInput, class: 'oculto', accept: 'application/pdf,.pdf', multiple: c.multiple ? true : null,
        onchange: function (e) { agregarArchivos(c, e.target.files); } }),
      el('ul', { class: 'archivos' }, lista.map(function (f, k) {
        return el('li', { class: 'archivo' },
          el('span', { class: 'nombre', title: f.name }, f.name),
          el('span', { class: 'peso' }, peso(f.size)),
          el('button', { type: 'button', 'aria-label': 'Quitar ' + f.name, onclick: function () { lista.splice(k, 1); repintar(); } }, 'Quitar'));
      })),
      el('span', { class: 'campo-error' })));
}

function agregarArchivos(c, archivos) {
  var validos = [];
  Array.prototype.forEach.call(archivos || [], function (f) {
    if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) return avisar(f.name + ' no es un PDF.', 'error');
    if (f.size > MAX_PDF) return avisar(f.name + ' pesa más de 100 MB.', 'error');
    if (!f.size) return avisar(f.name + ' está vacío.', 'error');
    validos.push(f);
  });
  if (!validos.length) return;
  fx.archivos[c.id] = c.multiple ? (fx.archivos[c.id] || []).concat(validos) : [validos[0]];
  limpiarError(c.id);
  repintar();
}

function limpiarError(id) {
  var n = document.querySelector('[data-campo="' + id + '"]');
  if (!n) return;
  n.classList.remove('con-error');
  var e = $('.campo-error', n);
  if (e) e.textContent = '';
}

function marcarError(id, texto) {
  var n = document.querySelector('[data-campo="' + id + '"]');
  if (!n) return;
  n.classList.add('con-error');
  var e = $('.campo-error', n);
  if (e) e.textContent = texto;
}


/* ----------------------------- validación ----------------------------- */

function errorDeCampo(c) {
  if (c.tipo === 'archivo') return c.req && !(fx.archivos[c.id] || []).length ? 'Adjunte este documento en PDF.' : '';
  var bruto = fx.resp[c.id];
  if (c.tipo === 'casillas') return c.req && !(Array.isArray(bruto) && bruto.length) ? 'Elija al menos una opción.' : '';
  var v = String(bruto == null ? '' : bruto).trim();
  if (c.tipo === 'acepto') return c.req && v !== 'Sí' ? (c.mensaje || 'Debe aceptar para continuar.') : '';
  if (!v) return c.req ? (c.tipo === 'escala' || c.tipo === 'nps' || c.tipo === 'opciones' ? 'Elija una opción.' : 'Este campo es obligatorio.') : '';
  if (c.tipo === 'correo' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) return 'Revise el correo, parece incompleto.';
  if (c.tipo === 'telefono' && !/^[0-9+()\s-]{7,20}$/.test(v)) return 'Escriba un número de teléfono válido.';
  if (c.tipo === 'porcentaje' && !(Number(v) >= 0 && Number(v) <= 100)) return 'Escriba un porcentaje entre 0 y 100.';
  if (c.tipo === 'fecha' && new Date(v) > new Date()) return 'La fecha no puede ser posterior a hoy.';
  if (c.patron) {
    try { if (!new RegExp(c.patron).test(v)) return c.mensaje || 'Revise el formato.'; } catch (e) { /* patrón mal escrito: se ignora */ }
  }
  return '';
}

function validarPaso(paso) {
  var v = vis();
  var errores = [];
  paso.campos.forEach(function (c) {
    if (!v[c.id] || !esDato(c)) return;
    var msg = errorDeCampo(c);
    if (msg) { marcarError(c.id, msg); errores.push(c.id); }
  });
  if (errores.length) {
    var primero = document.querySelector('[data-campo="' + errores[0] + '"]');
    if (primero) {
      primero.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var foco = $('input, select, textarea, button', primero);
      if (foco) foco.focus({ preventScroll: true });
    }
    avisar(errores.length === 1 ? 'Hay una respuesta por completar.' : 'Hay ' + errores.length + ' respuestas por completar.', 'error');
  }
  return !errores.length;
}

function primerPasoIncompleto() {
  var v = vis();
  return pasosVisibles().filter(function (p) {
    return p.campos.some(function (c) { return v[c.id] && esDato(c) && errorDeCampo(c); });
  })[0] || null;
}

function avanzar() {
  var pasos = pasosVisibles();
  var i = indiceActual();
  if (!validarPaso(pasos[i])) return;
  if (i < pasos.length - 1) return irPaso(pasos[i + 1].id);
  var pendiente = primerPasoIncompleto();
  if (pendiente) {
    irPaso(pendiente.id);
    setTimeout(function () { validarPaso(pendiente); }, 60);
    return;
  }
  if (fx.previa) return avisar('Vista previa: todo está completo. En la versión publicada aquí se enviarían las respuestas.');
  enviar();
}


/* ------------------------------- envío ------------------------------- */

function listaParaSubir() {
  var v = vis();
  var salida = [];
  fx.enc.pasos.forEach(function (p) {
    p.campos.forEach(function (c) {
      if (c.tipo !== 'archivo' || !v[c.id]) return;
      (fx.archivos[c.id] || []).forEach(function (f, k) {
        salida.push({ campo: c, archivo: f, clave: c.id + '|' + k + '|' + f.name + '|' + f.size + '|' + f.lastModified });
      });
    });
  });
  return salida;
}

function resumenEnvio() {
  var lista = listaParaSubir();
  var total = lista.reduce(function (s, x) { return s + x.archivo.size; }, 0);
  var v = vis();
  var respondidas = 0;
  var totalPreg = 0;
  fx.enc.pasos.forEach(function (p) {
    p.campos.forEach(function (c) {
      if (!v[c.id] || !esDato(c) || c.tipo === 'archivo') return;
      totalPreg++;
      var r = fx.resp[c.id];
      if (r != null && String(r) !== '' && !(Array.isArray(r) && !r.length)) respondidas++;
    });
  });
  return el('div', { class: 'resumen' },
    el('div', null, el('b', null, fx.resp.nombre || fx.enc.titulo), el('span', null, fx.resp.numeroId ? 'Identificación ' + fx.resp.numeroId : 'Resumen de sus respuestas')),
    el('div', null, el('b', null, respondidas + ' de ' + totalPreg), el('span', null, 'preguntas respondidas')),
    el('div', null, el('b', null, String(lista.length)), el('span', null, lista.length ? 'PDF por cargar, ' + peso(total) : 'archivos adjuntos')));
}

function respuestasParaEnviar() {
  var v = vis();
  var salida = {};
  fx.enc.pasos.forEach(function (p) {
    p.campos.forEach(function (c) {
      if (!v[c.id] || !esDato(c) || c.tipo === 'archivo') return;
      var r = fx.resp[c.id];
      if (r == null || r === '' || (Array.isArray(r) && !r.length)) return;
      salida[c.id] = Array.isArray(r) ? r : String(r).trim();
    });
  });
  return salida;
}

function leerBase64(blob) {
  return new Promise(function (ok, mal) {
    var r = new FileReader();
    r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
    r.onerror = function () { mal(new Error('No se pudo leer el archivo desde su equipo.')); };
    r.readAsDataURL(blob);
  });
}

function conReintentos(fn, veces) {
  return fn().catch(function (e) {
    if (veces <= 1 || /EXPEDIENTE_VENCIDO|PDF/.test(e.message)) throw e;
    return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return conReintentos(fn, veces - 1); });
  });
}

function dialogoEnvio(hayArchivos) {
  var barra = el('div');
  var estado = el('p', null, hayArchivos ? 'Preparando la carga de documentos…' : 'Enviando sus respuestas…');
  var porcentaje = el('span', null, '0 %');
  var detalle = el('span');
  var cajaError = el('div', { class: 'error', hidden: true });
  var acciones = el('div', { class: 'dialogo-acciones', hidden: true });
  var velo = el('div', { class: 'velo' },
    el('div', { class: 'dialogo', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'titulo-envio' },
      el('h2', { id: 'titulo-envio' }, 'Enviando'),
      estado,
      hayArchivos ? el('div', { class: 'progreso' }, barra) : null,
      hayArchivos ? el('div', { class: 'progreso-texto' }, detalle, porcentaje) : null,
      cajaError, acciones));
  document.body.appendChild(velo);
  return {
    estado: function (t) { estado.textContent = t; },
    avance: function (hecho, total) {
      var p = total ? Math.min(100, Math.round(hecho / total * 100)) : 100;
      barra.style.width = p + '%';
      porcentaje.textContent = p + ' %';
      detalle.textContent = total ? peso(hecho) + ' de ' + peso(total) : '';
    },
    error: function (texto, reintentar) {
      cajaError.hidden = false;
      cajaError.textContent = texto;
      acciones.hidden = false;
      acciones.innerHTML = '';
      agregar(acciones, [
        el('button', { class: 'btn btn-secundario', onclick: function () { velo.remove(); } }, 'Revisar respuestas'),
        el('button', { class: 'btn btn-primario', onclick: function () { velo.remove(); reintentar(); } }, 'Intentar de nuevo')
      ]);
    },
    cerrar: function () { velo.remove(); }
  };
}

function enviar() {
  var lista = listaParaSubir();
  var total = lista.reduce(function (s, x) { return s + x.archivo.size; }, 0);
  var ui = dialogoEnvio(lista.length > 0);
  var encId = fx.enc.id;

  (async function () {
    if (lista.length && !fx.envio) {
      var exp = await api('abrirEnvio', { encuesta: encId, nombre: fx.resp.nombre, identificacion: fx.resp.numeroId });
      fx.envio = { radicado: exp.radicado, token: exp.token, hechos: {} };
    }
    var env = fx.envio;
    if (lista.length) {
      var subido = lista.filter(function (x) { return env.hechos[x.clave]; }).reduce(function (s, x) { return s + x.archivo.size; }, 0);
      ui.avance(subido, total);
      for (var n = 0; n < lista.length; n++) {
        var x = lista[n];
        if (env.hechos[x.clave]) continue;
        ui.estado('Cargando ' + x.archivo.name + ' (' + (n + 1) + ' de ' + lista.length + ')');
        var id = await api('iniciarSubida', { radicado: env.radicado, token: env.token, nombre: x.archivo.name, tamano: x.archivo.size, campo: x.campo.id });
        for (var inicio = 0; inicio < x.archivo.size; inicio += FRAGMENTO) {
          var fin = Math.min(inicio + FRAGMENTO, x.archivo.size);
          var datos = await leerBase64(x.archivo.slice(inicio, fin));
          await conReintentos((function (desde, b64) {
            return function () { return api('subirFragmento', { radicado: env.radicado, token: env.token, subida: id, inicio: desde, datos: b64 }); };
          })(inicio, datos), 3);
          ui.avance(subido + fin, total);
        }
        subido += x.archivo.size;
        env.hechos[x.clave] = true;
      }
      ui.estado('Registrando sus respuestas…');
    }
    return api('enviarRespuesta', {
      encuesta: encId,
      radicado: env ? env.radicado : null,
      token: env ? env.token : null,
      respuestas: respuestasParaEnviar()
    });
  })().then(function (r) {
    ui.cerrar();
    clearTimeout(temporizadorBorrador);
    guardarLocal(claveBorrador(), null);
    var enc = fx.enc;
    fx.enc = null;
    fx.resp = {}; fx.archivos = {}; fx.visitados = {}; fx.pasoId = null; fx.envio = null;
    vistaGracias(enc, r);
  }).catch(function (e) {
    var msg = e.message;
    if (/EXPEDIENTE_VENCIDO/.test(msg)) {
      fx.envio = null;
      msg = 'La sesión de carga venció. Al intentar de nuevo se cargarán otra vez los documentos.';
    }
    ui.error(msg, enviar);
  });
}

function vistaGracias(enc, r) {
  var app = $('#app');
  app.innerHTML = '';
  window.scrollTo(0, 0);
  var otra = (st.publico ? st.publico.encuestas : []).filter(function (e) { return e.activa && e.id !== enc.id; })[0];

  var destello = el('div', { class: 'destello', 'aria-hidden': 'true' }, el('div', { class: 'centro', html: ICONOS.estrella }));
  for (var i = 0; i < 12; i++) {
    var ang = (i / 12) * Math.PI * 2;
    var dist = 70 + (i % 3) * 22;
    destello.appendChild(el('span', { class: 'chispa-vuela', html: ICONOS.estrella,
      style: '--dx:' + Math.round(Math.cos(ang) * dist) + 'px;--dy:' + Math.round(Math.sin(ang) * dist) + 'px;' +
        'animation-delay:' + (0.1 + (i % 4) * 0.05) + 's;color:' + (i % 2 ? 'var(--verde-logo)' : 'var(--azul)') }));
  }

  agregar(app, [
    el('header', { class: 'barra' }, el('img', { src: LOGO_MARCA, alt: 'EPL', class: 'barra-logo' })),
    el('main', { class: 'gracias' },
      destello,
      el('h1', null, enc.id === 'satisfaccion' ? '¡Gracias por su opinión!' : 'Recibimos su información'),
      el('p', null, r.mensaje || enc.mensajeFinal || ''),
      el('div', { class: 'radicado' }, r.radicado),
      el('p', { style: 'font-size:15px' }, 'Guarde este número para cualquier consulta.'),
      el('p', { style: 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap' },
        otra ? el('button', { class: 'btn btn-primario', onclick: function () { irA('#/encuesta/' + otra.id); } }, otra.boton || otra.titulo) : null,
        el('button', { class: 'btn btn-secundario', onclick: function () { irA('#/'); } }, 'Volver al inicio')))
  ]);
}
