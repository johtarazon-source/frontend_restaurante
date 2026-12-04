import { crearBoton, errorServicio, icono, panelCargando } from './componentes.js?v=5';
import { cerrarSesion, usuarioSesion } from './sesion.js?v=4';
import { crearElemento, formatearFecha, hoyIso } from './utilidades.js?v=4';

const TITULO_APLICACION = 'Restaurante los Araucos';

const SECCIONES = [
  ['inicio', 'index.html', 'Inicio', 'inicio'],
  ['mesas', 'mesas.html', 'Mesas', 'mesa'],
  ['reservas', 'reservas.html', 'Reservas', 'calendario'],
  ['productos', 'productos.html', 'Productos', 'producto'],
  ['pedidos', 'pedidos.html', 'Pedidos', 'pedido'],
];

function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es');
}

export function resolverSeccion(consulta) {
  const termino = normalizarTexto(consulta);

  if (!termino) {
    return null;
  }

  const seccion = SECCIONES.find(([, direccion, nombre]) =>
    normalizarTexto(nombre).startsWith(termino)
    || normalizarTexto(direccion.replace('.html', '')).startsWith(termino),
  );

  return seccion?.[1] ?? null;
}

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
    crearElemento(
      'span',
      { class: 'marca__texto' },
      crearElemento('span', {}, 'Restaurante'),
      crearElemento('span', {}, 'los Araucos'),
    ),
  );
}

function crearNavegacion(seccion) {
  return crearElemento(
    'nav',
    { class: 'navegacion', 'aria-label': 'Secciones del restaurante' },
    SECCIONES.map(([clave, direccion, texto, nombreIcono]) =>
      crearElemento(
        'a',
        {
          class: `navegacion__enlace${clave === seccion ? ' navegacion__enlace--activo' : ''}`,
          href: direccion,
          'aria-current': clave === seccion ? 'page' : null,
        },
        icono(nombreIcono, { clase: 'navegacion__icono' }),
        crearElemento('span', { class: 'navegacion__texto' }, texto),
      ),
    ),
  );
}

function crearBusqueda() {
  const entrada = crearElemento('input', {
    id: 'buscar-seccion',
    type: 'search',
    name: 'seccion',
    list: 'secciones-sistema',
    placeholder: 'Buscar en el sistema...',
    'aria-label': 'Buscar una sección del sistema',
    'aria-describedby': 'estado-busqueda',
    autocomplete: 'off',
  });
  const estado = crearElemento('span', {
    id: 'estado-busqueda',
    class: 'solo-lectores-pantalla',
    'aria-live': 'polite',
  });

  return crearElemento(
    'form',
    {
      class: 'barra-superior__busqueda',
      role: 'search',
      onsubmit: (evento) => {
        evento.preventDefault();
        const destino = resolverSeccion(entrada.value);

        if (destino) {
          globalThis.location.assign(destino);
          return;
        }

        estado.textContent = 'Busca Inicio, Mesas, Reservas, Productos o Pedidos.';
        entrada.setAttribute('aria-invalid', 'true');
      },
      oninput: () => {
        estado.textContent = '';
        entrada.removeAttribute('aria-invalid');
      },
    },
    icono('buscar', { clase: 'barra-superior__icono' }),
    entrada,
    crearElemento(
      'datalist',
      { id: 'secciones-sistema' },
      SECCIONES.map(([, , nombre]) => crearElemento('option', { value: nombre })),
    ),
    estado,
  );
}

function crearPerfilBarra() {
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

  return crearElemento(
    'div',
    { class: 'barra-superior__perfil' },
    crearElemento('span', { class: 'sesion-usuario__avatar', 'aria-hidden': 'true' }, iniciales || 'EC'),
    crearElemento(
      'span',
      { class: 'barra-superior__datos' },
      crearElemento('strong', {}, nombre),
      crearElemento('span', {}, usuario.rol || 'usuario'),
    ),
  );
}

function crearAccionesBarra() {
  return crearElemento(
    'div',
    { class: 'barra-superior__acciones' },
    crearElemento(
      'a',
      {
        class: 'barra-superior__notificaciones',
        href: 'pedidos.html?estado=pendiente',
        'aria-label': 'Ver pedidos pendientes',
        title: 'Ver pedidos pendientes',
      },
      icono('notificacion'),
    ),
    crearElemento('span', { class: 'barra-superior__separador', 'aria-hidden': 'true' }),
    crearPerfilBarra(),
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
    iconoNombre: 'salir',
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
    { class: 'sidebar__pie' },
    crearElemento(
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
    ),
    crearElemento('div', { class: 'sidebar__salida' }, boton),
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
    crearNavegacion(seccion),
    crearSesionUsuario(),
  );

  document.getElementById('barra-superior')?.replaceChildren(
    crearBusqueda(),
    crearAccionesBarra(),
  );

  if (!document.querySelector('.pie')) {
    (document.querySelector('.area-trabajo') ?? document.body).append(crearPie());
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
        { class: 'pagina' },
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
