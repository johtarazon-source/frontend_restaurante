import { crearBoton, errorServicio, panelCargando } from './componentes.js';
import { crearElemento, formatearFecha, hoyIso } from './utilidades.js';

const TITULO_APLICACION = 'Restaurante Los Araucos';

const SECCIONES = [
  ['inicio', 'index.html', 'Inicio'],
  ['mesas', 'mesas.html', 'Mesas'],
  ['reservas', 'reservas.html', 'Reservas'],
  ['productos', 'productos.html', 'Productos'],
  ['pedidos', 'pedidos.html', 'Pedidos'],
];

function crearMarca() {
  return crearElemento(
    'a',
    { class: 'marca', href: 'index.html', 'aria-label': 'Restaurante Los Araucos, ir al inicio' },
    crearElemento('span', { class: 'marca__placa' },
      crearElemento('img', {
        class: 'marca__logo',
        src: 'assets/img/cuervo-oro.png',
        alt: '',
        width: 600,
        height: 1008,
        decoding: 'async',
      }),
    ),
    crearElemento('span', { class: 'marca__texto' }, 'Restaurante Los Araucos'),
  );
}

function crearNavegacion(seccion) {
  return crearElemento(
    'nav',
    { class: 'navegacion', 'aria-label': 'Secciones del restaurante' },
    SECCIONES.map(([clave, direccion, texto]) =>
      crearElemento(
        'a',
        {
          class: `navegacion__enlace${clave === seccion ? ' navegacion__enlace--activo' : ''}`,
          href: direccion,
          'aria-current': clave === seccion ? 'page' : null,
        },
        texto,
      ),
    ),
  );
}

function crearPie() {
  return crearElemento(
    'footer',
    { class: 'pie' },
    crearElemento('span', {}, 'Restaurante Los Araucos · Operación de mesa y cocina'),
    crearElemento('span', {}, formatearFecha(hoyIso())),
  );
}

export function iniciarPagina({ seccion, titulo }) {
  document.title = `${titulo} | ${TITULO_APLICACION}`;

  const cabecera = document.getElementById('cabecera');
  cabecera?.classList.add('cabecera');
  cabecera?.replaceChildren(crearMarca(), crearNavegacion(seccion));

  if (!document.querySelector('.pie')) {
    document.body.append(crearPie());
  }

  return document.getElementById('vista');
}

export async function pintarPagina(vista, construir) {
  if (!vista) {
    return Promise.resolve();
  }

  vista.setAttribute('aria-busy', 'true');
  vista.replaceChildren(panelCargando());

  try {
    const resultado = await construir();
    vista.replaceChildren(resultado);
    return resultado;
  } catch (error) {
    vista.replaceChildren(
      crearElemento(
        'section',
        { class: 'pagina pagina--error' },
        crearElemento(
          'div',
          { class: 'panel-error' },
          crearElemento('h1', {}, 'No se pudo cargar esta sección'),
          crearElemento('p', { class: 'texto-suave' }, error?.message ?? 'Intente nuevamente en unos minutos.'),
          crearBoton('Volver a intentar', {
            variante: 'primario',
            iconoNombre: 'actualizar',
            alHacerClic: () => pintarPagina(vista, construir),
          }),
        ),
      ),
    );
    return null;
  } finally {
    vista.removeAttribute('aria-busy');
  }
}

export function mostrarErrorServicio(vista, nombre, error, alReintentar) {
  vista?.replaceChildren(
    crearElemento(
      'section',
      { class: 'pagina' },
      crearElemento('h1', {}, 'Servicio no disponible'),
      errorServicio(nombre, error, alReintentar),
    ),
  );
}
