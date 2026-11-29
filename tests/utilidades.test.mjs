import assert from 'node:assert/strict';
import test from 'node:test';

const { precioACentavos } = await import('../js/utilidades.js');

test('el precio del frontend acepta el mismo máximo que el backend', () => {
  assert.equal(precioACentavos('99999999.99'), 9_999_999_999);
  assert.equal(precioACentavos('999999999.99'), null);
  assert.equal(precioACentavos('10.999'), null);
});
