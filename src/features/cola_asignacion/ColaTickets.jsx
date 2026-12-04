import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as servicioCola from './servicioCola';
import { useAuth } from '../../context/AuthContext';
import { useCatalogo } from '../../context/CatalogoContext';
import { useTickets } from '../../context/TicketsContext';
import {
  formatearDuracion,
  minutosDesde,
} from '../../context/servicioTicketsCompartido';
import DialogoConfirmacion from '../../components/common/DialogoConfirmacion';
import FiltrosCola from './FiltrosCola';
import TablaColaTickets from './TablaColaTickets';
import ModalAsignarTecnico from './ModalAsignarTecnico';
import ModalCambiarPrioridad from './ModalCambiarPrioridad';

const PRIORIDADES_PESO = { Crítica: 1, Alta: 2, Media: 3, Baja: 4 };

const ColaTickets = () => {
  const [searchParams] = useSearchParams();
  const busquedaParam = searchParams.get('buscar') || '';
  const { usuario } = useAuth();
  const { categorias, subcategorias, ambientes, tecnicos } = useCatalogo();
  const {
    tickets,
    historiales,
    usuariosPorId,
    cargando,
    errorCarga,
    ahora,
    asignarTickets,
    cambiarPrioridadTickets,
    devolverTicketsACola,
  } = useTickets();

  const [seleccionados, setSeleccionados] = useState([]);
  const [buscar, setBuscar] = useState(busquedaParam);
  const [prevParam, setPrevParam] = useState(busquedaParam);
  const [filtroPrioridad, setFiltroPrioridad] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroAmbiente, setFiltroAmbiente] = useState('');
  const [orden, setOrden] = useState('antiguedad');

  const [notificacion, setNotificacion] = useState(null);
  const [modalAsignar, setModalAsignar] = useState(false);
  const [modalPrioridad, setModalPrioridad] = useState(false);
  const [modalDevolver, setModalDevolver] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const [tecnicoSeleccionadoId, setTecnicoSeleccionadoId] = useState('');
  const [notaTecnico, setNotaTecnico] = useState('');
  const [motivoReasignacion, setMotivoReasignacion] = useState('');
  const [errorAsignacion, setErrorAsignacion] = useState('');

  const [nuevaPrioridad, setNuevaPrioridad] = useState('Crítica');
  const [motivoPrioridad, setMotivoPrioridad] = useState('');
  const [errorPrioridad, setErrorPrioridad] = useState('');

  if (prevParam !== busquedaParam) {
    setPrevParam(busquedaParam);
    setBuscar(busquedaParam);
  }

  const estadisticas = useMemo(
    () => servicioCola.obtenerEstadisticasCola(tickets, historiales, ahora),
    [tickets, historiales, ahora]
  );

  const ticketsEnriquecidos = useMemo(() => {
    return tickets.map((t) => {
      const usr = t.creador || usuariosPorId[String(t.usuarioId)];
      const cat = t.categoria || categorias.find((c) => String(c.id) === String(t.categoriaId));
      const sub = t.subcategoria || subcategorias.find((s) => String(s.id) === String(t.subcategoriaId));
      const amb = t.ambiente || ambientes.find((a) => String(a.id) === String(t.ambienteId));
      const tec =
        t.tecnico ||
        tecnicos.find((u) => String(u.id) === String(t.tecnicoAsignadoId)) ||
        usuariosPorId[String(t.tecnicoAsignadoId)];

      const antiguedadMinutos = minutosDesde(t.fechaRegistro, ahora);
      const ultimaActividad = t.fechaAsignacion || t.fechaRegistro;
      const minutosSinAtencion = t.tecnicoAsignadoId
        ? 0
        : minutosDesde(ultimaActividad, ahora);

      return {
        ...t,
        codigoVisible: t.codigo || String(t.id),
        solicitanteNombre: usr ? usr.nombre : 'Usuario Ulima',
        categoriaNombre: cat ? cat.nombre : 'General',
        subcategoriaNombre: sub ? sub.nombre : '',
        ambienteCodigo: amb ? amb.codigo : 'Sin ambiente',
        tecnicoNombre: tec ? tec.nombre : 'Sin asignar',
        antiguedadMinutos,
        antiguedadTexto: formatearDuracion(antiguedadMinutos),
        minutosSinAtencion,
      };
    });
  }, [tickets, usuariosPorId, categorias, subcategorias, ambientes, tecnicos, ahora]);

  const ticketsFiltrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return ticketsEnriquecidos.filter((t) => {
      const coincideQ =
        !q ||
        t.codigoVisible.toLowerCase().includes(q) ||
        t.asunto.toLowerCase().includes(q) ||
        t.solicitanteNombre.toLowerCase().includes(q) ||
        t.ambienteCodigo.toLowerCase().includes(q);
      const coincidePrioridad = !filtroPrioridad || t.prioridad === filtroPrioridad;
      const coincideEstado = !filtroEstado || t.estado === filtroEstado;
      const coincideCategoria = !filtroCategoria || String(t.categoriaId) === String(filtroCategoria);
      const coincideAmbiente = !filtroAmbiente || t.ambienteCodigo === filtroAmbiente;

      return coincideQ && coincidePrioridad && coincideEstado && coincideCategoria && coincideAmbiente;
    });
  }, [ticketsEnriquecidos, buscar, filtroPrioridad, filtroEstado, filtroCategoria, filtroAmbiente]);

  const ticketsOrdenados = useMemo(() => {
    const copia = [...ticketsFiltrados];
    if (orden === 'prioridad') {
      copia.sort((a, b) => (PRIORIDADES_PESO[a.prioridad] || 4) - (PRIORIDADES_PESO[b.prioridad] || 4));
    } else if (orden === 'sinatencion') {
      copia.sort((a, b) => b.minutosSinAtencion - a.minutosSinAtencion);
    } else {
      copia.sort((a, b) => b.antiguedadMinutos - a.antiguedadMinutos);
    }
    return copia;
  }, [ticketsFiltrados, orden]);

  const toggleSeleccionarTodo = () => {
    if (seleccionados.length === ticketsOrdenados.length) {
      setSeleccionados([]);
    } else {
      setSeleccionados(ticketsOrdenados.map((t) => t.id));
    }
  };

  const toggleSeleccionarUno = (id) => {
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const limpiarFiltros = () => {
    setBuscar('');
    setFiltroPrioridad('');
    setFiltroEstado('');
    setFiltroCategoria('');
    setFiltroAmbiente('');
  };

  const tecnicosHabilitados = useMemo(() => {
    const catsSeleccionadas = new Set(
      tickets.filter((t) => seleccionados.includes(t.id)).map((t) => String(t.categoriaId))
    );

    return tecnicos.map((tec) => {
      const ticketsAsignados = tickets.filter(
        (t) =>
          String(t.tecnicoAsignadoId) === String(tec.id) &&
          ['Abierto', 'Reabierto', 'En atención', 'En espera'].includes(t.estado)
      );
      const criticos = ticketsAsignados.filter((t) => t.prioridad === 'Crítica').length;
      const esHabilitado = Array.from(catsSeleccionadas).some((cId) =>
        (tec.especialidades || []).map(String).includes(cId)
      );

      return {
        ...tec,
        cargaTotal: ticketsAsignados.length,
        criticos,
        esHabilitado,
      };
    });
  }, [tecnicos, tickets, seleccionados]);

  const algunoTieneTecnico = useMemo(
    () =>
      tickets.some(
        (t) => seleccionados.includes(t.id) && t.tecnicoAsignadoId && t.tecnicoAsignadoId !== 'Sin asignar'
      ),
    [tickets, seleccionados]
  );

  const procesarAsignacion = async (e) => {
    e.preventDefault();
    if (procesando) return;
    if (!tecnicoSeleccionadoId) {
      setErrorAsignacion('Debes seleccionar un técnico habilitado.');
      return;
    }

    if (algunoTieneTecnico && !motivoReasignacion.trim()) {
      setErrorAsignacion('El motivo de reasignación es obligatorio cuando el ticket ya tenía técnico.');
      return;
    }

    setProcesando(true);
    try {
      await asignarTickets(seleccionados, tecnicoSeleccionadoId, notaTecnico, motivoReasignacion, usuario?.id);

      const tec = tecnicos.find((u) => String(u.id) === String(tecnicoSeleccionadoId));
      setNotificacion({
        tipo: 'exito',
        mensaje: `${seleccionados.length} ticket(s) asignado(s) exitosamente a ${tec?.nombre || 'técnico'}.`,
      });

      setModalAsignar(false);
      setSeleccionados([]);
      setTecnicoSeleccionadoId('');
      setNotaTecnico('');
      setMotivoReasignacion('');
      setErrorAsignacion('');
    } catch (error) {
      setErrorAsignacion(error.message || 'No se pudo asignar los tickets.');
    } finally {
      setProcesando(false);
    }
  };

  const procesarCambioPrioridad = async (e) => {
    e.preventDefault();
    if (procesando) return;
    if (!motivoPrioridad.trim()) {
      setErrorPrioridad('El motivo del cambio de prioridad es obligatorio.');
      return;
    }

    setProcesando(true);
    try {
      await cambiarPrioridadTickets(seleccionados, nuevaPrioridad, motivoPrioridad, usuario?.id);

      setNotificacion({
        tipo: 'exito',
        mensaje: `Prioridad de ${seleccionados.length} ticket(s) actualizada a "${nuevaPrioridad}". Motivo registrado en bitácora.`,
      });

      setModalPrioridad(false);
      setSeleccionados([]);
      setMotivoPrioridad('');
      setErrorPrioridad('');
    } catch (error) {
      setErrorPrioridad(error.message || 'No se pudo actualizar la prioridad.');
    } finally {
      setProcesando(false);
    }
  };

  const procesarDevolucion = async () => {
    if (procesando) return;
    setProcesando(true);
    try {
      await devolverTicketsACola(seleccionados, usuario?.id);

      setNotificacion({
        tipo: 'advertencia',
        mensaje: `${seleccionados.length} ticket(s) devuelto(s) a la cola con estado Abierto y sin técnico asignado.`,
      });

      setModalDevolver(false);
      setSeleccionados([]);
    } catch (error) {
      setModalDevolver(false);
      setNotificacion({
        tipo: 'error',
        mensaje: error.message || 'No se pudieron devolver los tickets a la cola.',
      });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="cola-contenedor">
      {(notificacion || errorCarga) && (
        <div className={`notificacion-banner notificacion-${notificacion?.tipo || 'error'}`}>
          <span>{notificacion?.mensaje || errorCarga}</span>
          {notificacion && (
            <button
              type="button"
              className="btn-cerrar-modal"
              style={{ fontSize: '16px' }}
              onClick={() => setNotificacion(null)}
            >
              ×
            </button>
          )}
        </div>
      )}

      <div className="cola-cabecera">
        <div className="cola-titulo-seccion">
          <h1>Cola de atención</h1>
          <p className="cola-subtitulo">
            {estadisticas.totalEnCola} tickets en cola · {estadisticas.sinAsignar} sin asignar · {estadisticas.fueraTiempo} fuera del tiempo esperado
          </p>
        </div>

        <div className="cola-resumen-badges">
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'Abierto' ? 'activo' : ''}`}
            onClick={() => setFiltroEstado(filtroEstado === 'Abierto' ? '' : 'Abierto')}
          >
            <span>Abiertos</span>
            <span className="cola-badge-numero">{estadisticas.abiertos}</span>
          </button>
          {estadisticas.reabiertos > 0 && (
            <button
              type="button"
              className={`cola-badge-estado-btn ${filtroEstado === 'Reabierto' ? 'activo' : ''}`}
              onClick={() => setFiltroEstado(filtroEstado === 'Reabierto' ? '' : 'Reabierto')}
            >
              <span>Reabiertos</span>
              <span className="cola-badge-numero">{estadisticas.reabiertos}</span>
            </button>
          )}
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'En atención' ? 'activo' : ''}`}
            onClick={() => setFiltroEstado(filtroEstado === 'En atención' ? '' : 'En atención')}
          >
            <span>En atención</span>
            <span className="cola-badge-numero">{estadisticas.enAtencion}</span>
          </button>
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'En espera' ? 'activo' : ''}`}
            onClick={() => setFiltroEstado(filtroEstado === 'En espera' ? '' : 'En espera')}
          >
            <span>En espera</span>
            <span className="cola-badge-numero">{estadisticas.enEspera}</span>
          </button>
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'Resuelto' ? 'activo' : ''}`}
            onClick={() => setFiltroEstado(filtroEstado === 'Resuelto' ? '' : 'Resuelto')}
          >
            <span>Resueltos hoy</span>
            <span className="cola-badge-numero">{estadisticas.resueltosHoy}</span>
          </button>
        </div>
      </div>

      <FiltrosCola
        buscar={buscar}
        onCambiarBuscar={setBuscar}
        filtroPrioridad={filtroPrioridad}
        onCambiarPrioridad={setFiltroPrioridad}
        filtroEstado={filtroEstado}
        onCambiarEstado={setFiltroEstado}
        filtroCategoria={filtroCategoria}
        onCambiarCategoria={setFiltroCategoria}
        filtroAmbiente={filtroAmbiente}
        onCambiarAmbiente={setFiltroAmbiente}
        orden={orden}
        onCambiarOrden={setOrden}
        categorias={categorias}
        ambientes={ambientes}
        onLimpiar={limpiarFiltros}
      />

      {cargando ? (
        <div className="catalogo-vacio-caja">
          <p className="catalogo-vacio-desc">Cargando cola de atención desde el servidor...</p>
        </div>
      ) : (
        <TablaColaTickets
          ticketsOrdenados={ticketsOrdenados}
          seleccionados={seleccionados}
          onToggleTodo={toggleSeleccionarTodo}
          onToggleUno={toggleSeleccionarUno}
          onLimpiarFiltros={limpiarFiltros}
        />
      )}

      {seleccionados.length > 0 && (
        <div className="cola-barra-lote-flotante">
          <div className="cola-barra-lote-contador">
            {seleccionados.length} ticket(s) seleccionado(s)
          </div>
          <button
            type="button"
            className="cola-barra-lote-btn cola-barra-lote-btn-primario"
            onClick={() => setModalAsignar(true)}
          >
            Asignar a técnico
          </button>
          <button
            type="button"
            className="cola-barra-lote-btn cola-barra-lote-btn-secundario"
            onClick={() => setModalPrioridad(true)}
          >
            Cambiar prioridad
          </button>
          <button
            type="button"
            className="cola-barra-lote-btn cola-barra-lote-btn-destructivo"
            onClick={() => setModalDevolver(true)}
          >
            Devolver a la cola
          </button>
          <button
            type="button"
            className="cola-barra-lote-btn cola-barra-lote-btn-quitar"
            onClick={() => setSeleccionados([])}
          >
            Quitar selección
          </button>
        </div>
      )}

      {modalAsignar && (
        <ModalAsignarTecnico
          seleccionados={seleccionados}
          tecnicosHabilitados={tecnicosHabilitados}
          tecnicoSeleccionadoId={tecnicoSeleccionadoId}
          onSeleccionarTecnico={(id) => {
            setTecnicoSeleccionadoId(id);
            setErrorAsignacion('');
          }}
          algunoTieneTecnico={algunoTieneTecnico}
          motivoReasignacion={motivoReasignacion}
          onCambiarMotivo={setMotivoReasignacion}
          notaTecnico={notaTecnico}
          onCambiarNota={setNotaTecnico}
          error={errorAsignacion}
          onCerrar={() => setModalAsignar(false)}
          onSubmit={procesarAsignacion}
        />
      )}

      {modalPrioridad && (
        <ModalCambiarPrioridad
          nuevaPrioridad={nuevaPrioridad}
          onCambiarPrioridad={setNuevaPrioridad}
          motivoPrioridad={motivoPrioridad}
          onCambiarMotivo={setMotivoPrioridad}
          error={errorPrioridad}
          onCerrar={() => setModalPrioridad(false)}
          onSubmit={procesarCambioPrioridad}
        />
      )}

      {modalDevolver && (
        <DialogoConfirmacion
          titulo={`¿Devolver ${seleccionados.length} ticket(s) a la cola?`}
          mensaje="Se quitará el técnico asignado y los tickets volverán al estado Abierto. La bitácora conserva el historial."
          textoConfirmar={procesando ? 'Devolviendo...' : 'Devolver a la cola'}
          onConfirmar={procesarDevolucion}
          onCancelar={() => setModalDevolver(false)}
        />
      )}
    </div>
  );
};

export default ColaTickets;
