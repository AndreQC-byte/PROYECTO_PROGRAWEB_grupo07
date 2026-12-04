import { normalizarUsuario } from '../features/auth/servicioAuth';

export const ESTADOS_TERMINADOS = ['Resuelto', 'Cerrado'];
export const ESTADOS_ACTIVOS = ['Abierto', 'Reabierto', 'En atención', 'En espera'];
export const ESTADOS = [
  'Abierto',
  'Asignado',
  'En atención',
  'En espera',
  'Resuelto',
  'Cerrado',
  'Reabierto',
  'Cancelado',
];
export const PRIORIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];
export const DIAS_PLAZO_ENCUESTA = 7;

export const MS_MINUTO = 60 * 1000;
export const MS_HORA = 60 * MS_MINUTO;
export const MS_DIA = 24 * MS_HORA;
export const ZONA_HORARIA = 'America/Lima';

export const estaEnCurso = (ticket) =>
  Boolean(ticket) && !ESTADOS_TERMINADOS.includes(ticket.estado) && ticket.estado !== 'Cancelado';

export const esTerminado = (estado) => ESTADOS_TERMINADOS.includes(estado);

export const puedeCancelar = (ticket) =>
  Boolean(ticket) && ticket.estado === 'Abierto' && !ticket.tecnicoAsignadoId;

// ---------- Normalizadores entre respuestas del API (Sequelize) y el Frontend ----------

export const normalizarTicketApi = (t) => {
  if (!t) return null;
  const tecnicoAsignadoId = t.tecnicoAsignadoId ?? t.tecnicoId ?? t.tecnico?.id ?? null;
  const bitacora = Array.isArray(t.bitacora) ? t.bitacora : Array.isArray(t.entradasBitacora) ? t.entradasBitacora : [];
  const historiales = Array.isArray(t.historiales) ? t.historiales : Array.isArray(t.historial) ? t.historial : null;

  return {
    ...t,
    id: t.id,
    codigo: t.codigo || (typeof t.id === 'string' ? t.id : `TCK-${String(t.id).padStart(5, '0')}`),
    usuarioId: t.usuarioId ?? t.creador?.id ?? t.usuario?.id,
    categoriaId: t.categoriaId ?? t.categoria?.id,
    subcategoriaId: t.subcategoriaId ?? t.subcategoria?.id,
    ambienteId: t.ambienteId ?? t.ambiente?.id,
    tecnicoAsignadoId,
    tecnicoId: tecnicoAsignadoId,
    fechaRegistro: t.fechaRegistro || t.createdAt || new Date().toISOString(),
    tiempoEsperadoHoras: Number(t.tiempoEsperadoHoras || t.subcategoria?.tiempoEsperadoHoras || 24),
    creador: t.creador ? normalizarUsuario(t.creador) : t.usuario ? normalizarUsuario(t.usuario) : null,
    tecnico: t.tecnico ? normalizarUsuario(t.tecnico) : t.tecnicoAsignado ? normalizarUsuario(t.tecnicoAsignado) : null,
    bitacora,
    historiales,
  };
};

export const normalizarEncuestaApi = (e) => {
  if (!e) return null;
  const calificacion = e.puntajeGeneral ?? e.calificacion ?? null;
  const respondida = Boolean(calificacion !== null && calificacion !== undefined) || e.estado === 'Respondida';
  return {
    ...e,
    id: e.id,
    ticketId: e.ticketId ?? e.ticket?.id,
    ticketCodigo: e.ticket?.codigo || (typeof e.ticketId === 'string' ? e.ticketId : e.ticketId ? `TCK-${String(e.ticketId).padStart(5, '0')}` : ''),
    usuarioId: e.usuarioId ?? e.usuario?.id,
    tecnicoId: e.tecnicoId ?? e.tecnico?.id ?? e.ticket?.tecnicoId ?? e.ticket?.tecnicoAsignadoId ?? null,
    categoriaId: e.categoriaId ?? e.ticket?.categoriaId ?? null,
    calificacion,
    puntajeGeneral: calificacion,
    puntajeRapidez: e.puntajeRapidez ?? calificacion,
    puntajeTrato: e.puntajeTrato ?? calificacion,
    puntajeSolucion: e.puntajeSolucion ?? calificacion,
    comentario: e.comentario || '',
    estado: respondida ? 'Respondida' : 'Pendiente',
    fechaEnvio: e.fechaEnvio || e.ticket?.fechaCierre || e.createdAt || new Date().toISOString(),
    fechaRespuesta: e.fechaRespuesta || (respondida ? e.createdAt : null),
    fechaLimiteEdicion: e.fechaLimiteEdicion || null,
  };
};

// ---------- Formato de fechas y duraciones ----------

export const formatearDuracion = (minutos) => {
  if (minutos === null || minutos === undefined) return '';
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  const mins = minutos % 60;
  const partes = [];
  if (dias) partes.push(`${dias} d`);
  if (horas) partes.push(`${horas} h`);
  if (mins || partes.length === 0) partes.push(`${mins} min`);
  return partes.join(' ');
};

export const formatearFecha = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: ZONA_HORARIA,
  });
};

export const formatearFechaHora = (iso) => formatearFecha(iso).replace(',', '');

export const formatearHora = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: ZONA_HORARIA,
  });
};

export const formatearFechaCorta = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: ZONA_HORARIA,
  });
};

export const diaLima = (iso) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA_HORARIA });

export const formatearDia = (iso) => {
  if (!iso) return '';
  if (iso.length === 10) return iso.split('-').reverse().join('/');
  return diaLima(iso).split('-').reverse().join('/');
};

// ---------- Historial de estados ----------

export const construirHistorialInicial = (ticket, encuestas = []) => {
  if (Array.isArray(ticket.historiales) && ticket.historiales.length > 0) {
    return ticket.historiales;
  }

  const eventos = [
    {
      estado: 'Abierto',
      fecha: ticket.fechaRegistro,
      autorId: ticket.usuarioId,
      detalle: `prioridad inicial ${(ticket.prioridad || 'Media').toLowerCase()}`,
    },
  ];

  if (ticket.fechaAsignacion) {
    eventos.push({
      estado: 'Asignado',
      fecha: ticket.fechaAsignacion,
      autorId: null,
      detalle: '',
    });
  }

  if (ticket.estado !== 'Abierto' && ticket.estado !== 'Cancelado') {
    const primera = (ticket.bitacora || []).find(
      (b) => String(b.autorId) === String(ticket.tecnicoAsignadoId)
    );
    eventos.push({
      estado: 'En atención',
      fecha: primera?.fecha || ticket.fechaAsignacion || ticket.fechaRegistro,
      autorId: ticket.tecnicoAsignadoId,
      detalle: '',
    });
  }

  if (ticket.estado === 'En espera') {
    const retorno = ticket.fechaRetornoEstimada
      ? `retorno estimado ${formatearDia(ticket.fechaRetornoEstimada)}`
      : '';
    eventos.push({
      estado: 'En espera',
      fecha: ticket.fechaEspera || ticket.fechaAsignacion || ticket.fechaRegistro,
      autorId: ticket.tecnicoAsignadoId,
      detalle: [ticket.motivoEspera, retorno].filter(Boolean).join(' · '),
    });
  } else if (ticket.estado === 'Resuelto') {
    eventos.push({
      estado: 'Resuelto',
      fecha: ticket.fechaResolucion || ticket.fechaAsignacion || ticket.fechaRegistro,
      autorId: ticket.tecnicoAsignadoId,
      detalle: '',
    });
  } else if (ticket.estado === 'Cerrado') {
    const encuesta = encuestas.find((e) => String(e.ticketId) === String(ticket.id));
    eventos.push({
      estado: 'Cerrado',
      fecha: ticket.fechaCierre || encuesta?.fechaEnvio || ticket.fechaAsignacion || ticket.fechaRegistro,
      autorId: ticket.tecnicoAsignadoId,
      detalle: 'encuesta habilitada para el usuario',
    });
  } else if (ticket.estado === 'Reabierto') {
    eventos.push({
      estado: 'Reabierto',
      fecha: ticket.fechaReapertura || ticket.fechaRegistro,
      autorId: ticket.usuarioId,
      detalle: ticket.motivoReapertura || '',
    });
  } else if (ticket.estado === 'Cancelado') {
    eventos.push({
      estado: 'Cancelado',
      fecha: ticket.fechaCancelacion || ticket.fechaRegistro,
      autorId: ticket.usuarioId,
      detalle: 'cancelado por el usuario',
    });
  }

  return eventos;
};

// ---------- Cálculo unificado de tiempos y plazos (SLA) ----------

export const minutosEntre = (desde, hasta) =>
  Math.max(0, Math.round((new Date(hasta) - new Date(desde)) / MS_MINUTO));

export const minutosDesde = (iso, ahora = new Date().toISOString()) =>
  minutosEntre(iso, ahora);

export const calcularDuraciones = (eventos = [], ahora = new Date().toISOString()) =>
  eventos.map((evento, i) => {
    const siguiente = eventos[i + 1];
    if (!siguiente && (evento.estado === 'Cerrado' || evento.estado === 'Cancelado')) {
      return { ...evento, minutos: null };
    }
    return {
      ...evento,
      minutos: minutosEntre(evento.fecha, siguiente ? siguiente.fecha : ahora),
    };
  });

const minutosEnEspera = (eventos = [], ahora = new Date().toISOString()) =>
  calcularDuraciones(eventos, ahora)
    .filter((e) => e.estado === 'En espera')
    .reduce((suma, e) => suma + (e.minutos || 0), 0);

const buscarUltimoEvento = (eventos = [], estadoBuscado) => {
  for (let i = eventos.length - 1; i >= 0; i -= 1) {
    if (eventos[i].estado === estadoBuscado) return eventos[i];
  }
  return null;
};

export const minutosDeAtencion = (ticket, eventos = [], ahora = new Date().toISOString()) => {
  const terminado = ticket.estado === 'Cerrado' || ticket.estado === 'Cancelado';
  const eventoFin = terminado ? buscarUltimoEvento(eventos, ticket.estado) : null;
  const fin = eventoFin?.fecha || (ticket.estado === 'Cerrado' ? ticket.fechaCierre : null) || ahora;
  return Math.max(0, minutosEntre(ticket.fechaRegistro, fin) - minutosEnEspera(eventos, fin));
};

export const minutosParaVencer = (ticket, eventos = [], ahora = new Date().toISOString()) =>
  (ticket.tiempoEsperadoHoras || 0) * 60 - minutosDeAtencion(ticket, eventos, ahora);

export const fechaLimiteAtencion = (ticket, eventos = [], ahora = new Date().toISOString()) => {
  const esperaMs = minutosEnEspera(eventos, ahora) * MS_MINUTO;
  return new Date(
    new Date(ticket.fechaRegistro).getTime() + (ticket.tiempoEsperadoHoras || 0) * MS_HORA + esperaMs
  ).toISOString();
};

/**
 * Cálculo único y consistente de plazo usado en Mi bandeja, Cola de tickets y Detalle del ticket.
 */
export const calcularEstadoPlazo = (ticket, eventos = [], ahora = new Date().toISOString()) => {
  const historial = eventos.length > 0 ? eventos : construirHistorialInicial(ticket);
  const minutosRestantes = minutosParaVencer(ticket, historial, ahora);

  if (ticket.estado === 'Cerrado') {
    const eventoCierre = buscarUltimoEvento(historial, 'Cerrado');
    const fecha = ticket.fechaCierre || eventoCierre?.fecha;
    return {
      tipo: 'ok',
      vencido: false,
      minutosRestantes,
      minutosRetraso: 0,
      texto: fecha ? `Cerrado el ${formatearFechaCorta(fecha)}` : 'Cerrado',
    };
  }

  if (ticket.estado === 'Resuelto') {
    return {
      tipo: 'ok',
      vencido: false,
      minutosRestantes,
      minutosRetraso: 0,
      texto: 'Resuelto · pendiente de cierre',
    };
  }

  if (ticket.estado === 'Cancelado') {
    return {
      tipo: 'ok',
      vencido: false,
      minutosRestantes: 0,
      minutosRetraso: 0,
      texto: 'Cancelado',
    };
  }

  if (ticket.estado === 'En espera') {
    const retorno = ticket.fechaRetornoEstimada
      ? `retorno ${formatearDia(ticket.fechaRetornoEstimada)}`
      : 'plazo pausado';
    return {
      tipo: 'espera',
      vencido: minutosRestantes < 0,
      minutosRestantes,
      minutosRetraso: minutosRestantes < 0 ? -minutosRestantes : 0,
      texto: `En espera · ${retorno}`,
    };
  }

  if (minutosRestantes < 0) {
    const retraso = -minutosRestantes;
    return {
      tipo: 'vencido',
      vencido: true,
      minutosRestantes,
      minutosRetraso: retraso,
      texto: `Vencido hace ${formatearDuracion(retraso)}`,
    };
  }

  return {
    tipo: 'ok',
    vencido: false,
    minutosRestantes,
    minutosRetraso: 0,
    texto: `Vence en ${formatearDuracion(minutosRestantes)}`,
  };
};
