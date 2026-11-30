/* Apariencia única (base clara sobre fondo de hoja silvestre) y paleta guardada.
   Se aplica antes de pintar la página para evitar parpadeos; el botón Tema (assets/tema.js) cambia la paleta. */
(function(){var r=document.documentElement,P=["institucional","salvia","pizarra","lino","niebla","arcilla"],p;
r.setAttribute("data-modo","dia");
try{p=localStorage.getItem("visor-cyd-paleta")}catch(e){}
r.setAttribute("data-paleta",P.indexOf(p)<0?"institucional":p);})();
