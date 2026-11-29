import assert from 'node:assert/strict';
import test from 'node:test';

const { valorDe } = await import('../js/paginas/inicio.js');

test('la portada desenvuelve el campo data de las respuestas del API', () => {
  const recursos = [{ id: 1 }, { id: 2 }];

  assert.deepEqual(
    valorDe({ status: 'fulfilled', value: { data: recursos, mensaje: 'OK' } }),
    recursos,
  );
  assert.equal(valorDe({ status: 'rejected', reason: new Error('fallo') }), null);
});
