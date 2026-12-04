import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as servicioAuth from '../features/auth/servicioAuth';
import { borrarToken, guardarToken, obtenerToken } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(Boolean(obtenerToken()));

  // Al iniciar la app, si hay token guardado, obtiene el perfil real desde PostgreSQL vía API
  useEffect(() => {
    const token = obtenerToken();
    if (!token) {
      setCargandoSesion(false);
      return;
    }

    let activo = true;
    servicioAuth
      .obtenerPerfilApi()
      .then((res) => {
        if (activo && res?.data) {
          setUsuario(res.data);
        }
      })
      .catch(() => {
        if (activo) {
          borrarToken();
          setUsuario(null);
        }
      })
      .finally(() => {
        if (activo) setCargandoSesion(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const iniciarSesion = useCallback(async (correo, contrasena, recordar = false) => {
    const resultado = await servicioAuth.iniciarSesionApi(correo, contrasena);
    if (resultado.ok) {
      guardarToken(resultado.token, recordar);
      setUsuario(resultado.usuario);
    }
    return resultado;
  }, []);

  const establecerSesion = useCallback((token, usuarioObj, recordar = false) => {
    guardarToken(token, recordar);
    setUsuario(servicioAuth.normalizarUsuario(usuarioObj));
  }, []);

  const cerrarSesion = useCallback(() => {
    borrarToken();
    setUsuario(null);
  }, []);

  const refrescarUsuario = useCallback(async () => {
    try {
      const res = await servicioAuth.obtenerPerfilApi();
      if (res?.data) setUsuario(res.data);
    } catch {
      // Mantiene el usuario actual si falla la red
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargandoSesion,
        iniciarSesion,
        establecerSesion,
        cerrarSesion,
        refrescarUsuario,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
};
