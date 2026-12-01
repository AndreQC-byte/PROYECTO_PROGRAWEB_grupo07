import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as servicioCatalogo from './servicioCatalogo';
import { useTickets } from '../../context/TicketsContext';
import DialogoConfirmacion from '../../components/common/DialogoConfirmacion';
import FiltrosCategorias from './FiltrosCategorias';
import TablaCategorias from './TablaCategorias';

const FILAS_POR_PAGINA = 13;

const ListaCategorias = () => {
  const navigate = useNavigate();
  const { tickets } = useTickets();

  const [categorias, setCategorias] = useState(() => servicioCatalogo.obtenerCategorias());
  const [subcategorias, setSubcategorias] = useState(() => servicioCatalogo.obtenerSubcategorias());

  const [busqueda, setBusqueda] = useState('');
  const [soloActivas, setSoloActivas] = useState(true);
  const [filtroPrioridad, setFiltroPrioridad] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);

  const [notificacion, setNotificacion] = useState(null);
  const [modalConfirmacion, setModalConfirmacion] = useState(false);
  const [elementoADesactivar, setElementoADesactivar] = useState(null);

  const refrescarDatos = () => {
    setCategorias(servicioCatalogo.obtenerCategorias());
    setSubcategorias(servicioCatalogo.obtenerSubcategorias());
  };

  const categoriasActivasConteo = useMemo(
    () => categorias.filter((c) => c.estado === 'Activa').length,
    [categorias]
  );

  const subcategoriasActivasConteo = useMemo(
    () => subcategorias.filter((s) => s.estado === 'Activa').length,
    [subcategorias]
  );

  const filasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const resultado = [];

    categorias.forEach((cat) => {
      const ticketsCat = servicioCatalogo.obtenerTicketsAbiertosPorCategoria(cat.id, tickets);
      const subsDeCat = subcategorias.filter((s) => s.categoriaPadreId === cat.id);

      const subsCoincidentes = subsDeCat.filter((sub) => {
        const coincideQ =
          !q ||
          sub.nombre.toLowerCase().includes(q) ||
          cat.nombre.toLowerCase().includes(q);
        const coincideEstado = !soloActivas || sub.estado === 'Activa';
        const coincidePri = !filtroPrioridad || sub.prioridadDefecto === filtroPrioridad;
        return coincideQ && coincideEstado && coincidePri;
      });

      const catCoincideQ = !q || cat.nombre.toLowerCase().includes(q);
      const catCoincideEstado = !soloActivas || cat.estado === 'Activa';
      const catCoincidePri = !filtroPrioridad || cat.prioridadDefecto === filtroPrioridad;

      const debeMostrarPadre = (catCoincideQ && catCoincideEstado && catCoincidePri) || subsCoincidentes.length > 0;

      if (debeMostrarPadre) {
        resultado.push({
          tipo: 'categoria',
          id: cat.id,
          nombre: cat.nombre,
          prioridad: cat.prioridadDefecto || 'Alta',
          tiempoEsperado: cat.tiempoEsperadoHoras || 4,
          ticketsAbiertos: ticketsCat,
          estado: cat.estado,
          itemOriginal: cat,
        });

        subsCoincidentes.forEach((sub) => {
          const ticketsSub = servicioCatalogo.obtenerTicketsAbiertosPorSubcategoria(sub.id, tickets);
          resultado.push({
            tipo: 'subcategoria',
            id: sub.id,
            categoriaPadreId: cat.id,
            nombre: sub.nombre,
            prioridad: sub.prioridadDefecto || 'Media',
            tiempoEsperado: sub.tiempoEsperadoHoras || 8,
            ticketsAbiertos: ticketsSub,
            estado: sub.estado,
            itemOriginal: sub,
          });
        });
      }
    });

    return resultado;
  }, [categorias, subcategorias, tickets, busqueda, soloActivas, filtroPrioridad]);

  const totalPaginas = Math.ceil(filasFiltradas.length / FILAS_POR_PAGINA) || 1;
  const filasPaginadas = useMemo(() => {
    const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
    return filasFiltradas.slice(inicio, inicio + FILAS_POR_PAGINA);
  }, [filasFiltradas, paginaActual]);

  const filtrosActivosConteo = (soloActivas ? 1 : 0) + (filtroPrioridad ? 1 : 0) + (busqueda ? 1 : 0);

  const limpiarFiltros = () => {
    setBusqueda('');
    setSoloActivas(false);
    setFiltroPrioridad('');
    setPaginaActual(1);
  };

  const iniciarDesactivacion = (fila) => {
    const esCat = fila.tipo === 'categoria';
    const ticketsEnCurso = esCat
      ? servicioCatalogo.obtenerTicketsAbiertosPorCategoria(fila.id, tickets)
      : servicioCatalogo.obtenerTicketsAbiertosPorSubcategoria(fila.id, tickets);

    setElementoADesactivar({
      tipo: fila.tipo,
      item: fila.itemOriginal,
      ticketsEnCurso,
    });
    setModalConfirmacion(true);
  };

  const ejecutarDesactivacion = () => {
    if (!elementoADesactivar) return;
    const { tipo, item } = elementoADesactivar;

    if (tipo === 'categoria') {
      servicioCatalogo.cambiarEstadoCategoria(item.id, 'Inactiva');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Categoría "${item.nombre}" desactivada correctamente. Las categorías inactivas no admiten tickets nuevos.`,
      });
    } else {
      servicioCatalogo.cambiarEstadoSubcategoria(item.id, 'Inactiva');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Subcategoría "${item.nombre}" desactivada correctamente.`,
      });
    }

    setModalConfirmacion(false);
    setElementoADesactivar(null);
    refrescarDatos();
  };

  const activarElemento = (fila) => {
    if (fila.tipo === 'categoria') {
      servicioCatalogo.cambiarEstadoCategoria(fila.id, 'Activa');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Categoría "${fila.nombre}" activada correctamente. Ya admite tickets nuevos.`,
      });
    } else {
      servicioCatalogo.cambiarEstadoSubcategoria(fila.id, 'Activa');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Subcategoría "${fila.nombre}" activada correctamente.`,
      });
    }
    refrescarDatos();
  };

  const handleExportar = () => {
    servicioCatalogo.exportarCatalogoCSV();
    setNotificacion({
      tipo: 'info',
      mensaje: 'Catálogo de servicios exportado correctamente en formato CSV.',
    });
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
          <h1>Categorías de servicio</h1>
          <p className="catalogo-subtitulo">
            {categoriasActivasConteo} categorías activas · {subcategoriasActivasConteo} subcategorías · la prioridad por defecto se aplica a cada ticket nuevo.
          </p>
        </div>
        <div className="catalogo-acciones-cabecera">
          <button type="button" className="btn-secundario" onClick={handleExportar}>
            Exportar catálogo
          </button>
          <button
            type="button"
            className="btn-primario"
            onClick={() => navigate('/catalogo/categorias/nueva')}
          >
            Nueva categoría
          </button>
        </div>
      </div>

      <FiltrosCategorias
        busqueda={busqueda}
        onCambiarBusqueda={(valor) => {
          setBusqueda(valor);
          setPaginaActual(1);
        }}
        soloActivas={soloActivas}
        onToggleSoloActivas={() => {
          setSoloActivas((prev) => !prev);
          setPaginaActual(1);
        }}
        filtroPrioridad={filtroPrioridad}
        onCambiarPrioridad={(valor) => {
          setFiltroPrioridad(valor);
          setPaginaActual(1);
        }}
        filtrosActivosConteo={filtrosActivosConteo}
        onLimpiar={limpiarFiltros}
      />

      <TablaCategorias
        totalCategorias={categorias.length}
        totalSubcategorias={subcategorias.length}
        filasFiltradas={filasFiltradas}
        filasPaginadas={filasPaginadas}
        paginaActual={paginaActual}
        totalPaginas={totalPaginas}
        onCambiarPagina={setPaginaActual}
        onLimpiarFiltros={limpiarFiltros}
        onNuevaCategoria={() => navigate('/catalogo/categorias/nueva')}
        onEditar={(id) => navigate(`/catalogo/categorias/editar/${id}`)}
        onDesactivar={iniciarDesactivacion}
        onActivar={activarElemento}
      />

      {modalConfirmacion && elementoADesactivar && (
        <DialogoConfirmacion
          titulo={`¿Desactivar ${elementoADesactivar.tipo === 'categoria' ? 'categoría' : 'subcategoría'}?`}
          mensaje={
            elementoADesactivar.ticketsEnCurso > 0
              ? `La ${elementoADesactivar.tipo === 'categoria' ? 'categoría' : 'subcategoría'} "${elementoADesactivar.item.nombre}" tiene ${elementoADesactivar.ticketsEnCurso} tickets abiertos en curso. Las categorías inactivas no admiten tickets nuevos. ¿Deseas confirmar la desactivación?`
              : `¿Estás seguro de desactivar "${elementoADesactivar.item.nombre}"? Las categorías inactivas no admiten tickets nuevos.`
          }
          textoConfirmar="Desactivar"
          onConfirmar={ejecutarDesactivacion}
          onCancelar={() => {
            setModalConfirmacion(false);
            setElementoADesactivar(null);
          }}
        />
      )}
    </div>
  );
};

export default ListaCategorias;
