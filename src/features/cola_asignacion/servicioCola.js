// Capa de consulta y reglas de negocio de la HU-4 (Cola y asignación).
// Lee los datos maestros de HU-1/HU-2 y calcula métricas reales a partir del contexto compartido.
import {
  calcularEstadoPlazo,
  diaLima,
  leerUsuariosCombinados,
} from '../../context/servicioTicketsCompartido';
import {
  obtenerAmbientes as obtenerAmbientesCatalogo,
  obtenerCategorias as obtenerCategoriasCatalogo,
  obtenerSubcategorias as obtenerSubcategoriasCatalogo,
  obtenerTecnicos as obtenerTecnicosCatalogo,
} from '../catalogo/servicioCatalogo';

export const obtenerTecnicos = () => {
  const deAuth = leerUsuariosCombinados().filter((u) => u.rol === 'Técnico');
  const deCatalogo = obtenerTecnicosCatalogo();
  const mapa = new Map();
  deAuth.forEach((u) => mapa.set(u.id, u));
  deCatalogo.forEach((u) => mapa.set(u.id, { ...(mapa.get(u.id) || {}), ...u }));
  return Array.from(mapa.values());
};

export const obtenerUsuarios = () => leerUsuariosCombinados();
export const obtenerCategorias = () => obtenerCategoriasCatalogo();
export const obtenerSubcategorias = () => obtenerSubcategoriasCatalogo();
export const obtenerAmbientes = () => obtenerAmbientesCatalogo();

// Calcular métricas reales de la cola a partir del almacén compartido
export const obtenerEstadisticasCola = (tickets = [], historiales = {}, ahora = new Date().toISOString()) => {
  const activos = tickets.filter((t) =>
    ['Abierto', 'Reabierto', 'En atención', 'En espera'].includes(t.estado)
  );
  const sinAsignar = tickets.filter(
    (t) =>
      (!t.tecnicoAsignadoId || t.tecnicoAsignadoId === 'Sin asignar') &&
      ['Abierto', 'Reabierto'].includes(t.estado)
  );
  const abiertos = tickets.filter((t) => t.estado === 'Abierto');
  const reabiertos = tickets.filter((t) => t.estado === 'Reabierto');
  const enAtencion = tickets.filter((t) => t.estado === 'En atención');
  const enEspera = tickets.filter((t) => t.estado === 'En espera');

  const hoy = diaLima(ahora);
  const resueltosHoy = tickets.filter((t) => {
    if (t.estado === 'Resuelto') return true;
    if (t.estado === 'Cerrado' && t.fechaCierre) {
      return diaLima(t.fechaCierre) === hoy;
    }
    return false;
  });

  const fueraTiempo = activos.filter(
    (t) => calcularEstadoPlazo(t, historiales[t.id] || [], ahora).vencido
  ).length;

  return {
    totalEnCola: activos.length,
    sinAsignar: sinAsignar.length,
    fueraTiempo,
    abiertos: abiertos.length,
    reabiertos: reabiertos.length,
    enAtencion: enAtencion.length,
    enEspera: enEspera.length,
    resueltosHoy: resueltosHoy.length,
  };
};

// Obtener tickets disponibles para autoasignación (sin asignar y dentro de las especialidades del técnico)
export const obtenerTicketsDisponiblesParaTecnico = (tickets = [], tecnicoId) => {
  const tecnico = obtenerTecnicos().find((u) => u.id === tecnicoId);
  const especialidades = tecnico?.especialidades || [];

  return tickets.filter((t) => {
    const sinTecnico = !t.tecnicoAsignadoId || t.tecnicoAsignadoId === 'Sin asignar';
    const esAbierto = t.estado === 'Abierto' || t.estado === 'Reabierto';
    const coincideEspecialidad = especialidades.includes(t.categoriaId);
    return sinTecnico && esAbierto && coincideEspecialidad;
  });
};
