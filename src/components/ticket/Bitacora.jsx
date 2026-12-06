import React, { useState } from 'react';
import './Bitacora.css';

const FILTROS = ['Todas', 'Comentarios públicos', 'Notas internas', 'Eventos de estado'];
const TIPOS_EVENTO = ['Cambio de Estado', 'Solución', 'Reapertura'];

const ETIQUETA_TIPO = {
  'Nota Interna': { texto: 'NOTA INTERNA · NO VISIBLE PARA EL USUARIO', clase: 'bitacora-tipo-interna' },
  'Comentario Público': { texto: 'COMENTARIO PÚBLICO', clase: 'bitacora-tipo-publica' },
  'Cambio de Estado': { texto: 'CAMBIO DE ESTADO', clase: 'bitacora-tipo-evento' },
  'Solución': { texto: 'SOLUCIÓN Y CIERRE', clase: 'bitacora-tipo-solucion' },
  'Reapertura': { texto: 'REAPERTURA', clase: 'bitacora-tipo-reapertura' },
};

// Bitácora de un ticket: lista de entradas con comentarios públicos, notas internas y eventos de estado.
// Recibe las entradas ya preparadas: { id, autor: { nombre, rol, iniciales }, fecha, tipo, mensaje }.
const Bitacora = ({ entradas, conFiltro = false, children }) => {
  const [filtro, setFiltro] = useState('Todas');

  const visibles = entradas.filter((e) => {
    if (filtro === 'Comentarios públicos') return e.tipo === 'Comentario Público';
    if (filtro === 'Notas internas') return e.tipo === 'Nota Interna';
    if (filtro === 'Eventos de estado') return TIPOS_EVENTO.includes(e.tipo);
    return true;
  });

  return (
    <section className="bitacora">
      <div className="bitacora-cabecera">
        <h3>Bitácora · {entradas.length} {entradas.length === 1 ? 'entrada' : 'entradas'}</h3>
        {conFiltro && (
          <label className="bitacora-filtro">
            Mostrar:
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              {FILTROS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="bitacora-lista">
        {visibles.length === 0 && (
          <p className="bitacora-vacio">
            {entradas.length === 0 ? 'Todavía no hay entradas en la bitácora.' : 'No hay entradas con este filtro.'}
          </p>
        )}
        {visibles.map((e) => {
          const interna = e.tipo === 'Nota Interna';
          const esEvento = TIPOS_EVENTO.includes(e.tipo);
          const meta = ETIQUETA_TIPO[e.tipo] || ETIQUETA_TIPO['Comentario Público'];
          return (
            <article
              key={e.id}
              className={`bitacora-entrada ${interna ? 'bitacora-entrada-interna' : ''} ${esEvento ? 'bitacora-entrada-evento' : ''}`}
            >
              <span className={`bitacora-avatar bitacora-avatar-${e.autor.rol.toLowerCase().replace('é', 'e')}`}>{e.autor.iniciales}</span>
              <div className="bitacora-contenido">
                <div className="bitacora-encabezado">
                  <span>
                    <strong>{e.autor.nombre}</strong>
                    <span className="bitacora-meta"> {e.autor.rol} · {e.fecha}</span>
                  </span>
                  <span className={`bitacora-tipo ${meta.clase}`}>
                    {meta.texto}
                  </span>
                </div>
                <p>{e.mensaje}</p>
              </div>
            </article>
          );
        })}
      </div>

      {children}
    </section>
  );
};

export default Bitacora;
