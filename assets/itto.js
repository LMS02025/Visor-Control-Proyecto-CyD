/* Pestañas del visor y pestaña «Metodología ITTO».
   Lee data/itto.json y dibuja la cadena de procesos en 2D con relieve,
   la ficha ITTO del eslabón seleccionado y el ciclo de revisión del art. 1.10.1.2.1. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const K_TAB = 'visor-cyd-pestana';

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
  const tabs = { libro: $('#tab-libro'), itto: $('#tab-itto'), jefatura: $('#tab-jefatura') };
  const paneles = { libro: $('#vistas'), itto: sec, jefatura: $('#jefatura') };
  const deHash = () => (location.hash.startsWith('#itto') ? 'itto' : location.hash === '#jefatura' ? 'jefatura' : null);
  function abre(t, foco) {
    Object.keys(tabs).forEach((k) => {
      const on = k === t;
      tabs[k].setAttribute('aria-selected', String(on)); tabs[k].tabIndex = on ? 0 : -1; paneles[k].hidden = !on;
    });
    document.body.classList.toggle('tab-itto', t !== 'libro');
    guarda(K_TAB, t);
    if (t === 'itto' && !location.hash.startsWith('#itto')) history.replaceState(null, '', '#itto');
    if (t === 'jefatura' && location.hash !== '#jefatura') history.replaceState(null, '', '#jefatura');
    if (t === 'libro' && location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (t === 'itto') { carga(); arrancaCiclo(); } else paraCiclo();
    if (t === 'jefatura') window.Jefatura.abre();
    if (foco) tabs[t].focus();
  }
  Object.keys(tabs).forEach((k) => tabs[k].addEventListener('click', () => abre(k)));
  $('.pestanas').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); const ks = Object.keys(tabs), i = ks.findIndex((k) => tabs[k].getAttribute('aria-selected') === 'true');
    abre(ks[(i + (e.key === 'ArrowRight' ? 1 : ks.length - 1)) % ks.length], true);
  });
  window.addEventListener('hashchange', () => abre(deHash() || 'libro'));

  /* ---------- Datos ---------- */
  let MAT = {}, FOL = {};
  async function leeJSON(u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); }
  async function leeLibro() {
    const [mat, fol] = await Promise.all([leeJSON('data/materias.json').catch(() => []), leeJSON('data/folios.json').catch(() => [])]);
    MAT = Object.fromEntries(mat.map((m) => [m.materia_id, m])); FOL = Object.fromEntries(fol.map((f) => [f.folio, f]));
  }
  async function carga() {
    if (cargado) return; cargado = true;
    try {
      [D] = await Promise.all([leeJSON('data/itto.json'), leeLibro()]);
    } catch (err) {
      cargado = false;
      $('#itto-pista').innerHTML = '<p class="hint" style="padding:20px">No fue posible leer data/itto.json. Abra el visor desde el sitio publicado o con un servidor local.</p>';
      return;
    }
    pinta();
  }
  /* Cada actualización, manual o automática, también refresca los eslabones y el registro de Jefatura */
  document.addEventListener('visor:actualizado', async () => { window.Jefatura.refresca(); if (!D) return; await leeLibro(); pintaEstados(); pintaDetalle(); });

  /* ---------- Estado real según el Libro de Obra ---------- */
  const fmt = (iso) => (iso ? iso.split('-').reverse().join('-') : '—');
  const claseEstado = (e) => ({ 'Aprobado': 'ok', 'Aprobado con condiciones': 'ok', 'Cerrado': 'ok', 'Informativo': 'ok', 'Observado': 'bad', 'En revisión': 'warn', 'Sin pronunciamiento': 'warn', 'Por revisar': 'warn' })[e] || 'mut';
  const folios = (m) => String(m.folios || '').split(';').map(Number).filter((n) => FOL[n]).sort((a, b) => a - b);
  function estadoDe(x) {
    const ms = (x.materias || []).map((id) => MAT[id]).filter(Boolean);
    if (!ms.length) return { estado: (x.sin_registro || {}).estado || 'Por iniciar', texto: (x.sin_registro || {}).texto || 'Sin registros en el Libro de Obra.', ms, ultimo: null };
    const orden = D.estados.orden, peor = ms.slice().sort((a, b) => orden.indexOf(a.estado) - orden.indexOf(b.estado))[0];
    const fs = ms.flatMap(folios), u = fs.length ? FOL[Math.max(...fs)] : null;
    return { estado: peor.estado, responde: peor.responde, texto: peor.situacion, ms, ultimo: u, primero: fs.length ? FOL[Math.min(...fs)] : null };
  }
  const pildora = (st) => `<span class="estado-real e-${claseEstado(st.estado)}"><i aria-hidden="true"></i>${esc(st.estado)}${st.responde && st.responde !== '—' ? ` · responde ${esc(st.responde)}` : ''}</span>`;
  function pintaEstados() {
    let enCurso = false;
    D.eslabones.forEach((x, i) => {
      const n = $(`.nodo[data-i="${i}"]`); if (!n) return;
      const st = estadoDe(x), activo = D.estados.activos.includes(st.estado);
      $('.real', n).innerHTML = `${pildora(st)}<span class="ult">${st.ultimo ? `Último folio F${st.ultimo.folio} · ${fmt(st.ultimo.fecha)}` : 'Sin folios'}</span>`;
      n.classList.toggle('cumplido', D.estados.cumplidos.includes(st.estado));
      n.classList.toggle('en-curso', activo);
      if (activo) enCurso = true;
      n.setAttribute('aria-label', `${num(i)} ${x.titulo}: ${x.sub}. Estado: ${st.estado}. Salida: ${x.salida_clave}`);
      const pu = $(`.puerta[data-de="${i}"]`);
      if (pu) {
        const c = D.estados.cumplidos.includes(st.estado) ? 'ok' : activo ? claseEstado(st.estado) : 'mut';
        pu.className = `puerta p-${c}`;
        pu.title = `Puerta de aprobación de la IF: «${x.salida_clave}» ${c === 'ok' ? 'otorgada' : 'pendiente'}. Habilita «${D.eslabones[i + 1].titulo}».`;
      }
    });
    const c = D.eslabones.map(estadoDe);
    const hechos = c.filter((st) => D.estados.cumplidos.includes(st.estado)).length;
    $('#itto-avance').innerHTML = `<b>${hechos}</b> de ${c.length} eslabones cumplidos · <b>${c.filter((st) => D.estados.activos.includes(st.estado)).length}</b> en curso · corte según Libro de Obra`;
    $('#itto-avance').style.setProperty('--av', `${(hechos / c.length) * 100}%`);
    return enCurso;
  }

  /* Banda transversal: marca bajo cada eslabón controlado por la IF */
  function pintaBanda() {
    const b = $('.banda-mc'); if (!b) return;
    $$('.marca', b).forEach((m) => m.remove());
    D.eslabones.forEach((x, i) => {
      if (!x.ciclo && x.grupo !== 'control') return;
      const n = $(`.nodo[data-i="${i}"]`), m = document.createElement('span');
      m.className = 'marca' + (x.grupo === 'control' ? ' ctrl' : '');
      m.style.left = `${n.offsetLeft - b.offsetLeft + n.offsetWidth / 2}px`;
      m.textContent = x.grupo === 'control' ? '◆ Control' : '↻ Revisión';
      b.appendChild(m);
    });
  }

  const grupo = (id) => D.grupos.find((g) => g.id === id) || { nombre: id };
  const num = (i) => String(i + 1).padStart(2, '0');

  function pinta() {
    $('#itto-marco').textContent = D.marco.texto;
    $('#itto-grupos').innerHTML = '<span class="itto-grupos-tit">Áreas de enfoque PMI</span>' + D.grupos.map((g) => {
      const n = D.eslabones.filter((x) => x.grupo === g.id).length;
      return `<button type="button" data-g="${g.id}" aria-pressed="false" style="--gc:var(--g-${g.id})" title="Resaltar los eslabones del grupo ${esc(g.nombre)}"><i aria-hidden="true"></i>${esc(g.nombre)} <span class="n">${n}</span></button>`;
    }).join('');
    $('#itto-grupos').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-g]'); if (!b) return;
      filtro = filtro === b.dataset.g ? null : b.dataset.g;
      $$('#itto-grupos button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === filtro)));
      $$('.nodo').forEach((n) => n.classList.toggle('atenuado', !!filtro && n.dataset.g !== filtro));
    });

    $('#itto-pista').innerHTML = '<div class="cadena">' + D.eslabones.map((x, i) => `${i ? `<span class="conector" aria-hidden="true"><i></i>${D.eslabones[i - 1].puerta ? `<b class="puerta" data-de="${i - 1}"></b>` : ''}</span>` : ''}
      <button type="button" class="nodo" role="option" id="nodo-${x.id}" data-i="${i}" data-g="${x.grupo}" aria-selected="false" tabindex="-1" style="--gc:var(--g-${x.grupo})"
        aria-label="${num(i)} ${esc(x.titulo)}: ${esc(x.sub)}. Salida: ${esc(x.salida_clave)}">
        ${x.ciclo ? '<span class="ciclo" title="Sujeto al ciclo de revisión del art. 1.10.1.2.1">↻ 1.10.1.2.1</span>' : ''}
        <span class="cab"><span class="num">${num(i)}</span><span class="grp">${esc(grupo(x.grupo).nombre)}</span></span>
        <h3>${esc(x.titulo)}</h3>
        <span class="sub">${esc(x.sub)}</span>
        <span class="sal">${ICO.sal}${esc(x.salida_clave)}</span>
        <span class="hito">${ICO.hito}${esc(x.hito)}</span>
        <span class="real"></span>
      </button>`).join('') + '</div><div class="banda-mc" aria-hidden="true"><span class="banda-tit">Monitoreo y control · carril de la Inspección Fiscal</span></div>';

    const pista = $('#itto-pista');
    pista.addEventListener('click', (e) => { const n = e.target.closest('.nodo'); if (n) elige(+n.dataset.i, true); });
    pista.addEventListener('keydown', (e) => {
      const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (e.key === 'Home') { e.preventDefault(); elige(0, true, true); }
      else if (e.key === 'End') { e.preventDefault(); elige(D.eslabones.length - 1, true, true); }
      else if (m) { e.preventDefault(); elige(Math.max(0, Math.min(D.eslabones.length - 1, sel + m)), true, true); }
    });

    pintaEstados();
    pintaBanda();
    window.addEventListener('resize', pintaBanda);
    pintaCiclo();
    $('#itto-fuente').innerHTML = `<b>Fuente.</b> ${esc(D.fuente)} ${esc(D.advertencia)}`;
    const h = (location.hash.match(/^#itto\/(\w+)/) || [])[1];
    const ini = h ? D.eslabones.findIndex((x) => x.id === h) : -1;
    elige(ini >= 0 ? ini : 0, false);
  }

  function elige(i, usuario, foco) {
    sel = i;
    $$('.nodo').forEach((n) => { const on = +n.dataset.i === i; n.setAttribute('aria-selected', String(on)); n.tabIndex = on ? 0 : -1; });
    const n = $(`.nodo[data-i="${i}"]`);
    if (foco) n.focus({ preventScroll: true });
    if (usuario) {
      const pl = $('.itto-plano'), r = n.getBoundingClientRect(), rp = pl.getBoundingClientRect();
      pl.scrollTo({ left: pl.scrollLeft + (r.left - rp.left) - (rp.width - r.width) / 2, behavior: quieto ? 'auto' : 'smooth' });
      history.replaceState(null, '', `#itto/${D.eslabones[i].id}`);
    }
    pintaDetalle();
  }

  function bloqueReal(x) {
    const st = estadoDe(x);
    const fol = st.ms.flatMap(folios).slice(-6).map((n) => { const f = FOL[n]; return `<a href="${esc(f.enlace)}" target="_blank" rel="noopener" title="${esc(f.asunto)}">F${n}</a>`; }).join('');
    const hab = (x.habilitantes || []).map((id) => MAT[id]).filter(Boolean).map((m) =>
      `<li><span class="estado-real mini e-${claseEstado(m.estado)}"><i aria-hidden="true"></i>${esc(m.estado)}</span> ${esc(m.materia)} <span class="dimi">${esc(m.articulo)}</span></li>`).join('');
    return `<section class="det-real e-${claseEstado(st.estado)}">
        <div class="det-real-cab"><h4>Estado real en el Libro de Obra</h4>${pildora(st)}${st.ms.length ? `<span class="dimi">${st.ms.map((m) => esc(m.materia_id + ' · ' + m.materia)).join(' / ')}</span>` : ''}</div>
        <p>${esc(st.texto)}</p>
        ${st.ultimo ? `<div class="det-real-fol"><span>Primer folio F${st.primero.folio} · ${fmt(st.primero.fecha)} · último F${st.ultimo.folio} · ${fmt(st.ultimo.fecha)}</span><span class="links">${fol}</span></div>` : ''}
        ${hab ? `<div class="det-hab"><h5>Antecedentes habilitantes</h5><ul>${hab}</ul></div>` : ''}
      </section>`;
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
          <div class="det-tags"><span class="solid">Área de enfoque: ${esc(g.nombre)}</span>${(x.dominios || []).map((dm) => `<span class="dom">Dominio: ${esc(dm)}</span>`).join('')}<span>${esc(x.emite)}</span><span>${esc(x.hito)}</span>${x.ciclo ? '<span>↻ Ciclo art. 1.10.1.2.1</span>' : ''}</div>
        </div>
        <div class="det-pasos">
          <button type="button" data-ir="-1" ${ant ? '' : 'disabled'} aria-label="Eslabón anterior${ant ? ': ' + esc(ant.titulo) : ''}">${ICO.ant}Anterior</button>
          <button type="button" data-ir="1" ${sig ? '' : 'disabled'} aria-label="Eslabón siguiente${sig ? ': ' + esc(sig.titulo) : ''}">Siguiente${ICO.sig}</button>
        </div>
      </div>
      <div class="det-pmi">
        <div><h5>Proceso PMI de referencia</h5><ul>${(x.pmbok || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
        <div class="crit"><h5>Criterio de aceptación de la salida${x.puerta ? ' · puerta de aprobación IF' : ''}</h5><p>${esc(x.criterio || '')}</p></div>
      </div>
      ${bloqueReal(x)}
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
  abre(deHash() || (tabs[lee(K_TAB)] ? lee(K_TAB) : 'libro'));
})();
