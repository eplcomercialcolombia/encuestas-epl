/**
 * Contenido inicial de la página y de las dos encuestas.
 * Solo se usa al instalar o al "Restaurar versión original" desde el panel;
 * después todo se edita desde el panel y queda guardado en la hoja Configuracion.
 */

function sitioPredeterminado_() {
  return {
    colores: { principal: '#1F3D7A', acento: '#6CB33F' },
    aviso: { visible: false, texto: 'Recuerde actualizar sus datos antes del cierre de mes.' },
    portada: {
      visible: true,
      titulo: 'Su opinión y sus datos nos ayudan a mejorar',
      texto: 'Desde aquí puede actualizar la información de su empresa ante EPL y contarnos cómo fue su experiencia con nosotros.',
      nota: 'Las respuestas llegan directamente al equipo de EPL.'
    },
    mosaico: {
      visible: true,
      piezas: [
        { titulo: 'Sus datos', texto: 'Identificación, contacto e información financiera y tributaria.' },
        { titulo: 'Soportes en PDF', texto: 'RUT, cédula, certificaciones y estados financieros.' },
        { titulo: 'Su experiencia', texto: 'Califique calidad, precio, entregas, innovación y servicio.' },
        { titulo: 'Seguimiento', texto: 'El equipo de EPL revisa cada respuesta y lo contacta.' }
      ]
    },
    encuestas: {
      titulo: 'Elija qué quiere hacer hoy',
      texto: 'Cada encuesta se puede responder por separado. Su avance se guarda en este equipo mientras responde.'
    },
    requisitos: {
      visible: true,
      titulo: 'Para actualizar sus datos, tenga a mano',
      texto: 'Todos los documentos se reciben en PDF. Algunos dependen de su tipo de persona y de sus respuestas.',
      items: [
        'Certificado de matrícula mercantil (si aplica)',
        'RUT actualizado',
        'Cédula de la persona natural o del representante legal',
        'Estados financieros (si aplica)',
        'Declaraciones de renta o certificado de ingresos (si aplica)',
        'Referencias comerciales y bancarias (si aplica)',
        'Certificación bancaria vigente',
        'Composición accionaria (si aplica)'
      ]
    },
    pie: {
      visible: true,
      izquierda: 'EPL. Sistema de Autocontrol y Gestión del Riesgo Integral LA/FT/FPADM (SAGRILAFT).',
      derecha: 'La información se trata conforme a la Ley 1581 de 2012.'
    }
  };
}

function encuestasPredeterminadas_() {
  const SI_NO = ['Sí', 'No'];
  const si = function (campos, valor, op) {
    return { campos: [].concat(campos), op: op || 'igual', valor: valor || '' };
  };
  const juridica = si('tipoPersona', 'Persona jurídica');
  const pep = si(['pepRecursos', 'pepCargo', 'pepReconocimiento', 'pepVinculo'], 'Sí');

  const actualizacion = {
    id: 'actualizacion',
    titulo: 'Actualización de datos',
    descripcion: 'Registre o actualice la información de su empresa y adjunte los soportes en PDF. Formulario EPL/MKT/03, revisión 02.',
    tiempoEstimado: '15 a 25 minutos',
    boton: 'Actualizar mis datos',
    mensajeFinal: 'El equipo de EPL revisará el formulario y los documentos. Si hace falta algún ajuste lo contactaremos al correo registrado.',
    activa: true,
    hoja: 'Respuestas actualización',
    pasos: [
      {
        id: 'general', titulo: 'Información general',
        intro: 'Datos de identificación de la persona natural o de la empresa.',
        campos: [
          { id: 'nombre', tipo: 'texto', etiqueta: 'Nombre completo o razón social', col: 'Nombre o razón social', req: true, ancho: 'completo' },
          { id: 'tipoPersona', tipo: 'opciones', etiqueta: 'Tipo de persona', col: 'Tipo de persona', opciones: ['Persona natural', 'Persona jurídica'], req: true, ancho: 'completo' },
          { id: 'tipoDocumento', tipo: 'lista', etiqueta: 'Tipo de documento', col: 'Tipo de documento', opciones: ['Cédula de ciudadanía', 'Cédula de extranjería', 'NIT', 'Pasaporte', 'Otro'], req: true },
          { id: 'numeroId', tipo: 'texto', etiqueta: 'Número de identificación', col: 'Número de identificación', req: true, ayuda: 'Sin puntos. Si es NIT, incluya el dígito de verificación con guion.', patron: '^[0-9A-Za-z-]{4,20}$', mensaje: 'Use solo números, letras o guion.' },
          { id: 'fechaExpedicion', tipo: 'fecha', etiqueta: 'Fecha de expedición del documento', col: 'Fecha de expedición del documento', req: true },
          { id: 'ciudadExpedicion', tipo: 'texto', etiqueta: 'Ciudad de expedición', col: 'Ciudad de expedición', req: true },
          { id: 'paisExpedicion', tipo: 'texto', etiqueta: 'País de expedición', col: 'País de expedición', req: true, defecto: 'Colombia' },
          { id: 'antiguedad', tipo: 'texto', etiqueta: 'Tiempo de establecido el negocio', col: 'Tiempo de establecido el negocio', req: true, placeholder: 'Ej. 6 años' },
          { id: 'actividad', tipo: 'texto', etiqueta: 'Actividad económica principal', col: 'Actividad económica principal', req: true, ancho: 'completo' },
          { id: 'ciiu', tipo: 'texto', etiqueta: 'Código de actividad económica CIIU', col: 'Código CIIU', req: true, patron: '^\\d{4}$', mensaje: 'El código CIIU tiene 4 dígitos.', placeholder: 'Ej. 2229' }
        ]
      },
      {
        id: 'representante', titulo: 'Representante legal', intro: 'Persona que representa legalmente a la empresa.', si: juridica,
        campos: [
          { id: 'rlNombre', tipo: 'texto', etiqueta: 'Nombres y apellidos', col: 'RL: Nombres y apellidos', req: true, ancho: 'completo' },
          { id: 'rlTipoId', tipo: 'lista', etiqueta: 'Tipo de identificación', col: 'RL: Tipo de identificación', opciones: ['Cédula de ciudadanía', 'Cédula de extranjería', 'Pasaporte', 'Otro'], req: true },
          { id: 'rlNumero', tipo: 'texto', etiqueta: 'Número de identificación', col: 'RL: Número de identificación', req: true },
          { id: 'rlCiudad', tipo: 'texto', etiqueta: 'Ciudad de expedición', col: 'RL: Ciudad de expedición', req: true },
          { id: 'rlPais', tipo: 'texto', etiqueta: 'País de expedición', col: 'RL: País de expedición', req: true, defecto: 'Colombia' },
          { id: 'rlCargo', tipo: 'opciones', etiqueta: 'Cargo o calidad', col: 'RL: Cargo o calidad', opciones: ['Representante legal principal', 'Representante legal suplente'], req: true, ancho: 'completo' },
          { id: 'rlCorreo', tipo: 'correo', etiqueta: 'Correo electrónico', col: 'RL: Correo electrónico', req: true },
          { id: 'rlTelefono', tipo: 'telefono', etiqueta: 'Número de contacto', col: 'RL: Teléfono', req: true }
        ]
      },
      {
        id: 'domicilio', titulo: 'Domicilio y contacto', intro: 'Dónde ubicarlo, a dónde enviar la mercancía y a dónde dirigir los cobros.',
        campos: [
          { id: 'contacto', tipo: 'texto', etiqueta: 'Nombre del contacto principal', col: 'Contacto principal', req: true, ancho: 'completo' },
          { id: 'pais', tipo: 'texto', etiqueta: 'País', col: 'País', req: true, defecto: 'Colombia' },
          { id: 'departamento', tipo: 'texto', etiqueta: 'Departamento', col: 'Departamento', req: true },
          { id: 'ciudad', tipo: 'texto', etiqueta: 'Ciudad', col: 'Ciudad', req: true },
          { id: 'telefonoFijo', tipo: 'telefono', etiqueta: 'Teléfono fijo', col: 'Teléfono fijo' },
          { id: 'direccion', tipo: 'texto', etiqueta: 'Dirección comercial', col: 'Dirección comercial', req: true, ancho: 'completo' },
          { id: 'direccionJudicial', tipo: 'texto', etiqueta: 'Dirección para notificaciones judiciales', col: 'Dirección de notificaciones judiciales', req: true, ancho: 'completo' },
          { id: 'celular', tipo: 'telefono', etiqueta: 'Número de celular', col: 'Celular', req: true },
          { id: 'correo', tipo: 'correo', etiqueta: 'Correo electrónico de contacto', col: 'Correo de contacto', req: true },
          { id: 'entregaIgual', tipo: 'opciones', etiqueta: '¿La mercancía se entrega en la dirección comercial?', col: 'Entrega en dirección comercial', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'direccionEntrega', tipo: 'texto', etiqueta: 'Dirección de entrega', col: 'Dirección de entrega', req: true, ancho: 'completo', si: si('entregaIgual', 'No') },
          { id: 'cobrosIgual', tipo: 'opciones', etiqueta: '¿Los cobros se dirigen a la dirección comercial?', col: 'Cobros en dirección comercial', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'direccionCobros', tipo: 'texto', etiqueta: 'Dirección de cobros', col: 'Dirección de cobros', req: true, ancho: 'completo', si: si('cobrosIgual', 'No') },
          { id: 'local', tipo: 'opciones', etiqueta: 'El lugar donde funciona el negocio es', col: 'Tenencia del local', opciones: ['Propio', 'Arrendado', 'Otro'], req: true, ancho: 'completo' }
        ]
      },
      {
        id: 'pagos', titulo: 'Responsable de pagos', intro: 'Persona con quien coordinamos facturación y cartera.',
        campos: [
          { id: 'pagoNombre', tipo: 'texto', etiqueta: 'Nombre completo', col: 'Pagos: Responsable', req: true, ancho: 'completo' },
          { id: 'pagoCargo', tipo: 'texto', etiqueta: 'Cargo', col: 'Pagos: Cargo', req: true },
          { id: 'pagoTelefono', tipo: 'telefono', etiqueta: 'Número de contacto', col: 'Pagos: Teléfono', req: true },
          { id: 'pagoCorreo', tipo: 'correo', etiqueta: 'Correo electrónico', col: 'Pagos: Correo', req: true },
          { id: 'correoFactura', tipo: 'correo', etiqueta: 'Correo para recibir la factura electrónica', col: 'Correo para factura electrónica', req: true }
        ]
      },
      {
        id: 'financiera', titulo: 'Información financiera', intro: 'Valores en pesos colombianos, según el último balance o declaración disponible.',
        campos: [
          { id: 'ingresos', tipo: 'moneda', etiqueta: 'Ingresos operacionales mensuales', col: 'Ingresos operacionales mensuales', req: true },
          { id: 'otrosIngresos', tipo: 'moneda', etiqueta: 'Otros ingresos mensuales', col: 'Otros ingresos mensuales' },
          { id: 'origenOtros', tipo: 'parrafo', etiqueta: '¿De dónde provienen los otros ingresos?', col: 'Origen de otros ingresos', req: true, ancho: 'completo', si: si('otrosIngresos', '', 'lleno') },
          { id: 'egresos', tipo: 'moneda', etiqueta: 'Egresos mensuales', col: 'Egresos mensuales', req: true },
          { id: 'activos', tipo: 'moneda', etiqueta: 'Total de activos', col: 'Total activos', req: true },
          { id: 'pasivos', tipo: 'moneda', etiqueta: 'Total de pasivos', col: 'Total pasivos', req: true },
          { id: 'patrimonio', tipo: 'moneda', etiqueta: 'Patrimonio', col: 'Patrimonio', req: true },
          { id: 'monedaExtranjera', tipo: 'opciones', etiqueta: '¿Realiza operaciones en moneda extranjera?', col: 'Opera en moneda extranjera', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'paises', tipo: 'texto', etiqueta: 'Países con los que realiza operaciones', col: 'Países de operación internacional', req: true, ancho: 'completo', si: si('monedaExtranjera', 'Sí') },
          { id: 'bancosInt', tipo: 'texto', etiqueta: 'Bancos con los que realiza operaciones internacionales', col: 'Bancos para operaciones internacionales', req: true, ancho: 'completo', si: si('monedaExtranjera', 'Sí') },
          { id: 'subBanco', tipo: 'subtitulo', etiqueta: 'Cuenta bancaria nacional' },
          { id: 'banco', tipo: 'texto', etiqueta: 'Banco', col: 'Banco nacional', req: true },
          { id: 'tipoProducto', tipo: 'lista', etiqueta: 'Tipo de producto', col: 'Tipo de producto bancario', opciones: ['Cuenta de ahorros', 'Cuenta corriente', 'Otro'], req: true },
          { id: 'numeroCuenta', tipo: 'texto', etiqueta: 'Número de cuenta', col: 'Número de cuenta' },
          { id: 'titular', tipo: 'texto', etiqueta: 'Titular de la cuenta', col: 'Titular de la cuenta', req: true }
        ]
      },
      {
        id: 'accionaria', titulo: 'Composición accionaria', si: juridica,
        intro: 'Accionistas, socios o asociados con participación superior al 5 % del capital, incluyendo beneficiarios finales.',
        campos: [
          { id: 'estatal', tipo: 'opciones', etiqueta: '¿La empresa es una entidad estatal o cotiza en bolsa?', col: 'Entidad estatal o cotizada en bolsa', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'notaEstatal', tipo: 'nota', texto: 'Las entidades estatales y las sociedades que cotizan en bolsa no deben relacionar accionistas.', si: si('estatal', 'Sí') },
          { id: 'accionista', tipo: 'texto', etiqueta: 'Nombre completo del accionista o socio', col: 'Accionista principal', req: true, ancho: 'completo', si: si('estatal', 'No') },
          { id: 'accionistaId', tipo: 'texto', etiqueta: 'Tipo y número de identificación', col: 'Accionista: Identificación', req: true, si: si('estatal', 'No') },
          { id: 'accionistaPct', tipo: 'porcentaje', etiqueta: 'Porcentaje de participación', col: 'Accionista: % participación', req: true, si: si('estatal', 'No') },
          { id: 'otrosAccionistas', tipo: 'opciones', etiqueta: '¿Hay otros accionistas con más del 5 %?', col: 'Otros accionistas mayores al 5%', opciones: SI_NO, req: true, ancho: 'completo', si: si('estatal', 'No') },
          { id: 'accionistasDetalle', tipo: 'parrafo', etiqueta: 'Relacione los demás accionistas', col: 'Otros accionistas (detalle)', req: true, ancho: 'completo', ayuda: 'Nombre, identificación y porcentaje de cada uno, un accionista por línea.', si: si('otrosAccionistas', 'Sí') }
        ]
      },
      {
        id: 'pep', titulo: 'Persona expuesta políticamente', intro: 'Si alguna respuesta es afirmativa, deberá adjuntar la declaración PEP complementaria.',
        campos: [
          { id: 'pepRecursos', tipo: 'opciones', etiqueta: '¿Maneja o ha manejado recursos públicos?', col: 'PEP: Maneja recursos públicos', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'pepCargo', tipo: 'opciones', etiqueta: '¿Desempeña o ha desempeñado algún cargo de poder público?', col: 'PEP: Cargo de poder público', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'pepReconocimiento', tipo: 'opciones', etiqueta: '¿Goza de reconocimiento público por su actividad o cargo?', col: 'PEP: Reconocimiento público', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'pepVinculo', tipo: 'opciones', etiqueta: '¿Tiene vínculo familiar o de asociación cercano con una persona expuesta políticamente?', col: 'PEP: Vínculo con PEP', opciones: SI_NO, req: true, ancho: 'completo' },
          { id: 'pepDetalle', tipo: 'parrafo', etiqueta: 'Indique cuál, el cargo, la entidad y el periodo', col: 'PEP: Detalle', req: true, ancho: 'completo', si: pep }
        ]
      },
      {
        id: 'tributaria', titulo: 'Información tributaria', intro: 'Según el RUT vigente.',
        campos: [
          { id: 'granContribuyente', tipo: 'opciones', etiqueta: '¿Es gran contribuyente?', col: 'Gran contribuyente', opciones: SI_NO, req: true },
          { id: 'resolucionGC', tipo: 'texto', etiqueta: 'Número de resolución', col: 'Resolución gran contribuyente', req: true, si: si('granContribuyente', 'Sí') },
          { id: 'responsableIva', tipo: 'opciones', etiqueta: '¿Es responsable de IVA?', col: 'Responsable de IVA', opciones: SI_NO, req: true },
          { id: 'regimenSimple', tipo: 'opciones', etiqueta: '¿Pertenece al Régimen Simple de Tributación?', col: 'Régimen Simple', opciones: SI_NO, req: true },
          { id: 'autorretenedor', tipo: 'opciones', etiqueta: '¿Es autorretenedor de renta?', col: 'Autorretenedor de renta', opciones: SI_NO, req: true },
          { id: 'resolucionAR', tipo: 'texto', etiqueta: 'Número de resolución de autorretención', col: 'Resolución autorretención', req: true, si: si('autorretenedor', 'Sí') },
          { id: 'excluidoIva', tipo: 'opciones', etiqueta: '¿Está excluido de IVA?', col: 'Excluido de IVA', opciones: SI_NO, req: true },
          { id: 'exentoRenta', tipo: 'opciones', etiqueta: '¿Está exento de renta?', col: 'Exento de renta', opciones: SI_NO, req: true },
          { id: 'autorretenedorIca', tipo: 'opciones', etiqueta: '¿Es autorretenedor de ICA?', col: 'Autorretenedor de ICA', opciones: SI_NO, req: true },
          { id: 'icaOtros', tipo: 'opciones', etiqueta: '¿Es contribuyente de ICA en otros municipios?', col: 'ICA en otros municipios', opciones: SI_NO, req: true },
          { id: 'municipiosIca', tipo: 'parrafo', etiqueta: 'Municipios y porcentajes de retención aplicables', col: 'Municipios ICA y porcentajes', req: true, ancho: 'completo', si: si('icaOtros', 'Sí') },
          { id: 'codigoDian', tipo: 'texto', etiqueta: 'Código de actividad económica DIAN', col: 'Código actividad DIAN', req: true },
          { id: 'retencion1', tipo: 'texto', etiqueta: 'Concepto de retención en la fuente 1 y porcentaje', col: 'Retención en la fuente 1' },
          { id: 'retencion2', tipo: 'texto', etiqueta: 'Concepto de retención en la fuente 2 y porcentaje', col: 'Retención en la fuente 2' }
        ]
      },
      {
        id: 'fondos', titulo: 'Origen y destino de fondos', intro: 'Declaración bajo la gravedad de juramento.',
        campos: [
          { id: 'legalFondos', tipo: 'legal', texto:
            'Yo, en calidad de persona natural o representante legal de la sociedad que represento, manifiesto voluntariamente y bajo la gravedad de juramento que:\n\n' +
            '- Mis recursos o los recursos de la empresa que represento provienen de actividades lícitas, relacionadas con la actividad económica, ocupación, oficio o profesión que describo a continuación.\n' +
            '- Los recursos no provienen de actividades ilícitas contempladas en el Código Penal Colombiano ni en las normas que lo modifiquen o adicionen.\n' +
            '- La información suministrada en este formulario y sus anexos es veraz, completa y verificable.\n' +
            '- Ni yo, ni la sociedad que represento, sus representantes legales, miembros de junta directiva, socios o accionistas, nos encontramos incluidos en listas restrictivas o de control relacionadas con lavado de activos, financiación del terrorismo o proliferación de armas de destrucción masiva.\n' +
            '- Me comprometo a no utilizar la relación comercial con EPL para realizar operaciones relacionadas con actividades ilícitas.\n' +
            '- Autorizo a EPL a verificar la información suministrada durante la relación comercial y contractual, dentro de los límites legales aplicables.\n' +
            '- Reconozco mi responsabilidad por la veracidad de la información y los documentos suministrados.' },
          { id: 'origenRecursos', tipo: 'parrafo', etiqueta: 'Describa el origen de sus recursos', col: 'Origen de los recursos', req: true, ancho: 'completo' },
          { id: 'actividadIngresos', tipo: 'parrafo', etiqueta: 'Describa la actividad económica que genera sus ingresos', col: 'Actividad que genera ingresos', req: true, ancho: 'completo' },
          { id: 'declaraFondos', tipo: 'acepto', col: 'Declaración de origen de fondos', req: true, texto: 'Acepto y declaro como cierta la información anterior.', mensaje: 'Sin esta declaración no es posible continuar con la vinculación.' }
        ]
      },
      {
        id: 'autorizaciones', titulo: 'Autorizaciones', intro: 'Consulta en centrales de riesgo y tratamiento de datos personales.',
        campos: [
          { id: 'subCentrales', tipo: 'subtitulo', etiqueta: 'Consulta en centrales de riesgo' },
          { id: 'legalCentrales', tipo: 'legal', texto:
            'Autorizo expresa e informadamente a EPL para consultar, solicitar, verificar, reportar, actualizar y tratar información relacionada con mi comportamiento crediticio, financiero y comercial ante operadores de información y centrales de riesgo legalmente habilitados, conforme a la Ley 1266 de 2008 y demás normas aplicables.\n\n' +
            'Esta autorización incluye las consultas en listas restrictivas y de control de conocimiento público, nacionales e internacionales, incluyendo ONU, OFAC e Interpol, cuando resulte legalmente procedente.' },
          { id: 'autorizaCentrales', tipo: 'acepto', col: 'Autoriza consulta en centrales', req: true, texto: 'Autorizo las consultas descritas.', mensaje: 'Esta autorización es necesaria para el estudio de vinculación.' },
          { id: 'subDatos', tipo: 'subtitulo', etiqueta: 'Tratamiento de datos personales' },
          { id: 'legalDatos', tipo: 'legal', texto:
            'En cumplimiento de la Ley 1581 de 2012, sus decretos reglamentarios y demás normas concordantes, autorizo a EPL, en calidad de responsable del tratamiento, para recolectar, almacenar, consultar, actualizar, utilizar, procesar y compartir mis datos personales con terceros encargados o responsables, cuando sea necesario para el desarrollo de sus actividades comerciales y el cumplimiento de sus obligaciones legales.\n\n' +
            'Las finalidades incluyen:\n' +
            '- Gestión administrativa y comercial.\n' +
            '- Procesos de vinculación y conocimiento del cliente.\n' +
            '- Verificación de información y cumplimiento de obligaciones legales.\n' +
            '- Atención de requerimientos de autoridades competentes.\n' +
            '- Gestión de facturación, cartera y procesos de cobro.\n' +
            '- Prevención y gestión de riesgos de LA/FT/FPADM.\n\n' +
            'Como titular de los datos, conozco mis derechos a consultar, actualizar, rectificar y solicitar la supresión de mis datos cuando legalmente proceda, así como a revocar esta autorización en los términos de la ley.\n\n' +
            'Canal de atención para consultas y solicitudes: carolina.izquierdo@eplglobal.com' },
          { id: 'autorizaDatos', tipo: 'acepto', col: 'Autoriza tratamiento de datos', req: true, texto: 'Autorizo el tratamiento de mis datos personales conforme a las finalidades descritas.', mensaje: 'Esta autorización es necesaria para continuar.' },
          { id: 'leyoDatos', tipo: 'acepto', col: 'Leyó la política de datos', req: true, texto: 'Declaro haber leído y comprendido la autorización de tratamiento de datos personales.', mensaje: 'Confirme que leyó la autorización.' }
        ]
      },
      {
        id: 'documentos', titulo: 'Documentos de soporte',
        intro: 'Adjunte cada documento en PDF, de hasta 100 MB por archivo. Se cargan a una carpeta privada de EPL al enviar.',
        campos: [
          { id: 'matricula', tipo: 'archivo', etiqueta: 'Certificado de matrícula mercantil', col: 'Doc: Matrícula mercantil', ayuda: 'Cámara de Comercio, expedido hace máximo 45 días.' },
          { id: 'rut', tipo: 'archivo', etiqueta: 'RUT actualizado', col: 'Doc: RUT', req: true },
          { id: 'cedula', tipo: 'archivo', etiqueta: 'Cédula de la persona natural o del representante legal', col: 'Doc: Cédula', req: true },
          { id: 'estados', tipo: 'archivo', etiqueta: 'Estados financieros', col: 'Doc: Estados financieros', ayuda: 'Últimos dos años y año en curso, firmados por contador público.', multiple: true },
          { id: 'renta', tipo: 'archivo', etiqueta: 'Declaraciones de renta o certificado de ingresos', col: 'Doc: Declaraciones de renta', ayuda: 'Últimos dos años.', multiple: true },
          { id: 'refComerciales', tipo: 'archivo', etiqueta: 'Dos referencias comerciales', col: 'Doc: Referencias comerciales', multiple: true },
          { id: 'refBancarias', tipo: 'archivo', etiqueta: 'Dos referencias bancarias', col: 'Doc: Referencias bancarias', ayuda: 'Expedidas hace máximo dos meses.', multiple: true },
          { id: 'certBancaria', tipo: 'archivo', etiqueta: 'Certificación bancaria vigente', col: 'Doc: Certificación bancaria', req: true },
          { id: 'composicion', tipo: 'archivo', etiqueta: 'Composición accionaria', col: 'Doc: Composición accionaria', ayuda: 'Certificado firmado por el revisor fiscal o contador.', si: si('estatal', 'No') },
          { id: 'pepComplementaria', tipo: 'archivo', etiqueta: 'Declaración PEP complementaria', col: 'Doc: Declaración PEP', ayuda: 'Requerida porque respondió afirmativamente en la sección PEP.', req: true, si: pep }
        ]
      },
      {
        id: 'firma', titulo: 'Firma y envío', intro: 'Revise el resumen y firme electrónicamente.',
        campos: [
          { id: 'firmante', tipo: 'texto', etiqueta: 'Nombre completo de quien diligencia y acepta', col: 'Firmante', req: true, ancho: 'completo' },
          { id: 'firmanteId', tipo: 'texto', etiqueta: 'Número de identificación', col: 'Firmante: Identificación', req: true },
          { id: 'calidad', tipo: 'lista', etiqueta: 'Calidad en la que actúa', col: 'Firmante: Calidad', opciones: ['Persona natural', 'Representante legal', 'Apoderado'], req: true },
          { id: 'firma', tipo: 'acepto', col: 'Firma electrónica', req: true, texto: 'Declaro que el diligenciamiento de mis datos de identificación y el envío de este formulario constituyen mi firma electrónica y la aceptación plena de su contenido.', mensaje: 'Debe firmar para enviar el formulario.' }
        ]
      }
    ]
  };

  // Encuesta de satisfacción según el formato de Laminate Packaging Colombia S.A.S. (corregido)
  const satisfaccion = {
    "id": "satisfaccion",
    "titulo": "Encuesta de satisfacción",
    "descripcion": "Cuéntenos cómo ha sido su experiencia con nuestros productos y servicios. Sus respuestas nos ayudan a mejorar.",
    "tiempoEstimado": "8 minutos",
    "boton": "Calificar mi experiencia",
    "mensajeFinal": "Gracias por tomarse el tiempo. Revisamos cada respuesta y, si hace falta, lo contactaremos.",
    "activa": true,
    "hoja": "Respuestas satisfacción",
    "pasos": [
      {
        "id": "datos",
        "titulo": "Datos generales",
        "intro": "Así sabremos quién responde y a qué cuenta corresponde.",
        "campos": [
          {
            "id": "nombre",
            "tipo": "texto",
            "etiqueta": "Empresa",
            "col": "Empresa",
            "req": true
          },
          {
            "id": "numeroId",
            "tipo": "texto",
            "etiqueta": "NIT",
            "col": "NIT",
            "req": true,
            "placeholder": "Ej. 900123456-7"
          },
          {
            "id": "contacto",
            "tipo": "texto",
            "etiqueta": "Nombre",
            "col": "Nombre de quien responde",
            "req": true
          },
          {
            "id": "cargo",
            "tipo": "texto",
            "etiqueta": "Cargo actual",
            "col": "Cargo",
            "req": true
          },
          {
            "id": "correo",
            "tipo": "correo",
            "etiqueta": "Correo electrónico",
            "col": "Correo electrónico",
            "req": true
          },
          {
            "id": "telefono",
            "tipo": "telefono",
            "etiqueta": "Teléfono de contacto",
            "col": "Teléfono",
            "req": true
          },
          {
            "id": "pais",
            "tipo": "texto",
            "etiqueta": "País",
            "col": "País",
            "req": true,
            "defecto": "Colombia"
          },
          {
            "id": "representante",
            "tipo": "texto",
            "etiqueta": "Representante comercial que atiende su cuenta",
            "col": "Representante comercial",
            "req": true
          },
          {
            "id": "area",
            "tipo": "opciones",
            "etiqueta": "Seleccione su área o departamento",
            "col": "Área",
            "opciones": [
              "Cadena de suministro",
              "Calidad",
              "Compras",
              "Innovación",
              "Ventas y mercadeo",
              "Otra"
            ],
            "req": true,
            "ancho": "completo"
          },
          {
            "id": "areaOtra",
            "tipo": "texto",
            "etiqueta": "¿Cuál área?",
            "col": "Otra área",
            "req": true,
            "si": {
              "campos": [
                "area"
              ],
              "op": "igual",
              "valor": "Otra"
            }
          }
        ]
      },
      {
        "id": "importancia",
        "titulo": "Importancia de cada atributo",
        "intro": "¿Qué tan importante es para usted cada uno de estos atributos al elegir un proveedor? 1 estrella es nada importante y 5 es muy importante.",
        "campos": [
          {
            "id": "impCalidad",
            "tipo": "escala",
            "mide": "importancia",
            "etiqueta": "Calidad",
            "col": "Importancia: Calidad",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Nada importante",
              "Poco importante",
              "Neutral",
              "Importante",
              "Muy importante"
            ]
          },
          {
            "id": "impPrecio",
            "tipo": "escala",
            "mide": "importancia",
            "etiqueta": "Relación calidad-precio",
            "col": "Importancia: Relación calidad-precio",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Nada importante",
              "Poco importante",
              "Neutral",
              "Importante",
              "Muy importante"
            ]
          },
          {
            "id": "impSuministro",
            "tipo": "escala",
            "mide": "importancia",
            "etiqueta": "Suministro y entregas",
            "col": "Importancia: Suministro y entregas",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Nada importante",
              "Poco importante",
              "Neutral",
              "Importante",
              "Muy importante"
            ]
          },
          {
            "id": "impInnovacion",
            "tipo": "escala",
            "mide": "importancia",
            "etiqueta": "Innovación",
            "col": "Importancia: Innovación",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Nada importante",
              "Poco importante",
              "Neutral",
              "Importante",
              "Muy importante"
            ]
          },
          {
            "id": "impServicio",
            "tipo": "escala",
            "mide": "importancia",
            "etiqueta": "Comunicación y servicio",
            "col": "Importancia: Comunicación y servicio",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Nada importante",
              "Poco importante",
              "Neutral",
              "Importante",
              "Muy importante"
            ]
          }
        ]
      },
      {
        "id": "calidad",
        "titulo": "Calidad",
        "intro": "Califique la calidad de nuestros productos y servicios en los siguientes aspectos. 1 estrella es muy insatisfecho y 5 es muy satisfecho.",
        "campos": [
          {
            "id": "calCumple",
            "tipo": "escala",
            "etiqueta": "Los productos cumplen con las especificaciones y los acuerdos de calidad.",
            "col": "Calidad: Los productos cumplen con las especificaciones y los acuerdo",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "calImpresion",
            "tipo": "escala",
            "etiqueta": "Calidad de impresión de los productos.",
            "col": "Calidad: Calidad de impresión de los productos",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "calLlenado",
            "tipo": "escala",
            "etiqueta": "Desempeño del producto en su proceso de llenado.",
            "col": "Calidad: Desempeño del producto en su proceso de llenado",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "calRespuesta",
            "tipo": "escala",
            "etiqueta": "Rapidez y efectividad del equipo de calidad al atender sus solicitudes.",
            "col": "Calidad: Rapidez y efectividad del equipo de calidad al atender sus s",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "calEmergencias",
            "tipo": "escala",
            "etiqueta": "Resolución oportuna y efectiva de emergencias.",
            "col": "Calidad: Resolución oportuna y efectiva de emergencias",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "comCalidad",
            "tipo": "parrafo",
            "etiqueta": "Comentarios",
            "col": "Comentarios: Calidad",
            "ancho": "completo"
          }
        ]
      },
      {
        "id": "precio",
        "titulo": "Relación calidad-precio",
        "intro": "Califique nuestra relación calidad-precio en los siguientes aspectos. 1 estrella es muy insatisfecho y 5 es muy satisfecho.",
        "campos": [
          {
            "id": "preAlineado",
            "tipo": "escala",
            "etiqueta": "El precio está alineado con la calidad y el desempeño de los productos.",
            "col": "Relación calidad-precio: El precio está alineado con la calidad y el desempeño de los",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "preCompetitivo",
            "tipo": "escala",
            "etiqueta": "Nuestros precios son competitivos frente a otras alternativas del mercado.",
            "col": "Relación calidad-precio: Nuestros precios son competitivos frente a otras alternativa",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "preValor",
            "tipo": "escala",
            "etiqueta": "La relación entre innovación y precio ofrece un buen valor por las características recibidas.",
            "col": "Relación calidad-precio: La relación entre innovación y precio ofrece un buen valor p",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "preClaridad",
            "tipo": "escala",
            "etiqueta": "La información de precios es clara y fácil de entender.",
            "col": "Relación calidad-precio: La información de precios es clara y fácil de entender",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "comPrecio",
            "tipo": "parrafo",
            "etiqueta": "Comentarios",
            "col": "Comentarios: Relación calidad-precio",
            "ancho": "completo"
          }
        ]
      },
      {
        "id": "suministro",
        "titulo": "Suministro y entregas",
        "intro": "Califique nuestro desempeño en suministro y entregas en los siguientes aspectos. 1 estrella es muy insatisfecho y 5 es muy satisfecho.",
        "campos": [
          {
            "id": "sumMuestras",
            "tipo": "escala",
            "etiqueta": "Envío oportuno de pruebas y muestras.",
            "col": "Suministro y entregas: Envío oportuno de pruebas y muestras",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "sumCantidades",
            "tipo": "escala",
            "etiqueta": "Exactitud de las cantidades entregadas frente al pedido.",
            "col": "Suministro y entregas: Exactitud de las cantidades entregadas frente al pedido",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "sumTiempo",
            "tipo": "escala",
            "etiqueta": "Cumplimiento de las fechas de entrega acordadas.",
            "col": "Suministro y entregas: Cumplimiento de las fechas de entrega acordadas",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "sumUrgentes",
            "tipo": "escala",
            "etiqueta": "Atención de pedidos urgentes con tiempos de entrega reducidos.",
            "col": "Suministro y entregas: Atención de pedidos urgentes con tiempos de entrega reducido",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "sumFacturacion",
            "tipo": "escala",
            "etiqueta": "Facturación y documentación correctas y oportunas.",
            "col": "Suministro y entregas: Facturación y documentación correctas y oportunas",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "comSuministro",
            "tipo": "parrafo",
            "etiqueta": "Comentarios",
            "col": "Comentarios: Suministro y entregas",
            "ancho": "completo"
          }
        ]
      },
      {
        "id": "innovacion",
        "titulo": "Innovación",
        "intro": "Califique nuestra innovación en los siguientes aspectos. 1 estrella es muy insatisfecho y 5 es muy satisfecho.",
        "campos": [
          {
            "id": "innEstructuras",
            "tipo": "escala",
            "etiqueta": "Variedad de estructuras laminadas.",
            "col": "Innovación: Variedad de estructuras laminadas",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "innDecoraciones",
            "tipo": "escala",
            "etiqueta": "Variedad de decoraciones e impresiones.",
            "col": "Innovación: Variedad de decoraciones e impresiones",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "innTapas",
            "tipo": "escala",
            "etiqueta": "Variedad de tapas.",
            "col": "Innovación: Variedad de tapas",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "innRapidez",
            "tipo": "escala",
            "etiqueta": "Rapidez de respuesta a solicitudes de innovación o nuevos desarrollos.",
            "col": "Innovación: Rapidez de respuesta a solicitudes de innovación o nuevos de",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "innSostenible",
            "tipo": "escala",
            "etiqueta": "Oferta de productos sostenibles, ecológicos y reciclables.",
            "col": "Innovación: Oferta de productos sostenibles, ecológicos y reciclables",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "comInnovacion",
            "tipo": "parrafo",
            "etiqueta": "Comentarios",
            "col": "Comentarios: Innovación",
            "ancho": "completo"
          }
        ]
      },
      {
        "id": "servicio",
        "titulo": "Comunicación y servicio",
        "intro": "Califique la comunicación y el servicio del representante comercial que indicó en los datos generales y del equipo de servicio al cliente. 1 estrella es muy insatisfecho y 5 es muy satisfecho.",
        "campos": [
          {
            "id": "serConocimiento",
            "tipo": "escala",
            "etiqueta": "Conocimiento técnico sobre los productos y la tecnología.",
            "col": "Comunicación y servicio: Conocimiento técnico sobre los productos y la tecnología",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "serRapidez",
            "tipo": "escala",
            "etiqueta": "Rapidez y efectividad del representante comercial al atender necesidades y reclamos.",
            "col": "Comunicación y servicio: Rapidez y efectividad del representante comercial al atender",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "serProactividad",
            "tipo": "escala",
            "etiqueta": "Proactividad del equipo comercial y de servicio al cliente para proponer soluciones y hacer seguimiento oportuno.",
            "col": "Comunicación y servicio: Proactividad del equipo comercial y de servicio al cliente p",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "serActitud",
            "tipo": "escala",
            "etiqueta": "Actitud y disposición del representante comercial y del equipo de servicio al cliente.",
            "col": "Comunicación y servicio: Actitud y disposición del representante comercial y del equi",
            "req": true,
            "ancho": "completo",
            "etiquetas": [
              "Muy insatisfecho",
              "Insatisfecho",
              "Neutral",
              "Satisfecho",
              "Muy satisfecho"
            ]
          },
          {
            "id": "comServicio",
            "tipo": "parrafo",
            "etiqueta": "Comentarios",
            "col": "Comentarios: Comunicación y servicio",
            "ancho": "completo"
          }
        ]
      },
      {
        "id": "general",
        "titulo": "Desempeño general",
        "intro": "Para terminar, su visión general.",
        "campos": [
          {
            "id": "fortalezas",
            "tipo": "parrafo",
            "etiqueta": "¿Cuáles son las principales fortalezas que nos diferencian dentro de la industria?",
            "col": "Fortalezas",
            "req": true,
            "ancho": "completo"
          },
          {
            "id": "nps",
            "tipo": "nps",
            "etiqueta": "¿Qué tan probable es que nos recomiende a sus colegas de la industria?",
            "col": "Probabilidad de recomendar (0-10)",
            "req": true,
            "ancho": "completo"
          },
          {
            "id": "mejorar",
            "tipo": "parrafo",
            "etiqueta": "Comparta cualquier sugerencia de mejora o comentario adicional",
            "col": "Sugerencias",
            "ancho": "completo"
          },
          {
            "id": "legalDatos",
            "tipo": "legal",
            "texto": "De acuerdo con la Ley 1581 de 2012, autorizo a LAMINATE PACKAGING COLOMBIA S.A.S. a tratar los datos personales suministrados en esta encuesta con el fin de evaluar y mejorar sus productos y servicios y de contactarme sobre mis respuestas. Conozco mi derecho a conocer, actualizar, rectificar y suprimir mis datos."
          },
          {
            "id": "autorizaDatos",
            "tipo": "acepto",
            "col": "Autoriza tratamiento de datos",
            "req": true,
            "texto": "Autorizo el tratamiento de mis datos personales.",
            "mensaje": "Esta autorización es necesaria para enviar la encuesta."
          }
        ]
      }
    ]
  };

  return { actualizacion: actualizacion, satisfaccion: satisfaccion };
}
