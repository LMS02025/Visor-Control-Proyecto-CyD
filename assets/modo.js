/* Tema guardado: se aplica antes de pintar la página para evitar parpadeos.
   Cada tema fija su base (clara u oscura) y su paleta; el botón Tema (assets/tema.js) lo cambia. */
(function(){var r=document.documentElement,M={"institucional": "dia", "claro": "dia", "hmi": "dia", "arena": "dia", "salvia": "dia", "pizarra": "dia", "niebla": "dia", "arcilla": "dia", "oscuro": "noche", "analizador": "noche", "marino": "noche", "grafito": "noche"},p;
try{p=localStorage.getItem("visor-cyd-paleta")}catch(e){}
if(!M[p])p="institucional";
r.setAttribute("data-paleta",p);r.setAttribute("data-modo",M[p]);
window.visorTemaModos=M;})();
