import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketsContext';
import {
  calcularEstadoPlazo,
  construirHistorialInicial,
  diaLima,
  formatearDuracion,
  minutosDesde,
} from '../../context/servicioTicketsCompartido';
import * as servicioCola from './servicioCola';
import TablaBandejaTecnico from './TablaBandejaTecnico';
import TablaAutoasignacion from './TablaAutoasignacion';

const PRIORIDADES_PESO = { Crítica: 1, Alta: 2, Media: 3, Baja: 4 };

const MiBandeja = () => {
  const { usuario } = useAuth();
  const { tickets, historiales, ahora, autoasignarTicket } = useTickets();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const estadoParam = searchParams.get('estado') || '';
  const buscarParam = searchParams.get('buscar') || '';

  const tecnicoActualId = usuario?.id || 'USR-002';
  const nombreTecnico = usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : 'Técnico asignado';

  const [filtroRapido, setFiltroRapido] = useState(estadoParam ? '' : 'todos');
  const [filtroEstado, setFiltroEstado] = useState(estadoParam);
  const [prevEstadoParam, setPrevEstadoParam] = useState(estadoParam);
  const [orden, setOrden] = useState('prioridad_plazo');
  const [notificacion, setNotificacion] = useState(null);

  if (prevEstadoParam !== estadoParam) {
    setPrevEstadoParam(estadoParam);
    setFiltroEstado(estadoParam);
    setFiltroRapido(estadoParam ? '' : 'todos');
  }

  const categorias = useMemo(() => servicioCola.obtenerCategorias(), []);
  const ambientes = useMemo(() => servicioCola.obtenerAmbientes(), []);
  const usuarios = useMemo(() => servicioCola.obtenerUsuarios(), []);

  const especialidadesNombres = useMemo(() => {
    const tecObj = usuarios.find((u) => u.id === tecnicoActualId);
    const espIds = tecObj?.especialidades || [];
    return (
      espIds
        .map((id) => categorias.find((c) => c.id === id)?.nombre)
        .filter(Boolean)
        .join(' y ') || 'Sin especialidades'
    );
  }, [usuarios, categorias, tecnicoActualId]);

  // Tickets asignados al técnico con cálculo unificado de plazo y antigüedad real
  const misTickets = useMemo(() => {
    return tickets
      .filter((t) => t.tecnicoAsignadoId === tecnicoActualId)
      .map((t) => {
        const usr = usuarios.find((u) => u.id === t.usuarioId);
        const cat = categorias.find((c) => c.id === t.categoriaId);
        const amb = ambientes.find((a) => a.id === t.ambienteId);
        const eventos = historiales[t.id] || construirHistorialInicial(t);
        const plazo = calcularEstadoPlazo(t, eventos, ahora);
        const antiguedadMinutos = minutosDesde(t.fechaRegistro, ahora);

        return {
          ...t,
          solicitanteNombre: usr ? `${usr.nombres} ${usr.apellidos}` : 'Usuario desconocido',
          categoriaNombre: cat ? cat.nombre : 'Sin categoría',
          ambienteCodigo: amb ? amb.codigo : (t.ambiente || 'Sin ambiente'),
          plazo,
          plazoTexto: plazo.texto,
          plazoTipo: plazo.tipo,
          antiguedadMinutos,
        };
      });
  }, [tickets, historiales, ahora, tecnicoActualId, usuarios, categorias, ambientes]);

  const contadores = useMemo(() => {
    return {
      abiertos: misTickets.filter((t) => t.estado === 'Abierto' || t.estado === 'Reabierto').length,
      enAtencion: misTickets.filter((t) => t.estado === 'En atención').length,
      enEspera: misTickets.filter((t) => t.estado === 'En espera').length,
      resueltos: misTickets.filter((t) => ['Resuelto', 'Cerrado'].includes(t.estado)).length,
      criticos: misTickets.filter((t) => t.prioridad === 'Crítica').length,
      fueraPlazo: misTickets.filter((t) => t.plazoTipo === 'vencido').length,
    };
  }, [misTickets]);

  // Tickets vencidos ordenados por mayor retraso para la alerta dinámica
  const ticketsVencidos = useMemo(() => {
    return misTickets
      .filter((t) => t.plazoTipo === 'vencido')
      .sort((a, b) => b.plazo.minutosRetraso - a.plazo.minutosRetraso);
  }, [misTickets]);

  const misTicketsFiltrados = useMemo(() => {
    const q = buscarParam.trim().toLowerCase();
    const hoy = diaLima(ahora);

    const filtrados = misTickets.filter((t) => {
      if (
        q &&
        !t.id.toLowerCase().includes(q) &&
        !t.asunto.toLowerCase().includes(q) &&
        !t.solicitanteNombre.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filtroEstado) {
        if (filtroEstado === 'Abierto') {
          if (t.estado !== 'Abierto' && t.estado !== 'Reabierto') return false;
        } else if (filtroEstado === 'Resuelto') {
          if (t.estado !== 'Resuelto' && t.estado !== 'Cerrado') return false;
        } else if (t.estado !== filtroEstado) {
          return false;
        }
      }
      if (filtroRapido === 'criticos' && t.prioridad !== 'Crítica') return false;
      if (filtroRapido === 'fueraPlazo' && t.plazoTipo !== 'vencido') return false;
      if (filtroRapido === 'hoy' && diaLima(t.fechaRegistro) !== hoy) return false;
      return true;
    });

    const ordenados = [...filtrados];
    if (orden === 'antiguedad') {
      ordenados.sort((a, b) => b.antiguedadMinutos - a.antiguedadMinutos);
    } else if (orden === 'codigo') {
      ordenados.sort((a, b) => b.id.localeCompare(a.id));
    } else {
      ordenados.sort((a, b) => {
        const aTerm = ['Resuelto', 'Cerrado', 'Cancelado'].includes(a.estado) ? 1 : 0;
        const bTerm = ['Resuelto', 'Cerrado', 'Cancelado'].includes(b.estado) ? 1 : 0;
        if (aTerm !== bTerm) return aTerm - bTerm;
        const pesoDiff = (PRIORIDADES_PESO[a.prioridad] || 4) - (PRIORIDADES_PESO[b.prioridad] || 4);
        if (pesoDiff !== 0) return pesoDiff;
        return a.plazo.minutosRestantes - b.plazo.minutosRestantes;
      });
    }
    return ordenados;
  }, [misTickets, buscarParam, filtroEstado, filtroRapido, orden, ahora]);

  const ticketsAutoasignables = useMemo(() => {
    return servicioCola.obtenerTicketsDisponiblesParaTecnico(tickets, tecnicoActualId).map((t) => {
      const cat = categorias.find((c) => c.id === t.categoriaId);
      const amb = ambientes.find((a) => a.id === t.ambienteId);
      const usr = usuarios.find((u) => u.id === t.usuarioId);

      return {
        ...t,
        categoriaNombre: cat ? cat.nombre : 'General',
        ambienteCodigo: amb ? amb.codigo : (t.ambiente || 'Sin ambiente'),
        solicitanteNombre: usr ? `${usr.nombres} ${usr.apellidos}` : 'Usuario Ulima',
      };
    });
  }, [tickets, tecnicoActualId, categorias, ambientes, usuarios]);

  const ejecutarAutoasignacion = (ticket) => {
    autoasignarTicket(ticket.id, tecnicoActualId);
    setNotificacion({
      tipo: 'exito',
      mensaje: `Ticket ${ticket.id} autoasignado correctamente a tu bandeja de atención.`,
    });
  };

  const masAtrasado = ticketsVencidos[0];

  return (
    <div className="cola-contenedor">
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

      <div className="cola-cabecera">
        <div className="cola-titulo-seccion">
          <h1>Mi bandeja</h1>
          <p className="cola-subtitulo">
            {nombreTecnico} · {especialidadesNombres} · {misTickets.length} tickets asignados
          </p>
        </div>

        <div className="cola-resumen-badges">
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'Abierto' ? 'activo' : ''}`}
            onClick={() => {
              setFiltroEstado(filtroEstado === 'Abierto' ? '' : 'Abierto');
              setFiltroRapido('');
            }}
          >
            <span>Abiertos</span>
            <span className="cola-badge-numero">{contadores.abiertos}</span>
          </button>
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'En atención' ? 'activo' : ''}`}
            onClick={() => {
              setFiltroEstado(filtroEstado === 'En atención' ? '' : 'En atención');
              setFiltroRapido('');
            }}
          >
            <span>En atención</span>
            <span className="cola-badge-numero">{contadores.enAtencion}</span>
          </button>
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'En espera' ? 'activo' : ''}`}
            onClick={() => {
              setFiltroEstado(filtroEstado === 'En espera' ? '' : 'En espera');
              setFiltroRapido('');
            }}
          >
            <span>En espera</span>
            <span className="cola-badge-numero">{contadores.enEspera}</span>
          </button>
          <button
            type="button"
            className={`cola-badge-estado-btn ${filtroEstado === 'Resuelto' ? 'activo' : ''}`}
            onClick={() => {
              setFiltroEstado(filtroEstado === 'Resuelto' ? '' : 'Resuelto');
              setFiltroRapido('');
            }}
          >
            <span>Resueltos</span>
            <span className="cola-badge-numero">{contadores.resueltos}</span>
          </button>
        </div>
      </div>

      <div className="cola-filtros-barra" style={{ justifyContent: 'space-between' }}>
        <div className="bandeja-pildoras-filtro">
          <button
            type="button"
            className={`bandeja-pildora-btn ${filtroRapido === 'todos' && !filtroEstado ? 'activa' : ''}`}
            onClick={() => {
              setFiltroRapido('todos');
              setFiltroEstado('');
            }}
          >
            Todos ({misTickets.length})
          </button>
          <button
            type="button"
            className={`bandeja-pildora-btn ${filtroRapido === 'criticos' ? 'activa' : ''}`}
            onClick={() => {
              setFiltroRapido('criticos');
              setFiltroEstado('');
            }}
          >
            Solo críticos ({contadores.criticos})
          </button>
          <button
            type="button"
            className={`bandeja-pildora-btn ${filtroRapido === 'fueraPlazo' ? 'activa' : ''}`}
            onClick={() => {
              setFiltroRapido('fueraPlazo');
              setFiltroEstado('');
            }}
          >
            Fuera de plazo ({contadores.fueraPlazo})
          </button>
          <button
            type="button"
            className={`bandeja-pildora-btn ${filtroRapido === 'hoy' ? 'activa' : ''}`}
            onClick={() => {
              setFiltroRapido('hoy');
              setFiltroEstado('');
            }}
          >
            Hoy
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Orden:</span>
          <select
            className="cola-select-filtro"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
          >
            <option value="prioridad_plazo">Prioridad y plazo</option>
            <option value="antiguedad">Antigüedad</option>
            <option value="codigo">Código</option>
          </select>
        </div>
      </div>

      <TablaBandejaTecnico
        tickets={misTicketsFiltrados}
        onAbrirBitacora={(id) => navigate(`/tecnico/ticket/${id}`)}
      />

      {masAtrasado && (
        <div className="bandeja-alerta-retraso">
          <div>
            <strong>
              {ticketsVencidos.length}{' '}
              {ticketsVencidos.length === 1
                ? 'ticket fuera del tiempo esperado'
                : 'tickets fuera del tiempo esperado'}
              :{' '}
            </strong>
            <span>
              {masAtrasado.id} lleva {formatearDuracion(masAtrasado.plazo.minutosRetraso)} de retraso.
              Atiéndelo o cámbialo a En espera con motivo.
            </span>
          </div>
          <button
            type="button"
            className="btn-destructivo"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => navigate(`/tecnico/ticket/${masAtrasado.id}`)}
          >
            Atender ahora
          </button>
        </div>
      )}

      <TablaAutoasignacion
        ticketsDisponibles={ticketsAutoasignables}
        especialidadesNombres={especialidadesNombres}
        onAutoasignar={ejecutarAutoasignacion}
      />
    </div>
  );
};

export default MiBandeja;
