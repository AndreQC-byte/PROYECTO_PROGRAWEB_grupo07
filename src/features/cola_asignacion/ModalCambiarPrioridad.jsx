import React from 'react';

const ModalCambiarPrioridad = ({
  nuevaPrioridad,
  onCambiarPrioridad,
  motivoPrioridad,
  onCambiarMotivo,
  error,
  onCerrar,
  onSubmit,
}) => {
  return (
    <div className="modal-overlay">
      <div className="modal-contenido modal">
        <div className="modal-cabecera">
          <h3>Cambiar prioridad</h3>
          <button type="button" className="btn-cerrar-modal" onClick={onCerrar}>
            ×
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-cuerpo">
            {error && (
              <div className="notificacion-banner notificacion-error" style={{ marginBottom: '12px' }}>
                <span>{error}</span>
              </div>
            )}

            <div className="cola-modal-prioridad-indicador">
              <span>Actual: <strong>Varios</strong></span>
              <span>➔</span>
              <div style={{ flex: 1 }}>
                <select
                  className="catalogo-form-select"
                  value={nuevaPrioridad}
                  onChange={(e) => onCambiarPrioridad(e.target.value)}
                >
                  <option value="Crítica">Crítica</option>
                  <option value="Alta">Alta</option>
                  <option value="Media">Media</option>
                  <option value="Baja">Baja</option>
                </select>
              </div>
            </div>

            <div className="catalogo-form-grupo">
              <label>MOTIVO (OBLIGATORIO)</label>
              <textarea
                rows="3"
                className="catalogo-form-textarea"
                placeholder="Ej. Afecta al auditorio con evento institucional programado..."
                value={motivoPrioridad}
                onChange={(e) => onCambiarMotivo(e.target.value)}
                required
              />
            </div>

            <div className="cola-modal-aviso-cambio">
              <span>
                El ticket subirá al inicio de la cola y su tiempo esperado se ajustará según la nueva prioridad.
              </span>
            </div>
          </div>

          <div className="modal-acciones">
            <button type="button" className="btn-secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              Guardar prioridad
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalCambiarPrioridad;
