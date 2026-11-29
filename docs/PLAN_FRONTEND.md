# Plan Frontend — "Restaurante los Araucos"

Reglas de trabajo: al menos **un commit por día** en este repositorio (`frontend_restaurante`), con el formato `Usuario: [mensaje]`
(p. ej. `Johan: [Se integró el acceso y la sesión del frontend]`). Sin frameworks de frontend ni jQuery (HTML5, CSS3 y JavaScript vanilla con `fetch`).

Se sirve con el Apache de XAMPP: `http://localhost:8080/frontend_restaurante/`.
Consume las APIs del repositorio `examen_final`: ms-auth `http://127.0.0.1:8101`, ms-reservas `:8102`, ms-productos `:8103` y ms-pedidos `:8104`.

| Día | Entrega | Estado |
|---|---|---|
| 1 | Esqueleto del frontend | Hecho |
| 11 | **Frontend**: base (`ApiClient`, sesión, login/logout, guardia de ruta, navegación y logo) | Hecho |
| 12 | **Frontend**: módulo de mesas | Hecho |
| 13 | **Frontend**: módulo de reservas (formulario dinámico, filtros y cancelación) | Hecho |
| 14 | **Frontend**: módulos de productos y pedidos (selección, cantidades, totales y estados) | Hecho |
| 15 | **Frontend**: panel de inicio, validaciones de cliente, mensajes, responsive y accesibilidad | Hecho |
| 16 | Pruebas de extremo a extremo, correcciones y lista de entrega | Hecho |

## Lista de entrega (Día 16)

- [x] Repo del frontend sin archivos de configuración local.
- [x] Un commit por día, con el formato `Usuario: [mensaje]`.
- [x] El frontend funciona completo contra los microservicios levantados con `iniciar_servicios.ps1` (repo del backend).
- [x] Sin frameworks de frontend ni jQuery.
- [x] Login, token Bearer, validación de sesión, logout y revocación comprobados en Chrome.
- [x] Las cinco páginas cargan sin errores y envían `Authorization: Bearer <token>`.

## Verificación

```powershell
npm test
npm run test:e2e
```

La segunda suite requiere Chrome instalado y los cuatro microservicios activos.
