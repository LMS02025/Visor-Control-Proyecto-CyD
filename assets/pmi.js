/* Pestaña «Metodología PMI»: vistas EDT por USCI × fase, cronograma programado vs. real
   e indicadores de desempeño del cronograma. Complementa la cadena ITTO (assets/itto.js).
   Estados derivados de los folios del Libro de Obra; línea base desde data/pmi.json (PEPID). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sec = $('#itto'); if (!sec) return;

  /* ---------- Subvistas ---------- */
  const VISTAS = ['cadena', 'edt', 'cronograma'];
  const vistaDeHash = () => { const m = location.hash.match(/^#itto\/(edt|cronograma)$/); return m ? m[1] : 'cadena'; };
  function vista(v, usuario) {
    sec.dataset.vista = v;
    $$('#pmi-vistas [data-v]').forEach((b) => { const on = b.dataset.v === v; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('[data-panel]', sec).forEach((p) => { p.hidden = !p.dataset.panel.split(' ').includes(v); });
    if (usuario) history.replaceState(null, '', v === 'cadena' ? '#itto' : `#itto/${v}`);
    if (v !== 'cadena') carga();
  }
  $('#pmi-vistas').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) vista(b.dataset.v, true); });
  $('#pmi-vistas').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); const i = VISTAS.indexOf(sec.dataset.vista || 'cadena');
    vista(VISTAS[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3], true); $(`#pmi-vistas [data-v="${sec.dataset.vista}"]`).focus();
  });
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#itto')) vista(vistaDeHash()); });

  /* ---------- Datos ---------- */
  let P = null, FOL = {}, MAT = {}, PLZ = null, cargado = false;
  const leeJSON = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return r.json(); };
  async function carga(forzar) {
    if (cargado && !forzar) return; cargado = true;
    try {
      const [p, f, m, z] = await Promise.all([leeJSON('data/pmi.json'), leeJSON('data/folios.json'), leeJSON('data/materias.json'), leeJSON('data/plazos.json').catch(() => null)]);
      P = p; PLZ = z; FOL = Object.fromEntries(f.map((x) => [x.folio, x])); MAT = Object.fromEntries(m.map((x) => [x.materia_id, x]));
    } catch (e) { cargado = false; $('#pmi-edt').innerHTML = '<p class="hint">No fue posible leer los datos del cronograma.</p>'; return; }
    calcula(); pintaEdt(); pintaGantt();
  }
  $('#btn-act')?.addEventListener('click', () => { if (cargado) setTimeout(() => carga(true), 1300); });

  /* ---------- Fechas y plazos (art. 1.2.2 vi y 1.10.1.2.1) ---------- */
  const D = (iso) => new Date(iso + 'T12:00:00');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmt = (s) => (s ? s.split('-').reverse().join('-') : '—');
  const dias = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const HOY = iso(new Date());
  function vence(desde, n) {
    const fest = new Set((PLZ && PLZ.festivos) || []);
    const d = D(desde); d.setDate(d.getDate() + n);
    while (d.getDay() === 0 || d.getDay() === 6 || fest.has(iso(d))) d.setDate(d.getDate() + 1);
    return iso(d);
  }

  /* ---------- Eventos por USCI y fase, desde los folios ---------- */
  const uscisDe = (t) => { const m = String(t).match(/USCI[’']?s?\s*(?:N[°º]\s*)?(\d[\d\s,\-–y]*)/i); return m ? [...new Set(m[1].match(/\d+/g).map(Number))].filter((n) => n >= 1 && n <= 8) : []; };
  const verDe = (t) => { const m = String(t).match(/versi[oó]n\s+([A-E])\b|Rev\.?\s*([A-E])\b/i); return m ? (m[1] || m[2]).toUpperCase() : null; };
  let C = {};
  function calcula() {
    C = {};
    P.fases.forEach((fa) => {
      const fol = fa.materias.flatMap((id) => String((MAT[id] || {}).folios || '').split(';').map(Number)).filter((n) => FOL[n]).sort((a, b) => a - b);
      const datos = {};
      fol.forEach((n) => {
        const f = FOL[n];
        let us = uscisDe(f.asunto), ver = verDe(f.asunto);
        if (!us.length || !ver) {
          const refs = String(f.refs || '').split(';').map(Number).filter((r) => fol.includes(r));
          if (!us.length) us = [...new Set(refs.flatMap((r) => uscisDe(FOL[r].asunto)))];
          if (!ver) ver = refs.map((r) => verDe(FOL[r].asunto)).filter(Boolean).sort().pop() || null;
        }
        const tipo = f.emisor === 'SC' ? 'ingreso' : /aprueb|aprobaci[oó]n/i.test(f.asunto) && !/observ/i.test(f.asunto) ? 'aprobado' : /observ|rechaz/i.test(f.asunto) ? 'observado' : 'pronunciamiento';
        us.forEach((u) => (datos[u] = datos[u] || []).push({ folio: n, fecha: f.fecha, tipo, ver, enlace: f.enlace, asunto: f.asunto }));
      });
      P.usci.forEach((u) => {
        const lb = u.linea_base[fa.id];
        const ev = datos[u.n] || [];
        const c = { usci: u, fase: fa, lb, ev };
        if (!lb) { c.estado = 'No aplica'; c.cls = 'na'; }
        else if (!ev.length) { c.estado = 'Por iniciar'; c.cls = 'mut'; }
        else {
          const u1 = ev[ev.length - 1];
          c.ver = ev.filter((x) => x.tipo === 'ingreso').map((x) => x.ver).filter(Boolean).sort().pop() || u1.ver;
          if (u1.tipo === 'aprobado') { c.estado = 'Aprobado'; c.cls = 'ok'; c.fin = u1.fecha; }
          else if (u1.tipo === 'ingreso') { c.estado = 'En revisión IF'; c.cls = 'warn'; c.responde = 'IF'; c.vence = vence(u1.fecha, (u1.ver || 'A') === 'A' ? 42 : 21); }
          else { c.estado = 'Observado'; c.cls = 'bad'; c.responde = 'SC'; c.vence = vence(u1.fecha, 21); }
          const ing = ev.find((x) => x.tipo === 'ingreso');
          if (ing) { c.ingreso = ing.fecha; c.desvIngreso = dias(lb.ingreso, ing.fecha); }
        }
        if (lb && c.estado !== 'Aprobado' && HOY > lb.aprobacion) c.desvAprob = dias(lb.aprobacion, HOY);
        if (lb && !c.ingreso && HOY > lb.ingreso) c.ingresoAtrasado = dias(lb.ingreso, HOY);
        C[`${u.n}-${fa.id}`] = c;
      });
    });
  }

  /* ---------- Vista EDT (USCI × fase) ---------- */
  const chip = (c) => `<span class="estado-real e-${c.cls === 'na' ? 'mut' : c.cls}"><i aria-hidden="true"></i>${esc(c.estado)}${c.ver ? ` · Rev. ${c.ver}` : ''}</span>`;
  const desv = (d, txt) => (d == null ? '' : `<span class="desv ${d > 0 ? 'mal' : 'bien'}" title="${esc(txt)}">${d > 0 ? '+' : ''}${d} d</span>`);
  function celda(c) {
    if (c.cls === 'na') return `<td class="edt-c na"><span class="na-txt">No aplica</span></td>`;
    const u = c.ev[c.ev.length - 1];
    const resta = c.vence ? dias(HOY, c.vence) : null;
    return `<td class="edt-c c-${c.cls}">
      ${chip(c)}
      ${u ? `<a class="edt-fol" href="${esc(u.enlace)}" target="_blank" rel="noopener" title="${esc(u.asunto)}">F${u.folio} · ${fmt(u.fecha)}</a>` : ''}
      ${c.vence ? `<span class="edt-vence ${resta < 0 ? 'vencido' : resta <= 7 ? 'pronto' : ''}">Responde ${c.responde} · vence ${fmt(c.vence)} (${resta < 0 ? `vencido hace ${-resta} d` : `${resta} d`})</span>` : ''}
      <span class="edt-lb">LB: ingreso ${fmt(c.lb.ingreso)} · aprob. ${fmt(c.lb.aprobacion)}</span>
      <span class="edt-desv">${c.desvIngreso != null ? desv(c.desvIngreso, 'Ingreso real vs. programado') : c.ingresoAtrasado ? desv(c.ingresoAtrasado, 'Ingreso programado ya vencido') : ''}${c.desvAprob ? `<span class="desv mal" title="Aprobación programada superada">aprob. +${c.desvAprob} d</span>` : ''}</span>
    </td>`;
  }
  function pintaEdt() {
    const grupos = [...new Set(P.usci.map((u) => u.grupo))];
    let filas = '';
    grupos.forEach((g, gi) => {
      filas += `<tr class="edt-grupo"><th colspan="${P.fases.length + 1}"><span class="edt-cod">1.${gi + 1}</span>${esc(g)}</th></tr>`;
      P.usci.filter((u) => u.grupo === g).forEach((u, ui) => {
        filas += `<tr><th class="edt-u"><span class="edt-cod">1.${gi + 1}.${ui + 1}</span><b>USCI N°${u.n}</b><span>${esc(u.nombre)}</span>${u.nota ? `<small>${esc(u.nota)}</small>` : ''}</th>${P.fases.map((fa) => celda(C[`${u.n}-${fa.id}`])).join('')}</tr>`;
      });
    });
    const resumen = P.fases.map((fa) => {
      const cs = P.usci.map((u) => C[`${u.n}-${fa.id}`]).filter((c) => c.cls !== 'na');
      const n = (k) => cs.filter((c) => c.cls === k).length;
      return `<td><div class="edt-barra" role="img" aria-label="${n('ok')} aprobadas, ${n('warn')} en revisión, ${n('bad')} observadas, ${n('mut')} por iniciar de ${cs.length}">${['ok', 'warn', 'bad', 'mut'].map((k) => `<i class="b-${k}" style="flex:${n(k)}"></i>`).join('')}</div>
        <span>${n('ok')}/${cs.length} aprobadas · ${n('warn')} en revisión IF · ${n('bad')} observadas · ${n('mut')} por iniciar</span></td>`;
    }).join('');
    $('#pmi-edt').innerHTML = `
      <div class="pmi-cab"><div><h2>EDT · Estructura de desglose del trabajo por USCI y fase</h2>
        <p class="hint">Cada celda es un paquete de trabajo (USCI × fase del PEPID): estado según el Libro de Obra, último folio, parte que debe responder con su vencimiento (art. 1.10.1.2.1) y comparación con la línea base (LB).</p></div></div>
      <div class="edt-wrap"><table class="edt">
        <thead><tr><th class="edt-u"><span class="edt-cod">1</span>Proyecto de Ingeniería Definitiva</th>${P.fases.map((fa, i) => `<th><span class="edt-cod">F${i + 1}</span>${esc(fa.nombre)} · ${esc(fa.sub)}</th>`).join('')}</tr></thead>
        <tbody>${filas}</tbody>
        <tfoot><tr><th class="edt-u">Avance por fase</th>${resumen}</tr></tfoot>
      </table></div>
      <p class="pmi-nota">${esc(P.reglas)} <b>Línea base:</b> ${esc(P.linea_base_fuente)}</p>`;
  }

  /* ---------- Cronograma programado vs. real + indicadores ---------- */
  function pintaGantt() {
    const ini = '2026-06-01', fin = '2027-09-30', PX = 2.4, tot = dias(ini, fin), W = tot * PX;
    const x = (f) => Math.max(0, Math.min(W, dias(ini, f) * PX));
    const meses = []; for (let d = D(ini); iso(d) <= fin; d.setMonth(d.getMonth() + 1)) meses.push(iso(d));
    const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const filas = [];
    P.usci.forEach((u) => P.fases.forEach((fa) => { const c = C[`${u.n}-${fa.id}`]; if (c.cls !== 'na') filas.push(c); }));
    const bar = (a, b, cls, t) => (b > a ? `<i class="${cls}" style="left:${x(a)}px;width:${Math.max(2, x(b) - x(a))}px" title="${esc(t)}"></i>` : '');
    const fila = (c) => {
      const lb = c.lb, ev = c.ev;
      let real = '';
      ev.forEach((e, i) => {
        const hasta = ev[i + 1] ? ev[i + 1].fecha : (e.tipo === 'aprobado' ? e.fecha : HOY);
        const cls = e.tipo === 'ingreso' ? 'r-if' : e.tipo === 'aprobado' ? 'r-ok' : 'r-sc';
        const t = e.tipo === 'ingreso' ? `En revisión IF desde F${e.folio} (${fmt(e.fecha)})` : `Responde SC desde F${e.folio} (${fmt(e.fecha)})`;
        real += bar(e.fecha, hasta, cls, t);
        real += `<b class="m m-${e.tipo}" style="left:${x(e.fecha)}px" title="F${e.folio} · ${fmt(e.fecha)} · ${esc(e.asunto)}"></b>`;
      });
      if (c.vence) real += `<b class="m m-vence" style="left:${x(c.vence)}px" title="Vence plazo de ${c.responde}: ${fmt(c.vence)}"></b>`;
      return `<div class="g-fila"><div class="g-lab"><b>USCI ${c.usci.n}</b> · ${esc(c.fase.nombre)}<span>${esc(c.fase.sub)}</span></div>
        <div class="g-pista" style="width:${W}px">
          ${bar(lb.inicio, lb.ingreso, 'lb-elab', `LB elaboración ${fmt(lb.inicio)} → ${fmt(lb.ingreso)}`)}${bar(lb.ingreso, lb.aprobacion, 'lb-rev', `LB revisión hasta aprobación ${fmt(lb.aprobacion)}`)}
          <b class="m m-lb" style="left:${x(lb.ingreso)}px" title="LB: ingreso versión A ${fmt(lb.ingreso)}"></b>
          <div class="g-real">${real}</div>
        </div></div>`;
    };
    const lineas = `<span class="g-hoy" style="left:${x(HOY)}px" title="Hoy ${fmt(HOY)}"><em>Hoy</em></span>` +
      P.hitos.map((h) => `<span class="g-hito" style="left:${x(h.fecha)}px" title="${esc(h.texto)} · ${fmt(h.fecha)}"><em>${esc(h.texto)}</em></span>`).join('');

    /* Indicadores de desempeño del cronograma (dominio Cronograma, PMBOK 8.ª ed.) */
    const cs = filas;
    const progIng = cs.filter((c) => c.lb.ingreso <= HOY), hechos = cs.filter((c) => c.ingreso);
    const aTiempo = hechos.filter((c) => c.desvIngreso <= 0).length;
    const progApr = cs.filter((c) => c.lb.aprobacion <= HOY), apr = cs.filter((c) => c.cls === 'ok');
    const desvs = hechos.map((c) => c.desvIngreso), dm = desvs.length ? Math.round(desvs.reduce((a, b) => a + b, 0) / desvs.length) : 0;
    const ciclos = []; cs.forEach((c) => c.ev.forEach((e, i) => { if (e.tipo === 'ingreso' && c.ev[i + 1] && c.ev[i + 1].tipo !== 'ingreso') ciclos.push({ d: dias(e.fecha, c.ev[i + 1].fecha), p: (e.ver || 'A') === 'A' ? 42 : 21 }); }));
    const cm = ciclos.length ? Math.round(ciclos.reduce((a, b) => a + b.d, 0) / ciclos.length) : null;
    const fueraPlazo = ciclos.filter((k) => k.d > k.p).length;
    const iter = hechos.length ? (hechos.reduce((a, c) => a + c.ev.filter((e) => e.tipo === 'ingreso').length, 0) / hechos.length).toFixed(1) : '—';
    const spi = progIng.length ? progIng.filter((c) => c.ingreso).length / progIng.length : null;
    const kpi = (v, t, s, cls) => `<div class="kpi ${cls || ''}"><b>${v}</b><span>${t}</span><small>${s}</small></div>`;
    const kpis = [
      kpi(spi == null ? '—' : spi.toFixed(2), 'Índice de cumplimiento de entregas', `${progIng.filter((c) => c.ingreso).length} ingresos realizados / ${progIng.length} programados a la fecha`, spi != null && spi < 1 ? 'mal' : 'bien'),
      kpi(`${aTiempo}/${hechos.length}`, 'Ingresos en o antes de la LB', 'versión A frente a la fecha programada', aTiempo < hechos.length ? 'mal' : 'bien'),
      kpi(`${dm > 0 ? '+' : ''}${dm} d`, 'Desvío medio de ingreso', 'real − programado, versión A', dm > 0 ? 'mal' : 'bien'),
      kpi(`${apr.length}/${progApr.length}`, 'Aprobaciones obtenidas / programadas', 'paquetes con aprobación de la LB ya vencida', apr.length < progApr.length ? 'mal' : 'bien'),
      kpi(cm == null ? '—' : `${cm} d`, 'Ciclo medio de pronunciamiento IF', `${ciclos.length} pronunciamientos · ${fueraPlazo} fuera de plazo`, fueraPlazo ? 'mal' : 'bien'),
      kpi(iter, 'Versiones ingresadas por paquete', 'iteraciones del ciclo de revisión', ''),
    ].join('');

    $('#pmi-gantt').innerHTML = `
      <div class="pmi-cab"><div><h2>Cronograma · programado (línea base PEPID) vs. real (Libro de Obra)</h2>
        <p class="hint">Barra superior: línea base (elaboración y revisión hasta la aprobación programada). Barra inferior: ejecución real según los folios, coloreada según quién tiene la acción. Los marcadores muestran cada folio y el vencimiento del plazo vigente.</p></div></div>
      <div class="kpis" aria-label="Indicadores de desempeño del cronograma">${kpis}</div>
      <div class="g-ley">
        <span><i class="lb-elab"></i>LB elaboración</span><span><i class="lb-rev"></i>LB revisión</span><span><b class="m m-lb"></b>LB ingreso Rev. A</span>
        <span><i class="r-if"></i>Real: revisa la IF</span><span><i class="r-sc"></i>Real: responde la SC</span><span><i class="r-ok"></i>Aprobado</span>
        <span><b class="m m-ingreso"></b>Ingreso SC</span><span><b class="m m-observado"></b>Observación IF</span><span><b class="m m-vence"></b>Vencimiento</span>
      </div>
      <div class="g-wrap"><div class="g" style="--w:${W}px">
        <div class="g-fila g-cab"><div class="g-lab">Paquete de trabajo</div><div class="g-pista" style="width:${W}px">${meses.map((m) => `<span class="g-mes" style="left:${x(m)}px">${MES[D(m).getMonth()]} ${String(D(m).getFullYear()).slice(2)}</span>`).join('')}</div></div>
        <div class="g-cuerpo"><div class="g-lineas" style="width:${W}px">${lineas}</div>${filas.map(fila).join('')}</div>
      </div></div>
      <p class="pmi-nota"><b>Línea base:</b> ${esc(P.linea_base_fuente)}</p>`;
    const gw = $('.g-wrap'); if (gw) gw.scrollLeft = Math.max(0, x(HOY) - gw.clientWidth * 0.55);
  }

  vista(location.hash.startsWith('#itto') ? vistaDeHash() : 'cadena');
})();
