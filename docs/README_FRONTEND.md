# Restaurante los Araucos — Frontend

Aplicación web del restaurante **Restaurante los Araucos** (reservas de mesas y pedidos). Se desarrolla solo con **HTML5, CSS3 y JavaScript vanilla** (sin frameworks ni jQuery) y consume las APIs REST de los microservicios mediante `fetch`.

## Estructura

```text
frontend_restaurante/
├── index.html          # panel de inicio
├── login.html          # acceso al panel
├── mesas.html | reservas.html | productos.html | pedidos.html
├── css/                # variables, base y componentes
├── js/                 # api.js, sesion.js, layout.js y un módulo por pantalla
├── tests/              # pruebas unitarias y de extremo a extremo
└── assets/             # logo del cuervo y recursos
```

## Servicios que consume

| Servicio | URL |
|---|---|
| ms-auth | http://127.0.0.1:8101 |
| ms-reservas | http://127.0.0.1:8102 |
| ms-productos | http://127.0.0.1:8103 |
| ms-pedidos | http://127.0.0.1:8104 |

Se sirve con el Apache de XAMPP: `http://localhost:8080/frontend_restaurante/`.

El token se conserva únicamente en `sessionStorage`. Las páginas de negocio están protegidas mediante `Authorization: Bearer <token>` y redirigen al login cuando el token falta, caduca o es revocado.

El plan diario está en `docs/PLAN_FRONTEND.md`.
