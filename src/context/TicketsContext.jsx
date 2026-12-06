import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from './AuthContext';
import { useCatalogo } from './CatalogoContext';
import { normalizarUsuario } from '../features/auth/servicioAuth';
import {
  construirHistorialInicial,
  normalizarEncuestaApi,
  normalizarTicketApi,
} from './servicioTicketsCompartido';

const TicketsContext = createContext();

export const ProveedorTickets = ({ children }) => {
  const { usuario } = useAuth();
  const { tecnicos } = useCatalogo();

  const [tickets, setTickets] = useState([]);
  const [encuestasGuardadas, setEncuestasGuardadas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(null);
  const [ahora, setAhora] = useState(() => new Date().toISOString());

  useEffect(() => {
    const intervalo = setInterval(() => setAhora(new Date().toISOString()), 60 * 1000);
    return () => clearInterval(intervalo);
  }, []);

  const recargarTickets = useCallback(async () => {
    if (!usuario) {
      setTickets([]);
      return [];
    }
    try {
      const ruta = usuario.rol === 'Usuario' ? '/tickets/mis-tickets' : '/tickets';
      const res = await apiFetch(ruta);
      const lista = (res?.data || res || []).map(normalizarTicketApi);
      setTickets(lista);
      setErrorCarga(null);
      return lista;
    } catch (error) {
      setErrorCarga(error.message || 'No se pudieron obtener los tickets desde el servidor.');
      return [];
    }
  }, [usuario]);

  const recargarEncuestas = useCallback(async () => {
    if (!usuario) {
      setEncuestasGuardadas([]);
      return [];
    }
    try {
      if (usuario.rol === 'Usuario') {
        const res = await apiFetch('/encuestas/mis-encuestas');
        const lista = (res?.data || []).map(normalizarEncuestaApi);
        setEncuestasGuardadas(lista);
        return lista;
      }
      setEncuestasGuardadas([]);
      return [];
    } catch {
      setEncuestasGuardadas([]);
      return [];
    }
  }, [usuario]);

  const recargarTodo = useCallback(async () => {
    if (!usuario) {
      setTickets([]);
      setEncuestasGuardadas([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    await Promise.all([recargarTickets(), recargarEncuestas()]);
    setCargando(false);
  }, [usuario, recargarTickets, recargarEncuestas]);

  useEffect(() => {
    recargarTodo();
  }, [recargarTodo]);

  // Historiales indexados por ID de ticket
  const historiales = useMemo(
    () =>
      Object.fromEntries(
        tickets.map((t) => [t.id, construirHistorialInicial(t, encuestasGuardadas)])
      ),
    [tickets, encuestasGuardadas]
  );

  // Encuestas combinadas: las guardadas en BD + encuestas pendientes derivadas de tickets Cerrados sin encuesta
  const encuestas = useMemo(() => {
    const lista = [...encuestasGuardadas];
    if (usuario?.rol === 'Usuario') {
      tickets
        .filter((t) => String(t.usuarioId) === String(usuario.id) && t.estado === 'Cerrado')
        .forEach((t) => {
          const yaExiste = lista.some((e) => String(e.ticketId) === String(t.id));
          if (!yaExiste) {
            lista.push({
              id: null,
              ticketId: t.id,
              ticketCodigo: t.codigo,
              usuarioId: t.usuarioId,
              tecnicoId: t.tecnicoAsignadoId,
              categoriaId: t.categoriaId,
              calificacion: null,
              puntajeGeneral: null,
              puntajeRapidez: null,
              puntajeTrato: null,
              puntajeSolucion: null,
              comentario: '',
              estado: 'Pendiente',
              fechaEnvio: t.fechaCierre || t.fechaRegistro,
              fechaRespuesta: null,
              fechaLimiteEdicion: null,
            });
          }
        });
    }
    return lista;
  }, [encuestasGuardadas, tickets, usuario]);

  // Índice de usuarios conocidos a partir de la sesión, técnicos del catálogo y relaciones de tickets
  const usuariosPorId = useMemo(() => {
    const mapa = {};
    const registrar = (u) => {
      if (!u || !u.id) return;
      mapa[String(u.id)] = normalizarUsuario(u);
    };
    registrar(usuario);
    tecnicos.forEach(registrar);
    tickets.forEach((t) => {
      registrar(t.creador);
      registrar(t.usuario);
      registrar(t.tecnico);
      registrar(t.tecnicoAsignado);
      (t.bitacora || []).forEach((b) => registrar(b.autor));
    });
    return mapa;
  }, [usuario, tecnicos, tickets]);

  // ---------- Acciones asíncronas sobre el API REST ----------

  const registrarTicket = useCallback(async (datos) => {
    const payload = {
      asunto: String(datos.asunto || '').trim(),
      descripcion: String(datos.descripcion || '').trim(),
      categoriaId: Number(datos.categoriaId),
      subcategoriaId: Number(datos.subcategoriaId),
      ambienteId: Number(datos.ambienteId),
    };
    const res = await apiFetch('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const nuevo = normalizarTicketApi(res?.data || res);
    await recargarTickets();
    return nuevo;
  }, [recargarTickets]);

  const obtenerTicketPorId = useCallback(async (ticketId) => {
    const res = await apiFetch(`/tickets/${ticketId}`);
    return normalizarTicketApi(res?.data || res);
  }, []);

  const obtenerBitacoraTicket = useCallback(async (ticketId) => {
    const res = await apiFetch(`/tickets/${ticketId}/bitacora`);
    return res?.data || [];
  }, []);

  const agregarEntradaBitacora = useCallback(async (ticketId, _autorId, tipo, mensaje) => {
    await apiFetch(`/tickets/${ticketId}/bitacora`, {
      method: 'POST',
      body: JSON.stringify({ tipo, mensaje: mensaje.trim() }),
    });
    await recargarTickets();
  }, [recargarTickets]);

  const agregarComentario = useCallback(
    async (ticketId, autorId, mensaje) =>
      agregarEntradaBitacora(ticketId, autorId, 'Comentario Público', mensaje),
    [agregarEntradaBitacora]
  );

  const cancelarTicket = useCallback(async (ticketId) => {
    await apiFetch(`/tickets/${ticketId}/cancelar`, { method: 'PATCH' });
    await recargarTickets();
    return true;
  }, [recargarTickets]);

  const reabrirTicket = useCallback(async (ticketId, _autorId, motivo) => {
    const motivoLimpio = motivo.trim();
    if (!motivoLimpio) return { ok: false, mensaje: 'El motivo de reapertura es obligatorio.' };
    try {
      await apiFetch(`/tickets/${ticketId}/reabrir`, {
        method: 'PATCH',
        body: JSON.stringify({ motivo: motivoLimpio }),
      });
      await recargarTickets();
      return { ok: true };
    } catch (error) {
      return { ok: false, mensaje: error.message || 'No se pudo reabrir el ticket.' };
    }
  }, [recargarTickets]);

  const asignarTickets = useCallback(async (ticketIds, tecnicoId, nota = '', motivoReasignacion = '') => {
    const payload = {
      ticketIds,
      tecnicoId: Number(tecnicoId),
      ...(nota && String(nota).trim() ? { nota: String(nota).trim() } : {}),
      ...(motivoReasignacion && String(motivoReasignacion).trim()
        ? { motivoReasignacion: String(motivoReasignacion).trim() }
        : {}),
    };
    await apiFetch('/tickets/asignar', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    await recargarTickets();
  }, [recargarTickets]);

  const cambiarPrioridadTickets = useCallback(async (ticketIds, nuevaPrioridad, motivo) => {
    await apiFetch('/tickets/prioridad', {
      method: 'PATCH',
      body: JSON.stringify({ ticketIds, nuevaPrioridad, motivo: motivo.trim() }),
    });
    await recargarTickets();
  }, [recargarTickets]);

  const devolverTicketsACola = useCallback(async (ticketIds) => {
    await apiFetch('/tickets/devolver', {
      method: 'PATCH',
      body: JSON.stringify({ ticketIds }),
    });
    await recargarTickets();
  }, [recargarTickets]);

  const autoasignarTicket = useCallback(async (ticketId) => {
    await apiFetch(`/tickets/${ticketId}/autoasignar`, { method: 'PATCH' });
    await recargarTickets();
  }, [recargarTickets]);

  const cambiarEstadoTicket = useCallback(async (ticketId, _autorId, nuevoEstado, datos = {}) => {
    await apiFetch(`/tickets/${ticketId}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado: nuevoEstado, ...datos }),
    });
    await recargarTickets();
  }, [recargarTickets]);

  const cerrarTicket = useCallback(async (ticketId, _autorId, solucion) => {
    await apiFetch(`/tickets/${ticketId}/cerrar`, {
      method: 'PATCH',
      body: JSON.stringify({ solucion: solucion.trim() }),
    });
    await Promise.all([recargarTickets(), recargarEncuestas()]);
  }, [recargarTickets, recargarEncuestas]);

  const guardarEncuesta = useCallback(async ({ id, ticketId, calificacion, comentario }) => {
    if (id) {
      await apiFetch(`/encuestas/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ calificacion, comentario }),
      });
    } else {
      await apiFetch('/encuestas', {
        method: 'POST',
        body: JSON.stringify({ ticketId, calificacion, comentario }),
      });
    }
    await recargarEncuestas();
  }, [recargarEncuestas]);

  return (
    <TicketsContext.Provider
      value={{
        tickets,
        historiales,
        encuestas,
        usuariosPorId,
        cargando,
        errorCarga,
        ahora,
        recargarTodo,
        obtenerTicketPorId,
        obtenerBitacoraTicket,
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
        guardarEncuesta,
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
