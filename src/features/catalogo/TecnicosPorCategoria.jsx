import React, { useState, useMemo } from 'react';
import * as servicioCatalogo from './servicioCatalogo';
import { useCatalogo } from '../../context/CatalogoContext';
import { useTickets } from '../../context/TicketsContext';

const TecnicosPorCategoria = () => {
  const { tickets } = useTickets();
  const {
    categorias: todasCategorias,
    tecnicos: tecnicosServidor,
    guardarMatrizTecnicos,
    invitarTecnico,
  } = useCatalogo();

  const categorias = useMemo(
    () => todasCategorias.filter((c) => c.estado === 'Activa'),
    [todasCategorias]
  );

  // Ediciones locales sobre las especialidades antes de pulsar "Guardar matriz"
  const [borradorEspecialidades, setBorradorEspecialidades] = useState({});
  const [notificacion, setNotificacion] = useState(null);
  const [modalInvitar, setModalInvitar] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [invNombres, setInvNombres] = useState('');
  const [invApellidos, setInvApellidos] = useState('');
  const [invCorreo, setInvCorreo] = useState('');
  const [invPasswordTemporal, setInvPasswordTemporal] = useState('');
  const [invEspecialidades, setInvEspecialidades] = useState([]);
  const [errorInvitacion, setErrorInvitacion] = useState('');

  const tecnicos = useMemo(
    () =>
      tecnicosServidor.map((tec) => ({
        ...tec,
        especialidades: borradorEspecialidades[tec.id] ?? (tec.especialidades || []),
      })),
    [tecnicosServidor, borradorEspecialidades]
  );

  const calcularCarga = (tecnicoId) =>
    tickets.filter(
      (t) =>
        String(t.tecnicoAsignadoId) === String(tecnicoId) &&
        ['Abierto', 'Reabierto', 'En atención', 'En espera'].includes(t.estado)
    ).length;

  const toggleCategoria = (tecnicoId, categoriaId) => {
    const actual =
      borradorEspecialidades[tecnicoId] ??
      tecnicosServidor.find((t) => String(t.id) === String(tecnicoId))?.especialidades ??
      [];
    const existe = actual.some((id) => String(id) === String(categoriaId));
    const nuevas = existe
      ? actual.filter((id) => String(id) !== String(categoriaId))
      : [...actual, categoriaId];
    setBorradorEspecialidades((prev) => ({ ...prev, [tecnicoId]: nuevas }));
  };

  const guardarMatriz = async () => {
    setGuardando(true);
    try {
      await guardarMatrizTecnicos(tecnicos);
      setBorradorEspecialidades({});
      setNotificacion({
        tipo: 'exito',
        mensaje: 'Matriz de técnicos actualizada y guardada en el servidor.',
      });
    } catch (error) {
      setNotificacion({
        tipo: 'error',
        mensaje: error.message || 'No se pudo guardar la matriz de técnicos.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const alertaCobertura = useMemo(() => {
    for (const cat of categorias) {
      const tecsHabilitados = tecnicos.filter((tec) =>
        (tec.especialidades || []).some((id) => String(id) === String(cat.id))
      ).length;
      const ticketsAbiertos = servicioCatalogo.obtenerTicketsAbiertosPorCategoria(cat.id, tickets);

      if (tecsHabilitados <= 2 && ticketsAbiertos >= 3) {
        return `${cat.nombre} tiene solo ${tecsHabilitados} técnicos habilitados y ${ticketsAbiertos} tickets abiertos. Considera habilitar un tercero.`;
      }
    }
    return null;
  }, [categorias, tecnicos, tickets]);

  const procesarInvitacion = async (e) => {
    e.preventDefault();
    if (!invNombres.trim() || !invApellidos.trim() || !invCorreo.trim() || !invPasswordTemporal) {
      setErrorInvitacion('Por favor completa todos los campos obligatorios.');
      return;
    }

    if (invPasswordTemporal.length < 6) {
      setErrorInvitacion('La contraseña temporal debe tener al menos 6 caracteres.');
      return;
    }

    const correoNorm = invCorreo.trim().toLowerCase();
    if (!correoNorm.endsWith('@ulima.edu.pe') && !correoNorm.endsWith('@aloe.ulima.edu.pe')) {
      setErrorInvitacion('El correo debe pertenecer al dominio institucional (@ulima.edu.pe).');
      return;
    }

    setGuardando(true);
    try {
      await invitarTecnico({
        nombres: invNombres,
        apellidos: invApellidos,
        correo: invCorreo,
        passwordTemporal: invPasswordTemporal,
        especialidades: invEspecialidades,
      });

      setModalInvitar(false);
      setInvNombres('');
      setInvApellidos('');
      setInvCorreo('');
      setInvPasswordTemporal('');
      setInvEspecialidades([]);
      setErrorInvitacion('');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Técnico registrado e invitado correctamente (${correoNorm}).`,
      });
    } catch (error) {
      setErrorInvitacion(error.message || 'No se pudo registrar al técnico.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="catalogo-contenedor">
      {notificacion && (
        <div className={`notificacion-banner notificacion-${notificacion.tipo}`}>
          <span>{notificacion.mensaje}</span>
          <button
            type="button"
            className="btn-cerrar-modal"
            style={{ fontSize: '16px' }}
            onClick={() => setNotificacion(null)}
          >
            ×
          </button>
        </div>
      )}

      <div className="catalogo-cabecera">
        <div className="catalogo-titulo-seccion">
          <h1>Técnicos por categoría</h1>
          <p className="catalogo-subtitulo">
            Marca las categorías que cada técnico puede atender. La cola solo ofrece técnicos habilitados al asignar.
          </p>
        </div>
        <div className="catalogo-acciones-cabecera">
          <button
            type="button"
            className="btn-secundario"
            onClick={() => setModalInvitar(true)}
            disabled={guardando}
          >
            Invitar técnico
          </button>
          <button type="button" className="btn-primario" onClick={guardarMatriz} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar matriz'}
          </button>
        </div>
      </div>

      {tecnicos.length === 0 ? (
        <div className="catalogo-vacio-caja">
          <div className="catalogo-vacio-icono">👷</div>
          <div className="catalogo-vacio-titulo">No hay técnicos con especialidades registradas</div>
          <p className="catalogo-vacio-desc">
            Invita un técnico o asigna especialidades desde el catálogo para comenzar.
          </p>
          <button type="button" className="btn-primario" onClick={() => setModalInvitar(true)}>
            Invitar técnico
          </button>
        </div>
      ) : (
        <table className="catalogo-matriz-tabla">
          <thead>
            <tr>
              <th style={{ width: '22%' }}>TÉCNICO</th>
              <th style={{ width: '24%' }}>ESPECIALIDAD DECLARADA</th>
              <th style={{ width: '12%', textAlign: 'center' }}>CARGA ACTUAL</th>
              {categorias.map((cat) => (
                <th key={cat.id}>
                  {cat.nombre.toUpperCase()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tecnicos.map((tec) => {
              const carga = calcularCarga(tec.id);
              const especialidadesNombres = (tec.especialidades || [])
                .map((id) => categorias.find((c) => String(c.id) === String(id))?.nombre)
                .filter(Boolean)
                .join(', ');

              return (
                <tr key={tec.id} className="catalogo-fila-hijo">
                  <td style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                    {tec.nombre}
                  </td>
                  <td style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
                    {especialidadesNombres || 'Ninguna asignada'}
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>
                    <span className="badge-conteo">{carga} tickets</span>
                  </td>
                  {categorias.map((cat) => {
                    const habilitado = (tec.especialidades || []).some(
                      (id) => String(id) === String(cat.id)
                    );
                    return (
                      <td key={cat.id} className="catalogo-matriz-check-celda">
                        <input
                          type="checkbox"
                          checked={habilitado}
                          onChange={() => toggleCategoria(tec.id, cat.id)}
                          title={`${habilitado ? 'Deshabilitar' : 'Habilitar'} a ${tec.nombre} para ${cat.nombre}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div className="catalogo-matriz-nota-banner">
        <div>
          <strong>Nota de cobertura: </strong>
          <span>
            {alertaCobertura || 'La cobertura de técnicos es adecuada en todas las categorías activas.'}
          </span>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
          Carga actual = tickets asignados en estado abierto, en atención o en espera.
        </div>
      </div>

      {modalInvitar && (
        <div className="modal-overlay">
          <div className="modal-contenido modal">
            <div className="modal-cabecera">
              <h3>Invitar técnico</h3>
              <button
                type="button"
                className="btn-cerrar-modal"
                onClick={() => setModalInvitar(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={procesarInvitacion}>
              <div className="modal-cuerpo">
                {errorInvitacion && (
                  <div className="notificacion-banner notificacion-error" style={{ marginBottom: '12px' }}>
                    <span>{errorInvitacion}</span>
                  </div>
                )}

                <div className="catalogo-form-grupo">
                  <label>NOMBRES</label>
                  <input
                    type="text"
                    className="catalogo-form-input"
                    placeholder="Ej. Roberto Carlos"
                    value={invNombres}
                    onChange={(e) => setInvNombres(e.target.value)}
                    required
                  />
                </div>

                <div className="catalogo-form-grupo">
                  <label>APELLIDOS</label>
                  <input
                    type="text"
                    className="catalogo-form-input"
                    placeholder="Ej. Gómez Valdivia"
                    value={invApellidos}
                    onChange={(e) => setInvApellidos(e.target.value)}
                    required
                  />
                </div>

                <div className="catalogo-form-grupo">
                  <label>CORREO INSTITUCIONAL</label>
                  <input
                    type="email"
                    className="catalogo-form-input"
                    placeholder="usuario@ulima.edu.pe"
                    value={invCorreo}
                    onChange={(e) => setInvCorreo(e.target.value)}
                    required
                  />
                </div>

                <div className="catalogo-form-grupo">
                  <label>CONTRASEÑA TEMPORAL</label>
                  <input
                    type="password"
                    className="catalogo-form-input"
                    placeholder="Mínimo 6 caracteres"
                    value={invPasswordTemporal}
                    onChange={(e) => setInvPasswordTemporal(e.target.value)}
                    required
                  />
                </div>

                <div className="catalogo-form-grupo">
                  <label>ESPECIALIDADES INICIALES (CATEGORÍAS)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                    {categorias.map((cat) => (
                      <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                        <input
                          type="checkbox"
                          checked={invEspecialidades.includes(cat.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setInvEspecialidades([...invEspecialidades, cat.id]);
                            } else {
                              setInvEspecialidades(invEspecialidades.filter((id) => id !== cat.id));
                            }
                          }}
                        />
                        <span>{cat.nombre}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-acciones">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setModalInvitar(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primario" disabled={guardando}>
                  {guardando ? 'Registrando...' : 'Enviar invitación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TecnicosPorCategoria;
