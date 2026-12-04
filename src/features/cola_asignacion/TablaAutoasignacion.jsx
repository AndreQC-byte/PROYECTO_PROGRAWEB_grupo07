import React from 'react';
import EtiquetaPrioridad from '../../components/common/EtiquetaPrioridad';

const TablaAutoasignacion = ({ ticketsDisponibles, especialidadesNombres, onAutoasignar }) => {
  return (
    <div className="bandeja-seccion-autoasignar">
      <div className="bandeja-seccion-autoasignar-cabecera">
        <div>
          <h3 style={{ fontSize: '15px', margin: 0, color: 'var(--color-primary)' }}>
            Disponibles en mis categorías (Autoasignación)
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Tickets sin asignar correspondientes a tus especialidades ({especialidadesNombres}).
          </span>
        </div>
        <span className="badge-conteo">{ticketsDisponibles.length} disponibles</span>
      </div>

      {ticketsDisponibles.length === 0 ? (
        <div style={{ padding: '20px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
          No hay tickets pendientes de asignar en tus categorías actualmente.
        </div>
      ) : (
        <table className="cola-tabla">
          <thead>
            <tr>
              <th style={{ width: '14%' }}>CÓDIGO</th>
              <th style={{ width: '30%' }}>ASUNTO</th>
              <th style={{ width: '18%' }}>CATEGORÍA</th>
              <th style={{ width: '10%' }}>AMBIENTE</th>
              <th style={{ width: '10%' }}>PRIORIDAD</th>
              <th style={{ width: '18%', textAlign: 'right' }}>ACCIÓN</th>
            </tr>
          </thead>
          <tbody>
            {ticketsDisponibles.map((ticket) => (
              <tr key={ticket.id} className="cola-fila-ticket">
                <td>
                  <span className="cola-codigo-mono">{ticket.codigoVisible || ticket.codigo || ticket.id}</span>
                </td>
                <td style={{ fontWeight: 500 }}>{ticket.asunto}</td>
                <td>{ticket.categoriaNombre}</td>
                <td style={{ fontWeight: 600 }}>{ticket.ambienteCodigo}</td>
                <td>
                  <EtiquetaPrioridad prioridad={ticket.prioridad} />
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-primario"
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                    onClick={() => onAutoasignar(ticket)}
                  >
                    Autoasignarme
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default TablaAutoasignacion;
