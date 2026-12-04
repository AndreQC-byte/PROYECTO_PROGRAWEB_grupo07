import { apiFetch } from '../../services/api';

export const UNIDADES = [
  'Administración',
  'Arquitectura',
  'Comunicación',
  'Contabilidad',
  'Derecho',
  'Ingeniería de Sistemas',
  'Ingeniería Industrial',
  'Psicología',
];
export const VINCULOS = ['Alumno/a', 'Docente', 'Personal administrativo'];
export const ESPECIALIDADES_MAX = 3;
export const MINUTOS_VIGENCIA_ENLACE = 15;

// Adapta el usuario que devuelve Sequelize ({ id, nombre, email, rol, activo }) a la interfaz
export const normalizarUsuario = (u) => {
  if (!u) return null;
  const nombreCompleto = (u.nombre || `${u.nombres || ''} ${u.apellidos || ''}`).trim();
  const partes = nombreCompleto ? nombreCompleto.split(/\s+/) : [];
  const nombres = u.nombres || partes[0] || '';
  const apellidos = u.apellidos || partes.slice(1).join(' ');
  const email = u.email || u.correo || '';
  const activo = u.activo !== undefined ? Boolean(u.activo) : u.estado !== 'Inactivo';

  return {
    ...u,
    id: u.id,
    nombre: nombreCompleto,
    nombres,
    apellidos,
    email,
    correo: email,
    rol: u.rol || 'Usuario',
    activo,
    estado: activo ? 'Activo' : 'Inactivo',
    telefono: u.telefono || '',
    unidad: u.unidad || '',
    vinculo: u.vinculo || '',
    ambienteHabitual: u.ambienteHabitual || '',
    especialidades: Array.isArray(u.especialidades) ? u.especialidades : [],
    fechaCreacion: u.fechaCreacion || u.createdAt || null,
  };
};

// ---------- Autenticación contra el API REST (/api/auth) ----------

export const iniciarSesionApi = async (correo, contrasena) => {
  try {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: correo.trim(), password: contrasena }),
    });
    const usuario = normalizarUsuario(res.data);
    return {
      ok: true,
      token: res.token,
      usuario,
      mensajeBienvenida: `Te damos la bienvenida, ${usuario.nombres || usuario.nombre}.`,
    };
  } catch (error) {
    return {
      ok: false,
      tipo: error.status === 423 ? 'bloqueada' : 'credenciales',
      mensaje: error.message || 'Correo o contraseña incorrectos.',
    };
  }
};

export const registrarUsuarioApi = async (datos) => {
  const nombre = (datos.nombre || `${datos.nombres || ''} ${datos.apellidos || ''}`).trim();
  try {
    const res = await apiFetch('/auth/registro', {
      method: 'POST',
      body: JSON.stringify({
        nombre,
        email: (datos.email || datos.correo || '').trim().toLowerCase(),
        password: datos.password || datos.contrasena,
        ...(datos.telefono && { telefono: datos.telefono.trim() }),
        ...(datos.unidad && { unidad: datos.unidad }),
        ...(datos.vinculo && { vinculo: datos.vinculo }),
      }),
    });
    return {
      ok: true,
      token: res.token,
      usuario: normalizarUsuario(res.data),
    };
  } catch (error) {
    return {
      ok: false,
      tipo: error.status === 409 ? 'correo' : 'general',
      mensaje: error.message || 'No se pudo completar el registro.',
    };
  }
};

export const obtenerPerfilApi = async () => {
  const res = await apiFetch('/auth/perfil');
  return {
    ...res,
    data: normalizarUsuario(res.data),
  };
};

export const actualizarPerfilApi = async (datos) => {
  const nombre = (datos.nombre || `${datos.nombres || ''} ${datos.apellidos || ''}`).trim();
  try {
    const res = await apiFetch('/auth/perfil', {
      method: 'PUT',
      body: JSON.stringify({
        nombre,
        ...(datos.telefono !== undefined && { telefono: datos.telefono.trim() }),
        ...(datos.unidad !== undefined && { unidad: datos.unidad }),
        ...(datos.ambienteHabitual !== undefined && { ambienteHabitual: datos.ambienteHabitual }),
      }),
    });
    return { ok: true, usuario: normalizarUsuario(res.data) };
  } catch (error) {
    return { ok: false, mensaje: error.message || 'No se pudieron actualizar tus datos.' };
  }
};

export const cambiarPasswordApi = async (passwordActual, passwordNueva) => {
  try {
    const res = await apiFetch('/auth/cambiar-password', {
      method: 'PATCH',
      body: JSON.stringify({ passwordActual, passwordNueva }),
    });
    return { ok: true, mensaje: res.message };
  } catch (error) {
    return { ok: false, mensaje: error.message || 'No se pudo cambiar la contraseña.' };
  }
};

export const solicitarCodigoRecuperacionApi = async (correo) => {
  try {
    const res = await apiFetch('/auth/recuperar', {
      method: 'POST',
      body: JSON.stringify({ email: correo.trim().toLowerCase() }),
    });
    return { ok: true, message: res.message, codigoDebug: res.codigoDebug || null };
  } catch (error) {
    return { ok: false, mensaje: error.message || 'No se pudo generar el código.' };
  }
};

export const restablecerPasswordApi = async ({ correo, codigo, nuevaPassword }) => {
  try {
    const res = await apiFetch('/auth/recuperar', {
      method: 'POST',
      body: JSON.stringify({
        email: correo.trim().toLowerCase(),
        codigo: codigo.trim(),
        nuevaPassword,
      }),
    });
    return { ok: true, message: res.message };
  } catch (error) {
    return { ok: false, mensaje: error.message || 'Código inválido o expirado.' };
  }
};

export const invitarUsuarioApi = async ({ nombre, correo, rol, passwordTemporal }) => {
  const res = await apiFetch('/auth/invitar', {
    method: 'POST',
    body: JSON.stringify({
      nombre: nombre.trim(),
      email: correo.trim().toLowerCase(),
      rol,
      passwordTemporal,
    }),
  });
  return normalizarUsuario(res.data);
};

// Invitaciones por enlace (si el backend expone endpoints públicos /auth/invitaciones/:id)
export const obtenerInvitacionApi = async (id) => {
  const res = await apiFetch(`/auth/invitaciones/${id}`);
  return res.data || res;
};

export const aceptarInvitacionApi = async (id, datos) => {
  const res = await apiFetch(`/auth/invitaciones/${id}/aceptar`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
  return { ok: true, token: res.token, usuario: normalizarUsuario(res.data) };
};

export const rechazarInvitacionApi = async (id) => {
  await apiFetch(`/auth/invitaciones/${id}/rechazar`, { method: 'PATCH' });
  return { ok: true };
};

// Resumen de cuenta derivado de los tickets recibidos del API
export const resumenCuenta = (usuarioId, tickets = []) => {
  const ESTADOS_EN_CURSO = ['Abierto', 'En atención', 'En espera', 'Reabierto'];
  const propios = tickets.filter((t) => String(t.usuarioId) === String(usuarioId));
  return {
    reportados: propios.length,
    abiertos: propios.filter((t) => ESTADOS_EN_CURSO.includes(t.estado)).length,
  };
};
