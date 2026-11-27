const TIEMPO_LIMITE_POR_DEFECTO = 12_000;

export const URL_SERVICIO_RESERVAS = 'http://127.0.0.1:8102';
export const URL_SERVICIO_PRODUCTOS = 'http://127.0.0.1:8103';
export const URL_SERVICIO_PEDIDOS = 'http://127.0.0.1:8104';

function limpiarMensaje(mensaje, alternativa) {
  if (typeof mensaje !== 'string') {
    return alternativa;
  }

  const limpio = mensaje.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();

  return limpio.length > 0 ? limpio.slice(0, 300) : alternativa;
}

function esObjetoSimple(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

function extraerErroresDeCampo(data) {
  if (!esObjetoSimple(data)) {
    return null;
  }

  const errores = {};

  for (const [campo, mensaje] of Object.entries(data)) {
    if (typeof mensaje === 'string') {
      errores[campo] = mensaje;
    } else if (Array.isArray(mensaje)) {
      errores[campo] = mensaje.filter((item) => typeof item === 'string').join(' ');
    } else if (mensaje !== null && mensaje !== undefined) {
      errores[campo] = String(mensaje);
    }
  }

  return Object.keys(errores).length > 0 ? errores : null;
}

export class ApiError extends Error {
  constructor(mensaje, code = 0, fieldErrors = null) {
    const texto = limpiarMensaje(mensaje, 'Ocurrió un error al comunicarse con el servidor.');

    super(texto);
    this.name = 'ApiError';
    this.code = Number(code) || 0;
    this.fieldErrors = fieldErrors;

    // Alias compatibles con el patrón del frontend de referencia.
    this.codigoEstado = this.code;
    this.errores = this.fieldErrors;
  }

  get esValidacion() {
    return this.code === 422;
  }
}

export class ApiClient {
  constructor(baseUrl, { timeout = TIEMPO_LIMITE_POR_DEFECTO } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeout = timeout;
  }

  construirUrl(ruta, consulta = {}) {
    const url = new URL(`${this.baseUrl}/${String(ruta).replace(/^\//, '')}`);

    for (const [clave, valor] of Object.entries(consulta ?? {})) {
      if (valor !== null && valor !== undefined && valor !== '') {
        url.searchParams.set(clave, String(valor));
      }
    }

    return url;
  }

  async solicitar(metodo, ruta, { cuerpo, consulta, timeout = this.timeout, signal } = {}) {
    const url = this.construirUrl(ruta, consulta);
    const controlador = new AbortController();
    let expiro = false;

    const temporizador = setTimeout(() => {
      expiro = true;
      controlador.abort();
    }, timeout);

    const_abortarExternamente = () => controlador.abort();

    if (signal) {
      if (signal.aborted) {
        controlador.abort();
      } else {
        signal.addEventListener('abort', _abortarExternamente, { once: true });
      }
    }

    const cabeceras = { Accept: 'application/json' };

    if (cuerpo !== undefined) {
      cabeceras['Content-Type'] = 'application/json';
    }

    let respuesta;

    try {
      respuesta = await fetch(url, {
        method: metodo,
        headers: cabeceras,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        signal: controlador.signal,
      });
    } catch (error) {
      if (expiro) {
        throw new ApiError('La solicitud tardó demasiado. Intente nuevamente.', 0);
      }

      if (error?.name === 'AbortError') {
        throw new ApiError('La solicitud fue cancelada.', 0);
      }

      throw new ApiError('No se pudo conectar con el servicio. Revise que esté disponible.', 0);
    } finally {
      clearTimeout(temporizador);
      signal?.removeEventListener('abort', _abortarExternamente);
    }

    let contenido = null;

    try {
      if (respuesta.status !== 204) {
        const texto = await respuesta.text();
        contenido = texto === '' ? null : JSON.parse(texto);
      }
    } catch {
      contenido = null;
    }

    const esEnvelope = esObjetoSimple(contenido) && 'ok' in contenido;

    if (!respuesta.ok || (esEnvelope && contenido.ok === false)) {
      const mensaje = esEnvelope
        ? contenido.mensaje
        : `La solicitud falló con el estado ${respuesta.status}.`;
      const errores = esEnvelope ? extraerErroresDeCampo(contenido.data) : null;
      const code = respuesta.ok ? 502 : respuesta.status;

      throw new ApiError(mensaje, code, errores);
    }

    if (esEnvelope) {
      return {
        data: contenido.data ?? null,
        mensaje: limpiarMensaje(contenido.mensaje, ''),
      };
    }

    return {
      data: contenido,
      mensaje: '',
    };
  }

  get(ruta, consulta, opciones) {
    return this.solicitar('GET', ruta, { ...opciones, consulta });
  }

  post(ruta, cuerpo = {}, opciones) {
    return this.solicitar('POST', ruta, { ...opciones, cuerpo });
  }

  put(ruta, cuerpo = {}, opciones) {
    return this.solicitar('PUT', ruta, { ...opciones, cuerpo });
  }

  patch(ruta, cuerpo = {}, opciones) {
    return this.solicitar('PATCH', ruta, { ...opciones, cuerpo });
  }

  delete(ruta, opciones) {
    return this.solicitar('DELETE', ruta, opciones);
  }
}

export const clienteReservas = new ApiClient(URL_SERVICIO_RESERVAS);
export const clienteProductos = new ApiClient(URL_SERVICIO_PRODUCTOS);
export const clientePedidos = new ApiClient(URL_SERVICIO_PEDIDOS);
