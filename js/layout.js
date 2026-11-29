import { crearBoton, errorServicio, panelCargando } from './componentes.js?v=3';
import { cerrarSesion, usuarioSesion } from './sesion.js?v=3';
import { crearElemento, formatearFecha, hoyIso } from './utilidades.js?v=3';

const TITULO_APLICACION = 'Restaurante los Araucos';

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
    { class: 'marca', href: 'index.html', 'aria-label': 'Restaurante los Araucos, ir al inicio' },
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
    crearElemento('span', { class: 'marca__texto' }, 'Restaurante los Araucos'),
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

function crearSesionUsuario() {
  const usuario = usuarioSesion();

  if (!usuario) {
    return null;
  }

  const nombre = usuario.nombre || usuario.usuario || 'Usuario';
  const iniciales = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join('');
  const boton = crearBoton('Cerrar sesión', {
    variante: 'texto',
    alHacerClic: async () => {
      boton.disabled = true;

      try {
        const resultado = await cerrarSesion();
        const destino = resultado.revocado
          ? 'login.html'
          : 'login.html?logout=pendiente';
        globalThis.location.replace(destino);
      } catch {
        boton.disabled = false;
        globalThis.location.replace('login.html?logout=pendiente');
      }
    },
  });

  return crearElemento(
    'div',
    { class: 'sesion-usuario' },
    crearElemento(
      'span',
      { class: 'sesion-usuario__avatar', 'aria-hidden': 'true' },
      iniciales || 'EC',
    ),
    crearElemento(
      'span',
      { class: 'sesion-usuario__datos' },
      crearElemento('strong', {}, nombre),
      crearElemento('span', {}, usuario.rol || 'usuario'),
    ),
    boton,
  );
}

function crearPie() {
  return crearElemento(
    'footer',
    { class: 'pie' },
    crearElemento('span', {}, 'Restaurante los Araucos · Operación de mesa y cocina'),
    crearElemento('span', {}, formatearFecha(hoyIso())),
  );
}

export function iniciarPagina({ seccion, titulo }) {
  document.title = `${titulo} | ${TITULO_APLICACION}`;

  const cabecera = document.getElementById('cabecera');
  cabecera?.classList.add('cabecera');
  cabecera?.replaceChildren(
    crearMarca(),
    crearElemento(
      'div',
      { class: 'cabecera__acciones' },
      crearNavegacion(seccion),
      crearSesionUsuario(),
    ),
  );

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
