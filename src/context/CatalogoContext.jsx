import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { invitarUsuarioApi } from '../features/auth/servicioAuth';
import {
  agruparTecnicosDesdeAsignaciones,
  actualizarCategoriaApi,
  actualizarSubcategoriaApi,
  asignarTecnicoCategoriaApi,
  crearAmbienteApi,
  crearCategoriaApi,
  crearSubcategoriaApi,
  listarAmbientesApi,
  listarCategoriasApi,
  listarSubcategoriasApi,
  listarTecnicosCategoriasApi,
} from '../features/catalogo/servicioCatalogo';

const CatalogoContext = createContext();

export const ProveedorCatalogo = ({ children }) => {
  const { usuario } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [subcategorias, setSubcategorias] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [asignacionesTecnicos, setAsignacionesTecnicos] = useState([]);
  const [tecnicosInvitados, setTecnicosInvitados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargarCatalogo = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [cats, subs, ambs] = await Promise.all([
        listarCategoriasApi(),
        listarSubcategoriasApi(),
        listarAmbientesApi(),
      ]);
      setCategorias(cats);
      setSubcategorias(subs);
      setAmbientes(ambs);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el catálogo desde el servidor.');
    } finally {
      setCargando(false);
    }
  }, []);

  const recargarTecnicosCategorias = useCallback(async () => {
    if (!usuario) {
      setAsignacionesTecnicos([]);
      return;
    }
    try {
      const filas = await listarTecnicosCategoriasApi();
      setAsignacionesTecnicos(filas);
    } catch {
      setAsignacionesTecnicos([]);
    }
  }, [usuario]);

  useEffect(() => {
    recargarCatalogo();
  }, [recargarCatalogo]);

  useEffect(() => {
    recargarTecnicosCategorias();
  }, [recargarTecnicosCategorias]);

  const tecnicos = agruparTecnicosDesdeAsignaciones(asignacionesTecnicos, tecnicosInvitados);

  const crearCategoria = useCallback(async (datos) => {
    const nueva = await crearCategoriaApi(datos);
    await recargarCatalogo();
    return nueva;
  }, [recargarCatalogo]);

  const actualizarCategoria = useCallback(async (id, datos) => {
    const actualizada = await actualizarCategoriaApi(id, datos);
    await recargarCatalogo();
    return actualizada;
  }, [recargarCatalogo]);

  const cambiarEstadoCategoria = useCallback(async (id, nuevoEstado) => {
    const actualizada = await actualizarCategoriaApi(id, { activo: nuevoEstado === 'Activa' });
    await recargarCatalogo();
    return actualizada;
  }, [recargarCatalogo]);

  const crearSubcategoria = useCallback(async (datos) => {
    const nueva = await crearSubcategoriaApi(datos);
    await recargarCatalogo();
    return nueva;
  }, [recargarCatalogo]);

  const actualizarSubcategoria = useCallback(async (id, datos) => {
    const actualizada = await actualizarSubcategoriaApi(id, datos);
    await recargarCatalogo();
    return actualizada;
  }, [recargarCatalogo]);

  const cambiarEstadoSubcategoria = useCallback(async (id, nuevoEstado) => {
    const actualizada = await actualizarSubcategoriaApi(id, { activo: nuevoEstado === 'Activa' });
    await recargarCatalogo();
    return actualizada;
  }, [recargarCatalogo]);

  const crearAmbiente = useCallback(async (datos) => {
    const nuevo = await crearAmbienteApi(datos);
    await recargarCatalogo();
    return nuevo;
  }, [recargarCatalogo]);

  const guardarMatrizTecnicos = useCallback(async (tecnicosEditados) => {
    const pendientes = [];
    tecnicosEditados.forEach((tec) => {
      (tec.especialidades || []).forEach((catId) => {
        const yaExiste = asignacionesTecnicos.some(
          (a) => String(a.tecnicoId) === String(tec.id) && String(a.categoriaId) === String(catId)
        );
        if (!yaExiste) {
          pendientes.push(asignarTecnicoCategoriaApi(tec.id, catId));
        }
      });
    });
    if (pendientes.length > 0) {
      await Promise.all(pendientes);
    }
    await recargarTecnicosCategorias();
  }, [asignacionesTecnicos, recargarTecnicosCategorias]);

  const invitarTecnico = useCallback(async ({ nombres, apellidos, correo, passwordTemporal, especialidades = [] }) => {
    const nombre = `${nombres.trim()} ${apellidos.trim()}`.trim();
    const nuevo = await invitarUsuarioApi({
      nombre,
      correo,
      rol: 'Técnico',
      passwordTemporal,
    });
    if (especialidades.length > 0) {
      await Promise.all(especialidades.map((catId) => asignarTecnicoCategoriaApi(nuevo.id, catId)));
    }
    setTecnicosInvitados((prev) => [...prev, { ...nuevo, especialidades }]);
    await recargarTecnicosCategorias();
    return nuevo;
  }, [recargarTecnicosCategorias]);

  return (
    <CatalogoContext.Provider
      value={{
        categorias,
        subcategorias,
        ambientes,
        tecnicos,
        cargando,
        error,
        recargarCatalogo,
        recargarTecnicosCategorias,
        crearCategoria,
        actualizarCategoria,
        cambiarEstadoCategoria,
        crearSubcategoria,
        actualizarSubcategoria,
        cambiarEstadoSubcategoria,
        crearAmbiente,
        guardarMatrizTecnicos,
        invitarTecnico,
      }}
    >
      {children}
    </CatalogoContext.Provider>
  );
};

export const useCatalogo = () => {
  const ctx = useContext(CatalogoContext);
  if (!ctx) throw new Error('useCatalogo debe usarse dentro de ProveedorCatalogo');
  return ctx;
};
