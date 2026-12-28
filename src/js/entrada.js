// Va antes de pintar: avisa de que hay JavaScript y, en la portada, decide si la visita empieza con las manos.
(function () {
  var raiz = document.documentElement, viaje = (performance.getEntriesByType('navigation')[0] || {}).type;
  raiz.classList.add('js');
  if (raiz.dataset.raiz !== '') return;
  var interna = viaje !== 'reload' && document.referrer.indexOf(location.origin + '/') === 0;
  if (interna || viaje === 'back_forward' || location.hash || !window.WebGLRenderingContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  raiz.classList.add('entrando');
  // Red de seguridad: pase lo que pase, la web aparece.
  setTimeout(function () { raiz.classList.remove('entrando'); }, 7000);
})();
