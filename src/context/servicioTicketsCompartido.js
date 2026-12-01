import db from '../data/db.json';
import {
  obtenerCategorias as obtenerCategoriasCatalogo,
  obtenerSubcategorias as obtenerSubcategoriasCatalogo,
  obtenerAmbientes as obtenerAmbientesCatalogo,
} from '../features/catalogo/servicioCatalogo';

export const CLAVE_TICKETS = 'mesaAyuda.tickets';
export const CLAVE_HISTORIALES = 'mesaAyuda.historiales';
export const CLAVE_ENCUESTAS = 'mesaAyuda.encuestas';

// Claves legadas de versiones anteriores para migrar datos sin perder registros previos
const CLAVE_TICKETS_LEGADA = 'mesaAyuda.cola.tickets';
const CLAVE_HISTORIALES_LEGADA = 'mesaAyuda.atencion.historiales';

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

// ---------- Persistencia compartida en localStorage ----------

const clonarTicketsSemilla = () =>
  (db.tickets || []).map((t) => ({ ...t, bitacora: [...(t.bitacora || [])] }));

const clonarEncuestasSemilla = () =>
  (db.encuestas || []).map((e) => ({ ...e }));

export const leerTicketsCompartidos = () => {
  try {
    const raw = localStorage.getItem(CLAVE_TICKETS) || localStorage.getItem(CLAVE_TICKETS_LEGADA);
    if (!raw) return clonarTicketsSemilla();
    const parseados = JSON.parse(raw);
    return Array.isArray(parseados) && parseados.length > 0 ? parseados : clonarTicketsSemilla();
  } catch {
    return clonarTicketsSemilla();
  }
};

export const guardarTicketsCompartidos = (tickets) => {
  try {
    localStorage.setItem(CLAVE_TICKETS, JSON.stringify(tickets));
  } catch (err) {
    console.error('Error al guardar tickets en localStorage:', err);
  }
};

export const leerHistorialesCompartidos = () => {
  try {
    const raw =
      localStorage.getItem(CLAVE_HISTORIALES) || localStorage.getItem(CLAVE_HISTORIALES_LEGADA);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
};

export const guardarHistorialesCompartidos = (historiales) => {
  try {
    localStorage.setItem(CLAVE_HISTORIALES, JSON.stringify(historiales));
  } catch (err) {
    console.error('Error al guardar historiales en localStorage:', err);
  }
};

export const leerEncuestasCompartidas = () => {
  try {
    const raw = localStorage.getItem(CLAVE_ENCUESTAS);
    if (!raw) return clonarEncuestasSemilla();
    const parseadas = JSON.parse(raw);
    return Array.isArray(parseadas) && parseadas.length > 0 ? parseadas : clonarEncuestasSemilla();
  } catch {
    return clonarEncuestasSemilla();
  }
};

export const guardarEncuestasCompartidas = (encuestas) => {
  try {
    localStorage.setItem(CLAVE_ENCUESTAS, JSON.stringify(encuestas));
  } catch (err) {
    console.error('Error al guardar encuestas en localStorage:', err);
  }
};

// ---------- Lectura de entidades maestras desde servicios ----------

export const leerUsuariosCombinados = () => {
  const semilla = db.usuarios || [];
  let guardados = {};
  try {
    guardados = JSON.parse(localStorage.getItem('mesaAyuda.usuarios')) || {};
  } catch {
    guardados = {};
  }

  const lista = semilla.map((u) => ({ ...(guardados[u.id] ?? u) }));
  Object.values(guardados).forEach((u) => {
    if (!lista.some((x) => x.id === u.id)) lista.push({ ...u });
  });

  // Incluir técnicos actualizados en catálogo si existen
  try {
    const tecnicosCatalogo = JSON.parse(localStorage.getItem('mesaAyuda.catalogo.tecnicos'));
    if (Array.isArray(tecnicosCatalogo)) {
      tecnicosCatalogo.forEach((tec) => {
        const idx = lista.findIndex((u) => u.id === tec.id);
        if (idx >= 0) {
          lista[idx] = { ...lista[idx], ...tec };
        } else {
          lista.push({ ...tec });
        }
      });
    }
  } catch {
    // Sin cambios de catálogo
  }

  return lista;
};

export const obtenerUsuarioPorIdCompartido = (id) =>
  leerUsuariosCombinados().find((u) => u.id === id) || null;

export const obtenerCategoriaPorIdCompartida = (id) =>
  obtenerCategoriasCatalogo().find((c) => c.id === id) || null;

export const obtenerSubcategoriaPorIdCompartida = (id) =>
  obtenerSubcategoriasCatalogo().find((s) => s.id === id) || null;

export const obtenerAmbientePorIdCompartido = (id) =>
  obtenerAmbientesCatalogo().find((a) => a.id === id) || null;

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
    const primera = (ticket.bitacora || []).find((b) => b.autorId === ticket.tecnicoAsignadoId);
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
    const encuesta = encuestas.find((e) => e.ticketId === ticket.id);
    eventos.push({
      estado: 'Cerrado',
      fecha: ticket.fechaCierre || encuesta?.fechaEnvio || ticket.fechaAsignacion || ticket.fechaRegistro,
      autorId: ticket.tecnicoAsignadoId,
      detalle: 'encuesta enviada al usuario',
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

export const obtenerHistorialTicket = (ticket, guardados = leerHistorialesCompartidos(), encuestas = []) => {
  const eventos = guardados?.[ticket.id];
  const ultimo = eventos?.[eventos.length - 1];
  return ultimo && ultimo.estado === ticket.estado
    ? eventos
    : construirHistorialInicial(ticket, encuestas);
};

export const inicializarHistoriales = (tickets, encuestas = []) => {
  const guardados = leerHistorialesCompartidos();
  return Object.fromEntries(
    tickets.map((t) => [t.id, obtenerHistorialTicket(t, guardados, encuestas)])
  );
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
  const eventoFin = terminado
    ? buscarUltimoEvento(eventos, ticket.estado)
    : null;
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

// ---------- Transformaciones puras de tickets, historiales y encuestas ----------

export const generarSiguienteCodigoTicket = (tickets) => {
  const ultimo = Math.max(0, ...tickets.map((t) => Number(String(t.id).slice(-5)) || 0));
  return `TCK-2026-${String(ultimo + 1).padStart(5, '0')}`;
};

export const generarSiguienteIdEncuesta = (encuestas) => {
  const ultimo = Math.max(0, ...encuestas.map((e) => Number(String(e.id).replace('ENC-', '')) || 0));
  return `ENC-${String(ultimo + 1).padStart(3, '0')}`;
};

export const construirTicketNuevo = (tickets, datos, momento = new Date().toISOString()) => {
  const categoria = obtenerCategoriasCatalogo().find((c) => c.id === datos.categoriaId);
  const subcategoria = obtenerSubcategoriasCatalogo().find((s) => s.id === datos.subcategoriaId);

  if (!datos.usuarioId || !categoria || !subcategoria) {
    throw new Error('No se pudo registrar el ticket: faltan datos obligatorios.');
  }
  if (categoria.estado !== 'Activa' || subcategoria.estado !== 'Activa') {
    throw new Error('La categoría o subcategoría seleccionada se encuentra desactivada.');
  }

  return {
    id: generarSiguienteCodigoTicket(tickets),
    asunto: datos.asunto.trim(),
    descripcion: datos.descripcion.trim(),
    usuarioId: datos.usuarioId,
    categoriaId: datos.categoriaId,
    subcategoriaId: datos.subcategoriaId,
    ambienteId: datos.ambienteId,
    tecnicoAsignadoId: null,
    prioridad: subcategoria.prioridadDefecto || 'Media',
    estado: 'Abierto',
    fechaRegistro: momento,
    fechaAsignacion: null,
    tiempoEsperadoHoras: subcategoria.tiempoEsperadoHoras || 4,
    bitacora: [],
    evidencia: datos.evidencia || null,
  };
};

export const validarReaperturaTicket = (ticket, encuestas, motivo) => {
  const motivoLimpio = motivo.trim();
  if (!motivoLimpio) return { ok: false, mensaje: 'El motivo de reapertura es obligatorio.' };
  if (!ticket) return { ok: false, mensaje: 'No se encontró el ticket.' };
  if (!ESTADOS_TERMINADOS.includes(ticket.estado)) {
    return { ok: false, mensaje: 'Solo se pueden reabrir tickets resueltos o cerrados.' };
  }
  const encuesta = encuestas.find((e) => e.ticketId === ticket.id);
  const cierre = ticket.fechaCierre || encuesta?.fechaEnvio;
  if (cierre && Date.now() > new Date(cierre).getTime() + DIAS_PLAZO_ENCUESTA * MS_DIA) {
    return { ok: false, mensaje: 'El plazo de 7 días para reabrir este ticket ya venció.' };
  }
  return { ok: true, motivoLimpio };
};

export const aplicarAsignacionEnTickets = (
  tickets,
  ticketIds,
  tecnicoId,
  nota,
  motivoReasignacion,
  supervisorId,
  momento
) => {
  const tecnico = leerUsuariosCombinados().find((u) => u.id === tecnicoId);
  const nombreTecnico = tecnico ? `${tecnico.nombres} ${tecnico.apellidos}` : 'Técnico';

  const ticketsActualizados = tickets.map((t) => {
    if (!ticketIds.includes(t.id)) return t;
    const yaTeniaTecnico = t.tecnicoAsignadoId && t.tecnicoAsignadoId !== 'Sin asignar';
    let mensajeBitacora = `Asignado a ${nombreTecnico}.`;
    if (yaTeniaTecnico && motivoReasignacion) {
      mensajeBitacora = `Reasignado a ${nombreTecnico}. Motivo: ${motivoReasignacion}.`;
    }
    if (nota.trim()) mensajeBitacora += ` Nota: ${nota.trim()}`;

    const entrada = {
      id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      autorId: supervisorId,
      fecha: momento,
      tipo: 'Comentario Público',
      mensaje: mensajeBitacora,
    };

    const nuevoEstado = t.estado === 'Abierto' || t.estado === 'Reabierto' ? 'En atención' : t.estado;
    return {
      ...t,
      tecnicoAsignadoId: tecnicoId,
      estado: nuevoEstado,
      fechaAsignacion: momento,
      bitacora: [...(t.bitacora || []), entrada],
    };
  });

  return { ticketsActualizados, nombreTecnico };
};

