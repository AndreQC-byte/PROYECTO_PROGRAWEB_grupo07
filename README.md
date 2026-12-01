# Mesa de Ayuda de Servicios del Campus · Universidad de Lima

Aplicación web desarrollada en **React (JSX + Vite)** para la gestión integral de incidencias y servicios de infraestructura en el campus universitario.

## Integrantes — Grupo 7 (Sección 652 · 2026-2)

- **Elvis Steven De La Cruz Echegaray** — HU-1: Cuenta y acceso
- **André Alessandro Quispe Cosinga** — HU-2: Catálogo de servicios y campus
- **Nicole Sanchez** — HU-3: Registro y seguimiento de tickets
- **Samir Mohanna Martinez** — HU-4: Cola y asignación
- **Diego Sumosa** — HU-5: Atención y cierre
- **Cabero (`droiz`)** — HU-6: Encuestas de satisfacción

## Requisitos previos

- Node.js 20 o superior
- npm 10 o superior

## Instalación y ejecución

1. Clonar el repositorio e ingresar al directorio del proyecto:
   ```bash
   git clone https://github.com/AndreQC-byte/PROYECTO_PROGRAWEB_grupo07.git
   cd PROYECTO_PROGRAWEB_grupo07
   ```

2. Instalar las dependencias:
   ```bash
   npm install
   ```

3. Levantar el servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Abrir en el navegador la URL indicada por Vite (por defecto `http://localhost:5173`).

### Otros comandos útiles

- Compilar para producción: `npm run build`
- Verificar reglas de código (Oxlint): `npm run lint`
- Previsualizar compilación: `npm run preview`

## Usuarios de prueba

Los datos semilla iniciales provienen de `src/data/db.json` y se persisten automáticamente en `localStorage`:

| Rol | Correo institucional | Contraseña |
| --- | --- | --- |
| **Usuario (Comunidad)** | `camila.quispe@aloe.ulima.edu.pe` | `camila123` |
| **Usuario (Comunidad)** | `renzo.salazar@aloe.ulima.edu.pe` | `Ulima2026` |
| **Usuario (Comunidad)** | `milagros.ccahuana@aloe.ulima.edu.pe` | `Ulima2026` |
| **Técnico (Audiovisuales / Eléctrico)** | `jparedes@ulima.edu.pe` | `julio123` |
| **Técnico (Eléctrico)** | `izegarra@ulima.edu.pe` | `Ulima2026` |
| **Técnico (Redes)** | `snolasco@ulima.edu.pe` | `Ulima2026` |
| **Supervisor** | `lmendoza@ulima.edu.pe` | `lucia123` |

## Estructura principal del proyecto

```text
src/
├── components/
│   ├── common/      # Boton, DialogoConfirmacion, EtiquetaEstado, EtiquetaPrioridad
│   ├── layouts/     # LayoutCompartido, Encabezado, NavegacionSideBar
│   └── ticket/      # Bitacora
├── context/         # AuthContext y TicketsContext (estado global y persistencia en localStorage)
├── data/            # db.json (contrato de datos y datos semilla)
├── features/        # Módulos aislados por historia de usuario (auth, catalogo, registro, cola, atencion, encuestas)
├── routes/          # AppRouter con rutas protegidas por rol
└── styles/          # theme.css, globals.css y hojas por módulo
```
