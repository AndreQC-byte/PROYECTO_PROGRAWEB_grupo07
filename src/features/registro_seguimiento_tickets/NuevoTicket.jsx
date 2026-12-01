import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../styles/registro.css";
import EtiquetaPrioridad from "../../components/common/EtiquetaPrioridad";
import { useAuth } from "../../context/AuthContext";
import { useTickets } from "../../context/TicketsContext";
import {
    obtenerCategoriasActivas,
    obtenerSubcategoriasDe,
    buscarAmbientePorCodigo,
    describirAmbiente,
    buscarDuplicado,
    minutosDesde,
} from "./servicioTickets";
import {
    obtenerAmbiente,
    obtenerCategoria,
    formatearDuracion,
} from "../atencion_cierre_tickets/servicioAtencion";

const recomendaciones = [
    "El código del ambiente tal como aparece en la puerta.",
    "Desde cuándo ocurre la falla y si es intermitente.",
    "Qué ya intentaste (cambiar cable, reiniciar equipo).",
    "Si hay clase o evento en las próximas horas.",
    "Un teléfono de contacto si hay que coordinar el acceso.",
];

function NuevoTicket() {
    const navigate = useNavigate();
    const { usuario } = useAuth();
    const { tickets, ahora, registrarTicket } = useTickets();

    const categorias = obtenerCategoriasActivas();

    const [categoriaId, setCategoriaId] = useState(categorias[0]?.id || "");
    const [subcategoriaId, setSubcategoriaId] = useState(
        obtenerSubcategoriasDe(categorias[0]?.id || "")[0]?.id || ""
    );
    const [ambiente, setAmbiente] = useState("");
    const [asunto, setAsunto] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [duplicado, setDuplicado] = useState(null);
    const [errorRegistro, setErrorRegistro] = useState("");
    const [evidencia, setEvidencia] = useState(null);
    const [errorEvidencia, setErrorEvidencia] = useState("");

    const subcategorias = obtenerSubcategoriasDe(categoriaId);
    const subcategoria = subcategorias.find((s) => s.id === subcategoriaId);
    const ambienteEncontrado = ambiente.trim() ? buscarAmbientePorCodigo(ambiente) : null;
    const ambienteInvalido = ambiente.trim() !== "" && !ambienteEncontrado;
    const catalogoDisponible = categorias.length > 0 && Boolean(subcategoria);

    function cambiarCategoria(e) {
        const nueva = e.target.value;
        setCategoriaId(nueva);
        setSubcategoriaId(obtenerSubcategoriasDe(nueva)[0]?.id || "");
        setDuplicado(null);
        setErrorRegistro("");
    }

    function cambiarAmbiente(e) {
        setAmbiente(e.target.value);
        setDuplicado(null);
    }

    function elegirEvidencia(e) {
        const archivo = e.target.files[0];
        e.target.value = "";
        if (!archivo) return;

        if (!["image/jpeg", "image/png"].includes(archivo.type)) {
            setErrorEvidencia("Solo se admiten imágenes JPG o PNG.");
            return;
        }
        if (archivo.size > 5 * 1024 * 1024) {
            setErrorEvidencia("La imagen supera los 5 MB.");
            return;
        }

        if (evidencia) URL.revokeObjectURL(evidencia.url);
        setErrorEvidencia("");
        setEvidencia({ nombre: archivo.name, tamano: archivo.size, url: URL.createObjectURL(archivo) });
    }

    function quitarEvidencia() {
        URL.revokeObjectURL(evidencia.url);
        setEvidencia(null);
        setErrorEvidencia("");
    }

    function registrar(e) {
        e.preventDefault();
        setErrorRegistro("");

        if (!catalogoDisponible) {
            setErrorRegistro("No hay una categoría y subcategoría activa disponible para registrar este ticket.");
            return;
        }

        if (!ambienteEncontrado) {
            setErrorRegistro("Ingresa un código de ambiente válido del campus.");
            return;
        }

        const repetido = buscarDuplicado(tickets, ambienteEncontrado.id, categoriaId);
        if (repetido) {
            setDuplicado(repetido);
            return;
        }

        try {
            const nuevo = registrarTicket({
                usuarioId: usuario.id,
                categoriaId,
                subcategoriaId,
                ambienteId: ambienteEncontrado.id,
                asunto: asunto.trim(),
                descripcion: descripcion.trim(),
                evidencia: evidencia ? { nombre: evidencia.nombre, url: evidencia.url } : null,
            });
            navigate("/nuevo-ticket/registrado", { state: { ticketId: nuevo.id } });
        } catch (error) {
            setErrorRegistro(error.message || "No pudimos registrar el ticket. Inténtalo otra vez.");
        }
    }

    return (
        <div className="nuevo-ticket">
            <h1>Registrar un ticket</h1>
            <p id="guia">
                Indica qué falla y dónde. La prioridad se sugiere según la categoría y
                el supervisor puede ajustarla.
            </p>

            {categorias.length === 0 && (
                <div className="notificacion-banner notificacion-advertencia" role="alert" style={{ marginTop: 16 }}>
                    <span>
                        No hay categorías activas disponibles en el catálogo. Contacta al supervisor antes de registrar un ticket.
                    </span>
                </div>
            )}

            {duplicado && (
                <div id="alerta">
                    <p>
                        Ya existe un ticket abierto para {obtenerAmbiente(duplicado.ambienteId)?.codigo} en{" "}
                        {obtenerCategoria(duplicado.categoriaId)?.nombre}: {duplicado.id}, registrado hace{" "}
                        {formatearDuracion(minutosDesde(duplicado.fechaRegistro, ahora))}. Revísalo antes de crear otro.
                    </p>
                    <Link to={`/mis-tickets/${duplicado.id}`}>Ver ese ticket</Link>
                </div>
            )}

            {errorRegistro && (
                <div className="notificacion-banner notificacion-error" role="alert" style={{ marginTop: 16 }}>
                    <span>{errorRegistro}</span>
                </div>
            )}

            <div id="llenardatos">
                <form className="card" onSubmit={registrar}>
                    <div id="primerafila">
                        <div id="catego">
                            <label htmlFor="categoria">Categoría</label>
                            <select
                                id="categoria"
                                value={categoriaId}
                                onChange={cambiarCategoria}
                                disabled={categorias.length === 0}
                            >
                                {categorias.length === 0 ? (
                                    <option value="">Sin categorías activas</option>
                                ) : (
                                    categorias.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.nombre}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                        <div id="subcatego">
                            <label htmlFor="subcategoria">Subcategoría</label>
                            <select
                                id="subcategoria"
                                value={subcategoriaId}
                                onChange={(e) => setSubcategoriaId(e.target.value)}
                                disabled={subcategorias.length === 0}
                            >
                                {subcategorias.length === 0 ? (
                                    <option value="">Sin subcategorías activas</option>
                                ) : (
                                    subcategorias.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.nombre}
                                        </option>
                                    ))
                                )}
                            </select>
                            <small>
                                {subcategorias.length === 0
                                    ? "Esta categoría no tiene subcategorías activas."
                                    : "Depende de la categoría elegida."}
                            </small>
                        </div>
                    </div>

                    <div className="segundafila">
                        <div className="ambi">
                            <label htmlFor="ambiente">Ambiente</label>
                            <div className="inputconbtn">
                                <input
                                    id="ambiente"
                                    type="text"
                                    placeholder="Ej. A-201"
                                    value={ambiente}
                                    onChange={cambiarAmbiente}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setAmbiente((prev) => prev.trim().toUpperCase())}
                                >
                                    Buscar
                                </button>
                            </div>
                            <small className={ambienteInvalido ? "error-campo" : undefined}>
                                {ambienteEncontrado
                                    ? describirAmbiente(ambienteEncontrado)
                                    : ambienteInvalido
                                        ? "No encontramos ese ambiente. Revisa el código."
                                        : "Escribe el código del ambiente."}
                            </small>
                        </div>
                        <div className="prio">
                            <label>Prioridad sugerida</label>
                            <div className="prioridad">
                                {subcategoria && (
                                    <EtiquetaPrioridad prioridad={subcategoria.prioridadDefecto} />
                                )}
                                <span>Sugerida por la subcategoría</span>
                            </div>
                        </div>
                    </div>

                    <div className="asunt">
                        <label htmlFor="asunto">Asunto</label>
                        <input
                            id="asunto"
                            type="text"
                            value={asunto}
                            onChange={(e) => setAsunto(e.target.value)}
                            required
                        />
                    </div>

                    <div className="desc">
                        <label htmlFor="descripcion">Descripción</label>
                        <textarea
                            id="descripcion"
                            maxLength={500}
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            required
                        />
                        <div className="letritas">
                            <small>Indica qué probaste y desde cuándo ocurre.</small>
                            <small>{descripcion.length} / 500</small>
                        </div>
                    </div>

                    <div className="evi">
                        <label>Evidencia (opcional)</label>
                        {evidencia ? (
                            <div className="evidencia-cargada">
                                <img src={evidencia.url} alt="Vista previa de la evidencia" />
                                <div>
                                    <strong>{evidencia.nombre}</strong>
                                    <small>{Math.round(evidencia.tamano / 1024)} KB</small>
                                </div>
                                <button type="button" onClick={quitarEvidencia}>Quitar</button>
                            </div>
                        ) : (
                            <div className="archivo">
                                Arrastra una foto o pulsa para elegir - JPG o PNG hasta 5 MB
                                <input id="evidencia" type="file" accept=".jpg,.jpeg,.png" onChange={elegirEvidencia} />
                            </div>
                        )}
                        {errorEvidencia && <small className="error-campo">{errorEvidencia}</small>}
                    </div>

                    <div className="botoncitos">
                        <button type="submit" className="btn-primario" disabled={!catalogoDisponible}>
                            Registrar ticket
                        </button>
                        <button
                            type="button"
                            className="btn-secundario"
                            onClick={() => navigate("/mis-tickets")}
                        >
                            Cancelar
                        </button>
                    </div>
                </form>

                <div className="columna2">
                    <div className="infor">
                        <h2>Qué conviene incluir</h2>
                        <ul>
                            {recomendaciones.map((r) => (
                                <li key={r}>{r}</li>
                            ))}
                        </ul>
                    </div>
                    {subcategoria && (
                        <div className="aviso">
                            <p>Tiempo esperado para esta categoría</p>
                            <p>
                                Prioridad {subcategoria.prioridadDefecto.toLowerCase()}: atención dentro de{" "}
                                {subcategoria.tiempoEsperadoHoras} horas hábiles desde el registro.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default NuevoTicket;
