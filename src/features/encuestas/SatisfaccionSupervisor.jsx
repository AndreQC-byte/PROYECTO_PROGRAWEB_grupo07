import { useEffect, useState } from 'react';
import Boton from '../../components/common/Boton';
import { useCatalogo } from '../../context/CatalogoContext';
import { useTickets } from '../../context/TicketsContext';
import { useEncuestas } from './ContextoEncuestas';
import EstadoVacio from './EstadoVacio';
import {
  ASPECTOS,
  comentariosRecibidos,
  diaEnLima,
  filtrarPorPeriodo,
  FILTROS_PUNTAJE,
  formatearDia,
  formatearFecha,
  formatearPromedio,
  generarCsvSatisfaccion,
  hallazgosDelPeriodo,
  listarComentariosApi,
  obtenerMetricasSatisfaccionApi,
  periodoCompleto,
  PERIODOS_RAPIDOS,
  periodoUltimosDias,
  plural,
  promediosPorTecnico,
  resumenSatisfaccion,
  tonoPuntaje,
  validarPeriodo,
} from './servicioEncuestas';

const descargarArchivo = (nombre, contenido) => {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

// Vista 6.3: promedios de satisfacción por técnico y comentarios recibidos en un periodo
export default function SatisfaccionSupervisor() {
  const { categorias, tecnicos } = useCatalogo();
  const { tickets, usuariosPorId } = useTickets();
  const { encuestas, ahora, notificar } = useEncuestas();
  const [periodo, setPeriodo] = useState(() => periodoUltimosDias(30, ahora));
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [borrador, setBorrador] = useState(periodo);
  const [erroresPeriodo, setErroresPeriodo] = useState({});
  const [filtroPuntaje, setFiltroPuntaje] = useState('todos');

  const [metricasApi, setMetricasApi] = useState(null);
  const [comentariosApi, setComentariosApi] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      setCargando(true);
      setErrorCarga('');
      try {
        const [datosMetricas, listaComentarios] = await Promise.all([
          obtenerMetricasSatisfaccionApi({ fechaInicio: periodo.desde, fechaFin: periodo.hasta }),
          listarComentariosApi({ fechaInicio: periodo.desde, fechaFin: periodo.hasta }),
        ]);
        if (!activo) return;
        setMetricasApi(datosMetricas);
        setComentariosApi(Array.isArray(listaComentarios) ? listaComentarios : []);
      } catch (err) {
        if (!activo) return;
        setErrorCarga(err.message || 'No se pudieron cargar las métricas de satisfacción.');
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargar();
    return () => {
      activo = false;
    };
  }, [periodo.desde, periodo.hasta]);

  const resolverNombreTecnico = (tecnicoId, fallback) => {
    const tec =
      tecnicos.find((t) => String(t.id) === String(tecnicoId)) ||
      usuariosPorId[String(tecnicoId)];
    if (tec?.nombre) return tec.nombre;
    if (fallback) return fallback;
    return tecnicoId ? `Técnico #${tecnicoId}` : 'Sin asignar';
  };

  const resolverCategoriaPrincipalTecnico = (tecnicoId) => {
    const tec = tecnicos.find((t) => String(t.id) === String(tecnicoId));
    const primeraCatId = tec?.especialidades?.[0];
    if (primeraCatId) {
      const cat = categorias.find((c) => String(c.id) === String(primeraCatId));
      if (cat?.nombre) return cat.nombre;
    }
    const ticketTec = tickets.find((t) => String(t.tecnicoAsignadoId) === String(tecnicoId));
    if (ticketTec?.categoria?.nombre) return ticketTec.categoria.nombre;
    const catTicket = categorias.find((c) => String(c.id) === String(ticketTec?.categoriaId));
    return catTicket?.nombre || 'General';
  };

  const contextoDatos = { tickets, categorias, usuariosPorId };

  // Respaldo local en caso no existan métricas del backend
  const enPeriodo = filtrarPorPeriodo(encuestas, periodo);
  const resumenLocal = resumenSatisfaccion(enPeriodo);
  const filasLocal = promediosPorTecnico(enPeriodo, contextoDatos);
  const hallazgosLocal = hallazgosDelPeriodo(enPeriodo, contextoDatos);

  // Tickets cerrados en el periodo para calcular tasa de respuesta real cuando el backend devuelve totalEncuestas
  const cerradosEnPeriodo = tickets.filter((t) => {
    if (t.estado !== 'Cerrado') return false;
    const dia = diaEnLima(t.fechaCierre || t.fechaRegistro);
    return dia >= periodo.desde && dia <= periodo.hasta;
  }).length;

  // Mapeo exacto de EncuestaRepository.obtenerMetricas(): { resumenGeneral, porTecnico, porCategoria }
  const resumenBackend = metricasApi?.resumenGeneral || metricasApi?.resumen || null;
  const totalBackend = resumenBackend ? Number(resumenBackend.totalEncuestas ?? resumenBackend.respondidas ?? 0) : null;
  const promedioBackend =
    resumenBackend && resumenBackend.promedioGeneral !== null && resumenBackend.promedioGeneral !== undefined
      ? Number(resumenBackend.promedioGeneral)
      : null;

  const resumen = resumenBackend
    ? {
        respondidas: Number.isNaN(totalBackend) ? 0 : totalBackend,
        tasaRespuesta:
          cerradosEnPeriodo > 0
            ? Math.min(100, Math.round((totalBackend / cerradosEnPeriodo) * 100))
            : totalBackend > 0
            ? 100
            : 0,
        promedioGeneral: promedioBackend !== null && !Number.isNaN(promedioBackend) ? promedioBackend : null,
      }
    : resumenLocal;

  const filas = Array.isArray(metricasApi?.porTecnico)
    ? metricasApi.porTecnico
        .map((item) => {
          const prom =
            item.promedio !== undefined && item.promedio !== null
              ? Number(item.promedio)
              : item.general !== undefined && item.general !== null
              ? Number(item.general)
              : null;
          const promValido = prom !== null && !Number.isNaN(prom) ? prom : null;
          return {
            tecnicoId: item.tecnicoId ?? item.id,
            tecnico: resolverNombreTecnico(
              item.tecnicoId ?? item.id,
              item.tecnico?.nombre || item.nombreTecnico
            ),
            categoriaPrincipal:
              item.categoriaPrincipal ||
              item.categoria?.nombre ||
              resolverCategoriaPrincipalTecnico(item.tecnicoId ?? item.id),
            general: promValido,
            aspectos: item.aspectos || {
              puntajeRapidez: promValido,
              puntajeTrato: promValido,
              puntajeSolucion: promValido,
            },
            encuestas: Number(item.totalEncuestas ?? item.encuestas ?? item.cantidad ?? 0),
          };
        })
        .sort((a, b) => a.tecnico.localeCompare(b.tecnico, 'es'))
    : filasLocal;

  // Hallazgo de categoría con menor promedio directo desde metricasApi.porCategoria
  const hallazgosDesdeApi =
    Array.isArray(metricasApi?.porCategoria) && metricasApi.porCategoria.length > 0
      ? (() => {
          const categoriasOrdenadas = metricasApi.porCategoria
            .map((c) => {
              const catObj = categorias.find((cat) => String(cat.id) === String(c.categoriaId));
              return {
                nombre: c['categoria.nombre'] || c.categoria?.nombre || catObj?.nombre || 'Sin categoría',
                promedio: Number(c.promedio),
              };
            })
            .filter((c) => !Number.isNaN(c.promedio))
            .sort((a, b) => a.promedio - b.promedio);
          return categoriasOrdenadas.length > 0
            ? { categoria: categoriasOrdenadas[0], aspecto: null }
            : null;
        })()
      : null;

  const hallazgos = metricasApi?.hallazgos || hallazgosDesdeApi || hallazgosLocal;

  // Normalizar comentarios del backend (EncuestaRepository.listarComentarios incluye categoria y tecnicoId)
  const comentariosNormalizados =
    comentariosApi.length > 0
      ? comentariosApi
          .filter((c) => (c.comentario || '').trim().length > 0)
          .map((c) => {
            const catObj = categorias.find((cat) => String(cat.id) === String(c.categoriaId));
            return {
              id: c.id,
              puntaje: Number(c.calificacion ?? c.puntaje ?? c.puntajeGeneral ?? 0),
              categoria: c.categoria?.nombre || c.categoriaNombre || catObj?.nombre || 'Sin categoría',
              tecnico: resolverNombreTecnico(c.tecnicoId, c.tecnico?.nombre || c.tecnicoNombre),
              fecha: c.updatedAt || c.createdAt || c.fecha || c.fechaRespuesta,
              comentario: (c.comentario || '').trim(),
            };
          })
      : comentariosRecibidos(enPeriodo, 'todos', contextoDatos);

  const filtroActual = FILTROS_PUNTAJE.find((f) => f.valor === filtroPuntaje) || FILTROS_PUNTAJE[0];
  const comentarios = comentariosNormalizados.filter(
    (c) => c.puntaje >= filtroActual.min && c.puntaje <= filtroActual.max
  );
  const totalComentarios = comentariosNormalizados.length;
  const hoy = diaEnLima(ahora);

  const abrirMenu = () => {
    setBorrador(periodo);
    setErroresPeriodo({});
    setMenuAbierto(!menuAbierto);
  };

  const aplicarPeriodo = (nuevo) => {
    setPeriodo(nuevo);
    setMenuAbierto(false);
  };

  const aplicarPersonalizado = (e) => {
    e.preventDefault();
    const errores = validarPeriodo(borrador);
    setErroresPeriodo(errores);
    if (Object.keys(errores).length === 0) aplicarPeriodo(borrador);
  };

  const cambiarBorrador = (campo, valor) => {
    setBorrador({ ...borrador, [campo]: valor });
    setErroresPeriodo({ ...erroresPeriodo, [campo]: '' });
  };

  const exportar = () => {
    if (filas.length === 0) {
      notificar('advertencia', 'No hay encuestas respondidas en este periodo para exportar.');
      return;
    }
    descargarArchivo(`satisfaccion_${periodo.desde}_${periodo.hasta}.csv`, generarCsvSatisfaccion(filas, periodo));
    notificar('exito', `Se exportó el reporte de satisfacción con ${plural(filas.length, 'técnico', 'técnicos')}.`);
  };

  const resumenTexto = [
    plural(resumen.respondidas, 'encuesta respondida', 'encuestas respondidas'),
    `tasa de respuesta ${resumen.tasaRespuesta} %`,
    resumen.promedioGeneral !== null && `promedio general ${formatearPromedio(resumen.promedioGeneral)} de 5`,
  ].filter(Boolean).join(' · ');

  return (
    <>
      <div className="enc-cabecera">
        <div>
          <h1 className="enc-titulo">Satisfacción por técnico y categoría</h1>
          <p className="enc-auxiliar enc-muted enc-meta">
            {cargando ? 'Cargando métricas desde el servidor...' : resumenTexto}
          </p>
        </div>

        <div className="enc-acciones-cabecera">
          <div className="enc-periodo">
            <button type="button" className="enc-selector" aria-expanded={menuAbierto} onClick={abrirMenu}>
              Periodo: {formatearDia(periodo.desde)} – {formatearDia(periodo.hasta)} ▾
            </button>
            {menuAbierto && (
              <div className="enc-menu-desplegable" role="dialog" aria-label="Elegir periodo">
                <div className="enc-menu-rapidos">
                  {PERIODOS_RAPIDOS.map(({ dias, etiqueta }) => (
                    <button key={dias} type="button" className="enc-menu-opcion" onClick={() => aplicarPeriodo(periodoUltimosDias(dias, ahora))}>
                      {etiqueta}
                    </button>
                  ))}
                  <button type="button" className="enc-menu-opcion" onClick={() => aplicarPeriodo(periodoCompleto(encuestas, ahora))}>
                    Todo el historial
                  </button>
                </div>

                <form className="enc-menu-personalizado" onSubmit={aplicarPersonalizado} noValidate>
                  <div className="enc-fila-2col">
                    <div className="enc-campo">
                      <label htmlFor="periodo-desde">Desde</label>
                      <input
                        id="periodo-desde"
                        type="date"
                        max={hoy}
                        value={borrador.desde}
                        aria-invalid={Boolean(erroresPeriodo.desde)}
                        onChange={(e) => cambiarBorrador('desde', e.target.value)}
                      />
                      {erroresPeriodo.desde && <p className="enc-error">{erroresPeriodo.desde}</p>}
                    </div>
                    <div className="enc-campo">
                      <label htmlFor="periodo-hasta">Hasta</label>
                      <input
                        id="periodo-hasta"
                        type="date"
                        max={hoy}
                        value={borrador.hasta}
                        aria-invalid={Boolean(erroresPeriodo.hasta)}
                        onChange={(e) => cambiarBorrador('hasta', e.target.value)}
                      />
                      {erroresPeriodo.hasta && <p className="enc-error">{erroresPeriodo.hasta}</p>}
                    </div>
                  </div>
                  <div className="enc-menu-acciones">
                    <Boton tipo="secundario" onClick={() => setMenuAbierto(false)}>Cancelar</Boton>
                    <Boton type="submit">Aplicar</Boton>
                  </div>
                </form>
              </div>
            )}
          </div>
          <Boton tipo="secundario" onClick={exportar}>Exportar</Boton>
        </div>
      </div>

      {errorCarga && (
        <div className="enc-aviso-pendiente" role="alert" style={{ marginBottom: '16px' }}>
          <span>{errorCarga}</span>
        </div>
      )}

      <div className="enc-rejilla">
        <section>
          {filas.length === 0 ? (
            <EstadoVacio
              titulo={cargando ? 'Cargando resultados...' : 'No hay encuestas respondidas en este periodo'}
              texto={cargando ? 'Consultando la información al servidor.' : 'Amplía el periodo para ver los promedios de satisfacción de los técnicos.'}
            >
              {!cargando && (
                <button type="button" className="btn-primario enc-enlace-boton" onClick={() => aplicarPeriodo(periodoUltimosDias(90, ahora))}>
                  Ver últimos 90 días
                </button>
              )}
            </EstadoVacio>
          ) : (
            <div className="enc-tabla-marco">
              <table className="enc-tabla">
                <thead>
                  <tr>
                    <th>Técnico</th>
                    <th>Categoría principal</th>
                    <th className="enc-numero">General</th>
                    {ASPECTOS.map(({ campo, corto }) => <th key={campo} className="enc-numero">{corto}</th>)}
                    <th className="enc-numero">Encuestas</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((fila) => (
                    <tr key={fila.tecnicoId}>
                      <td><strong>{fila.tecnico}</strong></td>
                      <td className="enc-muted">{fila.categoriaPrincipal}</td>
                      <td className="enc-numero"><strong className="enc-puntaje">{formatearPromedio(fila.general)}</strong></td>
                      {ASPECTOS.map(({ campo }) => (
                        <td key={campo} className="enc-numero">{formatearPromedio(fila.aspectos?.[campo])}</td>
                      ))}
                      <td className="enc-numero"><strong>{fila.encuestas}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hallazgos && (
                <p className="enc-hallazgo">
                  {hallazgos.categoria && `${hallazgos.categoria.nombre} es la categoría con menor promedio (${formatearPromedio(hallazgos.categoria.promedio)}). `}
                  {hallazgos.aspecto && `${hallazgos.aspecto.nombre} es el aspecto peor calificado del área (${formatearPromedio(hallazgos.aspecto.promedio)}).`}
                </p>
              )}
            </div>
          )}
        </section>

        <section className="enc-tarjeta">
          <div className="enc-tarjeta-cabecera">
            <h3 className="enc-subtitulo">Comentarios recibidos</h3>
            <select
              className="enc-select-compacto"
              aria-label="Filtrar comentarios por puntaje"
              value={filtroPuntaje}
              onChange={(e) => setFiltroPuntaje(e.target.value)}
            >
              {FILTROS_PUNTAJE.map(({ valor, etiqueta }) => <option key={valor} value={valor}>{etiqueta}</option>)}
            </select>
          </div>

          {comentarios.length === 0 ? (
            <div className="enc-vacio-compacto">
              <p>{totalComentarios === 0 ? 'Todavía no hay comentarios en este periodo.' : 'No hay comentarios con este puntaje.'}</p>
              {totalComentarios > 0 && (
                <button type="button" className="enc-terciario" onClick={() => setFiltroPuntaje('todos')}>Mostrar todos</button>
              )}
            </div>
          ) : (
            <ul className="enc-comentarios">
              {comentarios.map((c) => (
                <li key={c.id} className="enc-comentario">
                  <p className="enc-auxiliar enc-muted">
                    <strong className={`enc-tono-${tonoPuntaje(c.puntaje)}`}>{c.puntaje} / 5</strong>
                    {' · '}{c.categoria} · {c.tecnico} · {formatearFecha(c.fecha)}
                  </p>
                  <p className="enc-auxiliar">«{c.comentario}»</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
