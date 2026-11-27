import { paginaInicio } from './paginas/inicio.js';
import { paginaMesas } from './paginas/mesas.js';
import { paginaPedidos } from './paginas/pedidos.js';
import { paginaProductos } from './paginas/productos.js';
import { paginaReservas } from './paginas/reservas.js';

const PAGINAS = {
  inicio: paginaInicio,
  mesas: paginaMesas,
  reservas: paginaReservas,
  productos: paginaProductos,
  pedidos: paginaPedidos,
};

PAGINAS[document.body.dataset.pagina]?.();
