// Capa de datos y reglas de negocio de la HU-3 (Registro y seguimiento de tickets).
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
  obtenerCategoriaPorIdCompartida,
  obtenerSubcategoriaPorIdCompartida,
  obtenerUsuarioPorIdCompartido,
  puedeCancelar,
} from '../../context/servicioTicketsCompartido';
import {
  obtenerAmbientes,
  obtenerCategorias,
  obtenerSubcategorias,
} from '../catalogo/servicioCatalogo';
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

// ---------- Catálogo vivo (lee desde HU-2, respetando categorías/subcategorías desactivadas) ----------

export const obtenerCategoriasActivas = () =>
  obtenerCategorias().filter((c) => c.estado === 'Activa');

export const obtenerSubcategoriasDe = (categoriaId) => {
  const categoria = obtenerCategorias().find((c) => c.id === categoriaId);
  if (!categoria || categoria.estado !== 'Activa') return [];
  return obtenerSubcategorias().filter(
    (s) => s.categoriaPadreId === categoriaId && s.estado === 'Activa'
  );
};

export const buscarAmbientePorCodigo = (codigo) =>
  obtenerAmbientes().find((a) => a.codigo.toLowerCase() === codigo.trim().toLowerCase());

// "Aula - Pabellón A - piso 2"
export const describirAmbiente = (ambiente) =>
  `${ambiente.tipo} - Pabellón ${ambiente.pabellon} - piso ${ambiente.piso}`;

// ---------- Consultas sobre tickets y encuestas ----------

export const contarTickets = (tickets, usuarioId) => {
  const mios = tickets.filter((t) => t.usuarioId === usuarioId);
  return { total: mios.length, enCurso: mios.filter(estaEnCurso).length };
};

export const ticketsDeUsuario = (tickets, usuarioId) =>
  tickets
    .filter((t) => t.usuarioId === usuarioId)
    .sort((a, b) => new Date(b.fechaRegistro) - new Date(a.fechaRegistro));

export const encuestasDeUsuario = (encuestas, usuarioId, estado) =>
  encuestas.filter((e) => e.usuarioId === usuarioId && (!estado || e.estado === estado));

// Encuestas que el usuario aún puede responder: pendientes y dentro del plazo de 7 días
export const contarEncuestasPendientes = (encuestas, usuarioId) =>
  encuestasDeUsuario(encuestas, usuarioId, 'Pendiente').filter(
    (e) => Date.now() <= new Date(e.fechaEnvio).getTime() + DIAS_PLAZO_ENCUESTA * MS_DIA
  ).length;

// Solo lo que el usuario puede ver: las notas internas del equipo técnico no
export const comentariosPublicos = (ticket) =>
  (ticket.bitacora || []).filter((b) => b.tipo === 'Comentario Público');

// La encuesta se envía al cerrar el ticket, así que su fecha de envío es la del cierre
export const fechaCierre = (ticket, encuestas) =>
  ticket.fechaCierre || encuestas.find((e) => e.ticketId === ticket.id)?.fechaEnvio || null;

// ---------- Encuesta pendiente y reapertura ----------

export const encuestaPendienteDe = (ticket, encuestas) =>
  encuestas.find((e) => e.ticketId === ticket.id && e.estado === 'Pendiente') || null;

// Datos que muestra TicketCerradoEncuesta: quién resolvió, cuándo, la solución y el plazo de 7 días
export const datosCierre = (ticket, encuestas) => {
  const cierre = fechaCierre(ticket, encuestas);
  const limite = cierre
    ? new Date(new Date(cierre).getTime() + DIAS_PLAZO_ENCUESTA * MS_DIA).toISOString()
    : null;

  const respuestas = comentariosPublicos(ticket).filter(
    (c) => obtenerUsuarioPorIdCompartido(c.autorId)?.rol !== 'Usuario'
  );
  const ultima = respuestas[respuestas.length - 1];
  const autor =
    obtenerUsuarioPorIdCompartido(ultima?.autorId) ||
    obtenerUsuarioPorIdCompartido(ticket.tecnicoAsignadoId);

  return {
    fechaResolucion: cierre,
    resueltoPor: autor ? nombreCorto(autor) : '',
    solucion: ticket.solucion || ultima?.mensaje || '',
    fechaLimite: limite,
    vencido: limite ? Date.now() > new Date(limite).getTime() : false,
  };
};

// ---------- Filtros de "Mis tickets" ----------

export const filtrarTickets = (
  tickets,
  { busqueda = '', estado = 'todos', categoriaId = 'todas', prioridad = 'todas', desde = '', hasta = '' }
) =>
  tickets.filter((t) => {
    const texto = busqueda.trim().toLowerCase();
    if (texto && !t.id.toLowerCase().includes(texto)) return false;
    if (estado === 'en curso' && !estaEnCurso(t)) return false;
    if (estado !== 'todos' && estado !== 'en curso' && t.estado !== estado) return false;
    if (categoriaId !== 'todas' && t.categoriaId !== categoriaId) return false;
    if (prioridad !== 'todas' && t.prioridad !== prioridad) return false;
    const dia = diaLima(t.fechaRegistro);
    if (desde && dia < desde) return false;
    if (hasta && dia > hasta) return false;
    return true;
  });

// ---------- Validación de duplicados ----------

export const buscarDuplicado = (tickets, ambienteId, categoriaId) =>
  tickets.find(
    (t) => t.ambienteId === ambienteId && t.categoriaId === categoriaId && estaEnCurso(t)
  );

// ---------- Línea de tiempo del detalle ----------

export const construirLineaTiempo = (ticket, encuestas, historiales = {}) => {
  const tecnico = obtenerUsuarioPorIdCompartido(ticket.tecnicoAsignadoId);
  const nombreTecnico = tecnico ? nombreCorto(tecnico) : '';
  const eventos =
    historiales[ticket.id]?.length > 0
      ? historiales[ticket.id]
      : construirHistorialInicial(ticket, encuestas);

  const hitos = eventos.map((e, i) => {
    const autor = obtenerUsuarioPorIdCompartido(e.autorId);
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

export const validarCategoriaActiva = (categoriaId, subcategoriaId) => {
  const cat = obtenerCategoriaPorIdCompartida(categoriaId);
  const sub = obtenerSubcategoriaPorIdCompartida(subcategoriaId);
  return Boolean(cat && cat.estado === 'Activa' && sub && sub.estado === 'Activa');
};
