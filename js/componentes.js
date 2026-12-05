import { crearElemento, crearElementoSvg } from './utilidades.js?v=4';

const TRAZOS_ICONOS = {
  inicio: ['m3 10 9-7 9 7', 'M5 9v11h14V9', 'M9 20v-6h6v6'],
  buscar: ['M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z', 'm21 21-4.35-4.35'],
  notificacion: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4'],
  salir: ['M10 17l5-5-5-5', 'M15 12H3', 'M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7'],
  fuego: ['M12 22a7 7 0 0 0 7-7c0-3-2-5-4-7 0 3-2 4-2 4 0-5-3-8-6-10 1 5-2 7-2 12a7 7 0 0 0 7 8z', 'M12 22a3 3 0 0 0 3-3c0-1.5-1-2.5-2-3.5 0 1.5-1 2-1 2-1-2-2-3-3-4 0 2-1 3-1 5.5a4 4 0 0 0 4 3z'],
  grupo: ['M16 21v-2a4 4 0 0 0-8 0v2', 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M20 21v-2a4 4 0 0 0-3-3.87', 'M17 5.13a3 3 0 0 1 0 5.74'],
  herramienta: ['M14.7 6.3a5 5 0 0 0-6.9 6.9L3 18l3 3 4.8-4.8a5 5 0 0 0 6.9-6.9L14 12l-2-2z'],
  exito: ['M20 6 9 17l-5-5'],
  error: ['M18 6 6 18', 'M6 6l12 12'],
  alerta: ['M12 9v4', 'M12 17h.01', 'm10.29 3.86-8.18 14.18A1 1 0 0 0 3 19.5h18a1 1 0 0 0 .89-1.46L13.71 3.86a1 1 0 0 0-1.42 0z'],
  calendario: [
    'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'M3 10h18M8 3v4M16 3v4',
  ],
  mesa: ['M4 9h16v8H4z', 'M6 9V5h12v4M4 17v3M20 17v3'],
  pedido: ['M6 3h12l2 5H4l2-5z', 'M5 8v13h14V8M9 12h6'],
  producto: ['M4 7h16l-1 14H5L4 7z', 'M8 7a4 4 0 0 1 8 0'],
  persona: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  mas: ['M12 5v14M5 12h14'],
  flecha: ['M5 12h14M13 6l6 6-6 6'],
  lapiz: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4z'],
  basura: ['M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3'],
  actualizar: ['M20 6v5h-5', 'M4 18v-5h5', 'M18.5 9A7 7 0 0 0 6 6.5L4 11M5.5 15A7 7 0 0 0 18 17.5l2-4.5'],
  filtro: ['M3 5h18l-7 8v6l-4 2v-8z'],
  cerrar: ['M6 6l12 12M18 6 6 18'],
  ojo: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
};

const ETIQUETAS_ESTADO = {
  disponible: 'Disponible',
  reservada: 'Reservada',
  ocupada: 'Ocupada',
  fuera_servicio: 'Fuera de servicio',
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  cancelado: 'Cancelado',
  finalizada: 'Finalizada',
  en_preparacion: 'En preparación',
  entregado: 'Entregado',
  pagado: 'Pagado',
  agotado: 'Agotado',
};

export function icono(nombre, { grosor = 2, clase = 'icono' } = {}) {
  const trazos = TRAZOS_ICONOS[nombre] ?? TRAZOS_ICONOS.alerta;

  return crearElementoSvg(
    'svg',
    {
      class: clase,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': grosor,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    trazos.map((trazo) => crearElementoSvg('path', { d: trazo })),
  );
}

export function insignia(estado, textoPersonalizado = null) {
  const clase = String(estado ?? 'neutro').replace(/[^a-z_]/gi, '-').toLowerCase();

  return crearElemento(
    'span',
    { class: `insignia insignia--${clase}` },
    textoPersonalizado ?? ETIQUETAS_ESTADO[estado] ?? String(estado ?? 'Sin estado'),
  );
}

export function notificar(mensaje, tipo = 'exito') {
  const contenedor = document.getElementById('avisos');

  if (!contenedor) {
    return;
  }

  const configuracion = tipo === 'error'
    ? { titulo: 'No se pudo completar', icono: 'error' }
    : tipo === 'alerta'
      ? { titulo: 'Atención', icono: 'alerta' }
      : { titulo: 'Operación completada', icono: 'exito' };

  const aviso = crearElemento(
    'div',
    {
      class: `alerta-flotante alerta-flotante--${tipo}`,
      role: tipo === 'error' ? 'alert' : 'status',
    },
    crearElemento(
      'span',
      { class: 'alerta-flotante__icono', 'aria-hidden': 'true' },
      icono(configuracion.icono, { grosor: 2.2 }),
    ),
    crearElemento(
      'div',
      { class: 'alerta-flotante__contenido' },
      crearElemento('strong', {}, configuracion.titulo),
      crearElemento('span', {}, mensaje),
    ),
    crearElemento(
      'button',
      {
        type: 'button',
        class: 'alerta-flotante__cerrar',
        'aria-label': 'Cerrar aviso',
        onclick: () => aviso.remove(),
      },
      icono('cerrar', { grosor: 1.8 }),
    ),
  );

  contenedor.append(aviso);

  if (tipo !== 'error') {
    setTimeout(() => aviso.remove(), 6_000);
  }
}

export function mostrarAvisoModal({ titulo = 'Atención', mensaje, tipo = 'alerta', textoBoton = 'Entendido' } = {}) {
  const tituloId = `aviso-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const iconoNombre = tipo === 'error' ? 'error' : tipo === 'exito' ? 'exito' : 'alerta';
  const dialogo = crearElemento(
    'dialog',
    { class: `dialogo dialogo--aviso dialogo--aviso-${tipo}`, 'aria-labelledby': tituloId },
    crearElemento(
      'form',
      { method: 'dialog', class: 'aviso-modal' },
      crearElemento(
        'div',
        { class: 'aviso-modal__icono', 'aria-hidden': 'true' },
        icono(iconoNombre, { grosor: 2 }),
      ),
      crearElemento(
        'div',
        { class: 'aviso-modal__contenido' },
        crearElemento('h2', { id: tituloId }, titulo),
        crearElemento('p', {}, mensaje),
        crearElemento(
          'div',
          { class: 'aviso-modal__acciones' },
          crearElemento('button', { type: 'submit', class: 'boton boton--primario' }, textoBoton),
        ),
      ),
    ),
  );

  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
  queueMicrotask(() => dialogo.querySelector('button')?.focus());
  return dialogo;
}

export function cabeceraPagina(titulo, descripcion, accion = null) {
  return crearElemento(
    'header',
    { class: 'pagina__cabecera' },
    crearElemento(
      'div',
      { class: 'pagina__titulo' },
      crearElemento('h1', {}, titulo),
      descripcion ? crearElemento('p', { class: 'texto-suave' }, descripcion) : null,
    ),
    accion,
  );
}

export function crearBoton(texto, { variante = 'secundario', tipo = 'button', alHacerClic, iconoNombre, disabled = false } = {}) {
  return crearElemento(
    'button',
    {
      type: tipo,
      class: `boton boton--${variante}`,
      onclick: alHacerClic,
      disabled,
    },
    iconoNombre ? icono(iconoNombre) : null,
    crearElemento('span', {}, texto),
  );
}

export function enlaceBoton(texto, direccion, variante = 'secundario') {
  return crearElemento(
    'a',
    { class: `boton boton--${variante}`, href: direccion },
    texto,
  );
}

export function estadoVacio(titulo, descripcion = null, accion = null) {
  return crearElemento(
    'div',
    { class: 'estado-vacio', role: 'status' },
    icono('mesa', { grosor: 1.4, clase: 'estado-vacio__icono' }),
    crearElemento('strong', {}, titulo),
    descripcion ? crearElemento('p', { class: 'texto-suave' }, descripcion) : null,
    accion,
  );
}

export function panelCargando(texto = 'Cargando información…') {
  return crearElemento(
    'div',
    { class: 'cargando', role: 'status', 'aria-live': 'polite' },
    crearElemento('span', { class: 'cargando__ruedecita', 'aria-hidden': 'true' }),
    crearElemento('span', {}, texto),
  );
}

export function errorServicio(nombreServicio, error, alReintentar = null) {
  return crearElemento(
    'div',
    { class: 'estado-error', role: 'alert' },
    icono('error'),
    crearElemento(
      'div',
      {},
      crearElemento('strong', {}, `El servicio de ${nombreServicio} no está disponible.`),
      crearElemento('p', { class: 'texto-suave' }, error?.message ?? 'Intente nuevamente en unos minutos.'),
    ),
    alReintentar ? crearBoton('Reintentar', { variante: 'secundario', alHacerClic: alReintentar, iconoNombre: 'actualizar' }) : null,
  );
}

export function tarjetaDato({ etiqueta, valor, detalle = null, variante = null, enlace = null }) {
  const contenido = [
    crearElemento('span', { class: 'tarjeta-dato__etiqueta' }, etiqueta),
    crearElemento('strong', { class: 'tarjeta-dato__valor' }, valor),
    detalle ? crearElemento('span', { class: 'tarjeta-dato__detalle' }, detalle) : null,
  ];

  return enlace
    ? crearElemento('a', { class: `tarjeta-dato${variante ? ` tarjeta-dato--${variante}` : ''}`, href: enlace }, ...contenido)
    : crearElemento('article', { class: `tarjeta-dato${variante ? ` tarjeta-dato--${variante}` : ''}` }, ...contenido);
}

export function celda(titulo, ...contenido) {
  return crearElemento('td', { dataset: { titulo } }, ...contenido);
}

export function tabla(columnas, filas, { descripcion = null, etiqueta = null } = {}) {
  const encabezado = crearElemento(
    'tr',
    {},
    columnas.map((columna) => crearElemento('th', { scope: 'col' }, columna.etiqueta)),
  );

  return crearElemento(
    'div',
    { class: 'tabla-contenedor', tabindex: '0', 'aria-label': etiqueta ?? 'Tabla de datos' },
    crearElemento(
      'table',
      { class: 'tabla' },
      descripcion ? crearElemento('caption', { class: 'solo-lectores-pantalla' }, descripcion) : null,
      crearElemento('thead', {}, encabezado),
      crearElemento('tbody', {}, filas),
    ),
  );
}

export function seccionPanel(titulo, contenido, { id = null, clase = '', accion = null } = {}) {
  return crearElemento(
    'section',
    { class: `panel ${clase}`.trim(), 'aria-labelledby': id },
    crearElemento(
      'header',
      { class: 'panel__cabecera' },
      crearElemento('h2', { id }, titulo),
      accion,
    ),
    contenido,
  );
}

export function separador() {
  return crearElemento('hr', { class: 'separador' });
}
