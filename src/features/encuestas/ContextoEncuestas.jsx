import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTickets } from '../../context/TicketsContext';
import { fechaActual, puedeEditar, puedeResponder } from './servicioEncuestas';

const ContextoEncuestas = createContext();

// Fachada de encuestas sobre el contexto único compartido (TicketsContext) para notificaciones y respuestas de HU-6.
export const ProveedorEncuestas = ({ children }) => {
  const { encuestas, ahora, actualizarEncuesta } = useTickets();
  const [notificacion, setNotificacion] = useState(null);

  const notificar = useCallback((tipo, mensaje) => setNotificacion({ tipo, mensaje }), []);

  useEffect(() => {
    if (!notificacion) return undefined;
    const temporizador = setTimeout(() => setNotificacion(null), 5000);
    return () => clearTimeout(temporizador);
  }, [notificacion]);

  // Guarda la primera respuesta o una edición dentro del plazo. Devuelve false si el plazo ya venció.
  const guardarRespuesta = (id, respuesta) => {
    const momento = fechaActual();
    const encuesta = encuestas.find((e) => e.id === id);
    if (!encuesta || !(puedeResponder(encuesta, momento) || puedeEditar(encuesta, momento))) {
      return false;
    }
    actualizarEncuesta(id, {
      ...respuesta,
      estado: 'Respondida',
      fechaRespuesta: encuesta.fechaRespuesta || momento,
    });
    return true;
  };

  return (
    <ContextoEncuestas.Provider value={{ encuestas, ahora, notificar, guardarRespuesta }}>
      {children}
      {notificacion && (
        <div className={`enc-notificacion enc-notificacion-${notificacion.tipo}`} role="status">
          {notificacion.mensaje}
        </div>
      )}
    </ContextoEncuestas.Provider>
  );
};

export const useEncuestas = () => {
  const contexto = useContext(ContextoEncuestas);
  if (!contexto) {
    throw new Error('useEncuestas debe usarse dentro de ProveedorEncuestas');
  }
  return contexto;
};
