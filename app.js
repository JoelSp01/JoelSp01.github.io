// Idioma -----------------------------------------------------------------
const botonIdioma = document.getElementById('idioma');
let idioma = 'es';

function aplicarIdioma(nuevo) {
  idioma = nuevo;
  document.documentElement.lang = nuevo;
  document.querySelectorAll('[data-en]').forEach((el) => {
    if (!el.dataset.es) el.dataset.es = el.textContent.trim().replace(/\s+/g, ' ');
    el.textContent = nuevo === 'en' ? el.dataset.en : el.dataset.es;
  });
  if (botonIdioma) {
    botonIdioma.textContent = nuevo === 'en' ? 'ES' : 'EN';
    botonIdioma.setAttribute('aria-label', nuevo === 'en' ? 'Cambiar a español' : 'Switch to English');
  }
  try {
    localStorage.setItem('idioma', nuevo);
  } catch {
    /* sin almacenamiento: el idioma solo dura esta visita */
  }
  if (typeof pintarSenal === 'function') pintarSenal();
}

botonIdioma?.addEventListener('click', () => aplicarIdioma(idioma === 'es' ? 'en' : 'es'));

// Demostración: cola de reportes sin cobertura ----------------------------
const cola = document.getElementById('cola');

const textos = {
  es: {
    conSenal: 'Con señal',
    sinSenal: 'Sin señal',
    reporte: 'Reporte',
    guardado: (c) => `Guardado en el teléfono con la clave ${c}. Saldrá solo cuando vuelva la señal.`,
    registrado: (c) => `Registrado en el servidor con la clave ${c}.`,
    repetido: (c) => `El servidor ya tenía la clave ${c}. Devuelve el mismo registro y no crea otro.`,
    sincronizado: (n) => `Volvió la señal: ${n === 1 ? 'salió 1 reporte' : `salieron ${n} reportes`}, sin tocar nada.`,
    enCola: (c) => `La clave ${c} ya espera en el teléfono. Se enviará una sola vez.`,
    nadaQueReenviar: 'Todavía no hay un reporte que reenviar.',
    inicio: 'Hay dos reportes esperando en el teléfono. Activa la señal para verlos salir.',
    corte: 'Se cayó la señal. Lo que envíes ahora queda guardado en el teléfono.',
    conectado: 'Con señal, lo que envíes llega directo al servidor.',
  },
  en: {
    conSenal: 'Signal on',
    sinSenal: 'No signal',
    reporte: 'Report',
    guardado: (c) => `Saved on the phone with key ${c}. It will go out by itself when the signal returns.`,
    registrado: (c) => `Recorded on the server with key ${c}.`,
    repetido: (c) => `The server already had key ${c}. It returns the same record and creates no new one.`,
    sincronizado: (n) => `Signal is back: ${n === 1 ? '1 report went out' : `${n} reports went out`}, hands off.`,
    enCola: (c) => `Key ${c} is already waiting on the phone. It will be sent only once.`,
    nadaQueReenviar: 'There is no report to resend yet.',
    inicio: 'Two reports are waiting on the phone. Turn the signal on to watch them go out.',
    corte: 'The signal dropped. Anything you send now stays on the phone.',
    conectado: 'With signal, anything you send goes straight to the server.',
  },
};

let pintarSenal;

if (cola) {
  const interruptor = document.getElementById('senal');
  const senalTexto = document.getElementById('senal-texto');
  const listaTelefono = document.getElementById('telefono');
  const listaServidor = document.getElementById('servidor');
  const vacioTelefono = document.getElementById('telefono-vacio');
  const vacioServidor = document.getElementById('servidor-vacio');
  const cuentaTelefono = document.getElementById('cuenta-telefono');
  const cuentaServidor = document.getElementById('cuenta-servidor');
  const estado = document.getElementById('estado');
  const MAX_FILAS = 4;

  let conSenal = false;
  let numero = 0;
  let ultimo = null;
  let ultimoMensaje = ['inicio'];
  const pendientes = [];
  const registrados = new Map();

  const t = () => textos[idioma];
  const clave = () => Math.random().toString(16).slice(2, 6) + '-' + Math.random().toString(16).slice(2, 4);

  function decir(nombre, ...args) {
    ultimoMensaje = [nombre, ...args];
    const valor = t()[nombre];
    estado.textContent = typeof valor === 'function' ? valor(...args) : valor;
  }

  function fila(reporte, clase) {
    const li = document.createElement('li');
    li.className = `reporte ${clase}`;
    li.dataset.clave = reporte.clave;
    const nombre = document.createElement('span');
    nombre.textContent = `${t().reporte} ${reporte.numero}`;
    nombre.dataset.numero = reporte.numero;
    const etiqueta = document.createElement('span');
    etiqueta.className = 'reporte__clave';
    etiqueta.textContent = reporte.clave;
    li.append(nombre, etiqueta);
    return li;
  }

  function contar() {
    cuentaTelefono.textContent = pendientes.length;
    cuentaServidor.textContent = registrados.size;
    vacioTelefono.hidden = pendientes.length > 0;
    vacioServidor.hidden = registrados.size > 0;
  }

  function recortar(lista) {
    while (lista.children.length > MAX_FILAS) lista.lastElementChild.remove();
  }

  function guardarEnTelefono(reporte) {
    pendientes.push(reporte);
    listaTelefono.prepend(fila(reporte, 'reporte--pendiente'));
    recortar(listaTelefono);
    contar();
  }

  function entregar(reporte) {
    if (registrados.has(reporte.clave)) {
      const existente = listaServidor.querySelector(`[data-clave="${reporte.clave}"]`);
      if (existente) {
        existente.classList.remove('reporte--repetido');
        void existente.offsetWidth;
        existente.classList.add('reporte--repetido');
      }
      return false;
    }
    registrados.set(reporte.clave, reporte);
    listaServidor.prepend(fila(reporte, 'reporte--registrado'));
    recortar(listaServidor);
    contar();
    return true;
  }

  function vaciarCola() {
    const salen = pendientes.splice(0);
    if (salen.length === 0) return;
    let nuevos = 0;
    let repetida = null;
    salen.forEach((reporte, i) => {
      setTimeout(() => {
        const li = listaTelefono.querySelector(`[data-clave="${reporte.clave}"]`);
        li?.classList.add('reporte--sale');
        setTimeout(() => li?.remove(), 280);
        if (entregar(reporte)) nuevos += 1;
        else repetida = reporte.clave;
        contar();
        if (i === salen.length - 1) {
          if (repetida && nuevos === 0) decir('repetido', repetida);
          else decir('sincronizado', nuevos);
        }
      }, 260 * (i + 1));
    });
  }

  pintarSenal = function () {
    interruptor.setAttribute('aria-checked', String(conSenal));
    senalTexto.textContent = conSenal ? t().conSenal : t().sinSenal;
    cola.dataset.senal = conSenal ? 'si' : 'no';
    document.querySelectorAll('.reporte [data-numero]').forEach((el) => {
      el.textContent = `${t().reporte} ${el.dataset.numero}`;
    });
    decir(...ultimoMensaje);
  };

  interruptor.addEventListener('click', () => {
    conSenal = !conSenal;
    if (conSenal) {
      if (pendientes.length === 0) ultimoMensaje = ['conectado'];
      pintarSenal();
      vaciarCola();
    } else {
      ultimoMensaje = ['corte'];
      pintarSenal();
    }
  });

  document.getElementById('reportar').addEventListener('click', () => {
    const reporte = { clave: clave(), numero: ++numero };
    ultimo = reporte;
    if (conSenal) {
      entregar(reporte);
      decir('registrado', reporte.clave);
    } else {
      guardarEnTelefono(reporte);
      decir('guardado', reporte.clave);
    }
  });

  document.getElementById('reenviar').addEventListener('click', () => {
    if (!ultimo) return decir('nadaQueReenviar');
    if (conSenal) {
      if (entregar(ultimo)) decir('registrado', ultimo.clave);
      else decir('repetido', ultimo.clave);
      return;
    }
    if (pendientes.some((r) => r.clave === ultimo.clave)) return decir('enCola', ultimo.clave);
    guardarEnTelefono(ultimo);
    decir('guardado', ultimo.clave);
  });

  // Estado inicial: dos reportes ya esperando, para que el primer gesto sea activar la señal.
  for (let i = 0; i < 2; i += 1) {
    const reporte = { clave: clave(), numero: ++numero };
    ultimo = reporte;
    guardarEnTelefono(reporte);
  }
  contar();
  pintarSenal();
}

// Idioma guardado, o inglés si el navegador no está en español.
let guardado = null;
try {
  guardado = localStorage.getItem('idioma');
} catch {
  /* sin almacenamiento */
}
const preferido = guardado || (navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en');
if (preferido === 'en') aplicarIdioma('en');
