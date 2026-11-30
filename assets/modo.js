/* Modo de visualización (Día / Noche). Se aplica antes de pintar la página para evitar parpadeos.
   El botón Tema del encabezado (assets/tema.js) lo cambia mediante window.visorModo. */
(function(){var K="modo-visor-cyd",M=["dia","noche"],r=document.documentElement,m;
try{m=localStorage.getItem(K)}catch(e){}
if(M.indexOf(m)<0)m=(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches)?"dia":"noche";
r.setAttribute("data-modo",m);
window.visorModo={
  get:function(){return m},
  set:function(v){if(M.indexOf(v)<0||v===m)return;m=v;r.classList.add("cambio");r.setAttribute("data-modo",m);try{localStorage.setItem(K,m)}catch(e){}setTimeout(function(){r.classList.remove("cambio")},500)}
};})();
