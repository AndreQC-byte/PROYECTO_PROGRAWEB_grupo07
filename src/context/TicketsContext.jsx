import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  aplicarAsignacionEnTickets,
  construirHistorialInicial,
  construirTicketNuevo,
  generarSiguienteIdEncuesta,
  guardarEncuestasCompartidas,
  guardarHistorialesCompartidos,
  guardarTicketsCompartidos,
  inicializarHistoriales,
  leerEncuestasCompartidas,
  leerTicketsCompartidos,
  leerUsuariosCombinados,
  puedeCancelar,
  validarReaperturaTicket,
} from './servicioTicketsCompartido';

const TicketsContext = createContext();

// Contexto único compartido por todas las historias (HU-1 a HU-6) y persistido en localStorage.
export const ProveedorTickets = ({ children }) => {
  const [encuestas, setEncuestas] = useState(leerEncuestasCompartidas);
  const [tickets, setTickets] = useState(leerTicketsCompartidos);
  const [historiales, setHistoriales] = useState(() =>
    inicializarHistoriales(leerTicketsCompartidos(), leerEncuestasCompartidas())
  );
  const [ahora, setAhora] = useState(() => new Date().toISOString());

  useEffect(() => {
    const intervalo = setInterval(() => setAhora(new Date().toISOString()), 60 * 1000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    guardarTicketsCompartidos(tickets);
  }, [tickets]);

  useEffect(() => {
    guardarHistorialesCompartidos(historiales);
  }, [historiales]);

  useEffect(() => {
    guardarEncuestasCompartidas(encuestas);
  }, [encuestas]);

  const registrarEvento = useCallback((ticketId, evento) => {
    setHistoriales((prev) => ({ ...prev, [ticketId]: [...(prev[ticketId] || []), evento] }));
  }, []);

  const agregarEntradaBitacora = useCallback((ticketId, autorId, tipo, mensaje) => {
    const texto = mensaje.trim();
    if (!texto) return;
    const entrada = {
      id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      autorId,
      fecha: new Date().toISOString(),
      tipo,
      mensaje: texto,
    };
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, bitacora: [...(t.bitacora || []), entrada] } : t))
    );
  }, []);

  // ---------- Acciones de HU-3 (Usuario) ----------

  const registrarTicket = useCallback((datos) => {
    const nuevo = construirTicketNuevo(tickets, datos);
    setTickets((prev) => [nuevo, ...prev]);
    setHistoriales((prev) => ({
      ...prev,
      [nuevo.id]: construirHistorialInicial(nuevo, encuestas),
    }));
    return nuevo;
  }, [tickets, encuestas]);

  const agregarComentario = useCallback(
    (ticketId, autorId, mensaje) => agregarEntradaBitacora(ticketId, autorId, 'Comentario Público', mensaje),
    [agregarEntradaBitacora]
  );

  const cancelarTicket = useCallback((ticketId, autorId) => {
    const momento = new Date().toISOString();
    const objetivo = tickets.find((t) => t.id === ticketId);
    if (!puedeCancelar(objetivo)) return false;

    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, estado: 'Cancelado', fechaCancelacion: momento } : t))
    );
    registrarEvento(ticketId, {
      estado: 'Cancelado',
      fecha: momento,
      autorId: autorId || null,
      detalle: 'cancelado por el usuario',
    });
    return true;
  }, [tickets, registrarEvento]);

  // Reabre el MISMO ticket con estado 'Reabierto' y su motivo (sin crear uno nuevo)
  const reabrirTicket = useCallback((ticketId, autorId, motivo) => {
    const ticketActual = tickets.find((t) => t.id === ticketId);
    const validacion = validarReaperturaTicket(ticketActual, encuestas, motivo);
    if (!validacion.ok) return validacion;

    const momento = new Date().toISOString();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              estado: 'Reabierto',
              motivoReapertura: validacion.motivoLimpio,
              fechaReapertura: momento,
              bitacora: [
                ...(t.bitacora || []),
                {
                  id: `BIT-${t.id}-${(t.bitacora?.length || 0) + 1}`,
                  autorId,
                  fecha: momento,
                  tipo: 'Comentario Público',
                  mensaje: `Ticket reabierto. Motivo: ${validacion.motivoLimpio}`,
                },
              ],
            }
          : t
      )
    );
    registrarEvento(ticketId, {
      estado: 'Reabierto',
      fecha: momento,
      autorId,
      detalle: validacion.motivoLimpio,
    });
    return { ok: true };
  }, [tickets, encuestas, registrarEvento]);

  // ---------- Acciones de HU-4 (Cola y Bandeja) ----------

  const asignarTickets = useCallback((ticketIds, tecnicoId, nota = '', motivoReasignacion = '', supervisorId = 'USR-003') => {
    const momento = new Date().toISOString();
    const { ticketsActualizados, nombreTecnico } = aplicarAsignacionEnTickets(
      tickets,
      ticketIds,
      tecnicoId,
      nota,
      motivoReasignacion,
      supervisorId,
      momento
    );
    setTickets(ticketsActualizados);
    setHistoriales((prev) => {
      const siguiente = { ...prev };
      ticketIds.forEach((id) => {
        const lista = [...(siguiente[id] || [])];
        lista.push({
          estado: 'Asignado',
          fecha: momento,
          autorId: supervisorId,
          detalle: motivoReasignacion ? `reasignado a ${nombreTecnico}: ${motivoReasignacion}` : `asignado a ${nombreTecnico}`,
        });
        const previo = tickets.find((t) => t.id === id);
        if (previo && (previo.estado === 'Abierto' || previo.estado === 'Reabierto')) {
          lista.push({ estado: 'En atención', fecha: momento, autorId: tecnicoId, detalle: nota.trim() || '' });
        }
        siguiente[id] = lista;
      });
      return siguiente;
    });
  }, [tickets]);

  const cambiarPrioridadTickets = useCallback((ticketIds, nuevaPrioridad, motivo, supervisorId = 'USR-003') => {
    const momento = new Date().toISOString();
    setTickets((prev) =>
      prev.map((t) =>
        ticketIds.includes(t.id)
          ? {
              ...t,
              prioridad: nuevaPrioridad,
              bitacora: [
                ...(t.bitacora || []),
                {
                  id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  autorId: supervisorId,
                  fecha: momento,
                  tipo: 'Comentario Público',
                  mensaje: `Prioridad cambiada de ${t.prioridad} a ${nuevaPrioridad}. Motivo: ${motivo.trim()}`,
                },
              ],
            }
          : t
      )
    );
  }, []);

  const devolverTicketsACola = useCallback((ticketIds, supervisorId = 'USR-003') => {
    const momento = new Date().toISOString();
    setTickets((prev) =>
      prev.map((t) =>
        ticketIds.includes(t.id)
          ? {
              ...t,
              tecnicoAsignadoId: null,
              estado: 'Abierto',
              bitacora: [
                ...(t.bitacora || []),
                {
                  id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  autorId: supervisorId,
                  fecha: momento,
                  tipo: 'Comentario Público',
                  mensaje: 'Ticket devuelto a la cola de atención por el supervisor.',
                },
              ],
            }
          : t
      )
    );
    setHistoriales((prev) => {
      const siguiente = { ...prev };
      ticketIds.forEach((id) => {
        siguiente[id] = [...(siguiente[id] || []), { estado: 'Abierto', fecha: momento, autorId: supervisorId, detalle: 'devuelto a la cola' }];
      });
      return siguiente;
    });
  }, []);

  const autoasignarTicket = useCallback((ticketId, tecnicoId) => {
    const tecnico = leerUsuariosCombinados().find((u) => u.id === tecnicoId);
    const nombreTecnico = tecnico ? `${tecnico.nombres} ${tecnico.apellidos}` : 'Técnico';
    const momento = new Date().toISOString();

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              tecnicoAsignadoId: tecnicoId,
              estado: 'En atención',
              fechaAsignacion: momento,
              bitacora: [
                ...(t.bitacora || []),
                {
                  id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  autorId: tecnicoId,
                  fecha: momento,
                  tipo: 'Comentario Público',
                  mensaje: `El técnico ${nombreTecnico} se autoasignó este ticket para su atención inmediata.`,
                },
              ],
            }
          : t
      )
    );
    setHistoriales((prev) => ({
      ...prev,
      [ticketId]: [
        ...(prev[ticketId] || []),
        { estado: 'Asignado', fecha: momento, autorId: tecnicoId, detalle: 'autoasignación' },
        { estado: 'En atención', fecha: momento, autorId: tecnicoId, detalle: '' },
      ],
    }));
  }, []);

  // ---------- Acciones de HU-5 y HU-6 ----------

  const cambiarEstadoTicket = useCallback((ticketId, autorId, nuevoEstado, { motivo = '', fechaRetorno = '' } = {}) => {
    const momento = new Date().toISOString();
    const retornoTexto = fechaRetorno && `retorno estimado ${fechaRetorno.split('-').reverse().join('/')}`;

    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== ticketId) return t;
        const espera =
          nuevoEstado === 'En espera'
            ? { motivoEspera: motivo, fechaRetornoEstimada: fechaRetorno || null, fechaEspera: momento }
            : { motivoEspera: null, fechaRetornoEstimada: null };
        const resolucion = nuevoEstado === 'Resuelto' ? { fechaResolucion: momento } : {};
        return { ...t, estado: nuevoEstado, ...espera, ...resolucion };
      })
    );
    registrarEvento(ticketId, {
      estado: nuevoEstado,
      fecha: momento,
      autorId,
      detalle: [motivo, retornoTexto].filter(Boolean).join(' · '),
    });
  }, [registrarEvento]);

  const cerrarTicket = useCallback((ticketId, autorId, solucion) => {
    const momento = new Date().toISOString();
    const solucionLimpia = solucion.trim();
    const ticketActual = tickets.find((t) => t.id === ticketId);

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              estado: 'Cerrado',
              solucion: solucionLimpia,
              fechaCierre: momento,
              motivoEspera: null,
              fechaRetornoEstimada: null,
              bitacora: [
                ...(t.bitacora || []),
                {
                  id: `BIT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  autorId,
                  fecha: momento,
                  tipo: 'Comentario Público',
                  mensaje: `Ticket cerrado. Solución aplicada: ${solucionLimpia}`,
                },
              ],
            }
          : t
      )
    );
    registrarEvento(ticketId, {
      estado: 'Cerrado',
      fecha: momento,
      autorId,
      detalle: 'encuesta enviada al usuario',
    });

    if (ticketActual) {
      setEncuestas((prev) => {
        if (prev.some((e) => e.ticketId === ticketId)) {
          return prev.map((e) =>
            e.ticketId === ticketId && e.estado === 'Pendiente'
              ? { ...e, fechaEnvio: momento, tecnicoId: ticketActual.tecnicoAsignadoId || autorId }
              : e
          );
        }
        return [
          ...prev,
          {
            id: generarSiguienteIdEncuesta(prev),
            ticketId,
            usuarioId: ticketActual.usuarioId,
            tecnicoId: ticketActual.tecnicoAsignadoId || autorId,
            estado: 'Pendiente',
            fechaEnvio: momento,
            fechaRespuesta: null,
            puntajeGeneral: null,
            puntajeRapidez: null,
            puntajeTrato: null,
            puntajeSolucion: null,
            comentario: '',
          },
        ];
      });
    }
  }, [tickets, registrarEvento]);

  const actualizarEncuesta = useCallback((encuestaId, cambios) => {
    setEncuestas((prev) => prev.map((e) => (e.id === encuestaId ? { ...e, ...cambios } : e)));
  }, []);

  return (
    <TicketsContext.Provider
      value={{
        tickets,
        historiales,
        encuestas,
        ahora,
        registrarTicket,
        agregarComentario,
        cancelarTicket,
        reabrirTicket,
        asignarTickets,
        cambiarPrioridadTickets,
        devolverTicketsACola,
        autoasignarTicket,
        agregarEntradaBitacora,
        cambiarEstadoTicket,
        cerrarTicket,
        actualizarEncuesta,
      }}
    >
      {children}
    </TicketsContext.Provider>
  );
};

export const useTickets = () => {
  const ctx = useContext(TicketsContext);
  if (!ctx) throw new Error('useTickets debe usarse dentro de ProveedorTickets');
  return ctx;
};
