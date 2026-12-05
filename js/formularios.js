import { ApiError } from './api.js?v=4';
import { icono, mostrarAvisoModal, notificar } from './componentes.js?v=6';
import { crearElemento } from './utilidades.js?v=4';

let contadorCampos = 0;
let contadorErrores = 0;

function identificadorCampo(nombre, identificador) {
  if (identificador) {
    return identificador;
  }

  contadorCampos += 1;

  return `campo-${nombre}-${contadorCampos}`;
}

function combinarDescripciones(atributos, identificador) {
  const base = atributos ?? {};
  const actuales = String(base['aria-describedby'] ?? '')
    .split(/\s+/)
    .filter(Boolean);
  const descripciones = [...new Set([...actuales, identificador])];

  return {
    ...atributos,
    'aria-describedby': descripciones.join(' '),
  };
}

function agregarDescripcion(control, identificador) {
  const actuales = String(control.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean);
  const descripciones = [...new Set([...actuales, identificador])];

  control.setAttribute('aria-describedby', descripciones.join(' '));
}

function quitarDescripcion(control, identificador) {
  const descripciones = String(control.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((descripcion) => descripcion && descripcion !== identificador);

  if (descripciones.length > 0) {
    control.setAttribute('aria-describedby', descripciones.join(' '));
  } else {
    control.removeAttribute('aria-describedby');
  }
}

export function campo({
  nombre,
  etiqueta,
  tipo = 'text',
  valor = '',
  ayuda = null,
  ancho = false,
  requerido = false,
  atributos = {},
  identificador = null,
  placeholder = '',
}) {
  const id = identificadorCampo(nombre, identificador);
  const idAyuda = ayuda ? `ayuda-${id}` : null;
  const atributosControl = idAyuda ? combinarDescripciones(atributos, idAyuda) : atributos;

  return crearElemento(
    'div',
    { class: `campo${ancho ? ' campo--ancho' : ''}` },
    crearElemento('label', { class: 'campo__etiqueta', for: id }, etiqueta, requerido ? crearElemento('span', { 'aria-hidden': 'true' }, ' *') : null),
    crearElemento('input', {
      class: 'campo__control',
      id,
      name: nombre,
      type: tipo,
      value: valor ?? '',
      required: requerido,
      placeholder,
      ...atributosControl,
    }),
    ayuda ? crearElemento('small', { class: 'campo__ayuda', id: idAyuda }, ayuda) : null,
  );
}

export function campoArea({
  nombre,
  etiqueta,
  valor = '',
  ayuda = null,
  ancho = true,
  requerido = false,
  atributos = {},
  identificador = null,
  placeholder = '',
}) {
  const id = identificadorCampo(nombre, identificador);
  const idAyuda = ayuda ? `ayuda-${id}` : null;
  const atributosControl = idAyuda ? combinarDescripciones(atributos, idAyuda) : atributos;

  return crearElemento(
    'div',
    { class: `campo${ancho ? ' campo--ancho' : ''}` },
    crearElemento('label', { class: 'campo__etiqueta', for: id }, etiqueta, requerido ? crearElemento('span', { 'aria-hidden': 'true' }, ' *') : null),
    crearElemento('textarea', {
      class: 'campo__control campo__control--area',
      id,
      name: nombre,
      rows: 4,
      required: requerido,
      placeholder,
      ...atributosControl,
    }, valor ?? ''),
    ayuda ? crearElemento('small', { class: 'campo__ayuda', id: idAyuda }, ayuda) : null,
  );
}

export function campoSeleccion({
  nombre,
  etiqueta,
  opciones = [],
  seleccionado = '',
  ayuda = null,
  ancho = false,
  requerido = false,
  atributos = {},
  identificador = null,
}) {
  const id = identificadorCampo(nombre, identificador);
  const idAyuda = ayuda ? `ayuda-${id}` : null;
  const atributosControl = idAyuda ? combinarDescripciones(atributos, idAyuda) : atributos;

  return crearElemento(
    'div',
    { class: `campo${ancho ? ' campo--ancho' : ''}` },
    crearElemento('label', { class: 'campo__etiqueta', for: id }, etiqueta, requerido ? crearElemento('span', { 'aria-hidden': 'true' }, ' *') : null),
    crearElemento(
      'select',
      {
        class: 'campo__control',
        id,
        name: nombre,
        required: requerido,
        ...atributosControl,
      },
      opciones.map((opcion) =>
        crearElemento(
          'option',
          {
            value: opcion.valor ?? '',
            disabled: opcion.deshabilitada ?? false,
            selected: String(opcion.valor ?? '') === String(seleccionado ?? ''),
          },
          opcion.texto ?? String(opcion.valor ?? ''),
        ),
      ),
    ),
    ayuda ? crearElemento('small', { class: 'campo__ayuda', id: idAyuda }, ayuda) : null,
  );
}

export function campoCasilla({ nombre, etiqueta, valor = false, ayuda = null, ancho = false, identificador = null }) {
  const id = identificadorCampo(nombre, identificador);
  const idAyuda = ayuda ? `ayuda-${id}` : null;
  const control = crearElemento('input', {
    id,
    name: nombre,
    type: 'checkbox',
    checked: valor,
    ...(idAyuda ? { 'aria-describedby': idAyuda } : {}),
  });

  return crearElemento(
    'div',
    { class: `campo campo--casilla${ancho ? ' campo--ancho' : ''}` },
    crearElemento(
      'label',
      { class: 'casilla', for: id },
      control,
      crearElemento('span', {}, etiqueta),
    ),
    ayuda ? crearElemento('small', { class: 'campo__ayuda', id: idAyuda }, ayuda) : null,
  );
}

export function alertaGeneral() {
  return crearElemento('p', { class: 'alerta alerta--error', role: 'alert', hidden: true });
}

export function limpiarErrores(formulario, alerta) {
  const controles = [...formulario.querySelectorAll('[aria-describedby]')];

  formulario.querySelectorAll('.mensaje-error[id]').forEach((nodo) => {
    controles.forEach((control) => quitarDescripcion(control, nodo.id));
    nodo.remove();
  });

  formulario.querySelectorAll('.mensaje-error:not([id])').forEach((nodo) => nodo.remove());
  formulario.querySelectorAll('[aria-invalid]').forEach((nodo) => nodo.removeAttribute('aria-invalid'));
  alerta.hidden = true;
  alerta.replaceChildren();
}

export function mostrarErrorGeneral(alerta, texto) {
  alerta.replaceChildren(
    crearElemento(
      'span',
      { class: 'alerta__icono', 'aria-hidden': 'true' },
      icono('alerta'),
    ),
    crearElemento(
      'span',
      { class: 'alerta__contenido' },
      crearElemento('strong', {}, 'Atención'),
      crearElemento('span', {}, texto),
    ),
  );
  alerta.hidden = false;

  if (!alerta.hasAttribute('tabindex')) {
    alerta.setAttribute('tabindex', '-1');
  }

  alerta.focus({ preventScroll: true });
}

export function mostrarErrores(formulario, errores) {
  const erroresSinCampo = [];
  let primerControl = null;

  formulario.querySelectorAll('.mensaje-error[id]').forEach((nodo) => {
    formulario.querySelectorAll('[aria-describedby]').forEach((control) => quitarDescripcion(control, nodo.id));
    nodo.remove();
  });

  for (const [nombre, mensaje] of Object.entries(errores ?? {})) {
    const control = formulario.elements?.[nombre] ?? formulario.querySelector(`[name="${CSS.escape(nombre)}"]`);
    const contenedor = control?.closest?.('.campo');

    if (!control || !contenedor) {
      erroresSinCampo.push(mensaje);
      continue;
    }

    control.setAttribute('aria-invalid', 'true');
    contadorErrores += 1;
    const idError = `error-${control.id || 'campo'}-${contadorErrores}`;
    agregarDescripcion(control, idError);
    contenedor.append(
      crearElemento(
        'small',
        { class: 'mensaje-error', id: idError, role: 'alert' },
        icono('alerta'),
        crearElemento('span', {}, mensaje),
      ),
    );
    primerControl ??= control;
  }

  primerControl?.focus();

  return erroresSinCampo;
}

export function manejarEnvio(formulario, alerta, accion, { textoCargando = 'Guardando…' } = {}) {
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarErrores(formulario, alerta);

    if (!formulario.reportValidity()) {
      return;
    }

    const boton = formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton?.textContent ?? '';

    if (boton) {
      boton.disabled = true;
      boton.textContent = textoCargando;
    }

    try {
      await accion(Object.fromEntries(new FormData(formulario)), formulario);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        mostrarErrorGeneral(alerta, 'Ocurrió un error inesperado. Intente nuevamente.');
        return;
      }

      if (error.esValidacion && error.fieldErrors) {
        const erroresSinCampo = mostrarErrores(formulario, error.fieldErrors);

        if (erroresSinCampo.length > 0) {
          mostrarAvisoModal({
            titulo: 'Revise la información',
            mensaje: erroresSinCampo.join(' '),
            tipo: 'alerta',
          });
        }
      } else {
        mostrarAvisoModal({
          titulo: 'No se pudo completar',
          mensaje: error.message,
          tipo: 'error',
        });
      }
    } finally {
      if (boton) {
        boton.disabled = false;
        boton.textContent = textoOriginal;
      }
    }
  });
}

export function abrirDialogo({ titulo, descripcion = null, contenido, pie = null, alCerrar = null }) {
  const tituloId = `dialogo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const descripcionId = `${tituloId}-descripcion`;
  const dialogo = crearElemento(
    'dialog',
    {
      class: 'dialogo',
      'aria-labelledby': tituloId,
      'aria-describedby': descripcion ? descripcionId : null,
    },
    crearElemento(
      'header',
      { class: 'dialogo__cabecera' },
      crearElemento('h2', { id: tituloId }, titulo),
      descripcion ? crearElemento('p', { id: descripcionId, class: 'texto-suave' }, descripcion) : null,
    ),
    crearElemento('div', { class: 'dialogo__contenido' }, contenido),
    pie ? crearElemento('footer', { class: 'dialogo__pie' }, pie) : null,
  );

  dialogo.addEventListener('close', () => {
    alCerrar?.();
    dialogo.remove();
  });

  document.body.append(dialogo);
  dialogo.showModal();

  queueMicrotask(() => {
    const primerControl = dialogo.querySelector('input, select, textarea, button');
    primerControl?.focus();
  });

  return dialogo;
}

export function confirmar({ titulo, mensaje, textoBoton = 'Confirmar', peligrosa = false }) {
  return new Promise((resolver) => {
    const tituloId = `confirmacion-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const dialogo = crearElemento(
      'dialog',
      { class: `dialogo dialogo--confirmacion${peligrosa ? ' dialogo--peligrosa' : ''}`, 'aria-labelledby': tituloId },
      crearElemento(
        'form',
        { method: 'dialog', class: 'formulario' },
        crearElemento('h2', { id: tituloId }, peligrosa ? icono('alerta') : null, titulo),
        crearElemento('p', {}, mensaje),
        crearElemento(
          'div',
          { class: 'formulario__pie' },
          crearElemento('button', { type: 'submit', value: 'cancelar', class: 'boton boton--secundario' }, 'Volver'),
          crearElemento('button', { type: 'submit', value: 'aceptar', class: `boton boton--${peligrosa ? 'peligro' : 'primario'}` }, textoBoton),
        ),
      ),
    );

    dialogo.addEventListener('close', () => {
      resolver(dialogo.returnValue === 'aceptar');
      dialogo.remove();
    });

    document.body.append(dialogo);
    dialogo.showModal();
  });
}

export async function ejecutarAccion(accion, recargar = null) {
  try {
    const { mensaje } = await accion();
    notificar(mensaje || 'La operación se completó correctamente.');
  } catch (error) {
    const texto = error instanceof ApiError ? error.message : 'No se pudo completar la operación.';
    mostrarAvisoModal({
      titulo: 'No se pudo completar',
      mensaje: texto,
      tipo: 'error',
    });
    return false;
  }

  if (recargar) {
    await recargar();
  }

  return true;
}
