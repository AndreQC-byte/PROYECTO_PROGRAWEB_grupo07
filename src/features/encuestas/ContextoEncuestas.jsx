import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTickets } from '../../context/TicketsContext';
import { fechaActual, puedeEditar, puedeResponder } from './servicioEncuestas';

const ContextoEncuestas = createContext();

// Fachada de encuestas sobre el contexto único compartido (TicketsContext) para notificaciones y respuestas de HU-6.
export const ProveedorEncuestas = ({ children }) => {
  const { encuestas, ahora, guardarEncuesta } = useTickets();
  const [notificacion, setNotificacion] = useState(null);

  const notificar = useCallback((tipo, mensaje) => setNotificacion({ tipo, mensaje }), []);

  useEffect(() => {
    if (!notificacion) return undefined;
    const temporizador = setTimeout(() => setNotificacion(null), 5000);
    return () => clearTimeout(temporizador);
  }, [notificacion]);

  // Guarda la primera respuesta (POST /api/encuestas) o una edición (PUT /api/encuestas/:id) dentro del plazo.
  const guardarRespuesta = async (encuesta, respuesta) => {
    const momento = fechaActual();
    if (!encuesta || !(puedeResponder(encuesta, momento) || puedeEditar(encuesta, momento))) {
      return { ok: false, mensaje: 'El plazo de la encuesta ya venció.' };
    }
    try {
      await guardarEncuesta({
        id: encuesta.id,
        ticketId: encuesta.ticketId,
        calificacion: respuesta.puntajeGeneral,
        comentario: respuesta.comentario,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        mensaje: error.message || 'No se pudo guardar la encuesta. Intenta nuevamente.',
      };
    }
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
