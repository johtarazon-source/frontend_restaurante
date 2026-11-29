import assert from 'node:assert/strict';
import test from 'node:test';

const { clienteReservas } = await import('../js/api.js?v=3');

test('el cliente respeta una señal externa ya cancelada', async () => {
  const controlador = new AbortController();
  controlador.abort();

  globalThis.fetch = async (_url, opciones) => {
    if (opciones.signal.aborted) {
      const error = new Error('cancelada');
      error.name = 'AbortError';
      throw error;
    }

    return new Response(JSON.stringify({ ok: true, mensaje: 'OK', data: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  await assert.rejects(
    () => clienteReservas.get('/mesas', null, { signal: controlador.signal }),
    /La solicitud fue cancelada/,
  );
});

test('el cliente cancela una petición en curso mediante la señal externa', async () => {
  const controlador = new AbortController();

  globalThis.fetch = async (_url, opciones) => await new Promise((_resolver, rechazar) => {
    opciones.signal.addEventListener('abort', () => {
      const error = new Error('cancelada');
      error.name = 'AbortError';
      rechazar(error);
    }, { once: true });

    controlador.abort();
  });

  await assert.rejects(
    () => clienteReservas.get('/mesas', null, { signal: controlador.signal }),
    /La solicitud fue cancelada/,
  );
});
