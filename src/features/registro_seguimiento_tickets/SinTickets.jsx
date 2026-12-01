import { Link } from "react-router-dom";
import "../../styles/registro.css";

function SinTickets() {
    return (
        <div className="mis-tickets">
            <div className="principal">
                <div>
                    <h1>Mis tickets</h1>
                    <p id="resumen">0 tickets registrados</p>
                </div>
                <Link to="/nuevo-ticket" className="btn-primario">
                    Registrar un ticket
                </Link>
            </div>

            <div className="tabla vacio">
                <span className="iconovacio"></span>
                <h2>Todavía no has reportado nada</h2>
                <p>Cuando registres un ticket lo verás aquí con su estado y su prioridad.</p>
                <Link to="/nuevo-ticket" className="btn-primario">
                    Registrar un ticket
                </Link>
            </div>
        </div>
    );
}

export default SinTickets;
