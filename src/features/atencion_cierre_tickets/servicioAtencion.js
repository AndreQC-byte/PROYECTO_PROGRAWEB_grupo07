// Capa de reglas de negocio puras de la HU-5 (Atención y cierre).
import {
  calcularDuraciones,
  calcularEstadoPlazo,
  construirHistorialInicial,
  formatearDuracion,
  formatearFecha,
  formatearFechaCorta,
  formatearHora,
  minutosDeAtencion,
  minutosParaVencer,
} from '../../context/servicioTicketsCompartido';

export {
  calcularDuraciones,
  calcularEstadoPlazo,
  construirHistorialInicial,
  formatearDuracion,
  formatearFecha,
  formatearFechaCorta,
  formatearHora,
  minutosDeAtencion,
  minutosParaVencer,
};

export const TRANSICIONES = {
  'Abierto': ['En atención'],
  'Reabierto': ['En atención'],
  'En atención': ['En espera', 'Resuelto'],
  'En espera': ['En atención'],
  'Resuelto': [],
  'Cerrado': [],
  'Cancelado': [],
};

export const ESTADOS_SELECCIONABLES = ['En atención', 'En espera', 'Resuelto', 'Abierto'];

export const DESCRIPCION_ESTADO = {
  'En atención': 'En atención · se retoma el trabajo sobre el ticket',
  'En espera': 'En espera · falta un repuesto o depende de un tercero',
  'Resuelto': 'Resuelto · la falla ya no se presenta',
};

export const puedeCerrar = (estado) =>
  estado === 'En atención' || estado === 'Resuelto' || estado === 'Reabierto';

export const nombreCompleto = (usuario) =>
  usuario ? usuario.nombre || `${usuario.nombres || ''} ${usuario.apellidos || ''}`.trim() : 'Usuario desconocido';

export const nombreCorto = (usuario) => {
  if (!usuario) return 'Usuario desconocido';
  const nombres = usuario.nombres || '';
  const apellidos = usuario.apellidos || '';
  if (nombres || apellidos) {
    return `${nombres.split(' ')[0]} ${apellidos}`.trim();
  }
  return usuario.nombre || 'Usuario desconocido';
};

export const iniciales = (usuario) => {
  if (!usuario) return '??';
  const a = (usuario.nombres || usuario.nombre || '').trim().charAt(0);
  const b = (usuario.apellidos || '').trim().charAt(0);
  return `${a}${b}`.toUpperCase() || a.toUpperCase() || '??';
};

export const calcularTiempoPorEtapa = (eventos = [], ahora) => {
  const etapas = [
    { nombre: 'Abierto', estados: ['Abierto', 'Asignado', 'Reabierto'], color: 'info', minutos: 0 },
    { nombre: 'En atención', estados: ['En atención'], color: 'warning', minutos: 0 },
    { nombre: 'En espera', estados: ['En espera'], color: 'muted', minutos: 0 },
    { nombre: 'Resuelto → cerrado', estados: ['Resuelto'], color: 'success', minutos: 0 },
  ];
  calcularDuraciones(eventos, ahora).forEach((e) => {
    const etapa = etapas.find((x) => x.estados.includes(e.estado));
    if (etapa && e.minutos) etapa.minutos += e.minutos;
  });
  const total = etapas.reduce((suma, e) => suma + e.minutos, 0);
  const maximo = Math.max(...etapas.map((e) => e.minutos), 1);
  return {
    total,
    etapas: etapas.map((e) => ({
      ...e,
      porcentajeDelTotal: total ? Math.round((e.minutos / total) * 100) : 0,
      anchoBarra: Math.round((e.minutos / maximo) * 100),
    })),
  };
};
