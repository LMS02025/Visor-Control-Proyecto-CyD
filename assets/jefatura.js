/* Pestaña «Jefatura de Asesoría»: registro de instrucciones, convocatorias y respuestas
   del Jefe de Asesoría, mostrado dentro del visor (data/jefatura.json).
   El registro se mantiene en claude.ai y la tarea horaria lo exporta a este archivo. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sec = document.getElementById('jefatura'); if (!sec) return;
  const URL_REG = 'https://claude.ai/artifact/6jcHniCVtZEyWEm2pczhv6';
  try { indexedDB.deleteDatabase('visor-cyd-jefatura'); } catch (e) { /* llave de una versión anterior */ }

  const ESTADOS = ['Pendiente', 'Parcial', 'Respondida', 'Cerrada', 'Informativa'];
  const CLS = { Pendiente: 'bad', Parcial: 'warn', Respondida: 'info', Cerrada: 'ok', Informativa: 'mut' };
  const DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const local = (isoZ) => { const d = new Date(isoZ); return isNaN(d) ? null : d; };
  const fFecha = (isoZ) => { const d = local(isoZ); return d ? `${DIA[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}` : '—'; };
  const fHora = (isoZ) => { const d = local(isoZ); return d ? d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) : ''; };
  const dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

  let R = [], FOL = {}, cargado = false;
  const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const F = { abiertos: new Set(), estado: 'abiertas', tipo: '', resp: '', q: '', vista: lee('visor-cyd-jef-vista') === 'lista' ? 'lista' : 'tarjetas' };

  sec.innerHTML = `
    <div class="card jef-cab">
      <div><h2>Instrucciones de Jefatura de Asesoría</h2>
        <p class="hint">Registro de instrucciones, convocatorias, respuestas a la IF y gestiones del Jefe de Asesoría, con sus respuestas y el folio del Libro de Obra que las resuelve. Se actualiza cada hora, de lunes a viernes. <span id="jef-act"></span></p></div>
      <div class="jef-acc"><a class="tecla" href="${URL_REG}" title="Abre el registro editable en claude.ai, en esta misma ventana">Editar en claude.ai</a></div>
      <div class="jef-kpis" id="jef-kpis"></div>
    </div>
    <div class="card jef-filtros" role="search">
      <div class="jef-seg" id="jef-estado" role="group" aria-label="Filtrar por estado"></div>
      <select id="jef-tipo" aria-label="Filtrar por tipo"><option value="">Todos los tipos</option></select>
      <select id="jef-resp" aria-label="Filtrar por responsable"><option value="">Todos los responsables</option></select>
      <input id="jef-q" type="search" placeholder="Buscar materia, folio o texto…" aria-label="Buscar en el registro">
      <div class="jef-vista" id="jef-vista" role="group" aria-label="Forma de visualización">
        <button type="button" class="tecla" data-vista="tarjetas" aria-pressed="false" title="Ver como tarjetas"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/></svg>Tarjetas</button>
        <button type="button" class="tecla" data-vista="lista" aria-pressed="false" title="Ver como lista desplegable"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/><path d="M17 4.5l2 2-2 2" /></svg>Lista desplegable</button>
      </div>
      <span class="jef-cuenta" id="jef-cuenta" aria-live="polite"></span>
    </div>
    <div id="jef-lista" class="jef-lista"><p class="hint">Cargando registro…</p></div>`;

  async function carga(forzar) {
    if (cargado && !forzar) return; cargado = true;
    try {
      const [j, f] = await Promise.all([
        fetch('data/jefatura.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
        fetch('data/folios.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => []),
      ]);
      R = j.registros || []; FOL = Object.fromEntries(f.map((x) => [x.folio, x]));
      $('#jef-act').textContent = j.actualizado ? `Última exportación: ${fFecha(j.actualizado)}, ${fHora(j.actualizado)}` : '';
    } catch (e) {
      cargado = false; $('#jef-lista').innerHTML = '<p class="hint">No fue posible leer el registro (data/jefatura.json).</p>'; return;
    }
    opciones(); pinta();
  }

  function opciones() {
    const tipos = [...new Set(R.map((r) => r.tipo).filter(Boolean))].sort();
    const resp = [...new Set(R.flatMap((r) => r.responsables || []))].sort((a, b) => a.localeCompare(b, 'es'));
    $('#jef-tipo').innerHTML = '<option value="">Todos los tipos</option>' + tipos.map((t) => `<option>${esc(t)}</option>`).join('');
    $('#jef-resp').innerHTML = '<option value="">Todos los responsables</option>' + resp.map((t) => `<option>${esc(t)}</option>`).join('');
    $('#jef-tipo').value = F.tipo; $('#jef-resp').value = F.resp;
  }

  const abierta = (r) => r.estado === 'Pendiente' || r.estado === 'Parcial';
  function filtra() {
    const q = F.q.trim().toLowerCase();
    return R.filter((r) => (F.estado === 'abiertas' ? abierta(r) : F.estado === 'todas' ? true : r.estado === F.estado)
      && (!F.tipo || r.tipo === F.tipo) && (!F.resp || (r.responsables || []).includes(F.resp))
      && (!q || [r.materia, r.instruccion, r.alerta, r.nota, r.plazoTxt, ...(r.responsables || []), ...(r.respuestas || []).map((s) => `${s.de} ${s.texto}`)].join(' ').toLowerCase().includes(q)));
  }

  function plazo(r) {
    if (!r.plazo) return r.plazoTxt ? `<span class="jef-plazo">${esc(r.plazoTxt)}</span>` : '';
    const n = dias(hoy(), r.plazo), ab = abierta(r);
    const cls = !ab ? '' : n < 0 ? 'vencido' : n <= 2 ? 'pronto' : '';
    const txt = !ab ? '' : n < 0 ? ` · vencido hace ${-n} d` : n === 0 ? ' · vence hoy' : n === 1 ? ' · vence mañana' : ` · en ${n} d`;
    return `<span class="jef-plazo ${cls}">Plazo: ${esc(r.plazoTxt || r.plazo)}${txt}</span>`;
  }
  const enlaceFolio = (t) => esc(t).replace(/Folio N°\s?(\d+)/g, (m, n) => (FOL[n] ? `<a href="${esc(FOL[n].enlace)}" target="_blank" rel="noopener">${m}</a>` : m));
  function tarjeta(r) {
    const rs = r.respuestas || [];
    return `<article class="jef-reg e-${CLS[r.estado] || 'mut'}">
      <header>
        <div class="jef-meta"><time datetime="${esc(r.fecha)}">${fFecha(r.fecha)} · ${fHora(r.fecha)}</time><span class="jef-tipo">${esc(r.tipo)}</span>
          <span class="estado-real e-${{ bad: 'bad', warn: 'warn', ok: 'ok', info: 'warn', mut: 'mut' }[CLS[r.estado] || 'mut']}"><i aria-hidden="true"></i>${esc(r.estado)}</span></div>
        <h3>${enlaceFolio(r.materia)}</h3>
      </header>
      <p class="jef-ins">${enlaceFolio(r.instruccion)}</p>
      <div class="jef-pie">
        ${(r.responsables || []).map((p) => `<span class="jef-pers">${esc(p)}</span>`).join('')}
        ${plazo(r)}
        ${r.url ? `<a class="jef-mail" href="${esc(r.url)}" target="_blank" rel="noopener" title="Abre el hilo en Gmail (requiere la sesión de Luis Medina)">Correo</a>` : ''}
      </div>
      ${r.alerta ? `<p class="jef-alerta">⚠ ${esc(r.alerta)}</p>` : ''}
      ${r.nota ? `<p class="jef-nota">Nota: ${esc(r.nota)}</p>` : ''}
      ${rs.length ? `<details class="jef-resp"${abierta(r) ? ' open' : ''}><summary>${rs.length} ${rs.length === 1 ? 'respuesta' : 'respuestas'} · última ${fFecha(rs[rs.length - 1].fecha)}</summary>
        <ol>${rs.map((s) => `<li class="${s.de === 'Libro de Obra' ? 'lod' : ''}"><time>${fFecha(s.fecha)} ${fHora(s.fecha)}</time><b>${esc(s.de)}</b><span>${enlaceFolio(s.texto)}</span></li>`).join('')}</ol></details>` : ''}
    </article>`;
  }

  /* Vista de lista desplegable: una fila por registro; al abrirla muestra el detalle */
  function fila(r) {
    const rs = r.respuestas || [], cl = { bad: 'bad', warn: 'warn', ok: 'ok', info: 'warn', mut: 'mut' }[CLS[r.estado] || 'mut'];
    const pers = (r.responsables || []); const persTxt = pers.slice(0, 2).join(', ') + (pers.length > 2 ? ` +${pers.length - 2}` : '');
    return `<details class="jef-fila e-${CLS[r.estado] || 'mut'}"${F.abiertos.has(r.id) ? ' open' : ''} data-id="${esc(r.id)}">
      <summary>
        <span class="jf-fecha">${fFecha(r.fecha)}</span>
        <span class="estado-real e-${cl}"><i aria-hidden="true"></i>${esc(r.estado)}</span>
        <span class="jf-tipo">${esc(r.tipo)}</span>
        <span class="jf-materia">${esc(r.materia)}</span>
        <span class="jf-pers">${esc(persTxt)}</span>
        <span class="jf-plazo" title="${esc(r.plazoTxt || "")}">${plazo(r).replace("Plazo: ", "")}</span>
        <span class="jf-n" title="Respuestas">${rs.length ? `${rs.length} ↳` : ''}</span>
      </summary>
      <div class="jf-cuerpo">
        <p class="jef-ins">${enlaceFolio(r.instruccion)}</p>
        <div class="jef-pie">${pers.map((p) => `<span class="jef-pers">${esc(p)}</span>`).join('')}${r.url ? `<a class="jef-mail" href="${esc(r.url)}" target="_blank" rel="noopener">Correo</a>` : ''}</div>
        ${r.alerta ? `<p class="jef-alerta">⚠ ${esc(r.alerta)}</p>` : ''}
        ${r.nota ? `<p class="jef-nota">Nota: ${esc(r.nota)}</p>` : ''}
        ${rs.length ? `<div class="jef-resp"><ol>${rs.map((s) => `<li class="${s.de === 'Libro de Obra' ? 'lod' : ''}"><time>${fFecha(s.fecha)} ${fHora(s.fecha)}</time><b>${esc(s.de)}</b><span>${enlaceFolio(s.texto)}</span></li>`).join('')}</ol></div>` : ''}
      </div>
    </details>`;
  }

  function pinta() {
    const n = (e) => R.filter((r) => r.estado === e).length;
    const venc = R.filter((r) => abierta(r) && r.plazo && r.plazo < hoy()).length;
    $('#jef-kpis').innerHTML = ESTADOS.map((e) => `<div class="kpi k-${CLS[e]}"><b>${n(e)}</b><span>${e === 'Pendiente' ? 'Pendientes' : e === 'Parcial' ? 'Parciales' : e === 'Respondida' ? 'Respondidas' : e === 'Cerrada' ? 'Cerradas' : 'Informativas'}</span></div>`).join('')
      + `<div class="kpi k-${venc ? 'bad' : 'ok'}"><b>${venc}</b><span>Plazos vencidos abiertos</span></div><div class="kpi"><b>${R.length}</b><span>Registros en total</span></div>`;
    const op = [['abiertas', `Abiertas (${R.filter(abierta).length})`], ...ESTADOS.map((e) => [e, `${e} (${n(e)})`]), ['todas', `Todas (${R.length})`]];
    $('#jef-estado').innerHTML = op.map(([v, t]) => `<button type="button" data-e="${v}" aria-pressed="${F.estado === v}">${esc(t)}</button>`).join('');
    const L = filtra();
    $('#jef-cuenta').textContent = `${L.length} ${L.length === 1 ? 'registro' : 'registros'}`;
    if (!L.length) { $('#jef-lista').innerHTML = '<p class="hint jef-vacio">No hay registros con estos filtros.</p>'; return; }
    $$('#jef-vista [data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === F.vista)));
    const lista = F.vista === 'lista';
    let html = lista ? `<div class="jef-tabla-cab" aria-hidden="true"><span>Fecha</span><span>Estado</span><span>Tipo</span><span>Materia</span><span>Responsables</span><span>Plazo</span><span></span></div>` : '', mes = '';
    L.forEach((r) => {
      const d = local(r.fecha), m = d ? `${MES[d.getMonth()]} ${d.getFullYear()}` : 'Sin fecha';
      if (m !== mes) { if (mes) html += '</div>'; mes = m; html += `<h4 class="jef-mes">${m}</h4><div class="${lista ? 'jef-filas' : 'jef-grupo'}">`; }
      html += lista ? fila(r) : tarjeta(r);
    });
    $('#jef-lista').innerHTML = html + '</div>';
    $('#jef-lista').classList.toggle('modo-lista', lista);
  }

  $('#jef-estado').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (b) { F.estado = b.dataset.e; pinta(); } });
  $('#jef-vista').addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (!b) return; F.vista = b.dataset.vista; guarda('visor-cyd-jef-vista', F.vista); pinta(); });
  $('#jef-lista').addEventListener('toggle', (e) => { const d = e.target.closest('.jef-fila'); if (d) { if (d.open) F.abiertos.add(d.dataset.id); else F.abiertos.delete(d.dataset.id); } }, true);
  $('#jef-tipo').addEventListener('change', (e) => { F.tipo = e.target.value; pinta(); });
  $('#jef-resp').addEventListener('change', (e) => { F.resp = e.target.value; pinta(); });
  let t; $('#jef-q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value; pinta(); }, 150); });

  document.getElementById('tab-jefatura').addEventListener('click', () => carga());
  $('#btn-act')?.addEventListener('click', () => { if (cargado) setTimeout(() => carga(true), 1300); });
  setTimeout(() => { if (!sec.hidden || location.hash === '#jefatura') carga(); }, 0);
})();
