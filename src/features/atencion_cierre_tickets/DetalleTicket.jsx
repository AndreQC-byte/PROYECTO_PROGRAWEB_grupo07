import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Boton from '../../components/common/Boton';
import EtiquetaEstado from '../../components/common/EtiquetaEstado';
import EtiquetaPrioridad from '../../components/common/EtiquetaPrioridad';
import Bitacora from '../../components/ticket/Bitacora';
import { useCatalogo } from '../../context/CatalogoContext';
import { useAtencion } from './ContextoAtencion';
import ModalCambiarEstado from './ModalCambiarEstado';
import ModalCerrarTicket from './ModalCerrarTicket';
import {
  calcularDuraciones,
  calcularEstadoPlazo,
  construirHistorialInicial,
  formatearDuracion,
  formatearFecha,
  formatearFechaCorta,
  formatearHora,
  iniciales,
  minutosDeAtencion,
  nombreCompleto,
  nombreCorto,
  puedeCerrar,
  TRANSICIONES,
} from './servicioAtencion';

export default function DetalleTicket() {
  const { id } = useParams();
  const { categorias, subcategorias, ambientes } = useCatalogo();
  const {
    tickets,
    historiales,
    usuariosPorId,
    ahora,
    notificar,
    agregarEntradaBitacora,
    cambiarEstado,
    cerrarTicket,
  } = useAtencion();
  const [modal, setModal] = useState(null);
  const [tipoEntrada, setTipoEntrada] = useState('Nota Interna');
  const [texto, setTexto] = useState('');
  const [errorEntrada, setErrorEntrada] = useState('');
  const [guardando, setGuardando] = useState(false);

  const ticket = tickets.find((t) => String(t.id) === String(id) || t.codigo === id);

  if (!ticket) {
    return (
      <div className="atc-vacio">
        <h2>No encontramos el ticket {id}</h2>
        <p>Revisa el código o vuelve a tu bandeja para elegir otro ticket.</p>
        <Link to="/tecnico/bandeja" className="btn-secundario atc-enlace-boton">Volver a Mi bandeja</Link>
      </div>
    );
  }

  const codigoVisible = ticket.codigo || ticket.id;
  const eventos = historiales[ticket.id] || construirHistorialInicial(ticket);
  const solicitante = ticket.creador || usuariosPorId[String(ticket.usuarioId)];
  const ambiente = ticket.ambiente || ambientes.find((a) => String(a.id) === String(ticket.ambienteId));
  const categoria = ticket.categoria || categorias.find((c) => String(c.id) === String(ticket.categoriaId));
  const subcategoria = ticket.subcategoria || subcategorias.find((s) => String(s.id) === String(ticket.subcategoriaId));
  const cerrado = ticket.estado === 'Cerrado';
  const bloqueadoBitacora = cerrado || ticket.estado === 'Cancelado';
  const plazo = calcularEstadoPlazo(ticket, eventos, ahora);
  const duraciones = calcularDuraciones(eventos, ahora);
  const actual = duraciones[duraciones.length - 1];
  const esInterna = tipoEntrada === 'Nota Interna';

  const entradas = (ticket.bitacora || []).map((b) => {
    const autor = b.autor || usuariosPorId[String(b.autorId)];
    return {
      ...b,
      fecha: formatearFecha(b.fecha),
      autor: { nombre: nombreCorto(autor), rol: autor?.rol || 'Usuario', iniciales: iniciales(autor) },
    };
  });

  const guardarEntrada = async (e) => {
    e.preventDefault();
    if (guardando) return;
    if (!texto.trim()) {
      setErrorEntrada(esInterna ? 'Escribe el detalle de la nota interna' : 'Escribe el comentario público');
      return;
    }
    setGuardando(true);
    try {
      await agregarEntradaBitacora(ticket.id, tipoEntrada, texto.trim());
      notificar('exito', esInterna ? 'Nota interna guardada en la bitácora.' : 'Comentario público publicado en la bitácora.');
      setTexto('');
      setErrorEntrada('');
    } catch (error) {
      setErrorEntrada(error.message || 'No se pudo guardar la entrada.');
    } finally {
      setGuardando(false);
    }
  };

  const guardarEstado = async (nuevoEstado, datos) => {
    if (guardando) return;
    setGuardando(true);
    try {
      await cambiarEstado(ticket.id, nuevoEstado, datos);
      setModal(null);
      notificar('exito', `El ticket ${codigoVisible} pasó a «${nuevoEstado}».`);
    } catch (error) {
      notificar('error', error.message || 'No se pudo actualizar el estado.');
    } finally {
      setGuardando(false);
    }
  };

  const cerrar = async (solucion) => {
    if (guardando) return;
    setGuardando(true);
    try {
      await cerrarTicket(ticket.id, solucion);
      setModal(null);
      notificar('exito', `El ticket ${codigoVisible} fue cerrado. El usuario ya puede responder la encuesta.`);
    } catch (error) {
      notificar('error', error.message || 'No se pudo cerrar el ticket.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="atc-cabecera-ticket">
        <div>
          <div className="atc-fila-codigo">
            <h1 className="atc-codigo-ticket">{codigoVisible}</h1>
            <EtiquetaPrioridad prioridad={ticket.prioridad} />
            <EtiquetaEstado estado={ticket.estado} />
            {!cerrado && (
              <span className={plazo.tipo === 'vencido' ? 'atc-plazo atc-plazo-vencido' : 'atc-plazo'}>
                {plazo.texto}
              </span>
            )}
          </div>
          <h2 className="atc-asunto">{ticket.asunto} · {categoria?.nombre}</h2>
        </div>

        <div className="atc-acciones">
          <Boton onClick={() => setModal('estado')} disabled={guardando || (TRANSICIONES[ticket.estado] || []).length === 0}>
            Cambiar estado
          </Boton>
          <Boton tipo="secundario" onClick={() => setModal('cierre')} disabled={guardando || !puedeCerrar(ticket.estado)}>
            Cerrar ticket
          </Boton>
          <Link to={`/tecnico/ticket/${ticket.id}/historial`} className="atc-terciario">Historial</Link>
        </div>
      </div>

      <div className="atc-rejilla">
        <Bitacora entradas={entradas} conFiltro>
          {bloqueadoBitacora ? (
            <p className="atc-aviso-info">
              {cerrado
                ? 'Este ticket está cerrado: la bitácora ya no admite nuevas entradas.'
                : 'Este ticket fue cancelado: la bitácora ya no admite nuevas entradas.'}
            </p>
          ) : (
            <form className={`atc-nueva-entrada ${esInterna ? 'atc-nueva-entrada-interna' : ''}`} onSubmit={guardarEntrada} noValidate>
              <div className="atc-pestanas">
                <button type="button" className={`atc-pestana ${!esInterna ? 'atc-pestana-activa' : ''}`} onClick={() => setTipoEntrada('Comentario Público')}>
                  Comentario público
                </button>
                <button type="button" className={`atc-pestana ${esInterna ? 'atc-pestana-activa atc-pestana-interna' : ''}`} onClick={() => setTipoEntrada('Nota Interna')}>
                  Nota interna
                </button>
                <span className="atc-pista">
                  {esInterna
                    ? 'Estás escribiendo una nota interna: solo la ve el equipo técnico y el supervisor.'
                    : 'Estás escribiendo un comentario público: el usuario lo verá en su bitácora.'}
                </span>
              </div>
              <textarea
                rows="3"
                value={texto}
                aria-label="Detalle de la entrada"
                aria-invalid={Boolean(errorEntrada)}
                onChange={(e) => { setTexto(e.target.value); setErrorEntrada(''); }}
                placeholder={esInterna ? 'Escribe aquí el detalle de la nota interna...' : 'Escribe aquí el comentario para el usuario...'}
                disabled={guardando}
              />
              {errorEntrada && <p className="atc-error">{errorEntrada}</p>}
              <div className="atc-acciones-entrada">
                <button type="submit" className={esInterna ? 'btn-primario atc-btn-acento' : 'btn-primario'} disabled={guardando}>
                  {guardando ? 'Guardando...' : esInterna ? 'Guardar nota interna' : 'Publicar comentario'}
                </button>
              </div>
            </form>
          )}
        </Bitacora>

        <div className="atc-columna">
          <section className="atc-tarjeta">
            <h3 className="atc-subtitulo">Datos del reporte</h3>
            <dl className="atc-datos">
              <dt>Solicitante</dt><dd>{nombreCorto(solicitante)}</dd>
              <dt>Teléfono</dt><dd>{solicitante?.telefono || 'No registrado'}</dd>
              <dt>Subcategoría</dt><dd>{subcategoria?.nombre || 'Sin subcategoría'}</dd>
              <dt>Registrado</dt><dd>{formatearFecha(ticket.fechaRegistro)}</dd>
            </dl>
            <blockquote className="atc-cita">«{ticket.descripcion}»</blockquote>
          </section>

          <section className="atc-tarjeta">
            <h3 className="atc-subtitulo">Ambiente</h3>
            {ambiente ? (
              <>
                <strong className="atc-codigo atc-ambiente-codigo">{ambiente.codigo}</strong>
                <p className="atc-auxiliar atc-muted">
                  {ambiente.tipo || ambiente.nombre} · Pabellón {ambiente.pabellon}{ambiente.piso ? ` · piso ${ambiente.piso}` : ''} · {ambiente.sede}
                </p>
                <p className="atc-auxiliar">
                  {tickets.filter((t) => String(t.ambienteId) === String(ambiente.id) && t.estado !== 'Cerrado').length} ticket(s) abierto(s) en este ambiente
                </p>
              </>
            ) : (
              <p className="atc-auxiliar atc-muted">Este ticket no tiene un ambiente asociado.</p>
            )}
          </section>

          <section className="atc-tarjeta">
            <h3 className="atc-subtitulo">Historial reciente</h3>
            <p className="atc-auxiliar atc-muted">
              {duraciones.map((d, i) => (
                <span key={i}>{i > 0 && ' → '}{d.estado} {formatearHora(d.fecha)}</span>
              ))}
              {actual?.minutos !== null && ` · ${formatearDuracion(actual.minutos)} transcurridos`}
            </p>
            {cerrado && (
              <p className="atc-auxiliar atc-muted">
                Cerrado el {formatearFechaCorta(eventos[eventos.length - 1].fecha)} por{' '}
                {nombreCompleto(eventos[eventos.length - 1].autor || usuariosPorId[String(eventos[eventos.length - 1].autorId)])}.
              </p>
            )}
          </section>
        </div>
      </div>

      {modal === 'estado' && (
        <ModalCambiarEstado ticket={{ ...ticket, id: codigoVisible }} onGuardar={guardarEstado} onCancelar={() => setModal(null)} />
      )}
      {modal === 'cierre' && (
        <ModalCerrarTicket
          ticket={{ ...ticket, id: codigoVisible }}
          solicitante={nombreCorto(solicitante)}
          minutosAtencion={minutosDeAtencion(ticket, eventos, ahora)}
          onCerrar={cerrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </>
  );
}
