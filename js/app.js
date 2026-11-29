import { errorServicio } from './componentes.js';
import { paginaInicio } from './paginas/inicio.js';
import { paginaMesas } from './paginas/mesas.js';
import { paginaPedidos } from './paginas/pedidos.js';
import { paginaProductos } from './paginas/productos.js';
import { paginaReservas } from './paginas/reservas.js';
import { protegerRuta } from './sesion.js';

const PAGINAS = {
  inicio: paginaInicio,
  mesas: paginaMesas,
  reservas: paginaReservas,
  productos: paginaProductos,
  pedidos: paginaPedidos,
};

async function iniciarAplicacion() {
  const pagina = PAGINAS[document.body.dataset.pagina];

  if (!pagina) {
    return;
  }

  try {
    const sesionValida = await protegerRuta();

    if (!sesionValida) {
      return;
    }

    pagina();
  } catch (error) {
    const vista = document.getElementById('vista');
    vista?.replaceChildren(
      errorServicio('autenticación', error, () => globalThis.location.reload()),
    );
  }
}

iniciarAplicacion();
