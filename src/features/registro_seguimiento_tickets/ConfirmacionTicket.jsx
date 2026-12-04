import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import "../../styles/registro.css";
import EtiquetaPrioridad from "../../components/common/EtiquetaPrioridad";
import EtiquetaEstado from "../../components/common/EtiquetaEstado";
import { useCatalogo } from "../../context/CatalogoContext";
import { useTickets } from "../../context/TicketsContext";
import { fechaLimiteAtencion } from "./servicioTickets";
import { formatearHora, formatearFechaCorta } from "../atencion_cierre_tickets/servicioAtencion";

function ConfirmacionTicket() {
  const { state } = useLocation();
  const { categorias, subcategorias, ambientes } = useCatalogo();
  const { tickets, historiales, ahora } = useTickets();
  const [copiado, setCopiado] = useState(false);

  const ticket = tickets.find(
    (t) => String(t.id) === String(state?.ticketId) || t.codigo === state?.ticketId
  );

  if (!ticket) return <Navigate to="/nuevo-ticket" replace />;

  const codigo = ticket.codigo || ticket.id;
  const limite = fechaLimiteAtencion(ticket, historiales[ticket.id], ahora);
  const categoria = ticket.categoria || categorias.find((c) => String(c.id) === String(ticket.categoriaId));
  const subcategoria = ticket.subcategoria || subcategorias.find((s) => String(s.id) === String(ticket.subcategoriaId));
  const ambiente = ticket.ambiente || ambientes.find((a) => String(a.id) === String(ticket.ambienteId));

  function copiarCodigo() {
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="confirmacion-ticket">
      <div className="confirmacion">
        <div className="check"></div>
        <h1>Tu ticket quedó registrado</h1>
        <p id="texto">
          Guarda el código: con él puedes buscar el ticket desde la cabecera en
          cualquier momento.
        </p>

        <div className="codigo">
          <span id="numero">{codigo}</span>
          <button type="button" id="copiar" onClick={copiarCodigo}>
            {copiado ? "Copiado" : "Copiar"}
          </button>
        </div>

        <div className="datos">
          <div className="asig">
            <small>Prioridad asignada</small>
            <EtiquetaPrioridad prioridad={ticket.prioridad} />
            <EtiquetaEstado estado={ticket.estado} />
          </div>
          <div className="horario">
            <small>Tiempo de atención esperado</small>
            <p>
              {ticket.tiempoEsperadoHoras} horas hábiles - antes de las {formatearHora(limite)} del{" "}
              {formatearFechaCorta(limite)}
            </p>
          </div>
          <div className="amb">
            <small>Ambiente</small>
            <p id="place">
              {ambiente?.codigo} - {categoria?.nombre}
            </p>
            <p>{subcategoria?.nombre}</p>
          </div>
        </div>

        <div className="detalle-registrado">
          <small>Asunto</small>
          <p>{ticket.asunto}</p>
          <small>Descripción</small>
          <p>{ticket.descripcion}</p>
        </div>

        <div className="botoncitos">
          <Link to={`/mis-tickets/${codigo}`} className="btn-primario">
            Ver el detalle del ticket
          </Link>
          <Link to="/mis-tickets" className="btn-secundario">
            Ir a mis tickets
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ConfirmacionTicket;
