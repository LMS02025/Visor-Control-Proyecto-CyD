/* Pestaña «Jefatura de Asesoría»: acceso directo al registro privado en claude.ai.
   El repositorio es público, por lo que aquí no se guarda ningún dato del registro. */
(() => {
  'use strict';
  const sec = document.getElementById('jefatura'), URL_REG = 'https://claude.ai/artifact/6jcHniCVtZEyWEm2pczhv6';
  sec.innerHTML = `<div class="card jef-cab"><div><h2>Instrucciones de Jefatura de Asesoría</h2>
    <p class="hint">El registro se abre en una ventana nueva con su sesión de claude.ai, sin clave. Reúne instrucciones, convocatorias y respuestas del Jefe de Asesoría, y se actualiza cada hora, de lunes a viernes.</p></div>
    <div class="jef-acc"><a class="tecla llena" href="${URL_REG}" target="_blank" rel="noopener">Abrir registro</a></div></div>`;
  document.getElementById('tab-jefatura').addEventListener('click', () => window.open(URL_REG, '_blank', 'noopener'));
  try { indexedDB.deleteDatabase('visor-cyd-jefatura'); } catch (e) { /* llave de la versión anterior */ }
})();
