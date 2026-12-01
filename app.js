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
  if (typeof pintarCifras === 'function') pintarCifras();
  (window.__repintar || []).forEach((f) => f());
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

// Movimiento -------------------------------------------------------------
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Aparición al entrar en pantalla
const observador = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      observador.unobserve(e.target);
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
);
document.querySelectorAll('[data-aparece]').forEach((el) => observador.observe(el));

// Cifras que cuentan hasta su valor
function formatear(n) {
  return n.toLocaleString(idioma === 'en' ? 'en-US' : 'de-DE') + '+';
}

function pintarCifras() {
  document.querySelectorAll('[data-cuenta]').forEach((el) => {
    if (el.dataset.listo) el.textContent = formatear(Number(el.dataset.cuenta));
  });
}

const contador = new IntersectionObserver(
  (entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      contador.unobserve(e.target);
      const el = e.target;
      const meta = Number(el.dataset.cuenta);
      if (sinMovimiento) {
        el.dataset.listo = '1';
        el.textContent = formatear(meta);
        return;
      }
      const inicio = performance.now();
      const dura = 1600;
      const paso = (ahora) => {
        const t = Math.min(1, (ahora - inicio) / dura);
        const suave = 1 - Math.pow(1 - t, 4);
        el.textContent = formatear(Math.round(meta * suave));
        if (t < 1) requestAnimationFrame(paso);
        else el.dataset.listo = '1';
      };
      requestAnimationFrame(paso);
    });
  },
  { threshold: 0.6 },
);
document.querySelectorAll('[data-cuenta]').forEach((el) => contador.observe(el));

// Paralaje suave del escenario
const escenario = document.getElementById('escenario');
if (escenario && !sinMovimiento) {
  const capas = [...escenario.querySelectorAll('[data-paralaje]')];
  let pendiente = false;
  const mover = () => {
    pendiente = false;
    const y = Math.min(window.scrollY, 1400);
    capas.forEach((capa) => {
      capa.style.transform = `translate3d(0, ${(y * Number(capa.dataset.paralaje)).toFixed(1)}px, 0)`;
    });
  };
  window.addEventListener(
    'scroll',
    () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(mover);
    },
    { passive: true },
  );
}

// Carrusel
const carrusel = document.getElementById('carrusel');
if (carrusel) {
  const tarjetas = [...carrusel.querySelectorAll('.rasgo')];
  const puntos = document.getElementById('puntos');
  const anterior = document.getElementById('anterior');
  const siguiente = document.getElementById('siguiente');
  let actual = 0;

  const ir = (i) => {
    const destino = tarjetas[Math.max(0, Math.min(tarjetas.length - 1, i))];
    const margen = parseFloat(getComputedStyle(carrusel).scrollPaddingLeft) || 0;
    carrusel.scrollTo({ left: destino.offsetLeft - margen, behavior: sinMovimiento ? 'auto' : 'smooth' });
  };

  tarjetas.forEach((_, i) => {
    const punto = document.createElement('button');
    punto.type = 'button';
    punto.className = 'control__punto';
    punto.setAttribute('aria-label', `Proyecto ${i + 1}`);
    punto.addEventListener('click', () => ir(i));
    puntos.append(punto);
  });

  const marcar = () => {
    const margen = parseFloat(getComputedStyle(carrusel).scrollPaddingLeft) || 0;
    const x = carrusel.scrollLeft + margen;
    let cerca = 0;
    tarjetas.forEach((t, i) => {
      if (Math.abs(t.offsetLeft - x) < Math.abs(tarjetas[cerca].offsetLeft - x)) cerca = i;
    });
    if (carrusel.scrollLeft + carrusel.clientWidth >= carrusel.scrollWidth - 4) cerca = tarjetas.length - 1;
    actual = cerca;
    [...puntos.children].forEach((p, i) => p.setAttribute('aria-current', String(i === actual)));
    anterior.disabled = actual === 0;
    siguiente.disabled = actual === tarjetas.length - 1;
  };

  anterior.addEventListener('click', () => ir(actual - 1));
  siguiente.addEventListener('click', () => ir(actual + 1));
  carrusel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') ir(actual + 1);
    if (e.key === 'ArrowLeft') ir(actual - 1);
  });
  carrusel.addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
  marcar();
}

// Demostraciones de la portada -------------------------------------------
window.__repintar = window.__repintar || [];
const L = (es, en) => (idioma === 'en' ? en : es);
const espera = (ms) => new Promise((r) => setTimeout(r, sinMovimiento ? 0 : ms));

// Pestañas
const demos = document.getElementById('demos');
if (demos) {
  const tabs = [...demos.querySelectorAll('.demos__tab')];
  const paneles = [...demos.querySelectorAll('.demos__panel')];
  const mostrar = (nombre) => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.demo === nombre)));
    paneles.forEach((p) => (p.hidden = p.dataset.panel !== nombre));
    demos.dispatchEvent(new CustomEvent('demo', { detail: nombre }));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => mostrar(t.dataset.demo));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const sig = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      sig.focus();
      mostrar(sig.dataset.demo);
    });
  });
}

// 2. Una factura, nunca dos
(() => {
  const emitir = document.getElementById('f-emitir');
  if (!emitir) return;
  const red = document.getElementById('f-red');
  const lista = document.getElementById('f-lista');
  const facturas = document.getElementById('f-facturas');
  const estado = document.getElementById('f-estado');
  const nIntentos = document.getElementById('f-intentos');
  const nTotal = document.getElementById('f-total');
  const vacioL = document.getElementById('f-lista-vacio');
  const vacioF = document.getElementById('f-facturas-vacio');
  const intentos = []; // { n, clave, fase: enviando | perdido | emitida | repetida }
  const emitidas = []; // { numero, clave }
  let inestable = true;
  let ocupado = false;
  let mensaje = null;
  let secuencia = 122;

  const textoFase = {
    enviando: () => L('enviando', 'sending'),
    perdido: () => L('sin respuesta', 'no reply'),
    emitida: () => L('emitida', 'issued'),
    repetida: () => L('ya estaba emitida', 'already issued'),
  };

  function pintar() {
    lista.replaceChildren(
      ...intentos
        .slice(-4)
        .reverse()
        .map((i) => {
          const li = document.createElement('li');
          const clase = { enviando: 'enviando', perdido: 'fallo', emitida: 'registrado', repetida: 'registrado' }[i.fase];
          li.className = `reporte reporte--${clase}`;
          const a = document.createElement('span');
          a.textContent = `${L('Intento', 'Attempt')} ${i.n} · ${i.clave}`;
          const b = document.createElement('span');
          b.className = 'reporte__clave';
          b.textContent = textoFase[i.fase]();
          li.append(a, b);
          return li;
        }),
    );
    facturas.replaceChildren(
      ...emitidas
        .slice(-4)
        .reverse()
        .map((f) => {
          const li = document.createElement('li');
          li.className = 'reporte reporte--registrado';
          li.dataset.clave = f.clave;
          const a = document.createElement('span');
          a.textContent = `${L('Factura', 'Invoice')} ${f.numero}`;
          const b = document.createElement('span');
          b.className = 'reporte__clave';
          b.textContent = f.clave;
          li.append(a, b);
          return li;
        }),
    );
    nIntentos.textContent = intentos.length;
    nTotal.textContent = emitidas.length;
    vacioL.hidden = intentos.length > 0;
    vacioF.hidden = emitidas.length > 0;
    red.setAttribute('aria-checked', String(inestable));
    document.getElementById('f-red-texto').textContent = inestable
      ? L('Conexión inestable', 'Unstable connection')
      : L('Conexión estable', 'Stable connection');
    estado.textContent = mensaje
      ? mensaje()
      : L(
          'Emite una factura. Con la conexión inestable, la primera respuesta se pierde y el sistema reintenta.',
          'Issue an invoice. With an unstable connection the first reply is lost and the system retries.',
        );
    emitir.disabled = ocupado;
  }

  async function enviar(clave) {
    const intento = { n: intentos.length + 1, clave, fase: 'enviando' };
    intentos.push(intento);
    pintar();
    await espera(850);
    const existente = emitidas.find((f) => f.clave === clave);
    if (existente) {
      intento.fase = 'repetida';
      pintar();
      const fila = facturas.querySelector(`[data-clave="${clave}"]`);
      fila?.classList.add('reporte--repetido');
      return existente;
    }
    const factura = { numero: `001-001-${String(++secuencia).padStart(6, '0')}`, clave };
    emitidas.push(factura);
    const perdida = inestable && intento.n === intentos.filter((i) => i.clave === clave)[0].n;
    intento.fase = perdida ? 'perdido' : 'emitida';
    pintar();
    return perdida ? null : factura;
  }

  emitir.addEventListener('click', async () => {
    if (ocupado) return;
    ocupado = true;
    const clave = 'F-' + Math.random().toString(16).slice(2, 6);
    mensaje = () => L('Enviando al servidor de impuestos…', 'Sending to the tax authority…');
    let respuesta = await enviar(clave);
    let vueltas = 1;
    while (!respuesta) {
      mensaje = () =>
        L(
          'No llegó respuesta. El sistema reintenta con la misma clave.',
          'No reply arrived. The system retries with the same key.',
        );
      pintar();
      await espera(700);
      respuesta = await enviar(clave);
      vueltas += 1;
    }
    const n = vueltas;
    const numero = respuesta.numero;
    mensaje = () =>
      n > 1
        ? L(
            `${n} intentos, una sola factura: la ${numero}. El servidor reconoció la clave y devolvió la que ya existía.`,
            `${n} attempts, a single invoice: ${numero}. The server recognised the key and returned the existing one.`,
          )
        : L(`Emitida al primer intento: ${numero}.`, `Issued on the first attempt: ${numero}.`);
    ocupado = false;
    pintar();
  });

  red.addEventListener('click', () => {
    inestable = !inestable;
    pintar();
  });

  window.__repintar.push(pintar);
  pintar();
})();

// 3. Dos revisores, una aprobación
(() => {
  const ambos = document.getElementById('a-ambos');
  if (!ambos) return;
  const sello = document.getElementById('a-sello');
  const detalle = document.getElementById('a-detalle');
  const estado = document.getElementById('a-estado');
  const cajas = { A: document.getElementById('a-ana'), B: document.getElementById('a-luis') };
  const nombre = { A: () => L('Revisora A', 'Reviewer A'), B: () => L('Revisor B', 'Reviewer B') };
  let ganador = null;
  const intento = { A: null, B: null }; // null | 'enviando' | 'gana' | 'pierde'
  let simultaneo = false;

  function pintar() {
    sello.dataset.estado = ganador ? 'bien' : 'pendiente';
    sello.textContent = ganador ? L('Aprobada', 'Approved') : L('Pendiente', 'Pending');
    detalle.textContent = ganador
      ? L(`Aprobada por ${nombre[ganador]()}`, `Approved by ${nombre[ganador]()}`)
      : L('Esperando a un revisor', 'Waiting for a reviewer');
    ['A', 'B'].forEach((k) => {
      const caja = cajas[k];
      const res = caja.querySelector('[data-res]');
      const boton = caja.querySelector('button');
      caja.dataset.res = intento[k] === 'gana' || intento[k] === 'pierde' ? intento[k] : '';
      boton.disabled = intento[k] !== null;
      res.textContent =
        intento[k] === 'enviando'
          ? L('Enviando aprobación…', 'Sending approval…')
          : intento[k] === 'gana'
            ? L('Su aprobación quedó registrada.', 'Their approval was recorded.')
            : intento[k] === 'pierde'
              ? L(
                  `Llegó tarde: ya la aprobó ${nombre[ganador]()}. No se registra dos veces.`,
                  `Too late: ${nombre[ganador]()} already approved it. It isn't recorded twice.`,
                )
              : L('Todavía no revisa.', 'Has not reviewed yet.');
    });
    ambos.disabled = intento.A !== null || intento.B !== null;
    estado.textContent = !ganador
      ? L(
          'Dos personas abren la misma solicitud. ¿Qué pasa si aprueban en el mismo instante?',
          'Two people open the same request. What happens if they approve at the same instant?',
        )
      : simultaneo
        ? L(
            'Las dos aprobaciones llegaron juntas. La base de datos dejó pasar una sola y a la otra le avisó.',
            'Both approvals arrived together. The database let exactly one through and told the other.',
          )
        : L(
            'La primera aprobación ganó. Cualquier otra que llegue después recibe un aviso claro.',
            'The first approval won. Any later one gets a clear notice.',
          );
  }

  async function aprobar(k, demora) {
    if (intento[k] !== null) return;
    intento[k] = 'enviando';
    cajas[k].classList.remove('pulsa');
    void cajas[k].offsetWidth;
    cajas[k].classList.add('pulsa');
    pintar();
    await espera(demora);
    if (!ganador) {
      ganador = k;
      intento[k] = 'gana';
      sello.classList.remove('salta');
      void sello.offsetWidth;
      sello.classList.add('salta');
    } else {
      intento[k] = 'pierde';
    }
    pintar();
  }

  Object.keys(cajas).forEach((k) =>
    cajas[k].querySelector('button').addEventListener('click', () => {
      simultaneo = false;
      aprobar(k, 650);
    }),
  );

  ambos.addEventListener('click', () => {
    simultaneo = true;
    const primero = Math.random() < 0.5 ? 'A' : 'B';
    aprobar(primero, 700);
    aprobar(primero === 'A' ? 'B' : 'A', 760);
  });

  document.getElementById('a-reiniciar').addEventListener('click', () => {
    ganador = null;
    intento.A = intento.B = null;
    simultaneo = false;
    pintar();
  });

  window.__repintar.push(pintar);
  pintar();
})();

// 4. Si falta una lectura, no aprueba
(() => {
  const cont = document.getElementById('r-lecturas');
  if (!cont) return;
  const sello = document.getElementById('r-sello');
  const estado = document.getElementById('r-estado');
  const pruebas = [
    { id: 'frenos', es: 'Frenos', en: 'Brakes' },
    { id: 'luces', es: 'Luces', en: 'Lights' },
    { id: 'emisiones', es: 'Emisiones', en: 'Emissions' },
    { id: 'suspension', es: 'Suspensión', en: 'Suspension' },
  ];
  const orden = ['bien', 'mal', 'duda'];
  const valores = { frenos: 'bien', luces: 'bien', emisiones: 'duda', suspension: 'bien' };
  const etiqueta = {
    bien: () => L('Aprueba', 'Pass'),
    mal: () => L('Falla', 'Fail'),
    duda: () => L('Sin lectura', 'No reading'),
  };

  function veredicto() {
    const v = Object.values(valores);
    if (v.includes('mal')) return 'mal';
    if (v.includes('duda')) return 'duda';
    return 'bien';
  }

  function pintar(saltar) {
    cont.replaceChildren(
      ...pruebas.map((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'lectura';
        const n = document.createElement('span');
        n.textContent = L(p.es, p.en);
        const s = document.createElement('span');
        s.className = 'sello';
        s.dataset.estado = valores[p.id];
        s.textContent = etiqueta[valores[p.id]]();
        b.append(n, s);
        b.setAttribute('aria-label', `${L(p.es, p.en)}: ${etiqueta[valores[p.id]]()}`);
        b.addEventListener('click', () => {
          valores[p.id] = orden[(orden.indexOf(valores[p.id]) + 1) % orden.length];
          pintar(true);
          cont.children[pruebas.indexOf(p)]?.focus();
        });
        return b;
      }),
    );
    const v = veredicto();
    sello.dataset.estado = v;
    sello.textContent = { bien: L('Aprobado', 'Passed'), mal: L('Reprobado', 'Failed'), duda: L('No aprueba', 'Not passed') }[v];
    if (saltar) {
      sello.classList.remove('salta');
      void sello.offsetWidth;
      sello.classList.add('salta');
    }
    estado.textContent = {
      bien: L(
        'Las cuatro lecturas llegaron y todas aprueban. Recién ahí el vehículo pasa.',
        'All four readings arrived and all pass. Only then does the vehicle pass.',
      ),
      mal: L('Una prueba falló, así que el vehículo reprueba.', 'One test failed, so the vehicle fails.'),
      duda: L(
        'Ninguna prueba falló, pero falta una lectura. Ante la duda el sistema no aprueba y deja que una persona decida. Toca una prueba para cambiarla.',
        'No test failed, but a reading is missing. When in doubt the system does not pass it and lets a person decide. Tap a test to change it.',
      ),
    }[v];
  }

  document.getElementById('r-otro').addEventListener('click', () => {
    pruebas.forEach((p) => {
      const azar = Math.random();
      valores[p.id] = azar < 0.68 ? 'bien' : azar < 0.84 ? 'mal' : 'duda';
    });
    pintar(true);
  });

  window.__repintar.push(() => pintar(false));
  pintar(false);
})();
