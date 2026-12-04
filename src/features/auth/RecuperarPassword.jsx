import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Boton from '../../components/common/Boton';
import CampoFormulario from './CampoFormulario';
import {
  MINUTOS_VIGENCIA_ENLACE,
  restablecerPasswordApi,
  solicitarCodigoRecuperacionApi,
} from './servicioAuth';
import {
  ETIQUETAS_FORTALEZA,
  calcularFortaleza,
  validarConfirmacion,
  validarContrasena,
  validarCorreoInstitucional,
} from './validaciones';

const SEGUNDOS_REENVIO = 45;
const PASOS = ['Tu correo', 'Código enviado', 'Nueva contraseña'];

function Pasos({ actual }) {
  return (
    <div className="auth-pasos">
      {PASOS.map((nombre, indice) => {
        const numero = indice + 1;
        let clase = '';
        if (numero === actual) clase = 'auth-paso-num--activo';
        else if (numero < actual) clase = 'auth-paso-num--hecho';
        return (
          <Fragment key={nombre}>
            {indice > 0 && <hr className="auth-pasos-linea" />}
            <span className={`auth-paso-num ${clase}`}>{numero}</span>
            {nombre}
          </Fragment>
        );
      })}
    </div>
  );
}

export default function RecuperarPassword() {
  const { token } = useParams();
  const [solicitud, setSolicitud] = useState(
    token ? { correo: '', codigoDebug: token } : null
  );

  return (
    <div className="auth-centro">
      <section className="auth-tarjeta auth-tarjeta-form">
        {solicitud ? (
          <RestablecerConCodigo
            correoInicial={solicitud.correo}
            codigoInicial={solicitud.codigoDebug || ''}
            onVolver={() => setSolicitud(null)}
          />
        ) : (
          <SolicitudCodigo onSolicitado={(datos) => setSolicitud(datos)} />
        )}
      </section>
    </div>
  );
}

function SolicitudCodigo({ onSolicitado }) {
  const [correo, setCorreo] = useState('');
  const [tocado, setTocado] = useState(false);
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const error = validarCorreoInstitucional(correo);
  const errorVisible = tocado || intentoEnvio ? error : '';

  const enviar = async (evento) => {
    evento.preventDefault();
    setAviso(null);
    setIntentoEnvio(true);
    if (error) return;

    setCargando(true);
    const resultado = await solicitarCodigoRecuperacionApi(correo);
    setCargando(false);

    if (!resultado.ok) {
      setAviso({ tipo: 'error', texto: resultado.mensaje });
      return;
    }

    onSolicitado({
      correo: correo.trim().toLowerCase(),
      codigoDebug: resultado.codigoDebug,
    });
  };

  return (
    <div className="auth-pila">
      <Pasos actual={1} />
      <form className="auth-form auth-form--compacto" onSubmit={enviar} noValidate>
        <div>
          <h2>Recuperar mi contraseña</h2>
          <p className="auth-aux">
            Generaremos un código de verificación válido por {MINUTOS_VIGENCIA_ENLACE} minutos.
          </p>
        </div>

        {aviso && (
          <div className={`auth-alerta auth-alerta--${aviso.tipo}`} role="alert">
            {aviso.texto}
          </div>
        )}

        <CampoFormulario
          id="rec-correo"
          etiqueta="Correo institucional"
          error={errorVisible}
        >
          <input
            id="rec-correo"
            className={`auth-input ${errorVisible ? 'auth-input--error' : ''}`}
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            onBlur={() => setTocado(true)}
            placeholder="nombre@aloe.ulima.edu.pe"
            autoComplete="username"
            disabled={cargando}
          />
        </CampoFormulario>

        <div className="auth-acciones">
          <Boton type="submit" disabled={cargando}>
            {cargando ? 'Enviando...' : 'Solicitar código'}
          </Boton>
          <Link className="auth-enlace" to="/login">Volver a iniciar sesión</Link>
        </div>
      </form>
    </div>
  );
}

function MedidorContrasena({ contrasena }) {
  const nivel = calcularFortaleza(contrasena);

  return (
    <div className="auth-medidor" aria-live="polite">
      <div className="auth-medidor-barras">
        {[1, 2, 3].map((numero) => (
          <span
            key={numero}
            className={`auth-medidor-barra ${numero <= nivel ? `auth-medidor-barra--n${nivel}` : ''}`}
          />
        ))}
      </div>
      <span className={`auth-medidor-texto auth-medidor-texto--n${nivel}`}>
        {ETIQUETAS_FORTALEZA[nivel]}
      </span>
    </div>
  );
}

function RestablecerConCodigo({ correoInicial, codigoInicial, onVolver }) {
  const navegar = useNavigate();
  const [correo, setCorreo] = useState(correoInicial);
  const [codigo, setCodigo] = useState('');
  const [codigoDebug, setCodigoDebug] = useState(codigoInicial);
  const [contrasena, setContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [tocados, setTocados] = useState({});
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [segundos, setSegundos] = useState(SEGUNDOS_REENVIO);

  useEffect(() => {
    if (segundos <= 0) return undefined;
    const temporizador = setTimeout(() => setSegundos((s) => s - 1), 1000);
    return () => clearTimeout(temporizador);
  }, [segundos]);

  const errores = {
    correo: validarCorreoInstitucional(correo),
    codigo: codigo.trim() ? '' : 'Ingresa el código de 6 dígitos',
    contrasena: validarContrasena(contrasena),
    confirmar: validarConfirmacion(contrasena, confirmar),
  };

  const errorVisible = (campo) => (tocados[campo] || intentoEnvio ? errores[campo] : '');
  const claseInput = (campo) => `auth-input ${errorVisible(campo) ? 'auth-input--error' : ''}`;
  const marcarTocado = (campo) => () => setTocados((prev) => ({ ...prev, [campo]: true }));

  const reenviar = async () => {
    if (!correo.trim()) return;
    setAviso(null);
    const res = await solicitarCodigoRecuperacionApi(correo);
    if (res.ok) {
      setCodigoDebug(res.codigoDebug || '');
      setSegundos(SEGUNDOS_REENVIO);
      setAviso({ tipo: 'exito', texto: `Nuevo código generado para ${correo}.` });
    } else {
      setAviso({ tipo: 'error', texto: res.mensaje });
    }
  };

  const guardar = async (evento) => {
    evento.preventDefault();
    setAviso(null);
    setIntentoEnvio(true);
    if (Object.values(errores).some(Boolean)) return;

    setCargando(true);
    const resultado = await restablecerPasswordApi({
      correo,
      codigo,
      nuevaPassword: contrasena,
    });

    if (!resultado.ok) {
      setCargando(false);
      setAviso({ tipo: 'error', texto: resultado.mensaje });
      return;
    }

    setAviso({ tipo: 'exito', texto: 'Contraseña actualizada. Ya puedes iniciar sesión con la nueva.' });
    navegar('/login', { replace: true });
  };

  const tiempo = `0:${String(segundos).padStart(2, '0')}`;

  return (
    <div className="auth-pila">
      <Pasos actual={codigo.trim() ? 3 : 2} />
      <form className="auth-form" onSubmit={guardar} noValidate>
        <h2>Verifica tu código y cambia tu contraseña</h2>
        <p className="auth-aux">
          El código vence en {MINUTOS_VIGENCIA_ENLACE} minutos.
        </p>

        {codigoDebug && (
          <div className="auth-alerta auth-alerta--info">
            Modo desarrollo: tu código generado es <strong>{codigoDebug}</strong>.
          </div>
        )}

        {aviso && (
          <div className={`auth-alerta auth-alerta--${aviso.tipo}`} role="alert">
            {aviso.texto}
          </div>
        )}

        {!correoInicial && (
          <CampoFormulario id="rec-email-conf" etiqueta="Correo institucional" error={errorVisible('correo')}>
            <input
              id="rec-email-conf"
              className={claseInput('correo')}
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              onBlur={marcarTocado('correo')}
              disabled={cargando}
            />
          </CampoFormulario>
        )}

        <CampoFormulario id="rec-codigo" etiqueta="Código de verificación" error={errorVisible('codigo')}>
          <input
            id="rec-codigo"
            className={claseInput('codigo')}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            onBlur={marcarTocado('codigo')}
            placeholder="Ej. 482910"
            disabled={cargando}
          />
        </CampoFormulario>

        <CampoFormulario
          id="rec-nueva"
          etiqueta="Nueva contraseña"
          error={errorVisible('contrasena')}
          ayuda="Mínimo 8 caracteres, con una mayúscula y un número."
        >
          <input
            id="rec-nueva"
            className={claseInput('contrasena')}
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            onBlur={marcarTocado('contrasena')}
            autoComplete="new-password"
            disabled={cargando}
          />
          <MedidorContrasena contrasena={contrasena} />
        </CampoFormulario>

        <CampoFormulario id="rec-confirmar" etiqueta="Confirmar" error={errorVisible('confirmar')}>
          <input
            id="rec-confirmar"
            className={claseInput('confirmar')}
            type="password"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
            onBlur={marcarTocado('confirmar')}
            autoComplete="new-password"
            disabled={cargando}
          />
        </CampoFormulario>

        <div className="auth-acciones">
          <Boton type="submit" disabled={cargando}>
            {cargando ? 'Guardando...' : 'Guardar contraseña'}
          </Boton>
          <Boton tipo="terciario" onClick={reenviar} disabled={cargando || segundos > 0}>
            {segundos > 0 ? `Reenviar código (${tiempo})` : 'Reenviar código'}
          </Boton>
          <button type="button" className="auth-enlace" onClick={onVolver} disabled={cargando}>
            Cambiar correo
          </button>
        </div>
      </form>
    </div>
  );
}
