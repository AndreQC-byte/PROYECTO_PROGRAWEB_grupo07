import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketsContext';

const ContextoAtencion = createContext();

export const ProveedorAtencion = ({ children }) => {
  const { usuario } = useAuth();
  const {
    tickets,
    historiales,
    usuariosPorId,
    ahora,
    agregarEntradaBitacora: agregarEntradaCompartida,
    cambiarEstadoTicket,
    cerrarTicket: cerrarTicketCompartido,
  } = useTickets();
  const [notificacion, setNotificacion] = useState(null);

  const notificar = useCallback((tipo, mensaje) => setNotificacion({ tipo, mensaje }), []);

  useEffect(() => {
    if (!notificacion) return undefined;
    const temporizador = setTimeout(() => setNotificacion(null), 5000);
    return () => clearTimeout(temporizador);
  }, [notificacion]);

  const agregarEntradaBitacora = (id, tipo, mensaje) =>
    agregarEntradaCompartida(id, usuario?.id, tipo, mensaje);

  const cambiarEstado = (id, nuevoEstado, datos = {}) =>
    cambiarEstadoTicket(id, usuario?.id, nuevoEstado, datos);

  const cerrarTicket = (id, solucion) =>
    cerrarTicketCompartido(id, usuario?.id, solucion);

  return (
    <ContextoAtencion.Provider
      value={{
        tickets,
        historiales,
        usuariosPorId,
        ahora,
        notificar,
        agregarEntradaBitacora,
        cambiarEstado,
        cerrarTicket,
      }}
    >
      {children}
      {notificacion && (
        <div className={`atc-notificacion atc-notificacion-${notificacion.tipo}`} role="status">
          {notificacion.mensaje}
        </div>
      )}
    </ContextoAtencion.Provider>
  );
};

export const useAtencion = () => {
  const contexto = useContext(ContextoAtencion);
  if (!contexto) throw new Error('useAtencion debe usarse dentro de ProveedorAtencion');
  return contexto;
};
