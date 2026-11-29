import { clientePedidos, clienteProductos, clienteReservas } from '../api.js?v=3';
import {
  crearBoton,
  errorServicio,
  estadoVacio,
  insignia,
  notificar,
  tabla,
} from '../componentes.js?v=3';
import {
  alertaGeneral,
  abrirDialogo,
  campo,
  campoSeleccion,
  confirmar,
  manejarEnvio,
  mostrarErrorGeneral,
} from '../formularios.js?v=3';
import { iniciarPagina } from '../layout.js?v=3';
import {
  actualizarConsulta,
  crearElemento,
  esMomentoFuturo,
  fechaHoraFuturaPorDefecto,
  formatearCop,
  formatearFecha,
  formatearHora,
  hoyIso,
  leerConsulta,
  precioACentavos,
} from '../utilidades.js?v=3';

const ESTADOS_PEDIDO = [
  ['pendiente', 'Pendiente'],
  ['en_preparacion', 'En preparación'],
  ['entregado', 'Entregado'],
  ['pagado', 'Pagado'],
  ['cancelado', 'Cancelado'],
];

const ESTADOS_VALIDOS = new Set(ESTADOS_PEDIDO.map(([valor]) => valor));

function totalEnCentavos(pedido) {
  return precioACentavos(pedido.total) ?? 0;
}

function etiquetaMesa(mesaId, mesas) {
  const mesa = mesas.find((item) => item.id === Number(mesaId));

  return mesa ? `Mesa ${mesa.numero}` : `Mesa #${mesaId}`;
}

function filtrosPedidos(filtros, mesas, recargar) {
  return crearElemento(
    'form',
    {
      class: 'filtros',
      role: 'search',
      onsubmit: (evento) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        filtros.fecha = formulario.elements.fecha.value;
        filtros.mesa_id = formulario.elements.mesa_id.value;
        filtros.estado = formulario.elements.estado.value;
        actualizarConsulta({ ...filtros });
        recargar();
      },
    },
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-pedidos-fecha' }, 'Fecha'),
      crearElemento('input', { class: 'campo__control', id: 'filtro-pedidos-fecha', name: 'fecha', type: 'date', value: filtros.fecha }),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-pedidos-mesa' }, 'Mesa'),
      crearElemento(
        'select',
        { class: 'campo__control', id: 'filtro-pedidos-mesa', name: 'mesa_id' },
        crearElemento('option', { value: '', selected: filtros.mesa_id === '' }, 'Todas las mesas'),
        ...mesas.map((mesa) => crearElemento('option', { value: mesa.id, selected: String(mesa.id) === String(filtros.mesa_id) }, `Mesa ${mesa.numero}`)),
      ),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-pedidos-estado' }, 'Estado'),
      crearElemento(
        'select',
        { class: 'campo__control', id: 'filtro-pedidos-estado', name: 'estado' },
        crearElemento('option', { value: '', selected: filtros.estado === '' }, 'Todos'),
        ESTADOS_PEDIDO.map(([valor, texto]) => crearElemento('option', { value: valor, selected: valor === filtros.estado }, texto)),
      ),
    ),
    crearElemento('button', { type: 'submit', class: 'boton boton--secundario' }, 'Filtrar'),
  );
}

function filaPedido(pedido, mesas, productos, recargar) {
  return crearElemento(
    'tr',
    {},
    crearElemento('td', { dataset: { titulo: 'Pedido' } }, crearElemento('strong', {}, `#${pedido.id}`)),
    crearElemento('td', { dataset: { titulo: 'Fecha y hora' } }, `${formatearFecha(pedido.fecha)} · ${formatearHora(pedido.hora)}`),
    crearElemento('td', { dataset: { titulo: 'Mesa' } }, etiquetaMesa(pedido.mesa_id, mesas)),
    crearElemento('td', { dataset: { titulo: 'Ítems' } }, pedido.detalles?.length ?? 0),
    crearElemento('td', { dataset: { titulo: 'Total' }, class: 'celda-precio' }, formatearCop(totalEnCentavos(pedido))),
    crearElemento('td', { dataset: { titulo: 'Estado' } }, insignia(pedido.estado)),
    crearElemento(
      'td',
      { dataset: { titulo: 'Acciones' }, class: 'tabla__acciones' },
      crearBoton('Ver detalle', {
        variante: 'texto',
        alHacerClic: () => abrirDetallePedido(pedido, mesas, productos, recargar),
      }),
    ),
  );
}

function abrirFormularioPedido(mesas, productos, recargar) {
  const defecto = fechaHoraFuturaPorDefecto();
  const alerta = alertaGeneral();
  const resumenTotal = crearElemento('strong', { class: 'total-pedido__valor' }, formatearCop(0));
  const lineas = crearElemento('div', { class: 'selector-productos' });
  const cantidades = new Map();

  const calcularTotal = () => {
    let total = 0;

    for (const producto of productos) {
      const cantidad = Number(cantidades.get(producto.id) ?? 0);
      const centavos = precioACentavos(producto.precio);

      if (Number.isInteger(cantidad) && cantidad > 0 && centavos !== null) {
        total += centavos * cantidad;
      }
    }

    resumenTotal.textContent = formatearCop(total);

    return total;
  };

  if (productos.length === 0) {
    lineas.append(estadoVacio('No hay productos disponibles', 'Active productos en el catálogo antes de crear un pedido.'));
  } else {
    lineas.append(
      ...productos.map((producto) => {
        const idControl = `cantidad-producto-${producto.id}`;
        const input = crearElemento('input', {
          class: 'campo__control cantidad-producto',
          id: idControl,
          name: `producto_${producto.id}`,
          type: 'number',
          min: 0,
          max: 100,
          step: 1,
          value: 0,
          inputmode: 'numeric',
          'aria-label': `Cantidad de ${producto.nombre}`,
        });
        cantidades.set(producto.id, 0);
        input.addEventListener('input', () => {
          cantidades.set(producto.id, Number(input.value));
          calcularTotal();
        });

        return crearElemento(
          'div',
          { class: 'selector-producto' },
          crearElemento(
            'div',
            { class: 'selector-producto__datos' },
            crearElemento('strong', {}, producto.nombre),
            crearElemento('span', { class: 'texto-suave' }, formatearCop(precioACentavos(producto.precio) ?? 0)),
          ),
          crearElemento('label', { class: 'selector-producto__cantidad', for: idControl }, 'Cantidad', input),
        );
      }),
    );
  }

  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    crearElemento(
      'div',
      { class: 'rejilla-campos' },
      campoSeleccion({
        nombre: 'mesa_id',
        etiqueta: 'Mesa',
        seleccionado: '',
        requerido: true,
        opciones: [
          { valor: '', texto: 'Seleccione una mesa' },
          ...mesas
            .filter((mesa) => mesa.estado !== 'fuera_servicio')
            .map((mesa) => ({ valor: mesa.id, texto: `Mesa ${mesa.numero} · ${mesa.capacidad} personas` })),
        ],
      }),
      campo({
        nombre: 'fecha',
        etiqueta: 'Fecha',
        tipo: 'date',
        valor: defecto.fecha,
        requerido: true,
        atributos: { min: hoyIso() },
      }),
      campo({
        nombre: 'hora',
        etiqueta: 'Hora',
        tipo: 'time',
        valor: defecto.hora,
        requerido: true,
        atributos: { step: 60 },
      }),
    ),
    crearElemento(
      'section',
      { class: 'selector-productos__seccion', 'aria-labelledby': 'titulo-seleccion-productos' },
      crearElemento('h3', { id: 'titulo-seleccion-productos' }, 'Productos del pedido'),
      crearElemento('p', { class: 'texto-suave' }, 'Indique la cantidad de cada producto. El total se calcula en centavos.'),
      lineas,
    ),
    crearElemento(
      'div',
      { class: 'total-pedido' },
      crearElemento('span', {}, 'Total del pedido'),
      resumenTotal,
    ),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, 'Crear pedido'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: 'Nuevo pedido',
    descripcion: 'Seleccione la mesa, el horario y los productos que se preparan.',
    contenido: formulario,
  });

  manejarEnvio(formulario, alerta, async (valores) => {
    if (!esMomentoFuturo(valores.fecha, valores.hora)) {
      mostrarErrorGeneral(alerta, 'La fecha y la hora del pedido no pueden estar en el pasado.');
      return;
    }

    const items = [];

    for (const producto of productos) {
      const cantidad = Number(cantidades.get(producto.id) ?? 0);

      if (Number.isInteger(cantidad) && cantidad > 0) {
        items.push({ producto_id: producto.id, cantidad });
      }
    }

    if (items.length === 0) {
      mostrarErrorGeneral(alerta, 'Seleccione al menos un producto con cantidad mayor que cero.');
      return;
    }

    const cuerpo = {
      mesa_id: Number(valores.mesa_id),
      fecha: valores.fecha,
      hora: valores.hora,
      items,
    };
    const respuesta = await clientePedidos.post('/pedidos', cuerpo);

    dialogo.close();
    await recargar();
    notificar(respuesta.mensaje || 'Pedido creado correctamente.');
  });
}

function filaDetalle(detalle, pedido, recargar, alActualizar) {
  const editable = pedido.estado === 'pendiente';
  const controlCantidad = crearElemento('input', {
    class: 'campo__control cantidad-detalle',
    type: 'number',
    min: 1,
    max: 100,
    step: 1,
    value: detalle.cantidad,
    disabled: !editable,
    'aria-label': `Cantidad de ${detalle.nombre_producto}`,
  });

  const acciones = [];

  if (editable) {
    acciones.push(
      crearBoton('Guardar', {
        variante: 'texto',
        alHacerClic: async () => {
          const cantidad = Number(controlCantidad.value);

          if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
            controlCantidad.setAttribute('aria-invalid', 'true');
            controlCantidad.focus();
            return;
          }

          try {
            const { data: actualizado } = await clientePedidos.put(`/pedidos/${pedido.id}/items/${detalle.id}`, { cantidad });
            notificar('Ítem actualizado correctamente.');
            alActualizar(actualizado);
            recargar();
          } catch (error) {
            notificar(error.message, 'error');
          }
        },
      }),
      crearBoton('Quitar', {
        variante: 'peligro-texto',
        alHacerClic: async () => {
          const aceptado = await confirmar({
            titulo: 'Quitar producto',
            mensaje: `Se quitará “${detalle.nombre_producto}” del pedido.`,
            textoBoton: 'Quitar producto',
            peligrosa: true,
          });

          if (aceptado) {
            try {
              const { data: actualizado } = await clientePedidos.delete(`/pedidos/${pedido.id}/items/${detalle.id}`);
              notificar('Ítem eliminado correctamente.');
              alActualizar(actualizado);
              recargar();
            } catch (error) {
              notificar(error.message, 'error');
            }
          }
        },
      }),
    );
  }

  return crearElemento(
    'tr',
    {},
    crearElemento('td', { dataset: { titulo: 'Producto' } }, detalle.nombre_producto),
    crearElemento('td', { dataset: { titulo: 'Cantidad' } }, editable ? controlCantidad : detalle.cantidad),
    crearElemento('td', { dataset: { titulo: 'Precio unitario' } }, formatearCop(precioACentavos(detalle.precio_unitario) ?? 0)),
    crearElemento('td', { dataset: { titulo: 'Subtotal' }, class: 'celda-precio' }, formatearCop(precioACentavos(detalle.subtotal) ?? 0)),
    crearElemento('td', { dataset: { titulo: 'Acciones' }, class: 'tabla__acciones' }, crearElemento('div', { class: 'acciones-tabla' }, acciones)),
  );
}

function seccionAgregarItem(pedido, productos, alActualizar) {
  if (pedido.estado !== 'pendiente') {
    return null;
  }

  if (productos.length === 0) {
    return crearElemento('p', { class: 'nota-formulario' }, 'No hay productos disponibles para agregar.');
  }

  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario formulario--item' },
    alerta,
    crearElemento(
      'div',
      { class: 'rejilla-campos' },
      campoSeleccion({
        nombre: 'producto_id',
        etiqueta: 'Producto',
        requerido: true,
        opciones: [
          { valor: '', texto: 'Seleccione un producto' },
          ...productos.map((producto) => ({ valor: producto.id, texto: `${producto.nombre} · ${formatearCop(precioACentavos(producto.precio) ?? 0)}` })),
        ],
      }),
      campo({
        nombre: 'cantidad',
        etiqueta: 'Cantidad',
        tipo: 'number',
        valor: 1,
        requerido: true,
        atributos: { min: 1, max: 100, step: 1, inputmode: 'numeric' },
      }),
    ),
    crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, 'Agregar producto'),
  );

  manejarEnvio(formulario, alerta, async (valores) => {
    const { data: actualizado } = await clientePedidos.post(`/pedidos/${pedido.id}/items`, {
      producto_id: Number(valores.producto_id),
      cantidad: Number(valores.cantidad),
    });

    notificar('Ítem agregado correctamente.');
    alActualizar(actualizado);
  });

  return formulario;
}

function abrirDetallePedido(pedidoInicial, mesas, productos, recargar) {
  let pedido = pedidoInicial;
  const contenido = crearElemento('div', { class: 'detalle-pedido' });
  const dialogo = abrirDialogo({
    titulo: `Pedido #${pedido.id}`,
    descripcion: `${etiquetaMesa(pedido.mesa_id, mesas)} · ${formatearFecha(pedido.fecha)} a las ${formatearHora(pedido.hora)}`,
    contenido,
  });

  function pintarDetalle() {
    const selectorEstado = crearElemento(
      'select',
      { class: 'campo__control', id: `estado-pedido-${pedido.id}`, 'aria-label': 'Estado del pedido' },
      ESTADOS_PEDIDO.map(([valor, texto]) => crearElemento('option', { value: valor, selected: valor === pedido.estado }, texto)),
    );
    const alertaEstado = alertaGeneral();

    const formularioEstado = crearElemento(
      'form',
      { class: 'cambio-estado' },
      alertaEstado,
      crearElemento('label', { class: 'campo__etiqueta', for: `estado-pedido-${pedido.id}` }, 'Estado del pedido'),
      selectorEstado,
      crearElemento('button', { type: 'submit', class: 'boton boton--secundario' }, 'Actualizar estado'),
    );

    manejarEnvio(formularioEstado, alertaEstado, async () => {
      const nuevoEstado = selectorEstado.value;

      if (nuevoEstado === 'cancelado' && pedido.estado !== 'cancelado') {
        const aceptado = await confirmar({
          titulo: 'Cancelar pedido',
          mensaje: `El pedido #${pedido.id} quedará cancelado.`,
          textoBoton: 'Cancelar pedido',
          peligrosa: true,
        });

        if (!aceptado) {
          selectorEstado.value = pedido.estado;
          return;
        }
      }

      const { data: actualizado } = await clientePedidos.patch(`/pedidos/${pedido.id}/estado`, { estado: nuevoEstado });
      pedido = actualizado;
      notificar('Estado del pedido actualizado.');
      pintarDetalle();
      recargar();
    });

    const items = pedido.detalles ?? [];
    const tablaItems = items.length === 0
      ? estadoVacio('Este pedido no tiene productos', 'Agregue productos mientras el pedido esté pendiente.')
      : tabla(
          [
            { etiqueta: 'Producto' },
            { etiqueta: 'Cantidad' },
            { etiqueta: 'Precio unitario' },
            { etiqueta: 'Subtotal' },
            { etiqueta: 'Acciones' },
          ],
          items.map((detalle) => filaDetalle(detalle, pedido, recargar, (actualizado) => { pedido = actualizado; pintarDetalle(); })),
          { descripcion: 'Productos del pedido', etiqueta: `Ítems del pedido ${pedido.id}` },
        );

    contenido.replaceChildren(
      crearElemento(
        'div',
        { class: 'detalle-pedido__cabecera' },
        insignia(pedido.estado),
        crearElemento(
          'div',
          { class: 'total-pedido' },
          crearElemento('span', {}, 'Total'),
          crearElemento('strong', { class: 'total-pedido__valor' }, formatearCop(totalEnCentavos(pedido))),
        ),
      ),
      formularioEstado,
      crearElemento('h3', {}, 'Productos'),
      tablaItems,
      seccionAgregarItem(pedido, productos, (actualizado) => { pedido = actualizado; pintarDetalle(); }),
    );
  }

  pintarDetalle();
}

export function paginaPedidos() {
  const vista = iniciarPagina({ seccion: 'pedidos', titulo: 'Pedidos' });

  if (!vista) {
    return;
  }

  const consulta = leerConsulta();
  const filtros = {
    fecha: consulta.get('fecha') ?? '',
    mesa_id: /^\d+$/.test(consulta.get('mesa_id') ?? '') ? consulta.get('mesa_id') : '',
    estado: ESTADOS_VALIDOS.has(consulta.get('estado')) ? consulta.get('estado') : '',
  };
  let mesasCatalogo = [];
  let productosCatalogo = [];

  async function recargar() {
    vista.setAttribute('aria-busy', 'true');

    try {
      const [resultadoPedidos, resultadoMesas, resultadoProductos] = await Promise.allSettled([
        clientePedidos.get('/pedidos', filtros),
        clienteReservas.get('/mesas'),
        clienteProductos.get('/productos', { disponible: 'true' }),
      ]);
      const pedidos = resultadoPedidos.status === 'fulfilled' ? resultadoPedidos.value.data : null;
      const mesas = resultadoMesas.status === 'fulfilled' ? resultadoMesas.value.data : [];
      const productos = resultadoProductos.status === 'fulfilled' ? resultadoProductos.value.data : [];
      mesasCatalogo = mesas;
      productosCatalogo = productos;

      if (resultadoPedidos.status === 'rejected') {
        vista.replaceChildren(errorServicio('pedidos', resultadoPedidos.reason, recargar));
        return;
      }

      const puedeCrear = mesas.some((mesa) => mesa.estado !== 'fuera_servicio') && productos.length > 0;
      const lista = pedidos.length === 0
        ? estadoVacio('No hay pedidos para mostrar', 'Ajuste los filtros o cree un nuevo pedido.')
        : tabla(
            [
              { etiqueta: 'Pedido' },
              { etiqueta: 'Fecha y hora' },
              { etiqueta: 'Mesa' },
              { etiqueta: 'Ítems' },
              { etiqueta: 'Total' },
              { etiqueta: 'Estado' },
              { etiqueta: 'Acciones' },
            ],
            pedidos.map((pedido) => filaPedido(pedido, mesas, productos, recargar)),
            { descripcion: 'Pedidos del restaurante', etiqueta: 'Listado de pedidos' },
          );

      vista.replaceChildren(
        crearElemento(
          'section',
          { class: 'pagina' },
          crearElemento(
            'header',
            { class: 'pagina__cabecera' },
            crearElemento(
              'div',
              { class: 'pagina__titulo' },
              crearElemento('h1', {}, 'Pedidos'),
              crearElemento('p', { class: 'texto-suave' }, 'Coordine la preparación, los productos y el total de cada mesa.'),
            ),
            crearBoton('Nuevo pedido', {
              variante: 'primario',
              iconoNombre: 'mas',
              disabled: !puedeCrear,
              alHacerClic: () => abrirFormularioPedido(mesas, productos, recargar),
            }),
          ),
          filtrosPedidos(filtros, mesas, recargar),
          crearElemento(
            'section',
            { class: 'panel panel--tabla', 'aria-labelledby': 'titulo-listado-pedidos' },
            crearElemento(
              'header',
              { class: 'panel__cabecera' },
              crearElemento('h2', { id: 'titulo-listado-pedidos' }, 'Pedidos de sala'),
              crearElemento('span', { class: 'contador' }, `${pedidos.length} ${pedidos.length === 1 ? 'pedido' : 'pedidos'}`),
            ),
            lista,
          ),
        ),
      );
    } finally {
      vista.removeAttribute('aria-busy');
    }
  }

  recargar().then(() => {
    if (consulta.get('nuevo')) {
      actualizarConsulta({ nuevo: '' });
      const puedeAbrir = mesasCatalogo.some((mesa) => mesa.estado !== 'fuera_servicio') && productosCatalogo.length > 0;

      if (puedeAbrir) {
        abrirFormularioPedido(mesasCatalogo, productosCatalogo, recargar);
      }
    }
  });
}
