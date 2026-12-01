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
  document.querySelectorAll('[data-href-en]').forEach((el) => {
    if (!el.dataset.hrefEs) el.dataset.hrefEs = el.getAttribute('href');
    el.setAttribute('href', nuevo === 'en' ? el.dataset.hrefEn : el.dataset.hrefEs);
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
  if (typeof pintarCifras === 'function') pintarCifras();
}

botonIdioma?.addEventListener('click', () => aplicarIdioma(idioma === 'es' ? 'en' : 'es'));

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
