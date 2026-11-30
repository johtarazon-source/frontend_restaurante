import assert from 'node:assert/strict';
import test from 'node:test';

class AlmacenamientoSimulado {
  constructor() {
    this.valores = new Map();
  }

  getItem(clave) {
    return this.valores.has(clave) ? this.valores.get(clave) : null;
  }

  setItem(clave, valor) {
    this.valores.set(clave, String(valor));
  }

  removeItem(clave) {
    this.valores.delete(clave);
  }
}

globalThis.sessionStorage = new AlmacenamientoSimulado();

const {
  borrarSesion,
  cerrarSesion,
  destinoTrasLogin,
  guardarSesion,
  iniciarSesion,
  obtenerToken,
  protegerRuta,
  usuarioSesion,
  validarSesion,
} = await import('../js/sesion.js?v=4');
const {
  clienteReservas,
  configurarAutenticacion,
} = await import('../js/api.js?v=4');

test('la sesión conserva el token simple y lo elimina al cerrar sesión', () => {
  guardarSesion('token-simple', { usuario: 'admin', nombre: 'Administrador' });

  assert.equal(obtenerToken(), 'token-simple');
  assert.equal(usuarioSesion().usuario, 'admin');

  borrarSesion();

  assert.equal(obtenerToken(), null);
  assert.equal(usuarioSesion(), null);
});

test('la sesión conserva el token en memoria si sessionStorage está bloqueado', () => {
  const almacenamientoOriginal = globalThis.sessionStorage;

  globalThis.sessionStorage = {
    getItem() {
      throw new Error('almacenamiento bloqueado');
    },
    setItem() {
      throw new Error('almacenamiento bloqueado');
    },
    removeItem() {
      throw new Error('almacenamiento bloqueado');
    },
  };

  try {
    guardarSesion('token-en-memoria', { usuario: 'admin' });
    assert.equal(obtenerToken(), 'token-en-memoria');
    borrarSesion();
    assert.equal(obtenerToken(), null);
  } finally {
    globalThis.sessionStorage = almacenamientoOriginal;
  }
});

test('una entrada corrupta se purga y no conserva una sesión en memoria', () => {
  guardarSesion('token-valido', { usuario: 'admin' });
  globalThis.sessionStorage.setItem(
    'restaurante_los_araucos_sesion_v1',
    '{json-roto',
  );

  assert.equal(obtenerToken(), null);
  assert.equal(
    globalThis.sessionStorage.getItem('restaurante_los_araucos_sesion_v1'),
    null,
  );
});

test('un logout fallido borra la sesión local e informa que faltó la revocación', async () => {
  guardarSesion('token-activo', { usuario: 'admin' });
  globalThis.fetch = async () => {
    throw new Error('sin conexión');
  };

  const resultado = await cerrarSesion();

  assert.equal(resultado.revocado, false);
  assert.equal(obtenerToken(), null);
  assert.equal(usuarioSesion(), null);
});

test('un logout con token ya revocado limpia la sesión local', async () => {
  guardarSesion('token-revocado', { usuario: 'admin' });
  globalThis.fetch = async () => new Response(
    JSON.stringify({ ok: false, mensaje: 'Token inválido.', data: null }),
    { status: 401, headers: { 'Content-Type': 'application/json' } },
  );

  const resultado = await cerrarSesion();

  assert.equal(resultado.revocado, true);
  assert.equal(obtenerToken(), null);
});

test('el destino posterior al login solo admite páginas locales', () => {
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=mesas.html')), 'mesas.html');
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=pedidos.html%3Festado%3Dpendiente')), 'pedidos.html?estado=pendiente');
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=https%3A%2F%2Fexample.com')), 'index.html');
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=%2F%2Fexample.com')), 'index.html');
  assert.equal(destinoTrasLogin(new URLSearchParams()), 'index.html');
});

test('el destino posterior al login conserva fragmentos locales permitidos', () => {
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=index.html%23reservas')), 'index.html#reservas');
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=mesas.html%23lista')), 'mesas.html#lista');
  assert.equal(destinoTrasLogin(new URLSearchParams('retorno=externo.html%23lista')), 'index.html');
});

test('iniciar sesión no envía Authorization y guarda el token recibido', async () => {
  let cabecerasRecibidas = null;
  let cuerpoRecibido = null;

  globalThis.fetch = async (_url, opciones) => {
    cabecerasRecibidas = opciones.headers;
    cuerpoRecibido = JSON.parse(opciones.body);
    return new Response(JSON.stringify({
      ok: true,
      mensaje: 'Sesión iniciada.',
      data: {
        token: 'token-nuevo',
        usuario: { id: 1, usuario: 'admin', nombre: 'Administrador' },
      },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  const resultado = await iniciarSesion('admin', 'admin123');

  assert.equal(resultado.token, 'token-nuevo');
  assert.equal(cabecerasRecibidas.Authorization, undefined);
  assert.deepEqual(cuerpoRecibido, { usuario: 'admin', contrasena: 'admin123' });
  assert.equal(obtenerToken(), 'token-nuevo');
});

test('validar sesión refresca el usuario y mantiene el token', async () => {
  guardarSesion('token-valido', { usuario: 'admin', nombre: 'Nombre anterior' });
  globalThis.fetch = async () => new Response(JSON.stringify({
    ok: true,
    mensaje: 'Sesión válida.',
    data: { usuario: { id: 1, usuario: 'admin', nombre: 'Nombre actualizado' } },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  assert.equal(await validarSesion(), true);
  assert.equal(obtenerToken(), 'token-valido');
  assert.equal(usuarioSesion().nombre, 'Nombre actualizado');
});

test('un 401 al validar borra la sesión y redirige al login', async () => {
  const ubicacion = {
    pathname: '/mesas.html',
    search: '?estado=disponible',
    hash: '#lista',
    replace: (destino) => {
      ubicacion.destino = destino;
    },
  };
  Object.defineProperty(globalThis, 'location', {
    value: ubicacion,
    configurable: true,
    writable: true,
  });

  try {
    guardarSesion('token-vencido', { usuario: 'admin' });
    globalThis.fetch = async () => new Response(JSON.stringify({
      ok: false,
      mensaje: 'Token inválido o sesión no activa.',
      data: null,
    }), { status: 401, headers: { 'Content-Type': 'application/json' } });

    assert.equal(await validarSesion(), false);
    assert.equal(obtenerToken(), null);
    assert.equal(
      ubicacion.destino,
      'login.html?retorno=mesas.html%3Festado%3Ddisponible%23lista',
    );
  } finally {
    Reflect.deleteProperty(globalThis, 'location');
  }
});

test('proteger una ruta sin token redirige al login con el retorno', async () => {
  const ubicacion = {
    pathname: '/reservas.html',
    search: '',
    hash: '#formulario',
    replace: (destino) => {
      ubicacion.destino = destino;
    },
  };
  Object.defineProperty(globalThis, 'location', {
    value: ubicacion,
    configurable: true,
    writable: true,
  });

  try {
    borrarSesion();
    assert.equal(await protegerRuta(), false);
    assert.equal(ubicacion.destino, 'login.html?retorno=reservas.html%23formulario');
  } finally {
    Reflect.deleteProperty(globalThis, 'location');
  }
});

test('las APIs de negocio adjuntan el token Bearer', async () => {
  let cabecerasRecibidas = null;

  globalThis.fetch = async (_url, opciones) => {
    cabecerasRecibidas = opciones.headers;
    return new Response(JSON.stringify({ ok: true, mensaje: 'OK', data: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  configurarAutenticacion({
    obtenerToken: () => 'token-simple',
    alNoAutorizado: () => {},
  });

  await clienteReservas.get('/mesas');

  assert.equal(cabecerasRecibidas.Authorization, 'Bearer token-simple');
});

test('un 401 en una API de negocio invalida la sesión', async () => {
  let invalidada = false;

  globalThis.fetch = async () => new Response(
    JSON.stringify({ ok: false, mensaje: 'Token inválido.', data: null }),
    { status: 401, headers: { 'Content-Type': 'application/json' } },
  );

  configurarAutenticacion({
    obtenerToken: () => 'token-vencido',
    alNoAutorizado: () => {
      invalidada = true;
    },
  });

  await assert.rejects(() => clienteReservas.get('/mesas'), /Token inválido/);
  assert.equal(invalidada, true);
});
