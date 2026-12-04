// URL base del API REST. Para el despliegue en Vercel, reemplaza este valor por la URL pública de tu backend (ej. 'https://tu-api.vercel.app/api').
export const URI = 'http://localhost:3000/api';

const API_URL = URI.replace(/\/+$/, '');

const CLAVE_TOKEN = 'mesaAyuda.token';

export const obtenerToken = () => {
  try {
    return localStorage.getItem(CLAVE_TOKEN) || sessionStorage.getItem(CLAVE_TOKEN) || null;
  } catch {
    return null;
  }
};

export const guardarToken = (token, recordar = false) => {
  try {
    borrarToken();
    if (token) {
      (recordar ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, token);
    }
  } catch {
    // Almacenamiento no disponible
  }
};

export const borrarToken = () => {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que borrar
  }
};

/**
 * Cliente HTTP centralizado para comunicarse con la API REST (Express + PostgreSQL).
 * Adjunta automáticamente el token Bearer si existe una sesión activa.
 */
export async function apiFetch(endpoint, options = {}) {
  const token = obtenerToken();
  const ruta = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${ruta}`, {
    ...options,
    headers,
  });

  let data = null;
  const texto = await response.text();
  if (texto) {
    try {
      data = JSON.parse(texto);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error(data?.message || data?.mensaje || `Error HTTP ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
