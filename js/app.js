import { errorServicio } from './componentes.js?v=4';
import { paginaInicio } from './paginas/inicio.js?v=4';
import { paginaMesas } from './paginas/mesas.js?v=4';
import { paginaPedidos } from './paginas/pedidos.js?v=4';
import { paginaProductos } from './paginas/productos.js?v=4';
import { paginaReservas } from './paginas/reservas.js?v=4';
import { protegerRuta } from './sesion.js?v=4';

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
