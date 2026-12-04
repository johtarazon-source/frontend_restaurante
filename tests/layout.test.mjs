import assert from 'node:assert/strict';
import test from 'node:test';

import { resolverSeccion } from '../js/layout.js';

test('el buscador rápido resuelve las secciones del panel', () => {
  assert.equal(resolverSeccion(' inicio '), 'index.html');
  assert.equal(resolverSeccion('mes'), 'mesas.html');
  assert.equal(resolverSeccion('reservas'), 'reservas.html');
  assert.equal(resolverSeccion('PRODUCTOS'), 'productos.html');
  assert.equal(resolverSeccion('pedido'), 'pedidos.html');
});

test('el buscador rápido no inventa destinos para consultas desconocidas', () => {
  assert.equal(resolverSeccion(''), null);
  assert.equal(resolverSeccion('clientes'), null);
});
