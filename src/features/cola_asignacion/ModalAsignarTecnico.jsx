import React from 'react';

const ModalAsignarTecnico = ({
  seleccionados,
  tecnicosHabilitados,
  tecnicoSeleccionadoId,
  onSeleccionarTecnico,
  algunoTieneTecnico,
  motivoReasignacion,
  onCambiarMotivo,
  notaTecnico,
  onCambiarNota,
  error,
  onCerrar,
  onSubmit,
}) => {
  return (
    <div className="modal-overlay">
      <div className="modal-contenido modal">
        <div className="modal-cabecera">
          <h3>
            {seleccionados.length === 1
              ? `Asignar ${seleccionados[0]}`
              : `Asignar ${seleccionados.length} tickets seleccionados`}
          </h3>
          <button
            type="button"
            className="btn-cerrar-modal"
            onClick={onCerrar}
          >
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

            <label
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--color-text)',
                display: 'block',
                marginBottom: '8px',
              }}
            >
              TÉCNICO HABILITADO
            </label>

            <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '16px' }}>
              {tecnicosHabilitados.map((tec) => (
                <div
                  key={tec.id}
                  className={`cola-modal-tarjeta-tecnico ${
                    tecnicoSeleccionadoId === tec.id ? 'seleccionado' : ''
                  }`}
                  onClick={() => onSeleccionarTecnico(tec.id)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>
                      {tec.nombres} {tec.apellidos}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {tec.esHabilitado ? '✓ Especialista habilitado' : 'Disponible'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '12px' }}>
                    <span style={{ fontWeight: 600 }}>{tec.cargaTotal} tickets</span>
                    <span style={{ color: 'var(--color-text-muted)' }}> · {tec.criticos} críticos</span>
                  </div>
                </div>
              ))}
            </div>

            {algunoTieneTecnico && (
              <div className="catalogo-form-grupo">
                <label>MOTIVO DE REASIGNACIÓN (OBLIGATORIO)</label>
                <textarea
                  rows="2"
                  className="catalogo-form-textarea"
                  placeholder="Explica el motivo del cambio de técnico..."
                  value={motivoReasignacion}
                  onChange={(e) => onCambiarMotivo(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="catalogo-form-grupo">
              <label>NOTA PARA EL TÉCNICO</label>
              <textarea
                rows="2"
                className="catalogo-form-textarea"
                placeholder="Ej. Hay clase de 10:00 a 13:00; atender antes de esa hora."
                value={notaTecnico}
                onChange={(e) => onCambiarNota(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-acciones">
            <button type="button" className="btn-secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              Asignar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalAsignarTecnico;
