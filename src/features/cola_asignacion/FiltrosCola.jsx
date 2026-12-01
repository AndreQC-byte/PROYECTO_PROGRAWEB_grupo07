import React from 'react';

const FiltrosCola = ({
  buscar,
  onCambiarBuscar,
  filtroPrioridad,
  onCambiarPrioridad,
  filtroEstado,
  onCambiarEstado,
  filtroCategoria,
  onCambiarCategoria,
  filtroAmbiente,
  onCambiarAmbiente,
  orden,
  onCambiarOrden,
  categorias,
  ambientes,
  onLimpiar,
}) => {
  const hayFiltros = Boolean(
    buscar || filtroPrioridad || filtroEstado || filtroCategoria || filtroAmbiente
  );

  return (
    <div className="cola-filtros-barra">
      <input
        type="text"
        className="cola-input-buscar"
        placeholder="Buscar código, asunto o solicitante"
        value={buscar}
        onChange={(e) => onCambiarBuscar(e.target.value)}
      />

      <select
        className="cola-select-filtro"
        value={filtroPrioridad}
        onChange={(e) => onCambiarPrioridad(e.target.value)}
      >
        <option value="">Prioridad: todas</option>
        <option value="Crítica">Crítica</option>
        <option value="Alta">Alta</option>
        <option value="Media">Media</option>
        <option value="Baja">Baja</option>
      </select>

      <select
        className="cola-select-filtro"
        value={filtroEstado}
        onChange={(e) => onCambiarEstado(e.target.value)}
      >
        <option value="">Estado: todos</option>
        <option value="Abierto">Abierto</option>
        <option value="Reabierto">Reabierto</option>
        <option value="En atención">En atención</option>
        <option value="En espera">En espera</option>
        <option value="Resuelto">Resuelto</option>
        <option value="Cerrado">Cerrado</option>
      </select>

      <select
        className="cola-select-filtro"
        value={filtroCategoria}
        onChange={(e) => onCambiarCategoria(e.target.value)}
      >
        <option value="">Categoría: todas</option>
        {categorias.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.nombre}
          </option>
        ))}
      </select>

      <select
        className="cola-select-filtro"
        value={filtroAmbiente}
        onChange={(e) => onCambiarAmbiente(e.target.value)}
      >
        <option value="">Ambiente: todos</option>
        {ambientes.map((amb) => (
          <option key={amb.id} value={amb.codigo}>
            {amb.codigo}
          </option>
        ))}
      </select>

      {hayFiltros && (
        <button
          type="button"
          className="catalogo-btn-limpiar"
          onClick={onLimpiar}
          style={{ fontSize: '13px' }}
        >
          Limpiar filtros
        </button>
      )}

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Orden:</span>
        <select
          className="cola-select-filtro"
          value={orden}
          onChange={(e) => onCambiarOrden(e.target.value)}
        >
          <option value="antiguedad">Antigüedad</option>
          <option value="prioridad">Prioridad</option>
          <option value="sinatencion">Tiempo sin atención</option>
        </select>
      </div>
    </div>
  );
};

export default FiltrosCola;
