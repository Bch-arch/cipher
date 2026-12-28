// Va antes de pintar: decide si esta visita empieza con la entrada de las manos.
(function () {
  var raiz = document.documentElement, viaje = (performance.getEntriesByType('navigation')[0] || {}).type;
  var interna = viaje !== 'reload' && document.referrer.indexOf(location.origin + '/') === 0;
  if (interna || viaje === 'back_forward' || location.hash || !window.WebGLRenderingContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  raiz.classList.add('entrando');
  // Red de seguridad: pase lo que pase, la web aparece.
  setTimeout(function () { raiz.classList.remove('entrando'); }, 7000);
})();
