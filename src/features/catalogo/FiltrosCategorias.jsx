import React from 'react';

const FiltrosCategorias = ({
  busqueda,
  onCambiarBusqueda,
  soloActivas,
  onToggleSoloActivas,
  filtroPrioridad,
  onCambiarPrioridad,
  filtrosActivosConteo,
  onLimpiar,
}) => {
  return (
    <div className="catalogo-filtros-barra">
      <input
        type="text"
        className="catalogo-input-buscar"
        placeholder="Buscar categoría o subcategoría"
        value={busqueda}
        onChange={(e) => onCambiarBusqueda(e.target.value)}
      />

      <button
        type="button"
        className={`catalogo-chip-filtro ${soloActivas ? 'activo' : ''}`}
        onClick={onToggleSoloActivas}
        title={soloActivas ? 'Quitar filtro de solo activas' : 'Mostrar solo activas'}
      >
        <span>Solo activas</span>
        {soloActivas && <span>×</span>}
      </button>

      <select
        className="catalogo-select-filtro"
        value={filtroPrioridad}
        onChange={(e) => onCambiarPrioridad(e.target.value)}
      >
        <option value="">Prioridad: todas</option>
        <option value="Crítica">Prioridad: Crítica</option>
        <option value="Alta">Prioridad: Alta</option>
        <option value="Media">Prioridad: Media</option>
        <option value="Baja">Prioridad: Baja</option>
      </select>

      {filtrosActivosConteo > 0 && (
        <div className="catalogo-filtros-info">
          <span>Filtros activos: {filtrosActivosConteo}</span>
          <span>·</span>
          <button type="button" className="catalogo-btn-limpiar" onClick={onLimpiar}>
            Limpiar
          </button>
        </div>
      )}
    </div>
  );
};

export default FiltrosCategorias;
