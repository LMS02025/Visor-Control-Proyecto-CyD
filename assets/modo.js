/* Apariencia única (base oscura sobre acero al carbono) y paleta guardada.
   Se aplica antes de pintar la página para evitar parpadeos; el botón Tema (assets/tema.js) cambia la paleta. */
(function(){var r=document.documentElement,P=["institucional","oceano","cobre","esmeralda","purpura","grafito"],p;
r.setAttribute("data-modo","noche");
try{p=localStorage.getItem("visor-cyd-paleta")}catch(e){}
r.setAttribute("data-paleta",P.indexOf(p)<0?"institucional":p);})();
