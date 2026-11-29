import { clienteReservas } from '../api.js?v=3';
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
  esMomentoFuturo,
  fechaHoraFuturaPorDefecto,
  formatearFecha,
  formatearHora,
  leerConsulta,
  hoyIso,
} from '../utilidades.js?v=3';

const ESTADOS_RESERVA = [
  ['pendiente', 'Pendiente'],
  ['confirmada', 'Confirmada'],
  ['cancelada', 'Cancelada'],
  ['finalizada', 'Finalizada'],
];

const ESTADOS_VALIDOS = new Set(ESTADOS_RESERVA.map(([valor]) => valor));

function opcionMesa(mesa, textoExtra = '') {
  return {
    valor: mesa.id,
    texto: `Mesa ${mesa.numero} · ${mesa.capacidad} personas${textoExtra ? ` · ${textoExtra}` : ''}`,
  };
}

function filtrosReservas(fecha, cliente, estado) {
  return crearElemento(
    'form',
    {
      class: 'filtros',
      role: 'search',
      onsubmit: (evento) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        const nuevos = {
          fecha: formulario.elements.fecha.value,
          cliente: formulario.elements.cliente.value.trim(),
          estado: formulario.elements.estado.value,
        };

        filtros.fecha = nuevos.fecha;
        filtros.cliente = nuevos.cliente;
        filtros.estado = nuevos.estado;
        actualizarConsulta(nuevos);
        recargar();
      },
    },
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-reservas-fecha' }, 'Fecha'),
      crearElemento('input', { class: 'campo__control', id: 'filtro-reservas-fecha', name: 'fecha', type: 'date', value: fecha }),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-reservas-cliente' }, 'Cliente'),
      crearElemento('input', { class: 'campo__control', id: 'filtro-reservas-cliente', name: 'cliente', type: 'search', value: cliente, placeholder: 'Nombre del cliente' }),
    ),
    crearElemento(
      'div',
      { class: 'campo filtros__campo' },
      crearElemento('label', { class: 'campo__etiqueta', for: 'filtro-reservas-estado' }, 'Estado'),
      crearElemento(
        'select',
        { class: 'campo__control', id: 'filtro-reservas-estado', name: 'estado' },
        crearElemento('option', { value: '', selected: estado === '' }, 'Todos'),
        ESTADOS_RESERVA.map(([valor, texto]) => crearElemento('option', { value: valor, selected: valor === estado }, texto)),
      ),
    ),
    crearElemento('button', { type: 'submit', class: 'boton boton--secundario' }, 'Filtrar'),
  );
}

function accionesReserva(reserva, recargar) {
  const acciones = [];

  if (['pendiente', 'confirmada'].includes(reserva.estado)) {
    acciones.push(
      crearBoton('Editar', {
        variante: 'texto',
        iconoNombre: 'lapiz',
        alHacerClic: () => abrirFormularioReserva(reserva, recargar),
      }),
    );
  }

  if (reserva.estado === 'pendiente') {
    acciones.push(
      crearBoton('Confirmar', {
        variante: 'primario',
        alHacerClic: async () => {
          const aceptado = await confirmar({
            titulo: 'Confirmar reserva',
            mensaje: `Confirme la reserva de ${reserva.nombre_cliente} para el ${formatearFecha(reserva.fecha)} a las ${formatearHora(reserva.hora)}.`,
            textoBoton: 'Confirmar reserva',
          });

          if (aceptado) {
            await ejecutarAccion(
              () => clienteReservas.patch(`/reservas/${reserva.id}/estado`, { estado: 'confirmada' }),
              recargar,
            );
          }
        },
      }),
    );
  }

  if (['pendiente', 'confirmada'].includes(reserva.estado)) {
    acciones.push(
      crearBoton('Cancelar', {
        variante: 'peligro-texto',
        alHacerClic: async () => {
          const aceptado = await confirmar({
            titulo: 'Cancelar reserva',
            mensaje: `La reserva de ${reserva.nombre_cliente} quedará cancelada. Esta acción no se puede deshacer.`,
            textoBoton: 'Cancelar reserva',
            peligrosa: true,
          });

          if (aceptado) {
            await ejecutarAccion(
              () => clienteReservas.patch(`/reservas/${reserva.id}/estado`, { estado: 'cancelada' }),
              recargar,
            );
          }
        },
      }),
    );
  }

  if (reserva.estado === 'confirmada') {
    acciones.push(
      crearBoton('Finalizar', {
        variante: 'secundario',
        alHacerClic: async () => {
          await ejecutarAccion(
            () => clienteReservas.patch(`/reservas/${reserva.id}/estado`, { estado: 'finalizada' }),
            recargar,
          );
        },
      }),
    );
  }

  return crearElemento('div', { class: 'acciones-tabla' }, acciones);
}

function filaReserva(reserva, recargar) {
  return crearElemento(
    'tr',
    {},
    crearElemento(
      'td',
      { dataset: { titulo: 'Cliente' } },
      crearElemento('strong', {}, reserva.nombre_cliente),
      crearElemento('small', { class: 'celda-secundaria' }, reserva.telefono_cliente),
    ),
    crearElemento('td', { dataset: { titulo: 'Fecha y hora' } }, `${formatearFecha(reserva.fecha)} · ${formatearHora(reserva.hora)}`),
    crearElemento('td', { dataset: { titulo: 'Comensales' } }, reserva.cantidad_personas),
    crearElemento('td', { dataset: { titulo: 'Mesa' } }, `Mesa ${reserva.mesa?.numero ?? reserva.mesa_id}`),
    crearElemento('td', { dataset: { titulo: 'Estado' } }, insignia(reserva.estado)),
    crearElemento('td', { dataset: { titulo: 'Acciones' }, class: 'tabla__acciones' }, accionesReserva(reserva, recargar)),
  );
}

async function cargarMesasDisponibles(formulario, reserva = null) {
  const fecha = formulario.elements.fecha.value;
  const hora = formulario.elements.hora.value;
  const personas = formulario.elements.cantidad_personas.value;
  const selectMesa = formulario.elements.mesa_id;
  const contenedorAyuda = formulario.querySelector('[data-ayuda-mesas]');

  formulario.querySelectorAll('.mensaje-error').forEach((nodo) => {
    if (nodo.closest('[data-campo-mesas]')) {
      nodo.remove();
    }
  });
  selectMesa.removeAttribute('aria-invalid');

  if (!fecha || !hora || !personas) {
    selectMesa.replaceChildren(crearElemento('option', { value: '' }, 'Complete fecha, hora y personas'));
    selectMesa.disabled = true;
    return;
  }

  if (!esMomentoFuturo(fecha, hora)) {
    selectMesa.replaceChildren(crearElemento('option', { value: '' }, 'Seleccione una fecha y hora futuras'));
    selectMesa.disabled = true;
    mostrarErrores(formulario, { fecha: 'La fecha y la hora deben estar en el futuro.' });
    return;
  }

  selectMesa.disabled = true;
  selectMesa.replaceChildren(crearElemento('option', { value: '' }, 'Consultando mesas…'));

  try {
    const { data: mesas } = await clienteReservas.get('/mesas/disponibles', {
      fecha,
      hora,
      cantidad_personas: personas,
    });

    const opciones = [];
    const mesaActual = reserva?.mesa ?? null;
    const mesaActualDisponible = mesaActual
      && mesaActual.estado !== 'fuera_servicio'
      && Number(mesaActual.capacidad) >= Number(personas);

    if (mesaActualDisponible) {
      opciones.push(opcionMesa(mesaActual, 'reserva actual'));
    }

    for (const mesa of mesas) {
      if (!mesaActual || mesa.id !== mesaActual.id) {
        opciones.push(opcionMesa(mesa));
      }
    }

    selectMesa.replaceChildren(
      crearElemento('option', { value: '' }, opciones.length === 0 ? 'No hay mesas disponibles' : 'Seleccione una mesa'),
      ...opciones.map((opcion) =>
        crearElemento(
          'option',
          {
            value: opcion.valor,
            selected: String(opcion.valor) === String(reserva?.mesa_id ?? ''),
          },
          opcion.texto,
        ),
      ),
    );
    selectMesa.disabled = opciones.length === 0;

    if (contenedorAyuda) {
      contenedorAyuda.textContent = opciones.length === 0
        ? 'No hay mesas con capacidad suficiente y sin reservas para ese horario.'
        : `${opciones.length} ${opciones.length === 1 ? 'mesa disponible' : 'mesas disponibles'} para ese horario.`;
    }
  } catch (error) {
    selectMesa.replaceChildren(crearElemento('option', { value: '' }, 'No se pudieron consultar las mesas'));
    selectMesa.disabled = true;

    if (error.fieldErrors) {
      mostrarErrores(formulario, error.fieldErrors);
    }

    if (contenedorAyuda) {
      contenedorAyuda.textContent = error.message;
    }
  }
}

function abrirFormularioReserva(reserva = null, recargar) {
  const esEdicion = Boolean(reserva);
  const defecto = fechaHoraFuturaPorDefecto();
  const alerta = alertaGeneral();
  const formulario = crearElemento(
    'form',
    { class: 'formulario', novalidate: true },
    alerta,
    crearElemento(
      'div',
      { class: 'rejilla-campos' },
      campo({
        nombre: 'nombre_cliente',
        etiqueta: 'Nombre del cliente',
        valor: reserva?.nombre_cliente ?? '',
        requerido: true,
        atributos: { maxlength: 150, autocomplete: 'name' },
      }),
      campo({
        nombre: 'telefono_cliente',
        etiqueta: 'Teléfono',
        tipo: 'tel',
        valor: reserva?.telefono_cliente ?? '',
        requerido: true,
        atributos: { maxlength: 30, autocomplete: 'tel' },
      }),
      campo({
        nombre: 'cantidad_personas',
        etiqueta: 'Cantidad de personas',
        tipo: 'number',
        valor: reserva?.cantidad_personas ?? 2,
        requerido: true,
        atributos: { min: 1, max: 100, step: 1, inputmode: 'numeric' },
      }),
      campo({
        nombre: 'fecha',
        etiqueta: 'Fecha',
        tipo: 'date',
        valor: reserva?.fecha ?? defecto.fecha,
        requerido: true,
        atributos: { min: hoyIso() },
      }),
      campo({
        nombre: 'hora',
        etiqueta: 'Hora',
        tipo: 'time',
        valor: reserva?.hora?.slice(0, 5) ?? defecto.hora,
        requerido: true,
        atributos: { step: 60 },
      }),
      crearElemento(
        'div',
        { class: 'campo campo--ancho', dataset: { campoMesa: 'true' } },
        crearElemento('label', { class: 'campo__etiqueta', for: 'campo-reserva-mesa' }, 'Mesa disponible'),
        crearElemento(
          'select',
          { class: 'campo__control', id: 'campo-reserva-mesa', name: 'mesa_id', required: true, disabled: true },
          crearElemento('option', { value: '' }, 'Consultando mesas…'),
        ),
        crearElemento('small', { class: 'campo__ayuda', dataset: { ayudaMesas: 'true' } }, 'Las mesas se consultan según fecha, hora y cantidad de personas.'),
      ),
    ),
    campoArea({
      nombre: 'observaciones',
      etiqueta: 'Observaciones',
      valor: reserva?.observaciones ?? '',
      atributos: { maxlength: 2000 },
      ayuda: 'Opcional: alergias, celebración o necesidades especiales.',
    }),
    crearElemento(
      'div',
      { class: 'formulario__pie' },
      crearElemento('button', { type: 'button', class: 'boton boton--secundario', onclick: () => dialogo.close() }, 'Cancelar'),
      crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, esEdicion ? 'Guardar cambios' : 'Crear reserva'),
    ),
  );

  const dialogo = abrirDialogo({
    titulo: esEdicion ? `Editar reserva #${reserva.id}` : 'Nueva reserva',
    descripcion: 'Complete los datos de la reserva y elija una mesa libre para ese momento.',
    contenido: formulario,
  });

  const consultar = debounce(() => cargarMesasDisponibles(formulario, reserva), 350);
  formulario.elements.fecha.addEventListener('change', consultar);
  formulario.elements.hora.addEventListener('change', consultar);
  formulario.elements.cantidad_personas.addEventListener('change', consultar);
  cargarMesasDisponibles(formulario, reserva);

  manejarEnvio(formulario, alerta, async (valores) => {
    if (!esMomentoFuturo(valores.fecha, valores.hora)) {
      mostrarErrores(formulario, { fecha: 'La fecha y la hora de la reserva no pueden estar en el pasado.' });
      return;
    }

    if (!valores.mesa_id) {
      mostrarErrores(formulario, { mesa_id: 'Seleccione una mesa disponible.' });
      return;
    }

    const cuerpo = {
      nombre_cliente: String(valores.nombre_cliente).trim(),
      telefono_cliente: String(valores.telefono_cliente).trim(),
      cantidad_personas: Number(valores.cantidad_personas),
      fecha: valores.fecha,
      hora: valores.hora,
      observaciones: String(valores.observaciones ?? '').trim() || null,
      mesa_id: Number(valores.mesa_id),
    };

    const respuesta = esEdicion
      ? await clienteReservas.put(`/reservas/${reserva.id}`, cuerpo)
      : await clienteReservas.post('/reservas', cuerpo);

    dialogo.close();
    await recargar();
    notificar(respuesta.mensaje || 'Reserva guardada correctamente.');
  });
}

function construirVista(reservas, filtros, recargar) {
  const lista = crearElemento('div');

  if (reservas.length === 0) {
    lista.append(
      estadoVacio(
        'No hay reservas para mostrar',
        'Ajuste los filtros o registre una nueva reserva.',
      ),
    );
  } else {
    lista.append(
      tabla(
        [
          { etiqueta: 'Cliente' },
          { etiqueta: 'Fecha y hora' },
          { etiqueta: 'Comensales' },
          { etiqueta: 'Mesa' },
          { etiqueta: 'Estado' },
          { etiqueta: 'Acciones' },
        ],
        reservas.map((reserva) => filaReserva(reserva, recargar)),
        { descripcion: 'Reservas del restaurante', etiqueta: 'Listado de reservas' },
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
        crearElemento('h1', {}, 'Reservas'),
        crearElemento('p', { class: 'texto-suave' }, 'Coordine la agenda, los comensales y la disponibilidad de sala.'),
      ),
      crearBoton('Nueva reserva', { variante: 'primario', iconoNombre: 'mas', alHacerClic: () => abrirFormularioReserva(null, recargar) }),
    ),
    filtros,
    crearElemento(
      'section',
      { class: 'panel panel--tabla', 'aria-labelledby': 'titulo-listado-reservas' },
      crearElemento(
        'header',
        { class: 'panel__cabecera' },
        crearElemento('h2', { id: 'titulo-listado-reservas' }, 'Agenda de reservas'),
        crearElemento('span', { class: 'contador' }, `${reservas.length} ${reservas.length === 1 ? 'reserva' : 'reservas'}`),
      ),
      lista,
    ),
  );
}

export function paginaReservas() {
  const vista = iniciarPagina({ seccion: 'reservas', titulo: 'Reservas' });

  if (!vista) {
    return;
  }

  const consulta = leerConsulta();
  const filtros = {
    fecha: consulta.get('fecha') ?? '',
    cliente: consulta.get('cliente') ?? '',
    estado: ESTADOS_VALIDOS.has(consulta.get('estado')) ? consulta.get('estado') : '',
  };
  const areaLista = crearElemento('div', { class: 'area-lista', 'aria-live': 'polite' });

  async function recargar() {
    areaLista.setAttribute('aria-busy', 'true');
    areaLista.replaceChildren(crearElemento('div', { class: 'cargando', role: 'status' }, 'Cargando reservas…'));

    try {
      const { data: reservas } = await clienteReservas.get('/reservas', filtros);
      const pagina = construirVista(reservas, filtrosReservas(filtros.fecha, filtros.cliente, filtros.estado), recargar);
      vista.replaceChildren(pagina);
    } catch (error) {
      vista.replaceChildren(errorServicio('reservas', error, recargar));
    } finally {
      areaLista.removeAttribute('aria-busy');
    }
  }

  vista.replaceChildren(areaLista);
  recargar().then(() => {
    if (consulta.get('nueva')) {
      actualizarConsulta({ nueva: '' });
      abrirFormularioReserva(null, recargar);
    }
  });
}
