# Restaurante los Araucos — Frontend

Panel operativo web de **Restaurante los Araucos** para administrar mesas, reservas, productos y pedidos. Está desarrollado con HTML5, CSS3 y JavaScript vanilla, sin frameworks ni jQuery.

## Requisitos

- Backend `examen_final` ejecutándose en los puertos `8101`, `8102`, `8103` y `8104`.
- Apache de XAMPP disponible en `http://localhost:8080`.

## Inicio

1. Inicie los microservicios desde el repositorio backend:

   ```powershell
   & '..\examen_final\iniciar_servicios.ps1'
   ```

2. Abra el panel:

   ```text
   http://localhost:8080/frontend_restaurante/
   ```

3. Inicie sesión con un usuario registrado. El seed local incluye `admin` / `admin123`; úselos únicamente para desarrollo local y cambie esa contraseña antes de exponer el sistema.

## Servicios consumidos

| Servicio | URL | Uso |
|---|---|---|
| `ms-auth` | `http://127.0.0.1:8101` | Login, validación y logout. |
| `ms-reservas` | `http://127.0.0.1:8102` | Mesas y reservas. |
| `ms-productos` | `http://127.0.0.1:8103` | Categorías y productos. |
| `ms-pedidos` | `http://127.0.0.1:8104` | Pedidos y sus ítems. |

El frontend conserva el token de la sesión en `sessionStorage`, por lo que cada pestaña tiene su propia sesión. Las solicitudes a los servicios de negocio se envían con `Authorization: Bearer <token>`. Un `401` limpia la sesión local y redirige al login.

## Pruebas

Las pruebas unitarias no requieren navegador ni backend:

```powershell
npm test
```

La prueba de extremo a extremo abre Chrome en modo headless, recorre login → Bearer → las cinco páginas → logout y comprueba que el token quede revocado:

```powershell
npm run test:e2e
```

La ruta de Chrome, el origen y las credenciales se pueden configurar con `E2E_CHROME_PATH`, `E2E_ORIGIN`, `E2E_USUARIO` y `E2E_CONTRASENA`. Las URL de los cuatro servicios se ajustan con `E2E_API_AUTH_URL`, `E2E_API_RESERVAS_URL`, `E2E_API_PRODUCTOS_URL` y `E2E_API_PEDIDOS_URL`; esto permite ejecutar la misma prueba contra servicios temporales.

## Estructura

```text
frontend_restaurante/
├── index.html
├── login.html
├── mesas.html
├── reservas.html
├── productos.html
├── pedidos.html
├── css/index.css
├── js/
│   ├── api.js
│   ├── sesion.js
│   ├── login.js
│   ├── layout.js
│   └── paginas/
├── tests/
└── assets/
```
