// Capa de datos y reglas de negocio de la HU-5 (Atención y cierre).
// Los componentes visuales no leen db.json: pasan por este módulo y por el almacén compartido.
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
  obtenerAmbientePorIdCompartido,
  obtenerCategoriaPorIdCompartida,
  obtenerHistorialTicket,
  obtenerSubcategoriaPorIdCompartida,
  obtenerUsuarioPorIdCompartido,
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
  obtenerHistorialTicket,
};

// Transiciones de estado permitidas para el técnico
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

// ---------- Lectura desde los módulos maestros compartidos ----------

export const obtenerUsuario = (id) => obtenerUsuarioPorIdCompartido(id);
export const obtenerAmbiente = (id) => obtenerAmbientePorIdCompartido(id);
export const obtenerCategoria = (id) => obtenerCategoriaPorIdCompartida(id);
export const obtenerSubcategoria = (id) => obtenerSubcategoriaPorIdCompartida(id);

export const nombreCompleto = (usuario) =>
  usuario ? `${usuario.nombres} ${usuario.apellidos}` : 'Usuario desconocido';

// "Julio César" + "Paredes Soto" → "Julio Paredes Soto" (como en los mockups)
export const nombreCorto = (usuario) =>
  usuario ? `${usuario.nombres.split(' ')[0]} ${usuario.apellidos}` : 'Usuario desconocido';

export const iniciales = (usuario) =>
  usuario ? `${usuario.nombres[0]}${usuario.apellidos[0]}` : '??';

// ---------- Cálculo de tiempo por etapa ----------

export const calcularTiempoPorEtapa = (eventos, ahora) => {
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
