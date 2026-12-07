# Sistema Escolar — Frontend

Aplicación web de gestión escolar desarrollada con Angular 20. Consume la API del backend Django REST Framework para administrar usuarios y consultar información del sistema.

## Requisitos

- Node.js 20.19 o posterior
- npm
- Backend disponible en `http://127.0.0.1:8000/` para desarrollo local

## Instalación y ejecución local

1. Instala las dependencias desde la raíz del proyecto:

   ```powershell
   npm ci
   ```

2. Comprueba que el backend esté ejecutándose y que `src/environments/environment.ts` apunte a su URL local (`http://127.0.0.1:8000`).

3. Inicia Angular:

   ```powershell
   npm start
   ```

   Abre `http://localhost:4200/`. No se requiere un archivo `.env` para el frontend.

4. Para generar una compilación:

   ```powershell
   npm run build
   ```

   La configuración de producción apunta a `https://sistema-escolar-backend-7vjw.onrender.com`. Si cambia el dominio del backend, actualiza `url_api` en `src/environments/environment.prod.ts`. Configura el backend para permitir el origen del frontend mediante `CORS_ALLOWED_ORIGINS`.

## Credenciales de prueba

Estos datos son **ejemplos**, no cuentas creadas ni credenciales de despliegue. Crea las cuentas en el backend y sustituye los correos por los que uses:

| Rol | Correo de ejemplo | Contraseña de ejemplo |
| --- | --- | --- |
| Administrador | `admin.demo@ejemplo.com` | `DemoPass123!` |
| Maestro | `maestro.demo@ejemplo.com` | `DemoPass123!` |
| Alumno | `alumno.demo@ejemplo.com` | `DemoPass123!` |

No reutilices esta contraseña en producción.

## Declaración de uso de IA

Se usaron Gemini y el asistente de VS Code como apoyo para depuración, validación de flujos CRUD, pruebas y documentación. Las modificaciones y resultados se revisaron en el proyecto.
