import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Boton from '../../components/common/Boton';
import DialogoConfirmacion from '../../components/common/DialogoConfirmacion';
import { useAuth } from '../../context/AuthContext';
import { useCatalogo } from '../../context/CatalogoContext';
import CampoFormulario from './CampoFormulario';
import {
  ESPECIALIDADES_MAX,
  aceptarInvitacionApi,
  obtenerInvitacionApi,
  rechazarInvitacionApi,
} from './servicioAuth';
import { validarConfirmacion, validarContrasena, validarTelefono } from './validaciones';

const formatearFecha = (iso) =>
  new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Lima',
  });

const describirSituacion = ({ situacion, invitacion }) => {
  if (situacion === 'vencida') {
    return {
      titulo: 'Esta invitación venció',
      texto: `Era válida hasta el ${formatearFecha(invitacion.fechaExpiracion)}. Pide una nueva al área de Infraestructura.`,
    };
  }
  if (situacion === 'respondida') {
    return invitacion.estado === 'Aceptada'
      ? {
          titulo: 'Esta invitación ya fue aceptada',
          texto: 'Tu cuenta ya está activa. Inicia sesión con tu correo institucional.',
        }
      : {
          titulo: 'Esta invitación fue rechazada',
          texto: 'Si fue un error, pide una nueva al área de Infraestructura.',
        };
  }
  return {
    titulo: 'No encontramos esta invitación',
    texto:
      'El enlace puede estar incompleto o haber expirado. Inicia sesión si el supervisor ya creó tu cuenta o solicita acceso al área de Infraestructura.',
  };
};

export default function AltaInvitacion() {
  const { id } = useParams();
  const [consulta, setConsulta] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    obtenerInvitacionApi(id)
      .then((res) => {
        if (activo) setConsulta(res);
      })
      .catch(() => {
        if (activo) setConsulta({ situacion: 'inexistente' });
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [id]);

  if (cargando) {
    return (
      <div className="auth-centro">
        <section className="auth-tarjeta auth-tarjeta-mensaje">
          <p className="auth-aux">Validando invitación...</p>
        </section>
      </div>
    );
  }

  if (consulta?.situacion === 'valida') {
    return <FormularioInvitacion invitacion={consulta.invitacion} />;
  }

  const mensaje = describirSituacion(consulta || { situacion: 'inexistente' });
  return (
    <div className="auth-centro">
      <section className="auth-tarjeta auth-tarjeta-mensaje">
        <h2>{mensaje.titulo}</h2>
        <p className="auth-aux">{mensaje.texto}</p>
        <div className="auth-acciones">
          <Link className="auth-btn btn-primario" to="/">Ir al inicio</Link>
          <Link className="auth-btn btn-secundario" to="/login">Iniciar sesión</Link>
        </div>
      </section>
    </div>
  );
}

function FormularioInvitacion({ invitacion }) {
  const { establecerSesion } = useAuth();
  const { categorias: todasCategorias } = useCatalogo();
  const navegar = useNavigate();

  const categorias = todasCategorias.filter((c) => c.activo !== false && c.estado === 'Activa');
  const esTecnico = invitacion.rol === 'Técnico';

  const [valores, setValores] = useState({
    telefono: '',
    contrasena: '',
    confirmar: '',
    especialidades: [],
  });
  const [tocados, setTocados] = useState({});
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [confirmandoRechazo, setConfirmandoRechazo] = useState(false);

  const errores = {
    telefono: validarTelefono(valores.telefono),
    contrasena: validarContrasena(valores.contrasena),
    confirmar: validarConfirmacion(valores.contrasena, valores.confirmar),
    especialidades:
      esTecnico && valores.especialidades.length === 0 ? 'Elige al menos una especialidad' : '',
  };

  const errorVisible = (campo) =>
    !cargando && (tocados[campo] || intentoEnvio) ? errores[campo] : '';
  const claseInput = (campo) => `auth-input ${errorVisible(campo) ? 'auth-input--error' : ''}`;

  const cambiar = (campo) => (evento) => {
    const valor = evento.target.value;
    setValores((previos) => ({ ...previos, [campo]: valor }));
  };

  const marcarTocado = (campo) => () => {
    setTocados((previos) => ({ ...previos, [campo]: true }));
  };

  const alternarEspecialidad = (idCategoria) => {
    setTocados((previos) => ({ ...previos, especialidades: true }));
    setValores((previos) => {
      const actuales = previos.especialidades;
      if (actuales.includes(idCategoria)) {
        return { ...previos, especialidades: actuales.filter((e) => e !== idCategoria) };
      }
      if (actuales.length >= ESPECIALIDADES_MAX) return previos;
      return { ...previos, especialidades: [...actuales, idCategoria] };
    });
  };

  const activar = async (evento) => {
    evento.preventDefault();
    setAviso(null);
    setIntentoEnvio(true);
    if (Object.values(errores).some(Boolean)) return;

    setCargando(true);
    try {
      const resultado = await aceptarInvitacionApi(invitacion.id, valores);
      establecerSesion(resultado.token, resultado.usuario, false);
      setAviso({
        tipo: 'exito',
        texto: `Cuenta activada. Te damos la bienvenida.`,
      });
      navegar('/dashboard', { replace: true });
    } catch (error) {
      setCargando(false);
      setAviso({ tipo: 'error', texto: error.message || 'No se pudo activar la cuenta.' });
    }
  };

  const rechazar = async () => {
    setConfirmandoRechazo(false);
    setCargando(true);
    try {
      await rechazarInvitacionApi(invitacion.id);
      setAviso({
        tipo: 'info',
        texto: 'Invitación rechazada. Si fue un error, pide una nueva al área de Infraestructura.',
      });
      navegar('/', { replace: true });
    } catch (error) {
      setCargando(false);
      setAviso({ tipo: 'error', texto: error.message || 'No se pudo rechazar la invitación.' });
    }
  };

  const llenas = valores.especialidades.length >= ESPECIALIDADES_MAX;

  return (
    <div className="auth-centro auth-centro--registro">
      <section className="auth-tarjeta auth-tarjeta-invitacion">
        <form className="auth-form auth-form--invitacion" onSubmit={activar} noValidate>
          <span className="auth-insignia">
            Invitación válida hasta el {formatearFecha(invitacion.fechaExpiracion)}
          </span>

          <div>
            <h2>Activa tu cuenta de {invitacion.rol.toLowerCase()}</h2>
            <p className="auth-aux">
              {invitacion.invitadoPor} te invitó a la Mesa de Ayuda. Revisa tus datos, define tu
              contraseña{esTecnico ? ' y elige tu especialidad' : ''}.
            </p>
          </div>

          {aviso && (
            <div className={`auth-alerta auth-alerta--${aviso.tipo}`} role="alert">
              {aviso.texto}
            </div>
          )}

          <div className="auth-rejilla">
            <CampoFormulario id="inv-nombre" etiqueta="Nombres y apellidos" ayuda="Dato de la invitación, no editable.">
              <input
                id="inv-nombre"
                className="auth-input"
                value={invitacion.nombre || `${invitacion.nombres || ''} ${invitacion.apellidos || ''}`.trim()}
                readOnly
              />
            </CampoFormulario>

            <CampoFormulario id="inv-correo" etiqueta="Correo institucional">
              <input id="inv-correo" className="auth-input" value={invitacion.email || invitacion.correo} readOnly />
            </CampoFormulario>

            <CampoFormulario id="inv-rol" etiqueta="Rol asignado">
              <input id="inv-rol" className="auth-input" value={invitacion.rol} readOnly />
            </CampoFormulario>

            <CampoFormulario id="inv-telefono" etiqueta="Teléfono de contacto" error={errorVisible('telefono')}>
              <input
                id="inv-telefono"
                className={claseInput('telefono')}
                type="tel"
                value={valores.telefono}
                onChange={cambiar('telefono')}
                onBlur={marcarTocado('telefono')}
                placeholder="951220874"
                autoComplete="tel"
                disabled={cargando}
              />
            </CampoFormulario>

            <CampoFormulario
              id="inv-contrasena"
              etiqueta="Contraseña"
              error={errorVisible('contrasena')}
              ayuda="Mínimo 8 caracteres, con una mayúscula y un número."
            >
              <input
                id="inv-contrasena"
                className={claseInput('contrasena')}
                type="password"
                value={valores.contrasena}
                onChange={cambiar('contrasena')}
                onBlur={marcarTocado('contrasena')}
                autoComplete="new-password"
                disabled={cargando}
              />
            </CampoFormulario>

            <CampoFormulario id="inv-confirmar" etiqueta="Confirmar contraseña" error={errorVisible('confirmar')}>
              <input
                id="inv-confirmar"
                className={claseInput('confirmar')}
                type="password"
                value={valores.confirmar}
                onChange={cambiar('confirmar')}
                onBlur={marcarTocado('confirmar')}
                autoComplete="new-password"
                disabled={cargando}
              />
            </CampoFormulario>
          </div>

          {esTecnico && (
            <div className="auth-campo">
              <span className="auth-etiqueta" id="inv-especialidad">
                Especialidad · elige hasta tres categorías
              </span>
              <div className="auth-chips" role="group" aria-labelledby="inv-especialidad">
                {categorias.map((categoria) => {
                  const elegida = valores.especialidades.includes(categoria.id);
                  return (
                    <button
                      key={categoria.id}
                      type="button"
                      className={`auth-chip ${elegida ? 'auth-chip--activo' : ''}`}
                      aria-pressed={elegida}
                      onClick={() => alternarEspecialidad(categoria.id)}
                      disabled={cargando || (!elegida && llenas)}
                    >
                      {categoria.nombre}
                      {elegida ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
              {errorVisible('especialidades') && (
                <span className="auth-ayuda auth-ayuda--error" role="alert">
                  {errorVisible('especialidades')}
                </span>
              )}
            </div>
          )}

          <div className="auth-acciones">
            <Boton type="submit" disabled={cargando}>
              {cargando ? 'Procesando...' : 'Activar mi cuenta'}
            </Boton>
            <Boton tipo="terciario" onClick={() => setConfirmandoRechazo(true)} disabled={cargando}>
              Rechazar invitación
            </Boton>
          </div>
        </form>
      </section>

      {confirmandoRechazo && (
        <DialogoConfirmacion
          titulo="Rechazar invitación"
          mensaje="¿Seguro que quieres rechazar esta invitación? No podrás usarla después y tendrás que pedir una nueva al área de Infraestructura."
          textoConfirmar="Sí, rechazar"
          onConfirmar={rechazar}
          onCancelar={() => setConfirmandoRechazo(false)}
        />
      )}
    </div>
  );
}
