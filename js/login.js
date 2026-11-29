import { manejarEnvio, mostrarErrorGeneral } from './formularios.js?v=3';
import { destinoTrasLogin, iniciarSesion, validarSesion } from './sesion.js?v=3';

const formulario = document.getElementById('formulario-login');
const alerta = document.getElementById('alerta-login');

async function comprobarSesionExistente() {
  try {
    if (await validarSesion()) {
      globalThis.location.replace(destinoTrasLogin());
      return true;
    }
  } catch {
    // Si el servicio no responde, el usuario todavía puede intentar iniciar sesión.
  }

  return false;
}

if (formulario && alerta) {
  const parametros = new URLSearchParams(globalThis.location.search);

  if (parametros.get('logout') === 'pendiente') {
    mostrarErrorGeneral(
      alerta,
      'La sesión se cerró en este navegador, pero no se pudo confirmar su revocación en el servidor.',
    );
  }

  void comprobarSesionExistente();

  manejarEnvio(
    formulario,
    alerta,
    async (valores) => {
      await iniciarSesion(valores.usuario, valores.contrasena);
      globalThis.location.assign(destinoTrasLogin());
    },
    { textoCargando: 'Iniciando…' },
  );
}
