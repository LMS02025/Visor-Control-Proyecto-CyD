/* Botón Tema del encabezado: cambia la paleta de toda la aplicación (assets/temas.css).
   La elección se guarda en el navegador y assets/modo.js la aplica al cargar. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const btn = $('#btn-tema'), menu = $('#menu-tema');
  if (!btn || !menu) return;
  const raiz = document.documentElement, K = 'visor-cyd-paleta';
  const guarda = (v) => { try { localStorage.setItem(K, v); } catch (e) { /* sin almacenamiento */ } };

  /* Muestras: acento, Inicio, Planificación, Ejecución, Control, Cierre (iguales a temas.css) */
  const TEMAS = [
    { id: 'institucional', nombre: 'Institucional', m: ['#cfc7b8', '#66728c', '#3d5c99', '#4b7396', '#c08a2e', '#5b8f6e'] },
    { id: 'oceano', nombre: 'Océano', m: ['#7fd3e0', '#2f5d86', '#1f6fa8', '#138a99', '#d0a03a', '#2a9d7f'] },
    { id: 'cobre', nombre: 'Cobre', m: ['#e0a46a', '#6e4a3a', '#9a5530', '#b0702f', '#d39a2e', '#6f8a4a'] },
    { id: 'esmeralda', nombre: 'Esmeralda', m: ['#9ed9b4', '#3d5a4f', '#1f6650', '#2c8a72', '#c9a23a', '#3fa06a'] },
    { id: 'purpura', nombre: 'Púrpura', m: ['#c7b3f0', '#5b4a86', '#5546a8', '#7a52b8', '#c99a3a', '#4f9a7a'] },
    { id: 'grafito', nombre: 'Grafito', m: ['#e0b84a', '#424954', '#56606e', '#6a7482', '#d4a72c', '#5e8a6a'] },
  ];

  menu.innerHTML = '<div class="menu-sep first" role="presentation">Tema de color</div>' +
    TEMAS.map((x) => `<button role="menuitemradio" data-paleta="${x.id}" aria-checked="false"><span class="tema-op"><span class="muestra" aria-hidden="true">${x.m.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${x.nombre}</span></button>`).join('');

  function pinta() {
    const t = TEMAS.find((x) => x.id === raiz.getAttribute('data-paleta')) || TEMAS[0];
    $('#tema-actual').textContent = t.nombre;
    menu.querySelectorAll('[data-paleta]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.paleta === t.id)));
    btn.title = `Tema de color: ${t.nombre}. Pulse para cambiarlo`;
  }
  function pon(id) {
    const t = TEMAS.find((x) => x.id === id) || TEMAS[0];
    raiz.classList.add('cambio'); raiz.setAttribute('data-paleta', t.id); guarda(t.id);
    setTimeout(() => raiz.classList.remove('cambio'), 500);
  }
  const cierra = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };

  btn.addEventListener('click', (e) => {
    e.stopPropagation(); const abrir = menu.hidden; menu.hidden = !abrir; btn.setAttribute('aria-expanded', String(abrir));
    if (abrir) menu.querySelector('[aria-checked=true]')?.focus();
  });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-paleta]'); if (!b) return;
    pon(b.dataset.paleta); pinta(); cierra(); btn.focus();
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#menu-tema')) cierra(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { cierra(); btn.focus(); } });
  pinta();
})();
