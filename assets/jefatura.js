/* Pestaña «Jefatura de Asesoría»: descifra en el navegador data/jefatura.enc.json.
   El repositorio es público; sin la clave de acceso solo se ve texto cifrado (ver scripts/cifrar_jefatura.py). */
(() => {
  'use strict';
  const sec = document.getElementById('jefatura'), TZ = 'America/Santiago', EDITA = 'https://claude.ai/artifact/6jcHniCVtZEyWEm2pczhv6';
  const h = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) { if (k.startsWith('on')) e[k] = p[k]; else if (p[k] != null) e.setAttribute(k, p[k]); } e.append(...c.filter((x) => x != null && x !== '')); return e; };
  const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const json = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error('red'); return r.json(); };
  const dia = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
  const fd = (s) => (s ? s.split('-').reverse().join('-') : '');
  const ft = (s) => new Date(s).toLocaleString('es-CL', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  const dif = (p) => Math.round((Date.parse(p) - Date.parse(dia(new Date()))) / 864e5);
  const abierta = (x) => x.estado === 'Pendiente' || x.estado === 'Parcial';

  /* Llave recordada: se guarda como CryptoKey no exportable, nunca la clave escrita */
  const bd = (modo, f) => new Promise((ok, mal) => { const q = indexedDB.open('visor-cyd-jefatura', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onerror = () => mal(q.error);
    q.onsuccess = () => { const t = q.result.transaction('k', modo), r = f(t.objectStore('k')); t.oncomplete = () => { q.result.close(); ok(r.result); }; t.onerror = () => mal(t.error); }; });
  const recuerda = (k) => bd('readwrite', (s) => s.put(k, 'llave')).catch(() => {});
  const recordada = () => bd('readonly', (s) => s.get('llave')).catch(() => null);
  const olvida = () => bd('readwrite', (s) => s.delete('llave')).catch(() => {});

  async function llave(clave) {
    const c = await json('data/jefatura.clave.json');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
    const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bin(c.sal), iterations: c.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let der; try { der = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(c.iv) }, kek, bin(c.privada)); } catch (e) { throw new Error('clave'); }
    return crypto.subtle.importKey('pkcs8', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  }
  async function abreDatos(k) {
    const r = await json('data/jefatura.enc.json');
    const s = await crypto.subtle.importKey('raw', await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, k, bin(r.k)), 'AES-GCM', false, ['decrypt']);
    const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(r.iv) }, s, bin(r.d));
    return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json().then((j) => ({ ...j, corte: r.corte, revisado: r.revisado, huella: r.huella }));
  }

  let D = null, K = null, kpi = '', enCurso = false;
  function pideClave(aviso) {
    const i = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Clave de acceso', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX', required: '' });
    const rec = h('input', { type: 'checkbox' }), err = h('p', { class: 'jef-err', role: 'alert' }, aviso || ''), b = h('button', { class: 'tecla llena' }, 'Abrir registro');
    const f = h('form', { class: 'card jef-llave', onsubmit: async (e) => { e.preventDefault(); b.disabled = true; b.textContent = 'Abriendo…'; err.textContent = '';
      try { const k = await llave(i.value); D = await abreDatos(k); K = k; if (rec.checked) await recuerda(k); pinta(); } catch (x) {
        err.textContent = x.message === 'clave' ? 'La clave no es correcta. Revísela e intente de nuevo.' : 'No se pudo leer el registro. Revise la conexión e intente de nuevo.'; b.disabled = false; b.textContent = 'Abrir registro'; } } },
    h('h2', {}, 'Instrucciones de Jefatura de Asesoría'), h('p', { class: 'hint' }, 'El registro contiene correos internos de la Asesoría y está cifrado. Ingrese la clave de acceso para verlo.'),
    h('div', { class: 'campo' }, i, b), h('label', { class: 'rec' }, rec, 'Recordar en este equipo'), err);
    sec.replaceChildren(f); if (!sec.hidden) i.focus({ preventScroll: true });
  }

  const KP = [['ab', 'Abiertas', abierta], ['ve', 'Plazo vencido', (x) => abierta(x) && x.plazo && dif(x.plazo) < 0], ['pr', 'Vencen en 2 días o menos', (x) => abierta(x) && x.plazo && dif(x.plazo) >= 0 && dif(x.plazo) <= 2],
    ['yo', 'Abiertas del Jefe de Proyectos', (x) => abierta(x) && (x.responsables || []).some((r) => /Luis Medina|Equipo técnico/.test(r))]];
  function plazo(x) {
    if (!x.plazo) return h('div', { class: 'p' }, h('b', {}, 'Sin plazo'), 'emitida ' + fd(dia(new Date(x.fecha))));
    const d = dif(x.plazo), a = abierta(x);
    return h('div', { class: 'p ' + (a ? (d < 0 ? 'rojo' : d <= 2 ? 'amb' : '') : '') }, h('b', {}, fd(x.plazo).slice(0, 5)), !a ? 'plazo fijado' : d < 0 ? `venció hace ${-d} día${d === -1 ? '' : 's'}` : d === 0 ? 'vence hoy' : d === 1 ? 'vence mañana' : `en ${d} días`);
  }
  function fila(x) {
    const el = h('details', { class: 'jef-it' }, h('summary', {}, plazo(x), h('div', { class: 'c' }, h('h3', {}, x.materia), h('div', { class: 'm' }, `${x.tipo} · ${ft(x.fecha)} · ${(x.responsables || []).join(', ') || 'Sin responsable'}`)), h('div', { class: 'e ' + x.estado }, x.estado)));
    el.ontoggle = () => { if (!el.open || el.children.length > 1) return;
      el.append(h('div', { class: 'jef-d' }, h('h4', {}, /^(Respuesta|Gestión)/.test(x.tipo) ? 'Respuesta emitida' : 'Contenido'), h('p', {}, x.instruccion), x.plazoTxt ? h('p', {}, 'Plazo: ' + x.plazoTxt) : null, x.alerta ? h('p', { class: 'av' }, x.alerta) : null,
        h('h4', {}, 'Respuestas'), (x.respuestas || []).length ? h('ol', {}, ...x.respuestas.map((r) => h('li', {}, h('small', {}, `${ft(r.fecha)} · ${r.de}`), r.texto))) : h('p', {}, 'No consta respuesta en el buzón.'),
        x.nota ? h('h4', {}, 'Nota') : null, x.nota ? h('p', {}, x.nota) : null,
        /^https:\/\//.test(x.url || '') ? h('p', {}, h('a', { href: x.url, target: '_blank', rel: 'noopener' }, 'Abrir correo en Gmail')) : null)); };
    return el;
  }
  let filtros = null;
  function pinta() {
    const op = (l) => [h('option', { value: '' }, 'Todos'), ...l.map((o) => h('option', {}, o))], uni = (f) => [...new Set(D.items.flatMap(f))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
    const q = h('input', { type: 'search', placeholder: 'Materia, folio, texto…' }), t = h('select', {}, ...op(uni((x) => x.tipo))), r = h('select', {}, ...op(uni((x) => x.responsables || []))), e = h('select', {}, ...op(['Pendiente', 'Parcial', 'Respondida', 'Cerrada', 'Informativa']));
    const kp = h('div', { class: 'jef-kpi' }), li = h('div', { class: 'jef-lista' }), n = h('p', { class: 'jef-pie', role: 'status' });
    const lista = () => {
      kp.replaceChildren(...KP.map(([k, l, f]) => h('button', { type: 'button', class: 'tecla k-' + k, 'aria-pressed': String(kpi === k), onclick: () => { kpi = kpi === k ? '' : k; lista(); kp.querySelector('.k-' + k).focus(); } }, h('b', {}, String(D.items.filter(f).length)), h('span', {}, l))));
      const b = q.value.trim().toLowerCase(), k = KP.find((z) => z[0] === kpi);
      const l = D.items.filter((x) => (!t.value || x.tipo === t.value) && (!e.value || x.estado === e.value) && (!r.value || (x.responsables || []).includes(r.value)) && (!k || k[2](x)) && (!b || JSON.stringify([x.materia, x.instruccion, x.responsables, x.respuestas, x.nota, x.alerta]).toLowerCase().includes(b)))
        .sort((x, y) => abierta(y) - abierta(x) || (abierta(x) ? (x.plazo || '9').localeCompare(y.plazo || '9') : 0) || y.fecha.localeCompare(x.fecha));
      li.replaceChildren(...l.map(fila)); n.textContent = l.length ? `${l.length} de ${D.items.length} registros` : 'Ningún registro cumple los filtros.';
    };
    const cs = [q, t, r, e]; if (filtros) cs.forEach((x, i) => { x.value = filtros[i]; if (x.selectedIndex < 0) x.value = ''; });
    cs.forEach((x) => { x.oninput = () => { filtros = cs.map((c) => c.value); lista(); }; });
    sec.replaceChildren(
      h('div', { class: 'card jef-cab' }, h('div', {}, h('h2', {}, 'Instrucciones de Jefatura de Asesoría'), h('p', { class: 'hint' }, `Instrucciones, convocatorias y respuestas del Jefe de Asesoría, con responsable, plazo y estado. Se actualiza cada hora, de lunes a viernes. Último cambio: ${ft(D.corte)}.`)),
        h('div', { class: 'jef-acc' }, h('a', { class: 'tecla', href: EDITA, target: '_blank', rel: 'noopener' }, 'Editar en claude.ai'), h('button', { type: 'button', class: 'tecla', onclick: async () => { await olvida(); D = K = null; kpi = ''; pideClave(); } }, 'Bloquear'))),
      kp, h('div', { class: 'card' }, h('div', { class: 'jef-fil' }, h('label', {}, 'Buscar', q), h('label', {}, 'Tipo', t), h('label', {}, 'Responsable', r), h('label', {}, 'Estado', e))), n, li,
      h('p', { class: 'jef-pie' }, '«Pendiente» significa que no consta respuesta en el buzón del Jefe de Proyectos; no acredita incumplimiento. Los plazos son los fijados por el Jefe de Asesoría, no plazos contractuales de las BALI.'));
    lista();
  }
  window.Jefatura = { async abre() {
    if (D || enCurso || sec.firstChild) return; enCurso = true;
    const k = await recordada(); if (k) { try { D = await abreDatos(k); K = k; pinta(); } catch (e) { pideClave(e.message === 'red' ? 'No se pudo leer el registro. Revise la conexión.' : 'La clave cambió. Ingrésela otra vez.'); } } else pideClave();
    enCurso = false; },
    async refresca() { if (!D || !K) return; try { const n = await abreDatos(K); if (!D || n.huella === D.huella) return; D = n; pinta(); } catch (e) { /* se mantiene la última copia */ } } };
})();
