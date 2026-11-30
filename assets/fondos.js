/* Revelado progresivo de las tarjetas al desplazarse. */
(function(){if(!("IntersectionObserver"in window)||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))return;
var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("revela");x.target.classList.remove("oculta");io.unobserve(x.target)}})},{threshold:.06});
document.querySelectorAll(".card").forEach(function(c){if(c.getBoundingClientRect().top>innerHeight){c.classList.add("oculta");io.observe(c)}})})();
