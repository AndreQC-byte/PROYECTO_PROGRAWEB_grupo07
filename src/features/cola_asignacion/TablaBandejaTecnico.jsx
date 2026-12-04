import React from 'react';
import EtiquetaPrioridad from '../../components/common/EtiquetaPrioridad';
import EtiquetaEstado from '../../components/common/EtiquetaEstado';

const normalizarPrioridadClase = (prioridad) => {
  if (!prioridad) return '';
  return `prioridad-${prioridad === 'Crítica' ? 'Critica' : prioridad}`;
};

const TablaBandejaTecnico = ({ tickets, onAbrirBitacora }) => {
  if (tickets.length === 0) {
    return (
      <div className="catalogo-vacio-caja">
        <div className="catalogo-vacio-icono">📥</div>
        <div className="catalogo-vacio-titulo">Sin tickets asignados</div>
        <p className="catalogo-vacio-desc">
          Cuando el supervisor te asigne un ticket o te autoasignes uno disponible de tus categorías, aparecerá aquí.
        </p>
      </div>
    );
  }

  return (
    <table className="cola-tabla">
      <thead>
        <tr>
          <th style={{ width: '14%' }}>CÓDIGO</th>
          <th style={{ width: '24%' }}>ASUNTO</th>
          <th style={{ width: '16%' }}>CATEGORÍA</th>
          <th style={{ width: '8%' }}>AMBIENTE</th>
          <th style={{ width: '14%' }}>SOLICITANTE</th>
          <th style={{ width: '8%' }}>PRIORIDAD</th>
          <th style={{ width: '9%' }}>ESTADO</th>
          <th style={{ width: '15%' }}>PLAZO</th>
          <th style={{ width: '10%', textAlign: 'right' }}>ACCIÓN</th>
        </tr>
      </thead>
      <tbody>
        {tickets.map((ticket) => {
          const prioridadClase = normalizarPrioridadClase(ticket.prioridad);

          return (
            <tr key={ticket.id} className={`cola-fila-ticket ${prioridadClase}`}>
              <td>
                <span className="cola-codigo-mono">{ticket.codigoVisible || ticket.codigo || ticket.id}</span>
              </td>
              <td style={{ fontWeight: 500 }}>{ticket.asunto}</td>
              <td style={{ color: 'var(--color-text-muted)' }}>{ticket.categoriaNombre}</td>
              <td style={{ fontWeight: 600 }}>{ticket.ambienteCodigo}</td>
              <td className="cola-solicitante-celda">{ticket.solicitanteNombre}</td>
              <td>
                <EtiquetaPrioridad prioridad={ticket.prioridad} />
              </td>
              <td>
                <EtiquetaEstado estado={ticket.estado} />
              </td>
              <td>
                <span
                  className={`bandeja-plazo-texto ${
                    ticket.plazoTipo === 'vencido'
                      ? 'bandeja-plazo-vencido'
                      : ticket.plazoTipo === 'espera'
                      ? 'bandeja-plazo-por-vencer'
                      : 'bandeja-plazo-ok'
                  }`}
                >
                  {ticket.plazoTexto}
                </span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="btn-secundario"
                  style={{ padding: '4px 8px', fontSize: '12px' }}
                  onClick={() => onAbrirBitacora(ticket.id)}
                >
                  Abrir bitácora
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

export default TablaBandejaTecnico;
