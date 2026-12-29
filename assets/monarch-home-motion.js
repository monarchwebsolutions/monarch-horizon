(() => {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = [
    '.custom-why-monarch__stats-intro',
    '.custom-why-monarch__intro',
    '.custom-why-monarch__closing',
    '.custom-featured-projects__heading',
    '.custom-featured-projects__card',
    '.custom-reviews__inner',
    '.custom-booking__copy',
    '.custom-final-cta__wings',
    '.custom-final-cta__inner',
  ].join(',');

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (boundingClientRect.top > 0) target.classList.add('monarch-enter');
    }
  });

  function observe(section) {
    section.querySelectorAll(targets).forEach(element => observer.observe(element));
  }

  observe(document.getElementById('MainContent'));
  document.addEventListener('shopify:section:load', event => observe(event.target));
  document.addEventListener('shopify:section:unload', event => {
    event.target.querySelectorAll(targets).forEach(element => observer.unobserve(element));
  });
})();
