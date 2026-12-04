// Capa de datos, llamadas API y reglas de negocio de la HU-6 (Encuesta de satisfacción).
import { apiFetch } from '../../services/api';

const MS_MINUTO = 60 * 1000;
const MS_DIA = 24 * 60 * MS_MINUTO;
const ZONA_HORARIA = 'America/Lima';

// Días que tiene el usuario para responder la encuesta y, una vez enviada, para editarla
export const DIAS_PLAZO = 7;
export const LIMITE_COMENTARIO = 500;

export const ESCALA = [1, 2, 3, 4, 5];

export const ETIQUETA_PUNTAJE = {
  1: 'Muy mala atención',
  2: 'Mala atención',
  3: 'Atención regular',
  4: 'Buena atención',
  5: 'Excelente atención',
};

export const ASPECTOS = [
  { campo: 'puntajeRapidez', nombre: 'Rapidez', corto: 'Rapidez', error: 'Califica la rapidez' },
  { campo: 'puntajeTrato', nombre: 'Trato del técnico', corto: 'Trato', error: 'Califica el trato del técnico' },
  { campo: 'puntajeSolucion', nombre: 'Solución del problema', corto: 'Solución', error: 'Califica la solución del problema' },
];

export const FILTROS_PUNTAJE = [
  { valor: 'todos', etiqueta: 'Puntaje: todos', min: 1, max: 5 },
  { valor: 'bajos', etiqueta: 'Puntaje: 1 a 3', min: 1, max: 3 },
  { valor: 'altos', etiqueta: 'Puntaje: 4 a 5', min: 4, max: 5 },
];

export const PERIODOS_RAPIDOS = [
  { dias: 7, etiqueta: 'Últimos 7 días' },
  { dias: 30, etiqueta: 'Últimos 30 días' },
  { dias: 90, etiqueta: 'Últimos 90 días' },
];

// ---------- Llamadas API (HU-6) ----------

export const cargarMisEncuestasApi = async () => {
  const res = await apiFetch('/encuestas/mis-encuestas');
  return res?.data || [];
};

export const crearEncuestaApi = async ({ ticketId, calificacion, comentario }) => {
  const res = await apiFetch('/encuestas', {
    method: 'POST',
    body: JSON.stringify({ ticketId, calificacion, comentario }),
  });
  return res?.data || null;
};

export const actualizarEncuestaApi = async (id, { calificacion, comentario }) => {
  const res = await apiFetch(`/encuestas/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ calificacion, comentario }),
  });
  return res?.data || null;
};

export const obtenerMetricasSatisfaccionApi = async ({ fechaInicio, fechaFin } = {}) => {
  const params = new URLSearchParams();
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiFetch(`/encuestas/metricas-satisfaccion${qs}`);
  return res?.data ?? res;
};

export const listarComentariosApi = async ({ fechaInicio, fechaFin, calificacion } = {}) => {
  const params = new URLSearchParams();
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (calificacion) params.set('calificacion', String(calificacion));
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiFetch(`/encuestas/comentarios${qs}`);
  return res?.data || [];
};

// ---------- Helpers puros de dominio ----------

const obtenerTicket = (id, tickets = []) =>
  tickets.find((t) => String(t.id) === String(id) || t.codigo === id);

const nombreCorto = (usuario) => {
  if (!usuario) return 'Usuario desconocido';
  if (usuario.nombres || usuario.apellidos) {
    const primerNombre = (usuario.nombres || '').split(' ')[0];
    return `${primerNombre} ${usuario.apellidos || ''}`.trim();
  }
  return usuario.nombre || 'Usuario desconocido';
};

// Datos del ticket que se muestran junto a la encuesta.
export const detalleTicketEvaluado = (
  encuesta,
  { tickets = [], categorias = [], ambientes = [], usuariosPorId = {} } = {}
) => {
  const ticket = obtenerTicket(encuesta.ticketId, tickets);
  const categoria = categorias.find((c) => String(c.id) === String(ticket?.categoriaId ?? encuesta.categoriaId));
  const ambiente = ambientes.find((a) => String(a.id) === String(ticket?.ambienteId));
  const tecnico = usuariosPorId[String(encuesta.tecnicoId ?? ticket?.tecnicoAsignadoId)];

  return {
    codigo: encuesta.ticketCodigo || ticket?.codigo || String(encuesta.ticketId),
    asunto: ticket?.asunto || encuesta.ticketAsunto || 'Ticket no disponible',
    categoria: categoria?.nombre || encuesta.categoriaNombre || 'Sin categoría',
    ambiente: ambiente?.codigo || 'Sin ambiente',
    tecnico: tecnico ? nombreCorto(tecnico) : (encuesta.tecnicoNombre || 'Sin asignar'),
    fechaCierre: encuesta.fechaEnvio,
    minutosAtencion:
      ticket?.fechaRegistro && encuesta.fechaEnvio
        ? minutosEntre(ticket.fechaRegistro, encuesta.fechaEnvio)
        : null,
  };
};

// ---------- Fechas ----------

export const fechaActual = () => new Date().toISOString();

const sumarDias = (iso, dias) => new Date(new Date(iso).getTime() + dias * MS_DIA).toISOString();
const esPosterior = (a, b) => new Date(a) > new Date(b);
const minutosEntre = (desde, hasta) => Math.max(0, Math.round((new Date(hasta) - new Date(desde)) / MS_MINUTO));

// Día calendario en Lima con el formato de <input type="date"> (AAAA-MM-DD)
export const diaEnLima = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA_HORARIA });

// ---------- Reglas de la encuesta ----------

export const plazoRespuesta = (encuesta) =>
  sumarDias(encuesta.fechaEnvio || fechaActual(), DIAS_PLAZO);

export const plazoEdicion = (encuesta) => {
  if (encuesta.fechaLimiteEdicion) return encuesta.fechaLimiteEdicion;
  return encuesta.fechaRespuesta ? sumarDias(encuesta.fechaRespuesta, DIAS_PLAZO) : null;
};

// Una encuesta "Pendiente" pasa a "Vencida" cuando se cumple el plazo sin respuesta
export const estadoEncuesta = (encuesta, ahora) => {
  if (encuesta.estado === 'Respondida') return 'Respondida';
  return esPosterior(ahora, plazoRespuesta(encuesta)) ? 'Vencida' : 'Pendiente';
};

export const puedeResponder = (encuesta, ahora) => estadoEncuesta(encuesta, ahora) === 'Pendiente';
export const puedeEditar = (encuesta, ahora) => {
  if (encuesta.estado !== 'Respondida') return false;
  const limite = plazoEdicion(encuesta);
  return limite ? !esPosterior(ahora, limite) : false;
};

export const validarRespuesta = (respuesta) => {
  const errores = {};
  if (!respuesta.puntajeGeneral) errores.puntajeGeneral = 'Selecciona un puntaje general';
  ASPECTOS.forEach(({ campo, error }) => {
    if (!respuesta[campo]) errores[campo] = error;
  });
  if ((respuesta.comentario || '').trim().length > LIMITE_COMENTARIO) {
    errores.comentario = `El comentario no puede superar los ${LIMITE_COMENTARIO} caracteres`;
  }
  return errores;
};

// ---------- Vistas del usuario (6.1 y 6.2) ----------

const promedio = (valores) => {
  const validos = valores.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  return validos.length ? Math.round((validos.reduce((suma, v) => suma + v, 0) / validos.length) * 10) / 10 : null;
};

const masReciente = (campo) => (a, b) => new Date(b[campo] || 0) - new Date(a[campo] || 0);

export const resumenUsuario = (encuestas, usuarioId, ahora) => {
  const propias = encuestas.filter((e) => String(e.usuarioId) === String(usuarioId));
  const respondidas = propias.filter((e) => e.estado === 'Respondida').sort(masReciente('fechaRespuesta'));
  const pendientes = propias
    .filter((e) => estadoEncuesta(e, ahora) === 'Pendiente')
    .sort((a, b) => new Date(plazoRespuesta(a)) - new Date(plazoRespuesta(b)));
  return { respondidas, pendientes, promedio: promedio(respondidas.map((e) => e.puntajeGeneral)) };
};

// ---------- Vista del supervisor (6.3) ----------

export const periodoCompleto = (encuestas, ahora) => {
  const dias = encuestas
    .map((e) => e.fechaEnvio && diaEnLima(e.fechaEnvio))
    .filter(Boolean)
    .sort();
  const hoy = diaEnLima(ahora);
  const haceTreinta = diaEnLima(sumarDias(ahora, -29));
  return {
    desde: dias[0] && dias[0] < hoy ? dias[0] : haceTreinta,
    hasta: dias.at(-1) > hoy ? dias.at(-1) : hoy,
  };
};

export const periodoUltimosDias = (dias, ahora) => ({
  desde: diaEnLima(sumarDias(ahora, -(dias - 1))),
  hasta: diaEnLima(ahora),
});

export const validarPeriodo = ({ desde, hasta }) => {
  const errores = {};
  if (!desde) errores.desde = 'Indica la fecha de inicio';
  if (!hasta) errores.hasta = 'Indica la fecha de fin';
  if (desde && hasta && desde > hasta) errores.desde = 'La fecha de inicio no puede ser posterior a la fecha de fin';
  return errores;
};

export const filtrarPorPeriodo = (encuestas, { desde, hasta }) =>
  encuestas.filter((e) => {
    const fecha = e.fechaEnvio || e.fechaRespuesta;
    if (!fecha) return true;
    const dia = diaEnLima(fecha);
    return dia >= desde && dia <= hasta;
  });

const soloRespondidas = (encuestas) => encuestas.filter((e) => e.estado === 'Respondida');

export const resumenSatisfaccion = (encuestas) => {
  const respondidas = soloRespondidas(encuestas);
  return {
    enviadas: encuestas.length,
    respondidas: respondidas.length,
    tasaRespuesta: encuestas.length ? Math.round((respondidas.length / encuestas.length) * 100) : 0,
    promedioGeneral: promedio(respondidas.map((e) => e.puntajeGeneral)),
  };
};

const agruparPor = (lista, clave) =>
  lista.reduce((grupos, item) => {
    const valor = clave(item);
    return { ...grupos, [valor]: [...(grupos[valor] || []), item] };
  }, {});

const categoriaDeEncuesta = (encuesta, tickets = []) =>
  obtenerTicket(encuesta.ticketId, tickets)?.categoriaId ?? encuesta.categoriaId;

const categoriaPrincipal = (tecnicoId, encuestas, { tickets = [], categorias = [], usuariosPorId = {} } = {}) => {
  const conteo = agruparPor(
    encuestas.filter((e) => categoriaDeEncuesta(e, tickets)),
    (e) => categoriaDeEncuesta(e, tickets)
  );
  const [masFrecuente] = Object.entries(conteo).sort((a, b) => b[1].length - a[1].length);
  const categoriaId = masFrecuente?.[0] || usuariosPorId[String(tecnicoId)]?.especialidades?.[0];
  return categorias.find((c) => String(c.id) === String(categoriaId))?.nombre || 'Sin categoría';
};

export const promediosPorTecnico = (
  encuestas,
  { tickets = [], categorias = [], usuariosPorId = {} } = {}
) =>
  Object.entries(agruparPor(soloRespondidas(encuestas), (e) => e.tecnicoId || 'sin-asignar'))
    .map(([tecnicoId, lista]) => ({
      tecnicoId,
      tecnico: nombreCorto(usuariosPorId[String(tecnicoId)]),
      categoriaPrincipal: categoriaPrincipal(tecnicoId, lista, { tickets, categorias, usuariosPorId }),
      general: promedio(lista.map((e) => e.puntajeGeneral)),
      aspectos: Object.fromEntries(ASPECTOS.map(({ campo }) => [campo, promedio(lista.map((e) => e[campo]))])),
      encuestas: lista.length,
    }))
    .sort((a, b) => a.tecnico.localeCompare(b.tecnico, 'es'));

const menorPromedio = (opciones) =>
  opciones.filter((o) => o.promedio !== null).sort((a, b) => a.promedio - b.promedio)[0] || null;

export const hallazgosDelPeriodo = (encuestas, { tickets = [], categorias = [] } = {}) => {
  const respondidas = soloRespondidas(encuestas);
  if (respondidas.length === 0) return null;
  const porCategoria = agruparPor(
    respondidas.filter((e) => categoriaDeEncuesta(e, tickets)),
    (e) => categoriaDeEncuesta(e, tickets)
  );
  return {
    categoria: menorPromedio(
      Object.entries(porCategoria).map(([id, lista]) => ({
        nombre: categorias.find((c) => String(c.id) === String(id))?.nombre || 'Sin categoría',
        promedio: promedio(lista.map((e) => e.puntajeGeneral)),
      }))
    ),
    aspecto: menorPromedio(
      ASPECTOS.map(({ campo, corto }) => ({
        nombre: corto,
        promedio: promedio(respondidas.map((e) => e[campo])),
      }))
    ),
  };
};

export const comentariosRecibidos = (
  encuestas,
  valorFiltro,
  { tickets = [], categorias = [], usuariosPorId = {} } = {}
) => {
  const filtro = FILTROS_PUNTAJE.find((f) => f.valor === valorFiltro) || FILTROS_PUNTAJE[0];
  return soloRespondidas(encuestas)
    .filter((e) => e.comentario?.trim() && e.puntajeGeneral >= filtro.min && e.puntajeGeneral <= filtro.max)
    .sort(masReciente('fechaRespuesta'))
    .map((e) => ({
      id: e.id,
      puntaje: e.puntajeGeneral,
      categoria:
        categorias.find((c) => String(c.id) === String(categoriaDeEncuesta(e, tickets)))?.nombre ||
        e.categoriaNombre ||
        'Sin categoría',
      tecnico: usuariosPorId[String(e.tecnicoId)]
        ? nombreCorto(usuariosPorId[String(e.tecnicoId)])
        : (e.tecnicoNombre || 'Usuario desconocido'),
      fecha: e.fechaRespuesta,
      comentario: e.comentario.trim(),
    }));
};

export const tonoPuntaje = (puntaje) => {
  if (puntaje <= 2) return 'peligro';
  if (puntaje === 3) return 'alerta';
  return 'exito';
};

const celdaCsv = (valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`;

export const generarCsvSatisfaccion = (filas, periodo) => {
  const encabezado = ['Técnico', 'Categoría principal', 'General', ...ASPECTOS.map((a) => a.corto), 'Encuestas'];
  const lineas = filas.map((f) =>
    [f.tecnico, f.categoriaPrincipal, formatearPromedio(f.general), ...ASPECTOS.map((a) => formatearPromedio(f.aspectos?.[a.campo])), f.encuestas]
      .map(celdaCsv)
      .join(',')
  );
  return '\uFEFF' + [
    celdaCsv(`Periodo: ${formatearDia(periodo.desde)} - ${formatearDia(periodo.hasta)}`),
    encabezado.map(celdaCsv).join(','),
    ...lineas,
  ].join('\r\n');
};

export const plural = (cantidad, singular, varios) => `${cantidad} ${cantidad === 1 ? singular : varios}`;

export const formatearPromedio = (valor) =>
  valor === null || valor === undefined || Number.isNaN(Number(valor)) ? '—' : Number(valor).toFixed(1);

export const formatearFecha = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: ZONA_HORARIA })
    : '—';

export const formatearDia = (dia) => dia.split('-').reverse().join('/');

export const formatearDuracion = (minutos) => {
  if (minutos === null || minutos === undefined) return 'Sin dato';
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  const mins = minutos % 60;
  const partes = [];
  if (dias) partes.push(`${dias} d`);
  if (horas) partes.push(`${horas} h`);
  if (mins || partes.length === 0) partes.push(`${mins} min`);
  return partes.join(' ');
};
