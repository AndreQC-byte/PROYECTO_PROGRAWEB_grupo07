import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../../styles/registro.css";
import EtiquetaPrioridad from "../../components/common/EtiquetaPrioridad";
import EtiquetaEstado from "../../components/common/EtiquetaEstado";
import TicketCerradoEncuesta from "./TicketCerradoEncuesta";
import ModalCancelarTicket from "./ModalCancelarTicket";
import { useAuth } from "../../context/AuthContext";
import { useCatalogo } from "../../context/CatalogoContext";
import { useTickets } from "../../context/TicketsContext";
import {
    ESTADOS_TERMINADOS,
    comentariosPublicos,
    construirLineaTiempo,
    datosCierre,
    encuestaPendienteDe,
    fechaLimiteAtencion,
    formatearDia,
    formatearFechaHora,
    puedeCancelar,
} from "./servicioTickets";
import { iniciales, nombreCorto } from "../atencion_cierre_tickets/servicioAtencion";

function DetalleTicketUsuario() {
    const { codigo } = useParams();
    const navigate = useNavigate();
    const { usuario } = useAuth();
    const { categorias, subcategorias, ambientes } = useCatalogo();
    const {
        tickets,
        historiales,
        encuestas,
        usuariosPorId,
        cargando,
        ahora,
        agregarComentario,
        cancelarTicket,
        reabrirTicket,
    } = useTickets();

    const ticket = tickets.find(
        (t) =>
            (t.codigo === codigo || String(t.id) === String(codigo)) &&
            String(t.usuarioId) === String(usuario?.id)
    );

    const [comentario, setComentario] = useState("");
    const [mostrarCancelar, setMostrarCancelar] = useState(false);
    const [notificacion, setNotificacion] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const comentarioRef = useRef(null);

    if (cargando) {
        return (
            <div className="detalle-ticket">
                <div className="sin-ticket">
                    <p>Cargando detalle del ticket...</p>
                </div>
            </div>
        );
    }

    const cancelado = ticket?.estado === "Cancelado";
    const cerrado = ticket?.estado === "Cerrado" || cancelado;
    const terminado = ticket ? ESTADOS_TERMINADOS.includes(ticket.estado) : false;
    const tecnico = ticket ? ticket.tecnico || usuariosPorId[String(ticket.tecnicoAsignadoId)] : null;
    const categoria = ticket ? ticket.categoria || categorias.find((c) => String(c.id) === String(ticket.categoriaId)) : null;
    const subcategoria = ticket ? ticket.subcategoria || subcategorias.find((s) => String(s.id) === String(ticket.subcategoriaId)) : null;
    const ambiente = ticket ? ticket.ambiente || ambientes.find((a) => String(a.id) === String(ticket.ambienteId)) : null;
    const hitos = ticket ? construirLineaTiempo(ticket, encuestas, historiales, usuariosPorId) : [];
    const cierre = ticket && terminado ? datosCierre(ticket, encuestas, usuariosPorId) : null;
    const encuestaPendiente = ticket ? Boolean(encuestaPendienteDe(ticket, encuestas)) : false;
    const ticketCodigo = ticket ? ticket.codigo || ticket.id : codigo;

    const mensajes = ticket
        ? [
            { autorId: ticket.usuarioId, autor: ticket.creador, fecha: ticket.fechaRegistro, mensaje: ticket.descripcion, evidencia: ticket.evidencia },
            ...[...comentariosPublicos(ticket)].sort((a, b) => new Date(a.fecha) - new Date(b.fecha)),
        ]
        : [];

    function irAComentario() {
        comentarioRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        comentarioRef.current?.focus();
    }

    async function enviarComentario(e) {
        e.preventDefault();
        const texto = comentario.trim();
        if (!texto || enviando) return;

        setEnviando(true);
        try {
            await agregarComentario(ticket.id, usuario.id, texto);
            setComentario("");
            setNotificacion({ tipo: "exito", texto: "Comentario agregado a la bitácora del ticket." });
        } catch (error) {
            setNotificacion({ tipo: "error", texto: error.message || "No se pudo guardar el comentario." });
        } finally {
            setEnviando(false);
        }
    }

    async function confirmarCancelacion() {
        if (enviando) return;
        setEnviando(true);
        try {
            const ok = await cancelarTicket(ticket.id, usuario.id);
            setMostrarCancelar(false);
            if (ok) {
                setNotificacion({ tipo: "advertencia", texto: `El ticket ${ticketCodigo} fue cancelado.` });
            }
        } catch (error) {
            setMostrarCancelar(false);
            setNotificacion({ tipo: "error", texto: error.message || "No se pudo cancelar el ticket." });
        } finally {
            setEnviando(false);
        }
    }

    async function reabrir(motivo) {
        if (enviando) return;
        setEnviando(true);
        try {
            const resultado = await reabrirTicket(ticket.id, usuario.id, motivo);
            if (resultado.ok) {
                setNotificacion({
                    tipo: "exito",
                    texto: `El ticket ${ticketCodigo} pasó a estado Reabierto con el motivo registrado.`,
                });
            } else {
                setNotificacion({ tipo: "error", texto: resultado.mensaje });
            }
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div className="detalle-ticket">
            {!ticket ? (
                <div className="sin-ticket">
                    <h1>Ticket no encontrado</h1>
                    <p>No hay un ticket con el código {codigo} asociado a tu cuenta.</p>
                    <Link to="/mis-tickets" className="btn-secundario">
                        Volver a mis tickets
                    </Link>
                </div>
            ) : (
                <>
                    {notificacion && (
                        <div className={`notificacion-banner notificacion-${notificacion.tipo}`} role="status">
                            <span>{notificacion.texto}</span>
                            <button
                                type="button"
                                className="btn-cerrar-modal"
                                style={{ fontSize: "16px" }}
                                onClick={() => setNotificacion(null)}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    <p id="ticketselecc">
                        <Link to="/mis-tickets">Mis tickets</Link> - {ticketCodigo}
                    </p>

                    <div className="contenido">
                        <div className="codigoestado">
                            <h1 id="codigo">{ticketCodigo}</h1>
                            <EtiquetaPrioridad prioridad={ticket.prioridad} />
                            <EtiquetaEstado estado={ticket.estado} />
                        </div>
                        {!cerrado && (
                            <div style={{ display: "flex", gap: "8px" }}>
                                {puedeCancelar(ticket) && (
                                    <button
                                        type="button"
                                        className="btn-secundario"
                                        onClick={() => setMostrarCancelar(true)}
                                        disabled={enviando}
                                    >
                                        Cancelar ticket
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="btn-secundario botonagregar"
                                    onClick={irAComentario}
                                >
                                    Agregar información
                                </button>
                            </div>
                        )}
                    </div>

                    <h2 id="asunto">{ticket.asunto}</h2>

                    {terminado && cierre && (
                        <TicketCerradoEncuesta
                            codigo={ticketCodigo}
                            estado={ticket.estado}
                            fechaResolucion={formatearFechaHora(cierre.fechaResolucion)}
                            resueltoPor={cierre.resueltoPor}
                            solucion={cierre.solucion}
                            fechaLimite={formatearDia(cierre.fechaLimite)}
                            encuestaPendiente={encuestaPendiente}
                            vencido={cierre.vencido}
                            onResponderEncuesta={() => navigate(`/encuestas/${ticket.id}`)}
                            onReabrirConfirmado={reabrir}
                        />
                    )}

                    <div className="columnas">
                        <section className="dt-bitacora">
                            <h3>Bitácora de la atención</h3>

                            {mensajes.map((m, i) => {
                                const autor = m.autor || usuariosPorId[String(m.autorId)];
                                const rol = autor?.rol || "Usuario";
                                return (
                                    <div className="mensaje" key={m.id || i}>
                                        <div className="persona">
                                            <span className={rol === "Usuario" ? "avatar" : "avatar azul"}>
                                                {iniciales(autor)}
                                            </span>
                                            <strong>{nombreCorto(autor)}</strong>
                                            <small>
                                                {rol} - {formatearFechaHora(m.fecha)}
                                            </small>
                                        </div>
                                        <p>{m.mensaje}</p>
                                        {m.evidencia && (
                                            <img className="evidencia-detalle" src={m.evidencia.url} alt={m.evidencia.nombre} />
                                        )}
                                    </div>
                                );
                            })}

                            {cerrado ? (
                                <p className="aviso-cerrado">
                                    {cancelado
                                        ? "Este ticket fue cancelado: ya no admite nuevos comentarios."
                                        : "Este ticket está cerrado: ya no admite nuevos comentarios."}
                                </p>
                            ) : (
                                <form onSubmit={enviarComentario}>
                                    <label htmlFor="comentario">Agregar información</label>
                                    <textarea
                                        id="comentario"
                                        ref={comentarioRef}
                                        placeholder="Escribe aquí si tienes un dato nuevo que ayude al técnico..."
                                        value={comentario}
                                        onChange={(e) => setComentario(e.target.value)}
                                        disabled={enviando}
                                        required
                                    />
                                    <div className="enviar">
                                        <button type="submit" className="btn-primario" disabled={enviando}>
                                            {enviando ? "Enviando..." : "Enviar comentario"}
                                        </button>
                                        <small>
                                            Las notas internas del equipo técnico no se muestran aquí.
                                        </small>
                                    </div>
                                </form>
                            )}
                        </section>

                        <div className="lateral">
                            <section className="reporte">
                                <h3>Datos del reporte</h3>
                                <div className="fila">
                                    <span>Categoría</span>
                                    <span>{categoria?.nombre}</span>
                                </div>
                                <div className="fila">
                                    <span>Subcategoría</span>
                                    <span>{subcategoria?.nombre}</span>
                                </div>
                                <div className="fila">
                                    <span>Ambiente</span>
                                    <span>{ambiente?.codigo}</span>
                                </div>
                                <div className="fila">
                                    <span>Registrado</span>
                                    <span>{formatearFechaHora(ticket.fechaRegistro)}</span>
                                </div>
                                <div className="fila">
                                    <span>Técnico asignado</span>
                                    <span>{tecnico ? nombreCorto(tecnico) : "Sin asignar"}</span>
                                </div>
                                <div className="fila">
                                    <span>Atención esperada</span>
                                    <span>
                                        Antes de {formatearFechaHora(fechaLimiteAtencion(ticket, historiales[ticket.id], ahora))}
                                    </span>
                                </div>
                            </section>

                            <section className="lineatemp">
                                <h3>Línea de tiempo</h3>
                                <ul className="tiempo">
                                    {hitos.map((h, i) => (
                                        <li key={`${h.titulo}-${i}`} className={`hito-${h.tipo}`}>
                                            <strong>{h.titulo}</strong>
                                            <small>
                                                {[h.fecha && formatearFechaHora(h.fecha), h.detalle]
                                                    .filter(Boolean)
                                                    .join(" - ")}
                                            </small>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        </div>
                    </div>
                </>
            )}

            {mostrarCancelar && ticket && (
                <ModalCancelarTicket
                    codigo={ticketCodigo}
                    onCerrar={() => setMostrarCancelar(false)}
                    onConfirmar={confirmarCancelacion}
                />
            )}
        </div>
    );
}

export default DetalleTicketUsuario;
