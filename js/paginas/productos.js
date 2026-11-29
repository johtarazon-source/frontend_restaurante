import { clienteProductos } from '../api.js?v=3';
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
  campoArea,
  campoCasilla,
  campoSeleccion,
  confirmar,
  ejecutarAccion,
  manejarEnvio,
  mostrarErrores,
} from '../formularios.js?v=3';
import { iniciarPagina } from '../layout.js?v=3';
import {
  actualizarConsulta,
  crearElemento,
  debounce,
  formatearPrecio,
  leerConsulta,
  precioACentavos,
} from '../utilidades.js?v=3';

function panelCategorias(categorias, error, recargar) {
  if (error) {
    return errorServicio('categorías', error, recargar);
  }

  if (categorias.length === 0) {
    return estadoVacio('No hay categorías', 'Cree una categoría para organizar el menú.');
  }

  return crearElemento(
    'ul',
    { class: 'lista-categorias' },
    categorias.map((categoria) =>
      crearElemento(
        'li',
        { class: 'categoria' },
        crearElemento(
          'div',
          { class: 'categoria__contenido' },
          crearElemento('strong', {}, categoria.nombre),
          crearElemento('span', { class: 'texto-suave' }, `${categoria.productos_count} ${categoria.productos_count === 1 ? 'producto' : 'productos'}`),
          categoria.descripcion ? crearElemento('small', {}, categoria.descripcion) : null,
        ),
        crearElemento(
          'div',
          { class: 'categoria__acciones' },
          crearBoton('Editar', {
            variante: 'texto',
            iconoNombre: 'lapiz',
            alHacerClic: () => abrirFormularioCategoria(categoria, recargar),
          }),
          crearBoton('Eliminar', {
            variante: 'peligro-texto',
            iconoNombre: 'basura',
            alHacerClic: async () => {
              const aceptado = await confirmar({
                titulo: 'Eliminar categoría',
                mensaje: `Se eliminará “${categoria.nombre}”. Solo es posible si no tiene productos asociados.`,
                textoBoton: 'Eliminar categoría',
                peligrosa: true,
              });

              if (aceptado) {
                await ejecutarAccion(() => clienteProductos.delete(`/categorias/${categoria.id}`), recargar);
              }
            },
          }),
        ),
      ),
    ),
  );
}

function filaProducto(producto, categorias, recargar) {
  const disponibilidad = crearBoton(
    producto.disponible ? 'Marcar agotado' : 'Marcar disponible',
    {
      variante: producto.disponible ? 'secundario' : 'primario',
      alHacerClic: async () => {
        await ejecutarAccion(
          () => clienteProductos.patch(`/productos/${producto.id}/disponibilidad`, { disponible: !producto.disponible }),
          recargar,
        );
      },
    },
  );

  return crearElemento(
    'tr',
    {},
    crearElemento(
      'td',
      { dataset: { titulo: 'Producto' } },
      crearElemento('strong', {}, producto.nombre),
      producto.descripcion ? crearElemento('small', { class: 'celda-secundaria' }, producto.descripcion) : null,
    ),
    crearElemento('td', { dataset: { titulo: 'Categoría' } }, producto.categoria?.nombre ?? `Categoría #${producto.categoria_id}`),
    crearElemento('td', { dataset: { titulo: 'Precio' }, class: 'celda-precio' }, formatearPrecio(producto.precio)),
    crearElemento('td', { dataset: { titulo: 'Disponibilidad' } }, insignia(producto.disponible ? 'disponible' : 'agotado', producto.disponible ? 'Disponible' : 'Agotado')),
    crearElemento(
      'td',
      { dataset: { titulo: 'Acciones' }, class: 'tabla__acciones' },
      crearElemento(
        'div',
        { class: 'acciones-tabla' },
        crearBoton('Editar', { variante: 'texto', iconoNombre: 'lapiz', alHacerClic: () => abrirFormularioProducto(producto, categorias, recargar) }),
        disponibilidad,
        crearBoton('Eliminar', {
          variante: 'peligro-texto',
          iconoNombre: 'basura',
          alHacerClic: async () => {
            const aceptado = await confirmar({
              titulo: 'Eliminar producto',
              mensaje: `Se eliminará “${producto.nombre}” del menú. Esta acción no se puede deshacer.`,
              textoBoton: 'Eliminar producto',
              peligrosa: true,
            });

            if (aceptado) {
              await ejecutarAccion(() => clienteProductos.delete(`/productos/${producto.id}`), recargar);
            }
          },
        }),
      ),
    ),
  );
}

function panelProductos(productos, categorias, error, recargar) {
  if (error) {
    return errorServicio('productos', error, recargar);
  }

  if (productos.length === 0) {
    return estadoVacio('No hay productos para mostrar', 'Ajuste los filtros o agregue un producto al menú.');
  }

  return tabla(
    [
      { etiqueta: 'Producto' },
      { etiqueta: 'Categoría' },
      { etiqueta: 'Precio' },
      { etiqueta: 'Disponibilidad' },
      { etiqueta: 'Acciones' },
    ],
    productos.map((producto) => filaProducto(producto, categorias, recargar)),
    { descripcion: 'Productos del menú', etiqueta: 'Listado de productos' },
  );
}

function filtrosProductos(filtros, categorias, recargar) {
  const formulario = crearElemento(
    'form',
    {
      class: 'filtros filtros--productos',
      role: 'search',
      onsubmit: (evento) => evento.preventDefault(),
    },
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-productos-categoria' }, 'Categoría'),
      crearElemento(
        'select',
        { class: 'campo__control', id: 'filtro-productos-categoria', name: 'categoria_id' },
        crearElemento('option', { value: '', selected: filtros.categoria_id === '' }, 'Todas las categorías'),
        ...categorias.map((categoria) =>
          crearElemento('option', { value: categoria.id, selected: String(categoria.id) === String(filtros.categoria_id) }, categoria.nombre),
        ),
      ),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-productos-disponibilidad' }, 'Disponibilidad'),
      crearElemento(
        'select',
        { class: 'campo__control', id: 'filtro-productos-disponibilidad', name: 'disponible' },
        crearElemento('option', { value: '', selected: filtros.disponible === '' }, 'Todas'),
        crearElemento('option', { value: 'true', selected: filtros.disponible === 'true' }, 'Disponibles'),
        crearElemento('option', { value: 'false', selected: filtros.disponible === 'false' }, 'Agotados'),
      ),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo filtros__campo--busqueda' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-productos-buscar' }, 'Buscar'),
      crearElemento('input', { class: 'campo__control', id: 'filtro-productos-buscar', name: 'buscar', type: 'search', value: filtros.buscar, placeholder: 'Nombre del producto' }),
    ),
    crearBoton('Limpiar', {
      variante: 'texto',
      alHacerClic: () => {
        filtros.categoria_id = '';
        filtros.disponible = '';
        filtros.buscar = '';
        actualizarConsulta({ categoria_id: '', disponible: '', buscar: '' });
        recargar();
      },
    }),
  );

  const aplicar = () => {
    filtros.categoria_id = formulario.elements.categoria_id.value;
    filtros.disponible = formulario.elements.disponible.value;
    filtros.buscar = formulario.elements.buscar.value.trim();
    actualizarConsulta({ ...filtros });
    recargar();
  };

  formulario.elements.disponible.addEventListener('change', aplicar);
  formulario.elements.categoria_id.addEventListener('change', aplicar);
  formulario.elements.buscar.addEventListener('input', debounce(aplicar, 350));

  return formulario;
}

function abrirFormularioCategoria(categoria = null, recargar) {
  const esEdicion = Boolean(categoria);
  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    campo({
      nombre: 'nombre',
      etiqueta: 'Nombre de la categoría',
      valor: categoria?.nombre ?? '',
      requerido: true,
      atributos: { maxlength: 100, autocomplete: 'off' },
    }),
    campoArea({
      nombre: 'descripcion',
      etiqueta: 'Descripción',
      valor: categoria?.descripcion ?? '',
      atributos: { maxlength: 2000 },
      ayuda: 'Opcional: indique el tipo de productos que incluye.',
    }),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, esEdicion ? 'Guardar cambios' : 'Crear categoría'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: esEdicion ? `Editar ${categoria.nombre}` : 'Nueva categoría',
    descripcion: 'Las categorías ayudan a organizar el menú y sus productos.',
    contenido: formulario,
  });

  manejarEnvio(formulario, alerta, async (valores) => {
    const cuerpo = {
      nombre: String(valores.nombre).trim(),
      descripcion: String(valores.descripcion ?? '').trim() || null,
    };
    const respuesta = esEdicion
      ? await clienteProductos.put(`/categorias/${categoria.id}`, cuerpo)
      : await clienteProductos.post('/categorias', cuerpo);

    dialogo.close();
    await recargar();
    notificar(respuesta.mensaje || 'Categoría guardada correctamente.');
  });
}

function abrirFormularioProducto(producto = null, categorias = [], recargar) {
  const esEdicion = Boolean(producto);
  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    crearElemento(
      'div',
      { class: 'rejilla-campos' },
      campo({
        nombre: 'nombre',
        etiqueta: 'Nombre del producto',
        valor: producto?.nombre ?? '',
        requerido: true,
        atributos: { maxlength: 150, autocomplete: 'off' },
      }),
      campo({
        nombre: 'precio',
        etiqueta: 'Precio',
        tipo: 'text',
        valor: producto?.precio ?? '',
        requerido: true,
        atributos: { inputmode: 'decimal', pattern: '\\d{1,8}(?:[.,]\\d{1,2})?', maxlength: 11, placeholder: '25000,00' },
        ayuda: 'Valor positivo, hasta 8 dígitos enteros y 2 decimales.',
      }),
      campoSeleccion({
        nombre: 'categoria_id',
        etiqueta: 'Categoría',
        seleccionado: producto?.categoria_id ?? '',
        requerido: true,
        ancho: true,
        opciones: [
          { valor: '', texto: 'Seleccione una categoría' },
          ...categorias.map((categoria) => ({ valor: categoria.id, texto: categoria.nombre })),
        ],
      }),
    ),
    campoArea({
      nombre: 'descripcion',
      etiqueta: 'Descripción',
      valor: producto?.descripcion ?? '',
      atributos: { maxlength: 5000 },
      ayuda: 'Opcional. En la edición, dejarlo vacío borra la descripción actual.',
    }),
    campoCasilla({
      nombre: 'disponible',
      etiqueta: 'Producto disponible para pedidos',
      valor: producto?.disponible ?? true,
      ancho: true,
    }),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, esEdicion ? 'Guardar cambios' : 'Crear producto'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: esEdicion ? `Editar ${producto.nombre}` : 'Nuevo producto',
    descripcion: 'Defina la información que verá el equipo de cocina.',
    contenido: formulario,
  });

  manejarEnvio(formulario, alerta, async (valores) => {
    const precio = String(valores.precio).replace(',', '.').trim();

    const centavos = precioACentavos(precio);

    if (centavos === null || centavos <= 0) {
      mostrarErrores(formulario, { precio: 'El precio debe ser positivo, tener máximo dos decimales y 8 dígitos enteros.' });
      return;
    }

    const cuerpo = {
      nombre: String(valores.nombre).trim(),
      descripcion: String(valores.descripcion ?? '').trim(),
      precio,
      categoria_id: Number(valores.categoria_id),
      disponible: formulario.elements.disponible.checked,
    };
    const respuesta = esEdicion
      ? await clienteProductos.put(`/productos/${producto.id}`, cuerpo)
      : await clienteProductos.post('/productos', cuerpo);

    dialogo.close();
    await recargar();
    notificar(respuesta.mensaje || 'Producto guardado correctamente.');
  });
}

function construirVista({ categorias, productos, filtros, errores }, recargar) {
  const puedeCrearProducto = categorias !== null && categorias.length > 0;

  return crearElemento(
    'section',
    { class: 'pagina' },
    crearElemento(
      'header',
      { class: 'pagina__cabecera' },
      crearElemento(
        'div',
        { class: 'pagina__titulo' },
        crearElemento('h1', {}, 'Productos'),
        crearElemento('p', { class: 'texto-suave' }, 'Mantenga el menú, los precios y la disponibilidad al día.'),
      ),
      crearElemento(
        'div',
        { class: 'pagina__acciones' },
        crearBoton('Nueva categoría', { variante: 'secundario', alHacerClic: () => abrirFormularioCategoria(null, recargar) }),
        crearBoton('Nuevo producto', {
          variante: 'primario',
          iconoNombre: 'mas',
          disabled: !puedeCrearProducto,
          alHacerClic: () => abrirFormularioProducto(null, categorias, recargar),
        }),
      ),
    ),
    filtrosProductos(filtros, categorias ?? [], recargar),
    crearElemento(
      'div',
      { class: 'catalogo' },
      crearElemento(
        'section',
        { class: 'panel panel--categorias', 'aria-labelledby': 'titulo-categorias' },
        crearElemento(
          'header',
          { class: 'panel__cabecera' },
          crearElemento('h2', { id: 'titulo-categorias' }, 'Categorías'),
          crearElemento('span', { class: 'contador' }, categorias === null ? '—' : categorias.length),
        ),
        panelCategorias(categorias ?? [], errores.categorias, recargar),
      ),
      crearElemento(
        'section',
        { class: 'panel panel--productos', 'aria-labelledby': 'titulo-productos' },
        crearElemento(
          'header',
          { class: 'panel__cabecera' },
          crearElemento('h2', { id: 'titulo-productos' }, 'Carta de productos'),
          crearElemento('span', { class: 'contador' }, productos === null ? '—' : productos.length),
        ),
        panelProductos(productos ?? [], categorias ?? [], errores.productos, recargar),
      ),
    ),
  );
}

export function paginaProductos() {
  const vista = iniciarPagina({ seccion: 'productos', titulo: 'Productos' });

  if (!vista) {
    return;
  }

  const consulta = leerConsulta();
  const filtros = {
    categoria_id: /^\d+$/.test(consulta.get('categoria_id') ?? '') ? consulta.get('categoria_id') : '',
    disponible: ['true', 'false'].includes(consulta.get('disponible')) ? consulta.get('disponible') : '',
    buscar: consulta.get('buscar') ?? '',
  };

  async function recargar() {
    vista.setAttribute('aria-busy', 'true');

    try {
      const [resultadoCategorias, resultadoProductos] = await Promise.allSettled([
        clienteProductos.get('/categorias'),
        clienteProductos.get('/productos', filtros),
      ]);
      const categorias = resultadoCategorias.status === 'fulfilled' ? resultadoCategorias.value.data : null;
      const productos = resultadoProductos.status === 'fulfilled' ? resultadoProductos.value.data : null;
      const errores = {
        categorias: resultadoCategorias.status === 'rejected' ? resultadoCategorias.reason : null,
        productos: resultadoProductos.status === 'rejected' ? resultadoProductos.reason : null,
      };

      vista.replaceChildren(construirVista({ categorias, productos, filtros, errores }, recargar));
    } finally {
      vista.removeAttribute('aria-busy');
    }
  }

  recargar();
}
