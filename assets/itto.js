/* Pestañas del visor y pestaña «Metodología ITTO».
   Lee data/itto.json y dibuja la cadena de procesos en perspectiva 3D,
   la ficha ITTO del eslabón seleccionado y el ciclo de revisión del art. 1.10.1.2.1. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TEMAS = [
    { id: 'institucional', nombre: 'Institucional', m: ['var(--violet)', 'var(--sapphire)', 'var(--teal)', 'var(--amber)', 'var(--emerald)'] },
    { id: 'oceano', nombre: 'Océano', m: ['#2f4f78', '#0b5f84', '#0f8296', '#2a9d8f', '#3b6fa8'] },
    { id: 'cobre', nombre: 'Cobre', m: ['#6e4a3a', '#9a4f2c', '#b8692b', '#c79033', '#5f6b4a'] },
    { id: 'esmeralda', nombre: 'Esmeralda', m: ['#3d5a4f', '#1f6650', '#2c8160', '#6e8f3a', '#245046'] },
    { id: 'purpura', nombre: 'Púrpura', m: ['#5b4a86', '#4b3f9c', '#6d4fb8', '#a2508a', '#3e5a8a'] },
    { id: 'grafito', nombre: 'Grafito', m: ['#4a4f58', '#3c4350', '#565e6c', '#8a6d22', '#2f343c'] },
  ];
  const K_TAB = 'visor-cyd-pestana', K_TEMA = 'visor-cyd-itto-tema', K_3D = 'visor-cyd-itto-3d';

  const ICO = {
    sal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
    hito: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    ant: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    sig: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    ret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/></svg>',
  };

  let D = null, sel = 0, filtro = null, cargado = false, timerCiclo = null;
  const sec = $('#itto');
  if (!sec) return;

  /* ---------- Pestañas ---------- */
  const tabs = { libro: $('#tab-libro'), itto: $('#tab-itto') };
  const paneles = { libro: $('#vistas'), itto: sec };
  function abre(t, foco) {
    Object.keys(tabs).forEach((k) => {
      const on = k === t;
      tabs[k].setAttribute('aria-selected', String(on)); tabs[k].tabIndex = on ? 0 : -1; paneles[k].hidden = !on;
    });
    document.body.classList.toggle('tab-itto', t === 'itto');
    guarda(K_TAB, t);
    if (t === 'itto' && !location.hash.startsWith('#itto')) history.replaceState(null, '', '#itto');
    if (t === 'libro' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (t === 'itto') { carga(); arrancaCiclo(); } else paraCiclo();
    if (foco) tabs[t].focus();
  }
  Object.keys(tabs).forEach((k) => tabs[k].addEventListener('click', () => abre(k)));
  $('.pestanas').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); abre(tabs.itto.getAttribute('aria-selected') === 'true' ? 'libro' : 'itto', true);
  });
  window.addEventListener('hashchange', () => abre(location.hash === '#itto' ? 'itto' : 'libro'));

  /* ---------- Temas ---------- */
  const btnTema = $('#btn-tema'), menuTema = $('#menu-tema');
  function ponTema(id) {
    const t = TEMAS.find((x) => x.id === id) || TEMAS[0];
    if (t.id === 'institucional') sec.removeAttribute('data-tema'); else sec.setAttribute('data-tema', t.id);
    $('#tema-actual').textContent = t.nombre;
    $$('button', menuTema).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tema === t.id)));
    guarda(K_TEMA, t.id);
  }
  menuTema.innerHTML = '<div class="menu-sep first" role="presentation">Paleta de la cadena ITTO</div>' + TEMAS.map((t) =>
    `<button role="menuitemradio" data-tema="${t.id}" aria-checked="false"><span class="muestra" aria-hidden="true">${t.m.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${t.nombre}</button>`).join('');
  btnTema.addEventListener('click', (e) => { e.stopPropagation(); const abrir = menuTema.hidden; menuTema.hidden = !abrir; btnTema.setAttribute('aria-expanded', String(abrir)); if (abrir) $('button[aria-checked=true]', menuTema)?.focus(); });
  menuTema.addEventListener('click', (e) => { const b = e.target.closest('button[data-tema]'); if (!b) return; ponTema(b.dataset.tema); cierraTema(); btnTema.focus(); });
  function cierraTema() { menuTema.hidden = true; btnTema.setAttribute('aria-expanded', 'false'); }
  document.addEventListener('click', (e) => { if (!menuTema.hidden && !e.target.closest('#menu-tema')) cierraTema(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menuTema.hidden) { cierraTema(); btnTema.focus(); } });
  ponTema(lee(K_TEMA) || 'institucional');

  /* ---------- Vista 3D / plana ---------- */
  const btn3d = $('#btn-3d');
  function pon3d(on) { sec.classList.toggle('plano', !on); btn3d.setAttribute('aria-pressed', String(on)); $('#lbl-3d').textContent = on ? 'Vista 3D' : 'Vista plana'; guarda(K_3D, on ? '1' : '0'); }
  btn3d.addEventListener('click', () => pon3d(sec.classList.contains('plano')));
  pon3d(lee(K_3D) !== '0');

  /* ---------- Datos ---------- */
  async function carga() {
    if (cargado) return; cargado = true;
    try {
      const r = await fetch('data/itto.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      D = await r.json();
    } catch (err) {
      cargado = false;
      $('#itto-pista').innerHTML = '<p class="hint" style="padding:20px">No fue posible leer data/itto.json. Abra el visor desde el sitio publicado o con un servidor local.</p>';
      return;
    }
    pinta();
  }

  const grupo = (id) => D.grupos.find((g) => g.id === id) || { nombre: id };
  const num = (i) => String(i + 1).padStart(2, '0');

  function pinta() {
    $('#itto-grupos').innerHTML = D.grupos.map((g) => {
      const n = D.eslabones.filter((x) => x.grupo === g.id).length;
      return `<button type="button" data-g="${g.id}" aria-pressed="false" style="--gc:var(--g-${g.id})" title="Resaltar los eslabones del grupo ${esc(g.nombre)}"><i aria-hidden="true"></i>${esc(g.nombre)} <span class="n">${n}</span></button>`;
    }).join('');
    $('#itto-grupos').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-g]'); if (!b) return;
      filtro = filtro === b.dataset.g ? null : b.dataset.g;
      $$('#itto-grupos button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === filtro)));
      $$('.nodo').forEach((n) => n.classList.toggle('atenuado', !!filtro && n.dataset.g !== filtro));
    });

    $('#itto-pista').innerHTML = D.eslabones.map((x, i) => `${i ? '<span class="conector" aria-hidden="true"><i></i></span>' : ''}
      <button type="button" class="nodo" role="option" id="nodo-${x.id}" data-i="${i}" data-g="${x.grupo}" aria-selected="false" tabindex="-1" style="--gc:var(--g-${x.grupo})"
        aria-label="${num(i)} ${esc(x.titulo)}: ${esc(x.sub)}. Salida: ${esc(x.salida_clave)}">
        ${x.ciclo ? '<span class="ciclo" title="Sujeto al ciclo de revisión del art. 1.10.1.2.1">↻ 1.10.1.2.1</span>' : ''}
        <span class="cab"><span class="num">${num(i)}</span><span class="grp">${esc(grupo(x.grupo).nombre)}</span></span>
        <h3>${esc(x.titulo)}</h3>
        <span class="sub">${esc(x.sub)}</span>
        <span class="sal">${ICO.sal}${esc(x.salida_clave)}</span>
        <span class="hito">${ICO.hito}${esc(x.hito)}</span>
      </button>`).join('');

    const pista = $('#itto-pista');
    pista.addEventListener('click', (e) => { const n = e.target.closest('.nodo'); if (n) elige(+n.dataset.i, true); });
    pista.addEventListener('keydown', (e) => {
      const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (e.key === 'Home') { e.preventDefault(); elige(0, true, true); }
      else if (e.key === 'End') { e.preventDefault(); elige(D.eslabones.length - 1, true, true); }
      else if (m) { e.preventDefault(); elige(Math.max(0, Math.min(D.eslabones.length - 1, sel + m)), true, true); }
    });
    if (!quieto && matchMedia('(hover: hover)').matches) inclina(pista);

    pintaCiclo();
    $('#itto-fuente').innerHTML = `<b>Fuente.</b> ${esc(D.fuente)} ${esc(D.advertencia)}`;
    const h = (location.hash.match(/^#itto\/(\w+)/) || [])[1];
    const ini = h ? D.eslabones.findIndex((x) => x.id === h) : -1;
    elige(ini >= 0 ? ini : 0, false);
  }

  /* Inclinación de cada bloque siguiendo el cursor */
  function inclina(pista) {
    pista.addEventListener('pointermove', (e) => {
      const n = e.target.closest('.nodo'); if (!n) return;
      const r = n.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      const base = n.getAttribute('aria-selected') === 'true' ? 'translateY(-14px) translateZ(32px)' : 'translateY(-10px) translateZ(26px)';
      n.style.transform = `${base} rotateX(${(-py * 14).toFixed(2)}deg) rotateY(${(px * 16).toFixed(2)}deg)`;
      n.style.setProperty('--gx', `${(px + 0.5) * 100}%`); n.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
    });
    pista.addEventListener('pointerout', (e) => { const n = e.target.closest('.nodo'); if (n && !n.contains(e.relatedTarget)) n.style.transform = ''; });
  }

  function elige(i, usuario, foco) {
    sel = i;
    $$('.nodo').forEach((n) => { const on = +n.dataset.i === i; n.setAttribute('aria-selected', String(on)); n.tabIndex = on ? 0 : -1; if (!on) n.style.transform = ''; });
    const n = $(`.nodo[data-i="${i}"]`);
    if (foco) n.focus({ preventScroll: true });
    if (usuario) {
      const pl = $('.itto-plano'), r = n.getBoundingClientRect(), rp = pl.getBoundingClientRect();
      pl.scrollTo({ left: pl.scrollLeft + (r.left - rp.left) - (rp.width - r.width) / 2, behavior: quieto ? 'auto' : 'smooth' });
      history.replaceState(null, '', `#itto/${D.eslabones[i].id}`);
    }
    pintaDetalle();
  }

  const lista = (a) => `<ul>${a.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  function pintaDetalle() {
    const x = D.eslabones[sel], g = grupo(x.grupo), ant = D.eslabones[sel - 1], sig = D.eslabones[sel + 1];
    const det = $('#itto-det');
    det.style.setProperty('--gc', `var(--g-${x.grupo})`);
    det.innerHTML = `
      <div class="det-cab">
        <div>
          <h3>${num(sel)} · ${esc(x.titulo)}</h3>
          <div class="det-sub">${esc(x.sub)}</div>
          <div class="det-tags"><span class="solid">${esc(g.nombre)}</span><span>${esc(x.emite)}</span><span>${esc(x.hito)}</span>${x.ciclo ? '<span>↻ Ciclo art. 1.10.1.2.1</span>' : ''}</div>
        </div>
        <div class="det-pasos">
          <button type="button" data-ir="-1" ${ant ? '' : 'disabled'} aria-label="Eslabón anterior${ant ? ': ' + esc(ant.titulo) : ''}">${ICO.ant}Anterior</button>
          <button type="button" data-ir="1" ${sig ? '' : 'disabled'} aria-label="Eslabón siguiente${sig ? ': ' + esc(sig.titulo) : ''}">Siguiente${ICO.sig}</button>
        </div>
      </div>
      <div class="det-grid">
        <section class="det-col e"><h4><b>E</b>Entradas</h4>${lista(x.entradas)}</section>
        <section class="det-col h"><h4><b>H</b>Herramientas y técnicas</h4>${lista(x.herramientas)}</section>
        <section class="det-col s"><h4><b>S</b>Salidas</h4>${lista(x.salidas)}</section>
        <section class="det-col r"><h4><b>R</b>Responsable y plazo</h4>${lista(x.responsable)}</section>
        <section class="det-col b"><h4><b>B</b>Base contractual y multas</h4>${lista(x.base)}</section>
      </div>
      <div class="det-flujo">${ant ? `Recibe de <b>${esc(ant.titulo)}</b>: ${esc(ant.salida_clave)}.` : 'Primer eslabón de la cadena.'}
        ${sig ? `Entrega a <b>${esc(sig.titulo)}</b>: ${esc(x.salida_clave)}.` : 'Último eslabón: cierra la fase de ingeniería.'}</div>`;
    det.classList.remove('entra'); void det.offsetWidth; det.classList.add('entra');
    $$('.det-pasos button', det).forEach((b) => b.addEventListener('click', () => elige(sel + +b.dataset.ir, true)));
  }

  /* ---------- Ciclo de revisión ---------- */
  function pintaCiclo() {
    const c = D.ciclo;
    $('#itto-ciclo').innerHTML = `<h2>${esc(c.titulo)}</h2>
      <p class="hint">Se aplica a cada eslabón marcado con ↻: criterios de diseño, ingeniería básica, ingeniería de detalle, aprobación del PID y antecedentes de expropiaciones.</p>
      <div class="ciclo-pista">${c.pasos.map((p, i) => `${i ? '<span class="ciclo-sep" aria-hidden="true"></span>' : ''}
        <div class="paso ${p.quien === 'IF' ? 'if' : 'sc'}" data-p="${i}"><span class="q">${esc(p.quien === 'IF' ? 'Inspección Fiscal' : 'Sociedad Concesionaria')}</span><span class="t">${esc(p.texto)}</span><span class="p">${esc(p.plazo)}</span></div>`).join('')}
        <span class="ciclo-sep" aria-hidden="true"></span>
        <div class="paso fin" data-p="${c.pasos.length}"><span class="q">Resultado</span><span class="t">Aprobación</span><span class="p">✓</span></div>
      </div>
      <div class="ciclo-ret">${ICO.ret}<span>${esc(c.nota)}</span></div>`;
    arrancaCiclo();
  }
  function arrancaCiclo() {
    paraCiclo();
    const pasos = $$('#itto-ciclo .paso'); if (!pasos.length) return;
    let k = 0; const marca = () => { pasos.forEach((p, j) => p.classList.toggle('activo', j === k)); k = (k + 1) % pasos.length; };
    marca(); if (!quieto) timerCiclo = setInterval(marca, 1700);
  }
  function paraCiclo() { if (timerCiclo) clearInterval(timerCiclo); timerCiclo = null; }

  /* Estado inicial: hash o última pestaña usada */
  abre(location.hash.startsWith('#itto') ? 'itto' : (lee(K_TAB) === 'itto' ? 'itto' : 'libro'));
})();
