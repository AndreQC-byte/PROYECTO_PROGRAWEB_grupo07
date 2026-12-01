import React from 'react';
import EtiquetaPrioridad from '../../components/common/EtiquetaPrioridad';
import EtiquetaEstado from '../../components/common/EtiquetaEstado';

const TablaCategorias = ({
  totalCategorias,
  totalSubcategorias,
  filasFiltradas,
  filasPaginadas,
  paginaActual,
  totalPaginas,
  onCambiarPagina,
  onLimpiarFiltros,
  onNuevaCategoria,
  onEditar,
  onDesactivar,
  onActivar,
}) => {
  if (filasFiltradas.length === 0) {
    return (
      <div className="catalogo-vacio-caja">
        <div className="catalogo-vacio-icono">📂</div>
        <div className="catalogo-vacio-titulo">
          {totalCategorias === 0
            ? 'Aún no hay categorías de servicio'
            : 'No hay categorías o subcategorías con estos filtros'}
        </div>
        <p className="catalogo-vacio-desc">
          {totalCategorias === 0
            ? 'Crea la primera categoría para que la comunidad pueda registrar tickets. Puedes empezar con Audiovisuales y Redes.'
            : 'Intenta modificar el término de búsqueda o limpiar los filtros seleccionados.'}
        </p>
        {totalCategorias === 0 ? (
          <button type="button" className="btn-primario" onClick={onNuevaCategoria}>
            Crear primera categoría
          </button>
        ) : (
          <button type="button" className="btn-secundario" onClick={onLimpiarFiltros}>
            Limpiar filtros
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <table className="catalogo-tabla">
        <thead>
          <tr>
            <th style={{ width: '40%' }}>CATEGORÍA · SUBCATEGORÍA</th>
            <th style={{ width: '12%' }}>PRIORIDAD</th>
            <th style={{ width: '15%' }}>TIEMPO ESPERADO</th>
            <th style={{ width: '12%' }}>TICKETS ABIERTOS</th>
            <th style={{ width: '10%' }}>ESTADO</th>
            <th style={{ width: '11%', textAlign: 'right' }}>ACCIONES</th>
          </tr>
        </thead>
        <tbody>
          {filasPaginadas.map((fila) => {
            const esPadre = fila.tipo === 'categoria';
            return (
              <tr
                key={fila.id}
                className={esPadre ? 'catalogo-fila-padre' : 'catalogo-fila-hijo'}
              >
                <td>
                  {esPadre ? (
                    <span style={{ fontWeight: 600, color: 'var(--color-primary-dark)' }}>
                      {fila.nombre}
                    </span>
                  ) : (
                    <div className="catalogo-hijo-sangria">
                      <span className="catalogo-hijo-icono">↳</span>
                      <span>{fila.nombre}</span>
                    </div>
                  )}
                </td>
                <td>
                  <EtiquetaPrioridad prioridad={fila.prioridad} />
                </td>
                <td style={{ color: 'var(--color-text-muted)' }}>
                  {fila.tiempoEsperado} h hábiles
                </td>
                <td style={{ fontWeight: 600 }}>{fila.ticketsAbiertos}</td>
                <td>
                  <EtiquetaEstado estado={fila.estado} />
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div className="catalogo-acciones-celda" style={{ justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="catalogo-btn-accion catalogo-btn-editar"
                      onClick={() => onEditar(fila.id)}
                    >
                      Editar
                    </button>
                    {fila.estado === 'Activa' ? (
                      <button
                        type="button"
                        className="catalogo-btn-accion catalogo-btn-desactivar"
                        onClick={() => onDesactivar(fila)}
                      >
                        Desactivar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="catalogo-btn-accion catalogo-btn-activar"
                        onClick={() => onActivar(fila)}
                      >
                        Activar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="catalogo-paginacion">
        <span>
          Mostrando {filasPaginadas.length} de {filasFiltradas.length} filas · {totalCategorias} categorías y {totalSubcategorias} subcategorías
        </span>
        <div className="catalogo-paginacion-botones">
          <button
            type="button"
            className="catalogo-btn-pagina"
            disabled={paginaActual === 1}
            onClick={() => onCambiarPagina(Math.max(paginaActual - 1, 1))}
          >
            Anterior
          </button>
          {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              className={`catalogo-btn-pagina ${paginaActual === num ? 'activa' : ''}`}
              onClick={() => onCambiarPagina(num)}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className="catalogo-btn-pagina"
            disabled={paginaActual === totalPaginas}
            onClick={() => onCambiarPagina(Math.min(paginaActual + 1, totalPaginas))}
          >
            Siguiente
          </button>
        </div>
      </div>
    </>
  );
};

export default TablaCategorias;
