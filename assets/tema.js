/* Botón Tema del encabezado: apariencia (Día / Noche) y paleta de color.
   La paleta se guarda en <html data-paleta> y la aplica la cadena de la pestaña Metodología ITTO. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const btn = $('#btn-tema'), menu = $('#menu-tema');
  if (!btn || !menu || !window.visorModo) return;
  const raiz = document.documentElement, K = 'visor-cyd-paleta';
  const lee = () => { try { return localStorage.getItem(K) || localStorage.getItem('visor-cyd-itto-tema'); } catch (e) { return null; } };
  const guarda = (v) => { try { localStorage.setItem(K, v); } catch (e) { /* sin almacenamiento */ } };

  const MODOS = [
    { id: 'dia', nombre: 'Día', ico: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4 7 7M17 17l1.6 1.6M5.4 18.6 7 17M17 7l1.6-1.6"/>' },
    { id: 'noche', nombre: 'Noche', ico: '<path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8z"/>' },
  ];
  const PALETAS = [
    { id: 'institucional', nombre: 'Institucional', m: ['var(--violet)', 'var(--sapphire)', 'var(--teal)', 'var(--amber)', 'var(--emerald)'] },
    { id: 'oceano', nombre: 'Océano', m: ['#2f4f78', '#0b5f84', '#0f8296', '#2a9d8f', '#3b6fa8'] },
    { id: 'cobre', nombre: 'Cobre', m: ['#6e4a3a', '#9a4f2c', '#b8692b', '#c79033', '#5f6b4a'] },
    { id: 'esmeralda', nombre: 'Esmeralda', m: ['#3d5a4f', '#1f6650', '#2c8160', '#6e8f3a', '#245046'] },
    { id: 'purpura', nombre: 'Púrpura', m: ['#5b4a86', '#4b3f9c', '#6d4fb8', '#a2508a', '#3e5a8a'] },
    { id: 'grafito', nombre: 'Grafito', m: ['#4a4f58', '#3c4350', '#565e6c', '#8a6d22', '#2f343c'] },
  ];
  const svg = (p) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

  menu.innerHTML =
    '<div class="menu-sep first" role="presentation">Apariencia</div>' +
    MODOS.map((x) => `<button role="menuitemradio" data-modo="${x.id}" aria-checked="false"><span class="tema-op">${svg(x.ico)}${x.nombre}</span></button>`).join('') +
    '<div class="menu-sep" role="presentation">Paleta de color</div>' +
    PALETAS.map((x) => `<button role="menuitemradio" data-paleta="${x.id}" aria-checked="false"><span class="tema-op"><span class="muestra" aria-hidden="true">${x.m.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${x.nombre}</span></button>`).join('');

  function pinta() {
    const modo = MODOS.find((x) => x.id === window.visorModo.get()) || MODOS[0];
    const pal = PALETAS.find((x) => x.id === raiz.getAttribute('data-paleta')) || PALETAS[0];
    $('#tema-actual').textContent = `${modo.nombre} · ${pal.nombre}`;
    menu.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo.id)));
    menu.querySelectorAll('[data-paleta]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.paleta === pal.id)));
    btn.title = `Tema: ${modo.nombre}, paleta ${pal.nombre}. Pulse para cambiar la apariencia o la paleta de color`;
  }
  function ponPaleta(id) {
    const p = PALETAS.find((x) => x.id === id) || PALETAS[0];
    raiz.setAttribute('data-paleta', p.id); guarda(p.id);
  }
  const cierra = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };

  btn.addEventListener('click', (e) => {
    e.stopPropagation(); const abrir = menu.hidden; menu.hidden = !abrir; btn.setAttribute('aria-expanded', String(abrir));
    if (abrir) menu.querySelector('[aria-checked=true]')?.focus();
  });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.modo) window.visorModo.set(b.dataset.modo);
    if (b.dataset.paleta) ponPaleta(b.dataset.paleta);
    pinta(); cierra(); btn.focus();
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#menu-tema')) cierra(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { cierra(); btn.focus(); } });

  ponPaleta(lee() || "institucional");
  pinta();
})();
