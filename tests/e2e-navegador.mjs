import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const CANDIDATOS_CHROME = [
  process.env.E2E_CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean);

const CHROME = CANDIDATOS_CHROME.find((ruta) => existsSync(ruta));
const ORIGEN = (process.env.E2E_ORIGIN ?? 'http://localhost:8080/frontend_restaurante').replace(/\/$/, '');
const USUARIO = process.env.E2E_USUARIO ?? 'admin';
const CONTRASENA = process.env.E2E_CONTRASENA ?? 'admin123';
const API = {
  auth: (process.env.E2E_API_AUTH_URL ?? 'http://127.0.0.1:8101').replace(/\/$/, ''),
  reservas: (process.env.E2E_API_RESERVAS_URL ?? 'http://127.0.0.1:8102').replace(/\/$/, ''),
  productos: (process.env.E2E_API_PRODUCTOS_URL ?? 'http://127.0.0.1:8103').replace(/\/$/, ''),
  pedidos: (process.env.E2E_API_PEDIDOS_URL ?? 'http://127.0.0.1:8104').replace(/\/$/, ''),
};

class ClienteCDP {
  constructor(url) {
    this.url = url;
    this.id = 0;
    this.pendientes = new Map();
    this.oyentes = new Map();
  }

  async conectar() {
    this.socket = new WebSocket(this.url);

    await new Promise((resolve, reject) => {
      const alAbrir = () => resolve();
      const alError = (evento) => reject(new Error(`No se pudo abrir CDP: ${evento.message}`));

      this.socket.addEventListener('open', alAbrir, { once: true });
      this.socket.addEventListener('error', alError, { once: true });
    });

    this.socket.addEventListener('message', (evento) => {
      const mensaje = JSON.parse(evento.data);

      if (mensaje.id) {
        const pendiente = this.pendientes.get(mensaje.id);
        this.pendientes.delete(mensaje.id);

        if (mensaje.error) {
          pendiente?.rechazar(new Error(mensaje.error.message));
        } else {
          pendiente?.resolver(mensaje.result);
        }

        return;
      }

      for (const oyente of this.oyentes.get(mensaje.method) ?? []) {
        oyente(mensaje.params);
      }
    });
  }

  enviar(metodo, parametros = {}) {
    this.id += 1;
    const id = this.id;

    return new Promise((resolver, rechazar) => {
      this.pendientes.set(id, { resolver, rechazar });
      this.socket.send(JSON.stringify({ id, method: metodo, params: parametros }));
    });
  }

  alEvento(metodo, oyente) {
    const lista = this.oyentes.get(metodo) ?? [];
    lista.push(oyente);
    this.oyentes.set(metodo, lista);
  }

  cerrar() {
    this.socket?.close();
  }
}

async function esperarCondicion(evaluar, descripcion, tiempo = 12_000) {
  const limite = Date.now() + tiempo;

  while (Date.now() < limite) {
    if (await evaluar()) {
      return;
    }

    await delay(100);
  }

  throw new Error(`Tiempo agotado esperando: ${descripcion}`);
}

async function esperarCDP(cliente, metodo, descripcion, tiempo = 12_000) {
  return new Promise((resolver, rechazar) => {
    const temporizador = setTimeout(() => rechazar(new Error(`Tiempo agotado esperando: ${descripcion}`)), tiempo);
    const oyente = (parametros) => {
      clearTimeout(temporizador);
      resolver(parametros);
    };

    cliente.alEvento(metodo, oyente);
  });
}

async function obtenerPuertoLibre() {
  return await new Promise((resolver, rechazar) => {
    const servidor = createServer();

    servidor.once('error', rechazar);
    servidor.listen(0, '127.0.0.1', () => {
      const direccion = servidor.address();
      servidor.close(() => resolver(direccion.port));
    });
  });
}

async function esperarServidorCDP(puerto) {
  const limite = Date.now() + 12_000;

  while (Date.now() < limite) {
    try {
      const respuesta = await fetch(`http://127.0.0.1:${puerto}/json/version`);
      if (respuesta.ok) {
        return;
      }
    } catch {
      await delay(150);
    }
  }

  throw new Error('Chrome DevTools no respondió.');
}

async function esperarObjetivo(puerto) {
  const limite = Date.now() + 12_000;

  while (Date.now() < limite) {
    const respuesta = await fetch(`http://127.0.0.1:${puerto}/json/list`);
    const objetivos = await respuesta.json();
    const objetivo = objetivos.find((item) => item.type === 'page');

    if (objetivo?.webSocketDebuggerUrl) {
      return objetivo;
    }

    await delay(150);
  }

  throw new Error('No se encontró una pestaña de Chrome.');
}

async function main() {
  if (!CHROME) {
    throw new Error('No se encontró Chrome. Configure E2E_CHROME_PATH con su ruta ejecutable.');
  }

  const puertoSolicitado = Number(process.env.E2E_CDP_PORT);
  const puertoCdp = Number.isInteger(puertoSolicitado) && puertoSolicitado > 0
    ? puertoSolicitado
    : await obtenerPuertoLibre();
  const perfil = mkdtempSync(join(tmpdir(), 'araucos-cdp-'));
  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${puertoCdp}`,
    `--user-data-dir=${perfil}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-extensions',
    'about:blank',
  ], { stdio: 'ignore' });

  let cliente;

  try {
    await esperarServidorCDP(puertoCdp);
    const objetivo = await esperarObjetivo(puertoCdp);
    cliente = new ClienteCDP(objetivo.webSocketDebuggerUrl);
    await cliente.conectar();

    const excepciones = [];
    const peticiones = [];
    const origenesApi = new Set(Object.values(API).map((url) => new URL(url).origin));

    cliente.alEvento('Runtime.exceptionThrown', (parametros) => {
      excepciones.push(parametros.exceptionDetails?.text ?? 'Excepción no controlada');
    });
    cliente.alEvento('Network.requestWillBeSent', (parametros) => {
      const url = parametros.request?.url ?? '';

      if ([...origenesApi].some((origen) => url.startsWith(`${origen}/`))) {
        peticiones.push({
          url,
          metodo: parametros.request?.method ?? '',
          authorization: parametros.request?.headers?.Authorization
            ?? parametros.request?.headers?.authorization
            ?? '',
        });
      }
    });

    await Promise.all([
      cliente.enviar('Page.enable'),
      cliente.enviar('Runtime.enable'),
      cliente.enviar('Network.enable'),
    ]);
    await cliente.enviar('Page.addScriptToEvaluateOnNewDocument', {
      source: `globalThis.RESTAURANTE_CONFIG = Object.freeze(${JSON.stringify({ api: API })});`,
    });

    const evaluar = async (expresion) => {
      const respuesta = await cliente.enviar('Runtime.evaluate', {
        expression: expresion,
        awaitPromise: true,
        returnByValue: true,
      });

      if (respuesta.exceptionDetails) {
        throw new Error(respuesta.exceptionDetails.text ?? 'Error al evaluar JavaScript');
      }

      return respuesta.result?.value;
    };

    const navegar = async (ruta, ancho = null) => {
      if (ancho) {
        await cliente.enviar('Emulation.setDeviceMetricsOverride', {
          width: ancho,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false,
        });
      }

      const carga = esperarCDP(cliente, 'Page.loadEventFired', `carga de ${ruta}`);
      await cliente.enviar('Page.navigate', { url: `${ORIGEN}/${ruta}` });
      await carga;
      await esperarCondicion(
        async () => await evaluar('document.readyState === "complete"'),
        `document.readyState de ${ruta}`,
      );
    };

    await navegar('index.html');
    await esperarCondicion(
      async () => await evaluar('location.pathname.endsWith("/login.html")'),
      'redirección al login sin sesión',
    );
    await esperarCondicion(
      async () => await evaluar('Boolean(document.getElementById("formulario-login"))'),
      'formulario de login',
    );

    await evaluar(`(() => {
      const usuario = document.getElementById('usuario');
      const contrasena = document.getElementById('contrasena');
      usuario.value = ${JSON.stringify(USUARIO)};
      usuario.dispatchEvent(new Event('input', { bubbles: true }));
      contrasena.value = ${JSON.stringify(CONTRASENA)};
      contrasena.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('formulario-login').requestSubmit();
      return true;
    })()`);

    await esperarCondicion(
      async () => await evaluar('location.pathname.endsWith("/index.html")'),
      'redirección después del login',
    );
    await esperarCondicion(
      async () => await evaluatingSession(evaluar),
      'token guardado en sessionStorage',
    );

    const paginas = [
      ['index.html', 'La casa, en marcha'],
      ['mesas.html', 'Mesas'],
      ['reservas.html', 'Reservas'],
      ['productos.html', 'Productos'],
      ['pedidos.html', 'Pedidos'],
    ];

    for (const [ruta, titulo] of paginas) {
      await navegar(ruta);

      try {
        await esperarCondicion(
          async () => await evaluar('Boolean(document.querySelector(".pagina, .estado-error"))'),
          `contenido de ${ruta}`,
        );
      } catch (error) {
        const diagnostico = await evaluar(`({
          ruta: location.href,
          titulo: document.title,
          cuerpo: document.body.innerText.slice(0, 1200),
          sesion: sessionStorage.getItem('restaurante_los_araucos_sesion_v1'),
          html: document.getElementById('vista')?.innerHTML.slice(0, 1200) ?? ''
        })`);
        throw new Error(`${error.message}\n${JSON.stringify(diagnostico, null, 2)}`);
      }

      const erroresServicio = await evaluar('document.querySelectorAll(".estado-error").length');
      assert.equal(erroresServicio, 0, `${ruta} contiene errores de servicio`);

      const encabezado = await evaluar('document.querySelector(".pagina h1")?.textContent?.trim() ?? ""');
      assert.equal(encabezado, titulo, `El título de ${ruta} no coincide`);
    }

    await navegar('mesas.html', 800);
    await esperarCondicion(
      async () => await evaluar('Boolean(document.querySelector(".marca__texto"))'),
      'cabecera de mesas a 800 px',
    );
    const marcaVisible = await evaluar(`(() => {
      const marca = document.querySelector('.marca__texto');
      if (!marca) return false;
      const estilos = getComputedStyle(marca);
      const rectangulo = marca.getBoundingClientRect();
      return estilos.display !== 'none' && estilos.visibility !== 'hidden' && rectangulo.width > 0;
    })()`);
    assert.equal(marcaVisible, true, 'El nombre del restaurante debe seguir visible a 800 px');

    await navegar('login.html');
    await esperarCondicion(
      async () => await evaluar('location.pathname.endsWith("/index.html")'),
      'redirección desde login con una sesión válida',
    );
    await esperarCondicion(
      async () => await evaluar('Boolean(document.querySelector(".sesion-usuario .boton"))'),
      'botón de cierre de sesión',
    );

    const token = await evaluar(`JSON.parse(sessionStorage.getItem('restaurante_los_araucos_sesion_v1')).token`);
    assert.ok(token, 'Debe existir un token en sessionStorage');

    const llamadasNegocio = peticiones.filter((peticion) => (
      peticion.metodo !== 'OPTIONS'
      && !peticion.url.endsWith('/auth/login')
    ));
    assert.ok(llamadasNegocio.length > 0, 'Deben existir llamadas de negocio');
    for (const peticion of llamadasNegocio) {
      assert.match(
        peticion.authorization,
        /^Bearer .+/,
        `La llamada ${peticion.metodo} ${peticion.url} no llevó Authorization Bearer`,
      );
    }

    await cliente.enviar('Network.setBlockedURLs', { urls: [`${API.auth}/auth/logout`] });
    await evaluar('document.querySelector(".sesion-usuario .boton").click()');
    await esperarCondicion(
      async () => await evaluar('location.pathname.endsWith("/login.html") && location.search.includes("logout=pendiente")'),
      'redirección después de un logout sin revocación',
    );
    await esperarCondicion(
      async () => await evaluar('sessionStorage.getItem("restaurante_los_araucos_sesion_v1") === null'),
      'eliminación de la sesión local',
    );
    await esperarCondicion(
      async () => await evaluar('Boolean(document.querySelector("#alerta-login:not([hidden])"))'),
      'aviso de revocación pendiente',
    );

    const revocacionDirecta = await fetch(`${API.auth}/auth/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    assert.equal(revocacionDirecta.ok, true, 'El token de la prueba debe revocarse');

    const respuestaRevocado = await fetch(`${API.reservas}/mesas`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(respuestaRevocado.status, 401, 'El token debe quedar revocado en el backend');
    assert.deepEqual(excepciones, [], `Errores JavaScript: ${excepciones.join('; ')}`);

    console.log('E2E_OK');
  } finally {
    cliente?.cerrar();
    chrome.kill();

    await delay(300);
    rmSync(perfil, { recursive: true, force: true });
  }
}

async function evaluatingSession(evaluar) {
  return await evaluar(`(() => {
    try {
      const sesion = JSON.parse(sessionStorage.getItem('restaurante_los_araucos_sesion_v1'));
      return typeof sesion?.token === 'string' && sesion.token.length > 0;
    } catch {
      return false;
    }
  })()`);
}

main().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
});
