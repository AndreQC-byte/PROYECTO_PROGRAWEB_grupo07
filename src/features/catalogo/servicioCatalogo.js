import { apiFetch } from '../../services/api';
import { normalizarUsuario } from '../auth/servicioAuth';

const ESTADOS_TICKET_ACTIVOS = ['Abierto', 'Reabierto', 'En atención', 'En espera'];

// ---------- Normalizadores entre Sequelize (PostgreSQL) y la UI ----------

export const normalizarCategoria = (c) => {
  if (!c) return null;
  const activo = c.activo !== undefined ? Boolean(c.activo) : c.estado !== 'Inactiva';
  return {
    ...c,
    activo,
    estado: activo ? 'Activa' : 'Inactiva',
    prioridadDefecto: c.prioridadDefecto || 'Media',
    tiempoEsperadoHoras: Number(c.tiempoEsperadoHoras) || 8,
  };
};

export const normalizarSubcategoria = (s) => {
  if (!s) return null;
  const activo = s.activo !== undefined ? Boolean(s.activo) : s.estado !== 'Inactiva';
  const categoriaId = s.categoriaId ?? s.categoriaPadreId;
  const prioridad = s.prioridadDefault || s.prioridadDefecto || 'Media';
  return {
    ...s,
    categoriaId,
    categoriaPadreId: categoriaId,
    prioridadDefault: prioridad,
    prioridadDefecto: prioridad,
    tiempoEsperadoHoras: Number(s.tiempoEsperadoHoras) || 24,
    activo,
    estado: activo ? 'Activa' : 'Inactiva',
  };
};

export const normalizarAmbiente = (a) => {
  if (!a) return null;
  const activo = a.activo !== undefined ? Boolean(a.activo) : true;
  return {
    ...a,
    nombre: a.nombre || a.tipo || a.codigo,
    tipo: a.tipo || a.nombre || 'Ambiente',
    piso: a.piso ?? '',
    capacidad: a.capacidad ?? '—',
    activo,
  };
};

// Reconstruye la lista de técnicos con sus especialidades a partir de tecnicos-categorias
export const agruparTecnicosDesdeAsignaciones = (asignaciones = [], usuariosExtra = []) => {
  const mapa = new Map();

  usuariosExtra
    .filter((u) => u && u.rol === 'Técnico')
    .forEach((u) => {
      const norm = normalizarUsuario(u);
      mapa.set(String(norm.id), { ...norm, especialidades: [...(norm.especialidades || [])] });
    });

  asignaciones.forEach((item) => {
    // Soporta tanto filas de TecnicoCategoria ({ tecnicoId, categoriaId, tecnico }) como usuarios con especialidades
    if (Array.isArray(item.especialidades) && item.rol === 'Técnico') {
      const norm = normalizarUsuario(item);
      mapa.set(String(norm.id), {
        ...norm,
        especialidades: item.especialidades.map((e) => (typeof e === 'object' ? e.categoriaId : e)),
      });
      return;
    }

    const tecId = item.tecnicoId ?? item.tecnico?.id;
    const catId = item.categoriaId ?? item.categoria?.id;
    if (!tecId) return;

    const clave = String(tecId);
    const base = item.tecnico
      ? normalizarUsuario(item.tecnico)
      : mapa.get(clave) || normalizarUsuario({ id: tecId, nombre: `Técnico #${tecId}`, rol: 'Técnico' });

    const previo = mapa.get(clave) || { ...base, especialidades: [] };
    const especialidades = new Set(previo.especialidades || []);
    if (catId && item.activo !== false) especialidades.add(catId);
    mapa.set(clave, { ...base, especialidades: Array.from(especialidades) });
  });

  return Array.from(mapa.values());
};

// ---------- Conteos de tickets activos ----------

export const obtenerTicketsAbiertosPorCategoria = (categoriaId, tickets = []) =>
  tickets.filter(
    (t) => String(t.categoriaId) === String(categoriaId) && ESTADOS_TICKET_ACTIVOS.includes(t.estado)
  ).length;

export const obtenerTicketsAbiertosPorSubcategoria = (subcategoriaId, tickets = []) =>
  tickets.filter(
    (t) => String(t.subcategoriaId) === String(subcategoriaId) && ESTADOS_TICKET_ACTIVOS.includes(t.estado)
  ).length;

export const obtenerTicketsAbiertosPorAmbiente = (ambienteCodigo, ambienteId, tickets = []) =>
  tickets.filter((t) => {
    const coincideId = ambienteId && String(t.ambienteId) === String(ambienteId);
    const codigoTicket =
      typeof t.ambiente === 'string'
        ? t.ambiente
        : t.ambiente?.codigo || '';
    const coincideCodigo =
      Boolean(ambienteCodigo) &&
      Boolean(codigoTicket) &&
      (codigoTicket === ambienteCodigo || codigoTicket.includes(ambienteCodigo));
    return (coincideId || coincideCodigo) && ESTADOS_TICKET_ACTIVOS.includes(t.estado);
  }).length;

// ---------- Endpoints REST (/api/catalogo) ----------

export const listarCategoriasApi = async () => {
  const res = await apiFetch('/catalogo/categorias');
  return (res?.data || []).map(normalizarCategoria);
};

export const listarSubcategoriasApi = async () => {
  const res = await apiFetch('/catalogo/subcategorias');
  return (res?.data || []).map(normalizarSubcategoria);
};

export const listarAmbientesApi = async () => {
  const res = await apiFetch('/catalogo/ambientes');
  return (res?.data || []).map(normalizarAmbiente);
};

export const listarTecnicosCategoriasApi = async () => {
  const res = await apiFetch('/catalogo/tecnicos-categorias');
  return res?.data || [];
};

export const crearCategoriaApi = async ({ nombre, descripcion = '', estado = 'Activa', activo }) => {
  const res = await apiFetch('/catalogo/categorias', {
    method: 'POST',
    body: JSON.stringify({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      activo: activo !== undefined ? Boolean(activo) : estado === 'Activa',
    }),
  });
  return normalizarCategoria(res?.data);
};

export const actualizarCategoriaApi = async (id, datos) => {
  const payload = {
    ...(datos.nombre !== undefined && { nombre: datos.nombre.trim() }),
    ...(datos.descripcion !== undefined && { descripcion: datos.descripcion.trim() }),
    ...(datos.activo !== undefined
      ? { activo: Boolean(datos.activo) }
      : datos.estado !== undefined
      ? { activo: datos.estado === 'Activa' }
      : {}),
  };
  const res = await apiFetch(`/catalogo/categorias/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return normalizarCategoria(res?.data);
};

export const crearSubcategoriaApi = async ({
  nombre,
  categoriaPadreId,
  categoriaId,
  prioridadDefecto,
  prioridadDefault,
  tiempoEsperadoHoras = 24,
  descripcion = '',
  estado = 'Activa',
  activo,
}) => {
  const res = await apiFetch('/catalogo/subcategorias', {
    method: 'POST',
    body: JSON.stringify({
      categoriaId: categoriaId ?? categoriaPadreId,
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      prioridadDefault: prioridadDefault || prioridadDefecto || 'Media',
      tiempoEsperadoHoras: Number(tiempoEsperadoHoras) || 24,
      activo: activo !== undefined ? Boolean(activo) : estado === 'Activa',
    }),
  });
  return normalizarSubcategoria(res?.data);
};

export const actualizarSubcategoriaApi = async (id, datos) => {
  const payload = {
    ...(datos.categoriaId !== undefined || datos.categoriaPadreId !== undefined
      ? { categoriaId: datos.categoriaId ?? datos.categoriaPadreId }
      : {}),
    ...(datos.nombre !== undefined && { nombre: datos.nombre.trim() }),
    ...(datos.descripcion !== undefined && { descripcion: datos.descripcion.trim() }),
    ...(datos.prioridadDefault !== undefined || datos.prioridadDefecto !== undefined
      ? { prioridadDefault: datos.prioridadDefault || datos.prioridadDefecto }
      : {}),
    ...(datos.tiempoEsperadoHoras !== undefined && {
      tiempoEsperadoHoras: Number(datos.tiempoEsperadoHoras),
    }),
    ...(datos.activo !== undefined
      ? { activo: Boolean(datos.activo) }
      : datos.estado !== undefined
      ? { activo: datos.estado === 'Activa' }
      : {}),
  };
  const res = await apiFetch(`/catalogo/subcategorias/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return normalizarSubcategoria(res?.data);
};

export const crearAmbienteApi = async ({
  codigo,
  tipo,
  nombre,
  pabellon = 'A',
  piso = 1,
  sede = 'Campus Monterrico',
  capacidad,
}) => {
  const res = await apiFetch('/catalogo/ambientes', {
    method: 'POST',
    body: JSON.stringify({
      codigo: codigo.trim().toUpperCase(),
      sede: sede.trim() || 'Campus Monterrico',
      pabellon: pabellon.trim(),
      nombre: (nombre || tipo || codigo).trim(),
      piso: piso !== undefined && piso !== null ? String(piso) : null,
      ...(capacidad !== undefined && { capacidad: Number(capacidad) }),
    }),
  });
  return normalizarAmbiente(res?.data);
};

export const asignarTecnicoCategoriaApi = async (tecnicoId, categoriaId) => {
  const res = await apiFetch('/catalogo/tecnicos-categorias', {
    method: 'POST',
    body: JSON.stringify({ tecnicoId: Number(tecnicoId), categoriaId: Number(categoriaId) }),
  });
  return res?.data;
};

export const eliminarCategoriaApi = async (id) => {
  await apiFetch(`/catalogo/categorias/${id}`, { method: 'DELETE' });
};

export const eliminarSubcategoriaApi = async (id) => {
  await apiFetch(`/catalogo/subcategorias/${id}`, { method: 'DELETE' });
};

export const actualizarAmbienteApi = async (id, datos) => {
  const res = await apiFetch(`/catalogo/ambientes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
  return normalizarAmbiente(res?.data);
};

export const eliminarAmbienteApi = async (id) => {
  await apiFetch(`/catalogo/ambientes/${id}`, { method: 'DELETE' });
};

// Exportar catálogo en formato CSV desde el estado actual
export const exportarCatalogoCSV = (categorias = [], subcategorias = []) => {
  const filas = [
    ['TIPO', 'CODIGO', 'NOMBRE', 'CATEGORIA_PADRE', 'PRIORIDAD_DEFECTO', 'TIEMPO_ESPERADO_HORAS', 'ESTADO'],
  ];

  categorias.forEach((cat) => {
    filas.push([
      'CATEGORÍA',
      cat.id,
      `"${cat.nombre}"`,
      '-',
      cat.prioridadDefecto || 'Alta',
      cat.tiempoEsperadoHoras || 4,
      cat.estado,
    ]);

    const subs = subcategorias.filter((s) => String(s.categoriaPadreId) === String(cat.id));
    subs.forEach((sub) => {
      filas.push([
        'SUBCATEGORÍA',
        sub.id,
        `"${sub.nombre}"`,
        `"${cat.nombre}"`,
        sub.prioridadDefecto || 'Media',
        sub.tiempoEsperadoHoras || 8,
        sub.estado,
      ]);
    });
  });

  const contenido = filas.map((f) => f.join(',')).join('\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `catalogo_servicios_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
