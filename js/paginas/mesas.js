import { clienteReservas } from '../api.js?v=4';
import {
  crearBoton,
  errorServicio,
  estadoVacio,
  icono,
  insignia,
  notificar,
  tabla,
} from '../componentes.js?v=6';
import {
  alertaGeneral,
  abrirDialogo,
  campo,
  campoSeleccion,
  manejarEnvio,
} from '../formularios.js?v=6';
import { iniciarPagina } from '../layout.js?v=6';
import {
  actualizarConsulta,
  crearElemento,
  leerConsulta,
  pluralizar,
} from '../utilidades.js?v=4';

const ESTADOS = [
  ['disponible', 'Disponible'],
  ['reservada', 'Reservada'],
  ['ocupada', 'Ocupada'],
  ['fuera_servicio', 'Fuera de servicio'],
];

const ESTADOS_VALIDOS = new Set(ESTADOS.map(([valor]) => valor));
const ICONOS_ESTADO = {
  disponible: 'mesa',
  reservada: 'calendario',
  ocupada: 'grupo',
  fuera_servicio: 'herramienta',
};
const DESCRIPCIONES_ESTADO = {
  disponible: 'Listas para asignar',
  reservada: 'Con reserva activa',
  ocupada: 'Atendiendo clientes',
  fuera_servicio: 'No disponibles',
};

function resumenMesas(mesas) {
  return crearElemento(
    'div',
    { class: 'tarjetas-resumen tarjetas-resumen--compactas' },
    ESTADOS.map(([estado, etiqueta]) => {
      const cantidad = mesas.filter((mesa) => mesa.estado === estado).length;

      return crearElemento(
        'a',
        { class: `resumen-estado resumen-estado--${estado}`, href: `mesas.html?estado=${estado}` },
        crearElemento('span', { class: 'resumen-estado__icono', 'aria-hidden': 'true' }, icono(ICONOS_ESTADO[estado])),
        crearElemento(
          'span',
          { class: 'resumen-estado__encabezado' },
          crearElemento('span', { class: 'resumen-estado__etiqueta' }, etiqueta),
          crearElemento('span', { class: 'resumen-estado__contexto' }, 'Estado de sala'),
        ),
        crearElemento('strong', {}, cantidad),
        crearElemento('small', {}, pluralizar(cantidad, 'mesa', 'mesas')),
        crearElemento('span', { class: 'resumen-estado__detalle' }, DESCRIPCIONES_ESTADO[estado]),
        crearElemento('span', { class: 'resumen-estado__flecha', 'aria-hidden': 'true' }, icono('flecha')),
      );
    }),
  );
}

function filtroEstado(estado) {
  const contenedor = crearElemento('div', { class: 'campo filtros__campo' });
  const etiqueta = crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-mesas-estado' }, 'Estado');
  const select = crearElemento(
    'select',
    { class: 'campo__control', id: 'filtro-mesas-estado', name: 'estado' },
    crearElemento('option', { value: '', selected: estado === '' }, 'Todos los estados'),
    ESTADOS.map(([valor, texto]) => crearElemento('option', { value: valor, selected: valor === estado }, texto)),
  );

  contenedor.append(etiqueta, select);

  return contenedor;
}

function filaMesa(mesa, recargar) {
  const acciones = crearElemento(
    'div',
    { class: 'acciones-tabla' },
    crearBoton('Editar', {
      variante: 'texto',
      iconoNombre: 'lapiz',
      alHacerClic: () => abrirFormularioMesa(mesa, recargar),
    }),
    crearBoton('Cambiar estado', {
      variante: 'secundario',
      alHacerClic: () => abrirCambioEstado(mesa, recargar),
    }),
  );

  return crearElemento(
    'tr',
    {},
    crearElemento('td', { dataset: { titulo: 'Número' } }, mesa.numero),
    crearElemento('td', { dataset: { titulo: 'Capacidad' } }, `${mesa.capacidad} ${pluralizar(mesa.capacidad, 'persona', 'personas')}`),
    crearElemento('td', { dataset: { titulo: 'Estado' } }, insignia(mesa.estado)),
    crearElemento('td', { dataset: { titulo: 'Acciones' }, class: 'tabla__acciones' }, acciones),
  );
}

function abrirFormularioMesa(mesa = null, recargar) {
  const esEdicion = Boolean(mesa);
  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    crearElemento(
      'div',
      { class: 'rejilla-campos' },
      campo({
        nombre: 'numero',
        etiqueta: 'Número de mesa',
        valor: mesa?.numero ?? '',
        requerido: true,
        atributos: { maxlength: 20, autocomplete: 'off' },
        ayuda: 'Hasta 20 caracteres. Ejemplo: 12, Terraza 3.',
      }),
      campo({
        nombre: 'capacidad',
        etiqueta: 'Capacidad',
        tipo: 'number',
        valor: mesa?.capacidad ?? '',
        requerido: true,
        atributos: { min: 1, max: 100, step: 1, inputmode: 'numeric' },
        ayuda: 'Entre 1 y 100 personas.',
      }),
    ),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, esEdicion ? 'Guardar cambios' : 'Crear mesa'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: esEdicion ? `Editar mesa ${mesa.numero}` : 'Nueva mesa',
    descripcion: esEdicion ? 'Actualice la identificación y la capacidad.' : 'Defina una mesa para incorporarla al servicio.',
    contenido: formulario,
  });

  manejarEnvio(formulario, alerta, async (valores) => {
    const numero = String(valores.numero ?? '').trim();
    const capacidad = Number(valores.capacidad);
    const cuerpo = { numero, capacidad };
    const respuesta = esEdicion
      ? await clienteReservas.put(`/mesas/${mesa.id}`, cuerpo)
      : await clienteReservas.post('/mesas', cuerpo);

    dialogo.close();
    recargar();
    notificar(respuesta.mensaje || 'Mesa guardada correctamente.');
  });
}

function abrirCambioEstado(mesa, recargar) {
  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    campoSeleccion({
      nombre: 'estado',
      etiqueta: 'Nuevo estado',
      seleccionado: mesa.estado,
      requerido: true,
      opciones: ESTADOS.map(([valor, texto]) => ({ valor, texto })),
    }),
    crearElemento(
      'p',
      { class: 'nota-formulario' },
      'Las mesas fuera de servicio no aparecerán en las consultas de disponibilidad.',
    ),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, 'Actualizar estado'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: `Estado de la mesa ${mesa.numero}`,
    descripcion: 'Seleccione el estado operativo actual.',
    contenido: formulario,
  });

  manejarEnvio(formulario, alerta, async (valores) => {
    const respuesta = await clienteReservas.patch(`/mesas/${mesa.id}/estado`, { estado: valores.estado });

    dialogo.close();
    await recargar();
    notificar(respuesta.mensaje || 'Estado de mesa actualizado.');
  });
}

function construirVistaMesas(mesas, estadoFiltro, recargar, fijarEstado) {
  const filtradas = estadoFiltro === '' ? mesas : mesas.filter((mesa) => mesa.estado === estadoFiltro);
  const contenedor = crearElemento('div');

  if (filtradas.length === 0) {
    contenedor.append(
      estadoVacio(
        estadoFiltro === '' ? 'No hay mesas registradas' : 'No hay mesas con este estado',
        estadoFiltro === '' ? 'Cree la primera mesa para comenzar el servicio.' : 'Pruebe con otro estado o registre una mesa.',
        estadoFiltro === '' ? null : crearBoton('Ver todas', { variante: 'texto', alHacerClic: () => { fijarEstado(''); actualizarConsulta({ estado: '' }); recargar(); } }),
      ),
    );
  } else {
    contenedor.append(
      tabla(
        [
          { etiqueta: 'Número' },
          { etiqueta: 'Capacidad' },
          { etiqueta: 'Estado' },
          { etiqueta: 'Acciones' },
        ],
        filtradas.map((mesa) => filaMesa(mesa, recargar)),
        { descripcion: 'Listado de mesas del restaurante', etiqueta: 'Mesas registradas' },
      ),
    );
  }

  return crearElemento(
    'section',
    { class: 'pagina' },
    crearElemento(
      'header',
      { class: 'pagina__cabecera' },
      crearElemento(
        'div',
        { class: 'pagina__titulo' },
        crearElemento('h1', {}, 'Mesas'),
        crearElemento('p', { class: 'texto-suave' }, 'Organice la sala y refleje el estado real de cada mesa.'),
      ),
      crearBoton('Nueva mesa', { variante: 'primario', iconoNombre: 'mas', alHacerClic: () => abrirFormularioMesa(null, recargar) }),
    ),
    resumenMesas(mesas),
    crearElemento(
      'form',
      {
        class: 'filtros',
        role: 'search',
        onsubmit: (evento) => {
          evento.preventDefault();
          const nuevoEstado = evento.currentTarget.elements.estado.value;
          fijarEstado(nuevoEstado);
          actualizarConsulta({ estado: nuevoEstado });
          recargar();
        },
      },
      filtroEstado(estadoFiltro),
      crearElemento('button', { type: 'submit', class: 'boton boton--secundario' }, 'Aplicar filtro'),
    ),
    crearElemento(
      'section',
      { class: 'panel', 'aria-labelledby': 'titulo-listado-mesas' },
      crearElemento(
        'header',
        { class: 'panel__cabecera' },
        crearElemento('h2', { id: 'titulo-listado-mesas' }, 'Listado de mesas'),
        crearElemento('span', { class: 'contador' }, `${filtradas.length} ${pluralizar(filtradas.length, 'resultado', 'resultados')}`),
      ),
      contenedor,
    ),
  );
}

export function paginaMesas() {
  const vista = iniciarPagina({ seccion: 'mesas', titulo: 'Mesas' });

  if (!vista) {
    return;
  }

  const consulta = leerConsulta();
  const estadoInicial = consulta.get('estado') ?? '';
  let estado = ESTADOS_VALIDOS.has(estadoInicial) ? estadoInicial : '';
  const areaLista = crearElemento('div', { class: 'area-lista', 'aria-live': 'polite' });

  async function recargar() {
    areaLista.setAttribute('aria-busy', 'true');
    areaLista.replaceChildren(crearElemento('div', { class: 'cargando', role: 'status' }, 'Cargando mesas…'));

    try {
      const { data: mesas } = await clienteReservas.get('/mesas');
      vista.replaceChildren(construirVistaMesas(mesas, estado, recargar, (nuevoEstado) => { estado = nuevoEstado; }));
    } catch (error) {
      vista.replaceChildren(errorServicio('mesas', error, recargar));
    } finally {
      areaLista.removeAttribute('aria-busy');
    }
  }

  vista.replaceChildren(areaLista);
  recargar();
}
