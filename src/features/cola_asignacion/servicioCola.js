// Capa de cálculo y reglas puras de la HU-4 (Cola y asignación).
import {
  calcularEstadoPlazo,
  diaLima,
} from '../../context/servicioTicketsCompartido';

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

export const obtenerTicketsDisponiblesParaTecnico = (tickets = [], tecnicos = [], tecnicoId) => {
  const tecnico = tecnicos.find((u) => String(u.id) === String(tecnicoId));
  const especialidades = (tecnico?.especialidades || []).map(String);

  return tickets.filter((t) => {
    const sinTecnico = !t.tecnicoAsignadoId || t.tecnicoAsignadoId === 'Sin asignar';
    const esAbierto = t.estado === 'Abierto' || t.estado === 'Reabierto';
    const coincideEspecialidad = especialidades.includes(String(t.categoriaId));
    return sinTecnico && esAbierto && coincideEspecialidad;
  });
};
