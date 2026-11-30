const ESPACIO_DE_NOMBRES_SVG = 'http://www.w3.org/2000/svg';
const ZONA_HORARIA = 'America/Bogota';

function aplicarAtributos(elemento, atributos) {
  for (const [nombre, valor] of Object.entries(atributos ?? {})) {
    if (valor === null || valor === undefined || valor === false) {
      continue;
    }

    if (nombre === 'dataset') {
      Object.assign(elemento.dataset, valor);
    } else if (nombre.startsWith('on') && typeof valor === 'function') {
      elemento.addEventListener(nombre.slice(2), valor);
    } else if (nombre === 'value' && 'value' in elemento) {
      elemento.value = valor;
    } else if (nombre === 'checked' && 'checked' in elemento) {
      elemento.checked = Boolean(valor);
    } else if (nombre === 'disabled' && 'disabled' in elemento) {
      elemento.disabled = Boolean(valor);
    } else {
      elemento.setAttribute(nombre, valor === true ? '' : String(valor));
    }
  }
}

function agregarHijos(padre, hijos) {
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) {
      continue;
    }

    padre.append(hijo instanceof Node ? hijo : String(hijo));
  }
}

export function crearElemento(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  aplicarAtributos(elemento, atributos);
  agregarHijos(elemento, hijos);

  return elemento;
}

export function crearElementoSvg(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElementNS(ESPACIO_DE_NOMBRES_SVG, etiqueta);
  aplicarAtributos(elemento, atributos);
  agregarHijos(elemento, hijos);

  return elemento;
}

function partesEnBogota(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);

  const valores = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));

  return {
    anio: valores.year,
    mes: valores.month,
    dia: valores.day,
    hora: valores.hour,
    minuto: valores.minute,
    segundo: valores.second,
  };
}

export function hoyIso() {
  const { anio, mes, dia } = partesEnBogota();

  return `${anio}-${mes}-${dia}`;
}

export function horaActualBogota() {
  const { hora, minuto, segundo } = partesEnBogota();

  return `${hora}:${minuto}:${segundo}`;
}

export function fechaHoraFuturaPorDefecto(minutosAdelanto = 90) {
  const destino = new Date(Date.now() + minutosAdelanto * 60_000);
  const partes = partesEnBogota(destino);

  return {
    fecha: `${partes.anio}-${partes.mes}-${partes.dia}`,
    hora: `${partes.hora}:${partes.minuto}`,
  };
}

export function esMomentoFuturo(fecha, hora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha ?? ''))) {
    return false;
  }

  const horaNormalizada = normalizarHora(hora);

  if (!horaNormalizada) {
    return false;
  }

  const ahora = partesEnBogota();
  const momentoActual = `${ahora.anio}-${ahora.mes}-${ahora.dia}T${ahora.hora}:${ahora.minuto}:${ahora.segundo}`;
  const momentoSolicitado = `${fecha}T${horaNormalizada}`;

  return momentoSolicitado >= momentoActual;
}

export function normalizarHora(hora) {
  const valor = String(hora ?? '').trim();

  if (/^\d{2}:\d{2}$/.test(valor)) {
    return `${valor}:00`;
  }

  return /^\d{2}:\d{2}:\d{2}$/.test(valor) ? valor : null;
}

export function formatearFecha(fechaIso) {
  if (!fechaIso) {
    return '—';
  }

  const fecha = new Date(`${String(fechaIso).slice(0, 10)}T12:00:00Z`);

  if (Number.isNaN(fecha.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(fecha);
}

export function formatearHora(hora) {
  const normalizada = normalizarHora(hora);

  if (!normalizada) {
    return '—';
  }

  const fecha = new Date(`1970-01-01T${normalizada}-05:00`);

  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: ZONA_HORARIA,
  }).format(fecha);
}

export function formatearFechaHora(fecha, hora) {
  return `${formatearFecha(fecha)} · ${formatearHora(hora)}`;
}

export function precioACentavos(precio) {
  const valor = String(precio ?? '').trim();

  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(valor)) {
    return null;
  }

  const [entero, decimales = ''] = valor.split('.');
  const centimos = Number(entero) * 100 + Number(decimales.padEnd(2, '0'));

  return Number.isSafeInteger(centimos) ? centimos : null;
}

export function centavosAPrecio(centavos) {
  const enteros = Math.trunc(centavos);
  const unidades = Math.abs(enteros % 100).toString().padStart(2, '0');
  const miles = Math.trunc(enteros / 100);

  return `${miles}.${unidades}`;
}

export function formatearCop(centavos) {
  const formato = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
  });

  return formato.format(Math.trunc(centavos) / 100);
}

export function formatearPrecio(precio) {
  const centavos = precioACentavos(precio);

  return centavos === null ? 'Precio no válido' : formatearCop(centavos);
}

export function pluralizar(cantidad, singular, plural) {
  return Number(cantidad) === 1 ? singular : plural;
}

/**
 * Resuelve el nombre de una mesa para mostrarlo en la interfaz.
 * Prefiere la mesa embebida en el recurso y, si no existe, busca en el catálogo.
 */
export function etiquetaMesa(mesaId, mesas, mesaConocida = null) {
  const id = Number(mesaId);
  const mesa = mesaConocida?.numero
    ? mesaConocida
    : (Number.isFinite(id) ? (mesas ?? []).find((item) => item?.numero && Number(item.id) === id) : null);

  if (mesa) {
    return `Mesa ${mesa.numero}`;
  }

  return mesaId === null || mesaId === undefined || mesaId === ''
    ? 'Mesa sin asignar'
    : `Mesa #${mesaId}`;
}

export function reservasDeFecha(reservas, fecha) {
  return (reservas ?? []).filter((reserva) => reserva.fecha === fecha);
}

export function leerConsulta() {
  return new URLSearchParams(window.location.search);
}

export function actualizarConsulta(cambios) {
  const consulta = new URLSearchParams(window.location.search);

  for (const [clave, valor] of Object.entries(cambios ?? {})) {
    consulta.delete(clave);

    if (valor !== null && valor !== undefined && valor !== '') {
      consulta.set(clave, String(valor));
    }
  }

  const texto = consulta.toString();
  const direccion = `${window.location.pathname}${texto === '' ? '' : `?${texto}`}${window.location.hash}`;

  window.history.replaceState(null, '', direccion);
}

export function debounce(funcion, espera = 300) {
  let temporizador;

  return (...argumentos) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcion(...argumentos), espera);
  };
}

export function normalizarTexto(valor) {
  return String(valor ?? '').trim().toLocaleLowerCase('es');
}

export function textoSeguro(valor, alternativa = '—') {
  const texto = String(valor ?? '').trim();

  return texto === '' ? alternativa : texto;
}
