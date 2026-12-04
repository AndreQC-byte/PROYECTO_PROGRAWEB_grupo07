# Mesa de Ayuda de Servicios del Campus · Universidad de Lima

Aplicación web desarrollada en **React (JSX + Vite)** para la gestión integral de incidencias y servicios de infraestructura en el campus universitario, conectada al backend REST (Node.js + Express + Sequelize + PostgreSQL).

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
- API backend ejecutándose en `http://localhost:3000` (o la URL pública desplegada en Vercel configurada en `src/services/api.js`)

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

3. Verificar la constante `URI` en la primera línea de `src/services/api.js`:
   - En desarrollo local: `export const URI = 'http://localhost:3000/api';`
   - En producción (Vercel): reemplazar `URI` por la URL pública del API desplegado (ej. `https://tu-api.vercel.app/api`), hacer commit/push y desplegar en Vercel (no se requieren variables de entorno en el frontend).

4. Levantar el servidor de desarrollo (puerto `5173`):
   ```bash
   npm run dev
   ```

5. Abrir en el navegador `http://localhost:5173`.

### Otros comandos útiles

- Compilar para producción: `npm run build`
- Verificar reglas de código (Oxlint): `npm run lint`
- Previsualizar compilación: `npm run preview`

## Conexión con el Backend (API REST)

Toda la persistencia de negocio (usuarios, catálogo de servicios, tickets, bitácora y encuestas) se consume dinámicamente desde la API REST usando `fetch` y `Promise` / `async-await` a través de `src/services/api.js`. El almacenamiento del navegador solo guarda el token de sesión (`mesaAyuda.token`).

## Estructura principal del proyecto

```text
src/
├── components/
│   ├── common/      # Boton, DialogoConfirmacion, EtiquetaEstado, EtiquetaPrioridad
│   ├── layouts/     # LayoutCompartido, Encabezado, NavegacionSideBar
│   └── ticket/      # Bitacora
├── context/         # AuthContext, CatalogoContext y TicketsContext (estado global sincronizado con la API)
├── features/        # Módulos aislados por historia de usuario (auth, catalogo, registro, cola, atencion, encuestas)
├── routes/          # AppRouter con rutas protegidas por rol
├── services/        # api.js (cliente HTTP centralizado con Bearer token y manejo de errores)
└── styles/          # theme.css, globals.css y hojas por módulo
```
