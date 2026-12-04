import { clientePedidos, clienteProductos, clienteReservas } from '../api.js?v=4';
import {
  errorServicio,
  estadoVacio,
  icono,
  insignia,
  seccionPanel,
} from '../componentes.js?v=5';
import { iniciarPagina, pintarPagina } from '../layout.js?v=5';
import {
  crearElemento,
  esMomentoFuturo,
  etiquetaMesa,
  formatearCop,
  formatearFecha,
  formatearFechaHora,
  formatearHora,
  hoyIso,
  precioACentavos,
  reservasDeFecha,
} from '../utilidades.js?v=4';

export function valorDe(promesa) {
  return promesa.status === 'fulfilled' ? promesa.value?.data ?? null : null;
}

function errorDe(promesa) {
  return promesa.status === 'rejected' ? promesa.reason : null;
}

async function cargarDatosDeReservas() {
  // El listado completo de reservas ya está en memoria: las de hoy se derivan de ahí
  // y así el panel no muestra dos fuentes de verdad para el mismo dato.
  const [mesas, reservas] = await Promise.allSettled([
    clienteReservas.get('/mesas'),
    clienteReservas.get('/reservas'),
  ]);

  return { mesas, reservas };
}

async function cargarDatosDeProductos() {
  const [productos] = await Promise.allSettled([
    clienteProductos.get('/productos', { disponible: 'true' }),
  ]);

  return { productos };
}

async function cargarDatosDePedidos() {
  const fecha = hoyIso();
  const [pendientes, preparando, pedidosHoy] = await Promise.allSettled([
    clientePedidos.get('/pedidos', { estado: 'pendiente' }),
    clientePedidos.get('/pedidos', { estado: 'en_preparacion' }),
    clientePedidos.get('/pedidos', { fecha }),
  ]);

  return { pendientes, preparando, pedidosHoy };
}

function filaResumen(etiqueta, valor, clase = '') {
  return crearElemento(
    'div',
    { class: `fila-resumen ${clase}`.trim() },
    crearElemento('span', {}, etiqueta),
    crearElemento('strong', {}, valor),
  );
}

function tarjetaIndicador({ etiqueta, valor, detalle, variante, iconoNombre, enlace }) {
  return crearElemento(
    'a',
    { class: `tarjeta-dato tarjeta-dato--${variante}`, href: enlace },
    crearElemento(
      'span',
      { class: `tarjeta-dato__icono tarjeta-dato__icono--${variante}` },
      icono(iconoNombre),
    ),
    crearElemento(
      'span',
      { class: 'tarjeta-dato__contenido' },
      crearElemento('span', { class: 'tarjeta-dato__etiqueta' }, etiqueta),
      crearElemento('strong', { class: 'tarjeta-dato__valor' }, valor),
      crearElemento('span', { class: 'tarjeta-dato__detalle' }, detalle),
    ),
  );
}

function lineaReserva(reserva, mesas) {
  return crearElemento(
    'article',
    { class: 'linea-dato' },
    crearElemento('span', { class: 'linea-dato__avatar', 'aria-hidden': 'true' }, icono('persona')),
    crearElemento(
      'div',
      { class: 'linea-dato__principal' },
      crearElemento('strong', {}, reserva.nombre_cliente),
      crearElemento('span', {}, `${reserva.cantidad_personas} ${reserva.cantidad_personas === 1 ? 'persona' : 'personas'} · ${etiquetaMesa(reserva.mesa_id, mesas, reserva.mesa)}`),
    ),
    crearElemento(
      'div',
      { class: 'linea-dato__secundario' },
      crearElemento('span', {}, formatearHora(reserva.hora)),
      insignia(reserva.estado),
    ),
  );
}

function lineaPedido(pedido, mesas) {
  const centavos = precioACentavos(pedido.total) ?? 0;

  return crearElemento(
    'article',
    { class: 'linea-dato' },
    crearElemento(
      'div',
      { class: 'linea-dato__principal' },
      crearElemento('strong', {}, `Pedido #${pedido.id}`),
      crearElemento('span', {}, `${etiquetaMesa(pedido.mesa_id, mesas)} · ${pedido.detalles?.length ?? 0} ítems`),
    ),
    crearElemento(
      'div',
      { class: 'linea-dato__secundario' },
      crearElemento('strong', { class: 'linea-dato__precio' }, formatearCop(centavos)),
      insignia(pedido.estado),
    ),
  );
}

function panelMesas(mesas, error) {
  if (error) {
    return errorServicio('mesas y reservas', error);
  }

  const lista = mesas ?? [];
  const estados = [
    ['disponible', 'Disponibles'],
    ['reservada', 'Reservadas'],
    ['ocupada', 'Ocupadas'],
    ['fuera_servicio', 'Fuera de servicio'],
  ];
  const total = lista.length;

  return crearElemento(
    'div',
    { class: 'rejilla-estados' },
    estados.map(([estado, etiqueta]) => {
      const cantidad = lista.filter((mesa) => mesa.estado === estado).length;
      const porcentaje = total === 0 ? 0 : Math.round((cantidad / total) * 100);

      return crearElemento(
        'a',
        { class: `estado-mesa estado-mesa--${estado}`, href: `mesas.html?estado=${estado}` },
        crearElemento('span', {}, etiqueta),
        crearElemento('strong', {}, cantidad),
        crearElemento(
          'span',
          { class: 'estado-mesa__barra', 'aria-hidden': 'true' },
          crearElemento('span', { style: `--porcentaje: ${porcentaje}%` }),
        ),
        crearElemento('small', {}, `${porcentaje}% del total`),
      );
    }),
  );
}

function panelReservasHoy(reservas, mesas, error) {
  if (error) {
    return errorServicio('reservas', error);
  }

  const lista = reservas ?? [];

  if (lista.length === 0) {
    return estadoVacio('No hay reservas para hoy', 'Las nuevas reservas aparecerán aquí.');
  }

  return crearElemento('div', { class: 'lista-datos' }, lista.map((reserva) => lineaReserva(reserva, mesas)));
}

function panelPedidosActivos(pendientes, preparando, mesas, errores) {
  if (errores.length > 0) {
    return errorServicio('pedidos', errores[0]);
  }

  const lista = [...(pendientes ?? []), ...(preparando ?? [])]
    .sort((a, b) => String(`${b.fecha}T${b.hora}`).localeCompare(String(`${a.fecha}T${a.hora}`)));

  if (lista.length === 0) {
    return estadoVacio('La cocina está al día', 'No hay pedidos pendientes ni en preparación.');
  }

  return crearElemento('div', { class: 'lista-datos' }, lista.map((pedido) => lineaPedido(pedido, mesas)));
}

function panelProximas(reservas, mesas, error) {
  if (error) {
    return errorServicio('reservas', error);
  }

  const fechaHoy = hoyIso();
  const lista = (reservas ?? [])
    .filter((reserva) => reserva.fecha >= fechaHoy && esMomentoFuturo(reserva.fecha, reserva.hora) && ['pendiente', 'confirmada'].includes(reserva.estado))
    .sort((a, b) => String(`${a.fecha}T${a.hora}`).localeCompare(String(`${b.fecha}T${b.hora}`)))
    .slice(0, 6);

  if (lista.length === 0) {
    return estadoVacio('No hay reservas próximas', 'Las reservas confirmadas se mostrarán aquí.');
  }

  return crearElemento(
    'div',
    { class: 'lista-datos' },
    lista.map((reserva) =>
      crearElemento(
        'article',
        { class: 'linea-dato' },
        crearElemento(
          'div',
          { class: 'linea-dato__principal' },
          crearElemento('strong', {}, reserva.nombre_cliente),
          crearElemento('span', {}, `${etiquetaMesa(reserva.mesa_id, mesas, reserva.mesa)} · ${reserva.cantidad_personas} personas`),
        ),
        crearElemento(
          'div',
          { class: 'linea-dato__secundario' },
          crearElemento('span', {}, formatearFechaHora(reserva.fecha, reserva.hora)),
          insignia(reserva.estado),
        ),
      ),
    ),
  );
}

function panelActividad(reservas, pedidos, mesas, errorReservas, errorPedidos) {
  if (errorReservas && errorPedidos) {
    return errorServicio('actividad reciente', errorReservas);
  }

  const actividadReservas = (reservas ?? []).map((reserva) => ({
    tipo: 'Reserva',
    fecha: reserva.fecha,
    hora: reserva.hora,
    titulo: reserva.nombre_cliente,
    detalle: etiquetaMesa(reserva.mesa_id, mesas, reserva.mesa),
    estado: reserva.estado,
  }));
  const actividadPedidos = (pedidos ?? []).map((pedido) => ({
    tipo: 'Pedido',
    fecha: pedido.fecha,
    hora: pedido.hora,
    titulo: `Pedido #${pedido.id}`,
    detalle: etiquetaMesa(pedido.mesa_id, mesas),
    estado: pedido.estado,
  }));
  const actividad = [...actividadReservas, ...actividadPedidos]
    .sort((a, b) => String(`${b.fecha}T${b.hora}`).localeCompare(String(`${a.fecha}T${a.hora}`)))
    .slice(0, 8);

  if (actividad.length === 0) {
    return estadoVacio('Todavía no hay actividad', 'Los movimientos del día aparecerán en esta lista.');
  }

  return crearElemento(
    'ol',
    { class: 'linea-tiempo' },
    actividad.map((evento) =>
      crearElemento(
        'li',
        {},
        crearElemento('span', { class: 'linea-tiempo__marca', 'aria-hidden': 'true' }),
        crearElemento(
          'div',
          { class: 'linea-tiempo__contenido' },
          crearElemento('div', { class: 'linea-tiempo__cabecera' }, crearElemento('strong', {}, evento.tipo), insignia(evento.estado)),
          crearElemento('span', {}, evento.titulo),
          crearElemento('small', { class: 'texto-suave' }, `${evento.detalle} · ${formatearFecha(evento.fecha)} ${formatearHora(evento.hora)}`),
        ),
      ),
    ),
  );
}

function construirPanel(datos) {
  const reservas = datos.reservas;
  const productos = datos.productos;
  const pedidos = datos.pedidos;

  const mesas = valorDe(reservas.mesas);
  const errorReservas = errorDe(reservas.reservas);
  const todasReservas = valorDe(reservas.reservas) ?? [];
  const reservasHoy = errorReservas ? null : reservasDeFecha(todasReservas, hoyIso());
  const productosDisponibles = valorDe(productos.productos);
  const pedidosPendientes = valorDe(pedidos.pendientes);
  const pedidosPreparando = valorDe(pedidos.preparando);
  const pedidosHoy = valorDe(pedidos.pedidosHoy);

  const totalMesas = mesas?.length ?? 0;
  const mesasDisponibles = mesas?.filter((mesa) => mesa.estado === 'disponible').length;
  const totalPedidosActivos = (pedidosPendientes?.length ?? 0) + (pedidosPreparando?.length ?? 0);

  return crearElemento(
    'section',
    { class: 'pagina' },
    crearElemento(
      'header',
      { class: 'portada' },
      crearElemento(
        'div',
        { class: 'portada__contenido' },
        crearElemento('span', { class: 'portada__fecha' }, `Turno del ${formatearFecha(hoyIso())}`),
        crearElemento('h1', {}, 'La casa, en marcha'),
        crearElemento('p', {}, 'Una lectura rápida de mesas, reservas y cocina para abrir el servicio con criterio.'),
      ),
      crearElemento(
        'div',
        { class: 'portada__acciones' },
        crearElemento('a', { class: 'boton boton--primario', href: 'reservas.html?nueva=1' }, 'Nueva reserva'),
        crearElemento('a', { class: 'boton boton--claro', href: 'pedidos.html?nuevo=1' }, 'Nuevo pedido'),
      ),
    ),

    crearElemento(
      'div',
      { class: 'tarjetas-resumen' },
      tarjetaIndicador({
        etiqueta: 'Reservas de hoy',
        valor: reservasHoy === null ? '—' : reservasHoy.length,
        detalle: reservasHoy === null ? 'Servicio no disponible' : 'Agenda del día',
        variante: 'dorado',
        iconoNombre: 'calendario',
        enlace: 'reservas.html?fecha=' + hoyIso(),
      }),
      tarjetaIndicador({
        etiqueta: 'Mesas libres',
        valor: mesasDisponibles === undefined ? '—' : mesasDisponibles,
        detalle: mesasDisponibles === undefined ? 'Servicio no disponible' : `de ${totalMesas} mesas`,
        variante: 'verde',
        iconoNombre: 'mesa',
        enlace: 'mesas.html?estado=disponible',
      }),
      tarjetaIndicador({
        etiqueta: 'Cocina activa',
        valor: pedidosPendientes === null ? '—' : totalPedidosActivos,
        detalle: pedidosPendientes === null ? 'Servicio no disponible' : 'Pendientes y en preparación',
        variante: 'magenta',
        iconoNombre: 'fuego',
        enlace: 'pedidos.html?estado=pendiente',
      }),
      tarjetaIndicador({
        etiqueta: 'Menú disponible',
        valor: productosDisponibles === null ? '—' : productosDisponibles.length,
        detalle: productosDisponibles === null ? 'Servicio no disponible' : 'Productos para pedir',
        variante: 'azul',
        iconoNombre: 'producto',
        enlace: 'productos.html?disponible=true',
      }),
    ),

    crearElemento(
      'div',
      { class: 'tablero' },
      seccionPanel('Estado de las mesas', panelMesas(mesas, errorDe(reservas.mesas)), { id: 'titulo-mesas' }),
      seccionPanel('Reservas de hoy', panelReservasHoy(reservasHoy, mesas, errorReservas), { id: 'titulo-reservas-hoy' }),
      seccionPanel('Pedidos de cocina', panelPedidosActivos(pedidosPendientes, pedidosPreparando, mesas, [errorDe(pedidos.pendientes), errorDe(pedidos.preparando)].filter(Boolean)), { id: 'titulo-pedidos-activos' }),
      seccionPanel('Próximas reservas', panelProximas(todasReservas, mesas, errorReservas), { id: 'titulo-proximas' }),
      seccionPanel(
        'Actividad reciente',
        panelActividad(todasReservas, pedidosHoy, mesas, errorReservas, errorDe(pedidos.pedidosHoy)),
        { id: 'titulo-actividad', clase: 'panel--ancho' },
      ),
    ),
  );
}

export function paginaInicio() {
  const vista = iniciarPagina({ seccion: 'inicio', titulo: 'Inicio' });

  if (!vista) {
    return;
  }

  pintarPagina(vista, async () => {
    const [resultadoReservas, resultadoProductos, resultadoPedidos] = await Promise.allSettled([
      cargarDatosDeReservas(),
      cargarDatosDeProductos(),
      cargarDatosDePedidos(),
    ]);

    const datos = {
      reservas: resultadoReservas.status === 'fulfilled' ? resultadoReservas.value : {
        mesas: { status: 'rejected', reason: resultadoReservas.reason },
        reservas: { status: 'rejected', reason: resultadoReservas.reason },
      },
      productos: resultadoProductos.status === 'fulfilled' ? resultadoProductos.value : {
        productos: { status: 'rejected', reason: resultadoProductos.reason },
      },
      pedidos: resultadoPedidos.status === 'fulfilled' ? resultadoPedidos.value : {
        pendientes: { status: 'rejected', reason: resultadoPedidos.reason },
        preparando: { status: 'rejected', reason: resultadoPedidos.reason },
        pedidosHoy: { status: 'rejected', reason: resultadoPedidos.reason },
      },
    };

    return construirPanel(datos);
  });
}
