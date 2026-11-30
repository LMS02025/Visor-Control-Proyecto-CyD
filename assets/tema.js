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
    { id: 'institucional', nombre: 'Institucional', d: 'Piedra y azul marino', m: ['#1b2f5a', '#57627a', '#22396b', '#3d6382', '#b07a22', '#4d7a5e'] },
    { id: 'salvia', nombre: 'Salvia', d: 'Verde gris de hoja', m: ['#2f4a3a', '#646e66', '#3c5d55', '#4f7a6e', '#a37a2c', '#4f7d4e'] },
    { id: 'pizarra', nombre: 'Pizarra', d: 'Gris azulado técnico', m: ['#2e3d4f', '#5f6776', '#3c5673', '#4d6f80', '#a27a33', '#4f7a64'] },
    { id: 'lino', nombre: 'Lino', d: 'Arena y tierra', m: ['#4a3b2a', '#71665c', '#585e72', '#5d7468', '#a8772c', '#5f7a50'] },
    { id: 'niebla', nombre: 'Niebla', d: 'Gris frío y petróleo', m: ['#2b4a52', '#60687a', '#455a6e', '#3f7a80', '#9f7b3a', '#4c7b66'] },
    { id: 'arcilla', nombre: 'Arcilla', d: 'Terracota sobria', m: ['#5a3328', '#6e605c', '#4f5d6e', '#5e7570', '#a6772f', '#5b7a57'] },
  ];

  menu.innerHTML = '<div class="menu-sep first" role="presentation">Tema de color</div>' +
    TEMAS.map((x) => `<button role="menuitemradio" data-paleta="${x.id}" aria-checked="false"><span class="tema-op"><span class="muestra" aria-hidden="true">${x.m.map((c) => `<i style="background:${c}"></i>`).join('')}</span><span class="tema-txt"><b>${x.nombre}</b><small>${x.d}</small></span></span></button>`).join('');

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
