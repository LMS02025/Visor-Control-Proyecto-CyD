/* Botón Tema del encabezado.
   Un toque pasa al tema siguiente (Mayús + clic, al anterior); la flecha abre la lista completa.
   Cada tema cambia todos los colores de la aplicación (assets/temas.css) y su base clara u oscura. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const btn = $('#btn-tema'), btnL = $('#btn-tema-lista'), menu = $('#menu-tema');
  if (!btn || !menu) return;
  const raiz = document.documentElement, K = 'visor-cyd-paleta';
  const guarda = (v) => { try { localStorage.setItem(K, v); } catch (e) { /* sin almacenamiento */ } };

  const TEMAS = [
    {"id": "institucional", "nombre": "Institucional", "d": "Piedra y azul marino", "modo": "dia", "m": ["#e6e2d9", "#1b2f5a", "#22396b", "#3d6382", "#b07a22", "#a8443a"]},
    {"id": "claro", "nombre": "Claro", "d": "Azul de la calculadora", "modo": "dia", "m": ["#edf0f6", "#1b4fd6", "#0072b2", "#0a7f99", "#a35f00", "#c62f2f"]},
    {"id": "hmi", "nombre": "HMI verde", "d": "Verde de panel de control", "modo": "dia", "m": ["#e3efe8", "#0f7a4a", "#0072b2", "#008a64", "#a35f00", "#c62f2f"]},
    {"id": "arena", "nombre": "Arena", "d": "Arena y ámbar", "modo": "dia", "m": ["#f0ebe0", "#b45309", "#0072b2", "#008a64", "#a35f00", "#c62f2f"]},
    {"id": "salvia", "nombre": "Salvia", "d": "Verde gris de hoja", "modo": "dia", "m": ["#e3e8df", "#2f4a3a", "#3c5d55", "#4f7a6e", "#a37a2c", "#a14a3e"]},
    {"id": "pizarra", "nombre": "Pizarra", "d": "Gris azulado técnico", "modo": "dia", "m": ["#e1e6eb", "#2e3d4f", "#3c5673", "#4d6f80", "#a27a33", "#a2493f"]},
    {"id": "niebla", "nombre": "Niebla", "d": "Gris frío y petróleo", "modo": "dia", "m": ["#e4e7e8", "#2b4a52", "#455a6e", "#3f7a80", "#9f7b3a", "#9f4b44"]},
    {"id": "arcilla", "nombre": "Arcilla", "d": "Terracota sobria", "modo": "dia", "m": ["#eae0da", "#5a3328", "#4f5d6e", "#5e7570", "#a6772f", "#9e4636"]},
    {"id": "oscuro", "nombre": "Oscuro", "d": "Azul noche de la calculadora", "modo": "noche", "m": ["#18223a", "#7ca4ff", "#56b4e9", "#56b4e9", "#f0b429", "#f0b429"]},
    {"id": "analizador", "nombre": "Analizador oscuro", "d": "Consola técnica, acento verde", "modo": "noche", "m": ["#1b232d", "#22d3a0", "#36c5f0", "#36c5f0", "#ffb020", "#ffb020"]},
    {"id": "marino", "nombre": "Azul marino", "d": "Azul profundo de la calculadora", "modo": "noche", "m": ["#13305a", "#4da3ff", "#5cc8ff", "#5cc8ff", "#ffc857", "#ffc857"]},
    {"id": "grafito", "nombre": "Grafito", "d": "Carbón con acento ámbar", "modo": "noche", "m": ["#2e3035", "#ffb020", "#5ec2f2", "#5ec2f2", "#ffb020", "#ffb020"]}
  ];
  const sw = (x) => `<span class="muestra" aria-hidden="true">${x.m.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
  const grupoMenu = (tit, modo) => `<div class="menu-sep" role="presentation">${tit}</div>` + TEMAS.filter((x) => x.modo === modo).map((x) =>
    `<button role="menuitemradio" data-paleta="${x.id}" aria-checked="false"><span class="tema-op">${sw(x)}<span class="tema-txt"><b>${x.nombre}</b><small>${x.d}</small></span></span></button>`).join('');
  menu.innerHTML = grupoMenu('Temas claros', 'dia') + grupoMenu('Temas oscuros', 'noche');
  menu.querySelector('.menu-sep')?.classList.add('first');

  const actual = () => Math.max(0, TEMAS.findIndex((x) => x.id === raiz.getAttribute('data-paleta')));
  function pinta() {
    const t = TEMAS[actual()], sig = TEMAS[(actual() + 1) % TEMAS.length];
    $('#tema-actual').textContent = t.nombre;
    menu.querySelectorAll('[data-paleta]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.paleta === t.id)));
    btn.title = `Tema: ${t.nombre}. Toque para cambiar a ${sig.nombre} (Mayús + clic: anterior)`;
    btn.setAttribute('aria-label', btn.title);
  }
  function pon(id) {
    const t = TEMAS.find((x) => x.id === id) || TEMAS[0];
    raiz.classList.add('cambio'); raiz.setAttribute('data-paleta', t.id); raiz.setAttribute('data-modo', t.modo); guarda(t.id);
    clearTimeout(pon.t); pon.t = setTimeout(() => raiz.classList.remove('cambio'), 450);
    pinta();
  }
  const cierra = () => { menu.hidden = true; btnL?.setAttribute('aria-expanded', 'false'); };

  btn.addEventListener('click', (e) => {
    e.stopPropagation(); cierra();
    const i = actual(), n = TEMAS.length;
    pon(TEMAS[(i + (e.shiftKey ? n - 1 : 1)) % n].id);
  });
  btnL?.addEventListener('click', (e) => {
    e.stopPropagation(); const abrir = menu.hidden; menu.hidden = !abrir; btnL.setAttribute('aria-expanded', String(abrir));
    if (abrir) menu.querySelector('[aria-checked=true]')?.focus();
  });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-paleta]'); if (!b) return;
    pon(b.dataset.paleta); cierra(); btn.focus();
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#menu-tema')) cierra(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { cierra(); btnL?.focus(); } });
  pinta();
})();
