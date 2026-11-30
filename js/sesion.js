import { clienteAuth, configurarAutenticacion } from './api.js?v=4';

const CLAVE_SESION = 'restaurante_los_araucos_sesion_v1';
const PAGINAS_PERMITIDAS = new Set([
  'index.html',
  'mesas.html',
  'reservas.html',
  'productos.html',
  'pedidos.html',
]);

function almacenamientoDisponible() {
  try {
    return globalThis.sessionStorage !== null && globalThis.sessionStorage !== undefined;
  } catch {
    return false;
  }
}

let sesionEnMemoria = null;

function sesionValida(sesion) {
  return (
    typeof sesion?.token === 'string'
    && sesion.token.trim() !== ''
    && sesion?.usuario
    && typeof sesion.usuario === 'object'
  );
}

export function leerSesion() {
  if (!almacenamientoDisponible()) {
    return sesionEnMemoria;
  }

  let contenido;

  try {
    contenido = globalThis.sessionStorage.getItem(CLAVE_SESION);
  } catch {
    return sesionEnMemoria;
  }

  if (!contenido) {
    return sesionEnMemoria;
  }

  let sesion;

  try {
    sesion = JSON.parse(contenido);
  } catch {
    sesionEnMemoria = null;

    try {
      globalThis.sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      // El almacenamiento puede estar bloqueado; la memoria ya fue limpiada.
    }

    return null;
  }

  if (!sesionValida(sesion)) {
    sesionEnMemoria = null;

    try {
      globalThis.sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      // El almacenamiento puede estar bloqueado; la memoria ya fue limpiada.
    }

    return null;
  }

  sesionEnMemoria = sesion;
  return sesion;
}

export function guardarSesion(token, usuario) {
  if (typeof token !== 'string' || token.trim() === '' || !usuario) {
    throw new Error('La sesión no contiene un token válido.');
  }

  sesionEnMemoria = { token, usuario };

  try {
    globalThis.sessionStorage?.setItem(CLAVE_SESION, JSON.stringify(sesionEnMemoria));
  } catch {
    // La sesión sigue disponible en memoria durante esta pestaña.
  }
}

export function borrarSesion() {
  sesionEnMemoria = null;

  if (!almacenamientoDisponible()) {
    return;
  }

  try {
    globalThis.sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    // El navegador puede bloquear sessionStorage; la memoria ya fue limpiada.
  }
}

export function obtenerToken() {
  return leerSesion()?.token ?? null;
}

export function usuarioSesion() {
  return leerSesion()?.usuario ?? null;
}

export function destinoTrasLogin(parametros = new URLSearchParams(globalThis.location?.search ?? '')) {
  const destino = parametros.get('retorno') ?? '';
  const ruta = destino.split(/[?#]/, 1)[0];

  if (
    destino === ''
    || destino.includes('\\')
    || destino.startsWith('//')
    || !PAGINAS_PERMITIDAS.has(ruta)
  ) {
    return 'index.html';
  }

  return destino;
}

export function redirigirAlLogin() {
  const ubicacion = globalThis.location;

  if (!ubicacion || ubicacion.pathname.endsWith('/login.html')) {
    return;
  }

  const pagina = ubicacion.pathname.split('/').pop() || 'index.html';
  const retorno = `${pagina}${ubicacion.search}${ubicacion.hash}`;
  ubicacion.replace(`login.html?retorno=${encodeURIComponent(retorno)}`);
}

export function invalidarSesion() {
  borrarSesion();
  redirigirAlLogin();
}

export async function iniciarSesion(usuario, contrasena) {
  const respuesta = await clienteAuth.post('/auth/login', {
    usuario,
    contrasena,
  }, { token: null });

  guardarSesion(respuesta.data.token, respuesta.data.usuario);

  return respuesta.data;
}

export async function validarSesion() {
  const token = obtenerToken();

  if (!token) {
    return false;
  }

  try {
    const respuesta = await clienteAuth.get('/auth/validar', null, { token });
    guardarSesion(token, respuesta.data.usuario);
    return true;
  } catch (error) {
    if (error?.code === 401) {
      invalidarSesion();
      return false;
    }

    throw error;
  }
}

export async function cerrarSesion() {
  const token = obtenerToken();

  if (!token) {
    borrarSesion();
    return { revocado: true };
  }

  let revocado = true;

  try {
    await clienteAuth.post('/auth/logout', {}, { token });
  } catch (error) {
    revocado = error?.code === 401;
  }

  borrarSesion();

  return { revocado };
}

export async function protegerRuta() {
  if (!obtenerToken()) {
    redirigirAlLogin();
    return false;
  }

  return validarSesion();
}

configurarAutenticacion({
  obtenerToken,
  alNoAutorizado: invalidarSesion,
});
