import React from 'react';
import EtiquetaPrioridad from '../../components/common/EtiquetaPrioridad';
import EtiquetaEstado from '../../components/common/EtiquetaEstado';

const normalizarPrioridadClase = (prioridad) => {
  if (!prioridad) return '';
  return `prioridad-${prioridad === 'Crítica' ? 'Critica' : prioridad}`;
};

const TablaColaTickets = ({
  ticketsOrdenados,
  seleccionados,
  onToggleTodo,
  onToggleUno,
  onLimpiarFiltros,
}) => {
  if (ticketsOrdenados.length === 0) {
    return (
      <div className="catalogo-vacio-caja">
        <div className="catalogo-vacio-icono">✓</div>
        <div className="catalogo-vacio-titulo">No hay tickets con estos filtros</div>
        <p className="catalogo-vacio-desc">
          La cola está al día para los filtros seleccionados o no se encontraron coincidencias.
        </p>
        <button type="button" className="btn-primario" onClick={onLimpiarFiltros}>
          Quitar filtros
        </button>
      </div>
    );
  }

  return (
    <table className="cola-tabla">
      <thead>
        <tr>
          <th style={{ width: '40px', textAlign: 'center' }}>
            <input
              type="checkbox"
              checked={
                seleccionados.length === ticketsOrdenados.length &&
                ticketsOrdenados.length > 0
              }
              onChange={onToggleTodo}
              title="Seleccionar todos"
            />
          </th>
          <th style={{ width: '13%' }}>CÓDIGO</th>
          <th style={{ width: '22%' }}>ASUNTO</th>
          <th style={{ width: '18%' }}>CATEGORÍA</th>
          <th style={{ width: '8%' }}>AMBIENTE</th>
          <th style={{ width: '14%' }}>SOLICITANTE</th>
          <th style={{ width: '8%' }}>ANTIGÜEDAD</th>
          <th style={{ width: '8%' }}>PRIORIDAD</th>
          <th style={{ width: '9%' }}>ESTADO</th>
          <th style={{ width: '14%' }}>TÉCNICO</th>
        </tr>
      </thead>
      <tbody>
        {ticketsOrdenados.map((ticket) => {
          const estaSeleccionado = seleccionados.includes(ticket.id);
          const prioridadClase = normalizarPrioridadClase(ticket.prioridad);

          return (
            <tr
              key={ticket.id}
              className={`cola-fila-ticket ${prioridadClase} ${
                estaSeleccionado ? 'seleccionada' : ''
              }`}
            >
              <td style={{ textAlign: 'center' }}>
                <input
                  type="checkbox"
                  checked={estaSeleccionado}
                  onChange={() => onToggleUno(ticket.id)}
                />
              </td>
              <td>
                <span className="cola-codigo-mono">{ticket.codigoVisible || ticket.codigo || ticket.id}</span>
              </td>
              <td style={{ fontWeight: 500, color: 'var(--color-text)' }}>
                {ticket.asunto}
              </td>
              <td style={{ color: 'var(--color-text-muted)' }}>
                {ticket.categoriaNombre}
                {ticket.subcategoriaNombre && ` · ${ticket.subcategoriaNombre}`}
              </td>
              <td style={{ fontWeight: 600 }}>{ticket.ambienteCodigo}</td>
              <td className="cola-solicitante-celda">{ticket.solicitanteNombre}</td>
              <td style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>
                {ticket.antiguedadTexto}
              </td>
              <td>
                <EtiquetaPrioridad prioridad={ticket.prioridad} />
              </td>
              <td>
                <EtiquetaEstado estado={ticket.estado} />
              </td>
              <td className="cola-tecnico-celda">
                {ticket.tecnicoNombre === 'Sin asignar' ? (
                  <span className="cola-tecnico-sin-asignar">Sin asignar</span>
                ) : (
                  ticket.tecnicoNombre
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

export default TablaColaTickets;
