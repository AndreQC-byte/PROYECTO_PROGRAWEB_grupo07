// Capa de reglas de negocio puras de la HU-3 (Registro y seguimiento de tickets).
import {
  DIAS_PLAZO_ENCUESTA,
  ESTADOS,
  ESTADOS_TERMINADOS,
  MS_DIA,
  PRIORIDADES,
  construirHistorialInicial,
  diaLima,
  estaEnCurso,
  fechaLimiteAtencion,
  formatearDia,
  formatearFechaHora,
  minutosDesde,
  puedeCancelar,
} from '../../context/servicioTicketsCompartido';
import { nombreCorto } from '../atencion_cierre_tickets/servicioAtencion';

export {
  DIAS_PLAZO_ENCUESTA,
  ESTADOS,
  ESTADOS_TERMINADOS,
  PRIORIDADES,
  diaLima,
  estaEnCurso,
  fechaLimiteAtencion,
  formatearDia,
  formatearFechaHora,
  minutosDesde,
  puedeCancelar,
};

export const obtenerCategoriasActivas = (categorias = []) =>
  categorias.filter((c) => c.estado === 'Activa');

export const obtenerSubcategoriasDe = (categorias = [], subcategorias = [], categoriaId) => {
  const categoria = categorias.find((c) => String(c.id) === String(categoriaId));
  if (!categoria || categoria.estado !== 'Activa') return [];
  return subcategorias.filter(
    (s) => String(s.categoriaPadreId) === String(categoriaId) && s.estado === 'Activa'
  );
};

export const buscarAmbientePorCodigo = (ambientes = [], codigo = '') =>
  ambientes.find((a) => a.codigo.toLowerCase() === codigo.trim().toLowerCase()) || null;

// "Laboratorio - Pabellón H - piso 2"
export const describirAmbiente = (ambiente) =>
  `${ambiente.tipo || ambiente.nombre} - Pabellón ${ambiente.pabellon}${ambiente.piso ? ` - piso ${ambiente.piso}` : ''}`;

export const contarTickets = (tickets = [], usuarioId) => {
  const mios = tickets.filter((t) => String(t.usuarioId) === String(usuarioId));
  return { total: mios.length, enCurso: mios.filter(estaEnCurso).length };
};

export const ticketsDeUsuario = (tickets = [], usuarioId) =>
  tickets
    .filter((t) => String(t.usuarioId) === String(usuarioId))
    .sort((a, b) => new Date(b.fechaRegistro) - new Date(a.fechaRegistro));

export const encuestasDeUsuario = (encuestas = [], usuarioId, estado) =>
  encuestas.filter(
    (e) => String(e.usuarioId) === String(usuarioId) && (!estado || e.estado === estado)
  );

export const contarEncuestasPendientes = (encuestas = [], usuarioId) =>
  encuestasDeUsuario(encuestas, usuarioId, 'Pendiente').filter(
    (e) => Date.now() <= new Date(e.fechaEnvio).getTime() + DIAS_PLAZO_ENCUESTA * MS_DIA
  ).length;

export const comentariosPublicos = (ticket) =>
  (ticket.bitacora || []).filter((b) => b.tipo === 'Comentario Público');

export const fechaCierre = (ticket, encuestas = []) =>
  ticket.fechaCierre ||
  encuestas.find((e) => String(e.ticketId) === String(ticket.id))?.fechaEnvio ||
  null;

export const encuestaPendienteDe = (ticket, encuestas = []) =>
  encuestas.find(
    (e) => String(e.ticketId) === String(ticket.id) && e.estado === 'Pendiente'
  ) || null;

export const datosCierre = (ticket, encuestas = [], usuariosPorId = {}) => {
  const cierre = fechaCierre(ticket, encuestas);
  const limite = cierre
    ? new Date(new Date(cierre).getTime() + DIAS_PLAZO_ENCUESTA * MS_DIA).toISOString()
    : null;

  const respuestas = comentariosPublicos(ticket).filter((c) => {
    const autor = c.autor || usuariosPorId[String(c.autorId)];
    return autor?.rol && autor.rol !== 'Usuario';
  });
  const ultima = respuestas[respuestas.length - 1];
  const autor =
    ultima?.autor ||
    usuariosPorId[String(ultima?.autorId)] ||
    ticket.tecnico ||
    usuariosPorId[String(ticket.tecnicoAsignadoId)];

  return {
    fechaResolucion: cierre,
    resueltoPor: autor ? nombreCorto(autor) : '',
    solucion: ticket.solucion || ultima?.mensaje || '',
    fechaLimite: limite,
    vencido: limite ? Date.now() > new Date(limite).getTime() : false,
  };
};

export const filtrarTickets = (
  tickets = [],
  { busqueda = '', estado = 'todos', categoriaId = 'todas', prioridad = 'todas', desde = '', hasta = '' }
) =>
  tickets.filter((t) => {
    const texto = busqueda.trim().toLowerCase();
    const codigo = (t.codigo || String(t.id)).toLowerCase();
    if (texto && !codigo.includes(texto)) return false;
    if (estado === 'en curso' && !estaEnCurso(t)) return false;
    if (estado !== 'todos' && estado !== 'en curso' && t.estado !== estado) return false;
    if (categoriaId !== 'todas' && String(t.categoriaId) !== String(categoriaId)) return false;
    if (prioridad !== 'todas' && t.prioridad !== prioridad) return false;
    const dia = diaLima(t.fechaRegistro);
    if (desde && dia < desde) return false;
    if (hasta && dia > hasta) return false;
    return true;
  });

export const buscarDuplicado = (tickets = [], ambienteId, categoriaId) =>
  tickets.find(
    (t) =>
      String(t.ambienteId) === String(ambienteId) &&
      String(t.categoriaId) === String(categoriaId) &&
      estaEnCurso(t)
  );

export const construirLineaTiempo = (ticket, encuestas = [], historiales = {}, usuariosPorId = {}) => {
  const tecnico = ticket.tecnico || usuariosPorId[String(ticket.tecnicoAsignadoId)];
  const nombreTecnico = tecnico ? nombreCorto(tecnico) : '';
  const eventos =
    historiales[ticket.id]?.length > 0
      ? historiales[ticket.id]
      : construirHistorialInicial(ticket, encuestas);

  const hitos = eventos.map((e, i) => {
    const autor = e.autor || usuariosPorId[String(e.autorId)];
    const nombreAutor = autor ? nombreCorto(autor) : nombreTecnico;
    const esUltimo = i === eventos.length - 1;

    if (e.estado === 'Abierto') {
      return {
        tipo: 'abierto',
        titulo: 'Abierto',
        fecha: e.fecha,
        detalle: e.detalle || 'registrado por ti',
      };
    }
    if (e.estado === 'Asignado') {
      return {
        tipo: 'asignado',
        titulo: 'Asignado',
        fecha: e.fecha,
        detalle: nombreTecnico || e.detalle || 'supervisor',
      };
    }
    if (e.estado === 'Cerrado' || e.estado === 'Resuelto') {
      return {
        tipo: 'cerrado',
        titulo: e.estado,
        fecha: e.fecha || fechaCierre(ticket, encuestas),
        detalle: nombreAutor,
      };
    }
    if (e.estado === 'Cancelado') {
      return {
        tipo: 'cancelado',
        titulo: 'Cancelado',
        fecha: e.fecha || ticket.fechaCancelacion || null,
        detalle: 'cancelado por ti',
      };
    }
    if (e.estado === 'Reabierto') {
      return {
        tipo: esUltimo ? 'reabierto' : 'asignado',
        titulo: 'Reabierto',
        fecha: e.fecha,
        detalle: e.detalle ? `Motivo: ${e.detalle}` : 'reabierto por ti',
      };
    }
    return {
      tipo: esUltimo ? 'actual' : 'asignado',
      titulo: e.estado,
      fecha: e.fecha,
      detalle: e.detalle || nombreAutor,
    };
  });

  if (!ESTADOS_TERMINADOS.includes(ticket.estado) && ticket.estado !== 'Cancelado') {
    ['Asignado', 'En atención', 'Resuelto']
      .filter((titulo) => !hitos.some((h) => h.titulo === titulo))
      .forEach((titulo) =>
        hitos.push({ tipo: 'pendiente', titulo, fecha: null, detalle: 'Pendiente' })
      );
  }

  return hitos;
};
