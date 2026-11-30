import assert from 'node:assert/strict';
import test from 'node:test';

const { etiquetaMesa, precioACentavos, reservasDeFecha } = await import('../js/utilidades.js');

test('el precio del frontend acepta el mismo máximo que el backend', () => {
  assert.equal(precioACentavos('99999999.99'), 9_999_999_999);
  assert.equal(precioACentavos('999999999.99'), null);
  assert.equal(precioACentavos('10.999'), null);
});

test('la etiqueta de mesa muestra el número y no el identificador', () => {
  const mesas = [
    { id: 1, numero: 'MESA-1' },
    { id: 2, numero: 'MESA-2' },
  ];

  assert.equal(etiquetaMesa(2, mesas), 'Mesa MESA-2');
  assert.equal(etiquetaMesa('2', mesas), 'Mesa MESA-2');
  assert.equal(etiquetaMesa(9, mesas), 'Mesa #9');
  assert.equal(etiquetaMesa(null, mesas), 'Mesa sin asignar');
  assert.equal(etiquetaMesa(2, []), 'Mesa #2');
});

test('la etiqueta de mesa prefiere la mesa embebida en el recurso', () => {
  const mesas = [{ id: 2, numero: 'MESA-2' }];

  assert.equal(etiquetaMesa(2, mesas, { id: 2, numero: 'MESA-2' }), 'Mesa MESA-2');
  assert.equal(etiquetaMesa(2, [], { id: 2, numero: 'MESA-2' }), 'Mesa MESA-2');
  assert.equal(etiquetaMesa(3, mesas, { id: 3, numero: 'MESA-3' }), 'Mesa MESA-3');
});

test('las reservas de una fecha se separan del listado completo', () => {
  const reservas = [
    { id: 1, fecha: '2026-11-30' },
    { id: 2, fecha: '2026-12-01' },
    { id: 3, fecha: '2026-11-30' },
  ];

  assert.deepEqual(reservasDeFecha(reservas, '2026-11-30').map((reserva) => reserva.id), [1, 3]);
  assert.deepEqual(reservasDeFecha(reservas, '2026-01-01'), []);
  assert.deepEqual(reservasDeFecha(null, '2026-11-30'), []);
});
