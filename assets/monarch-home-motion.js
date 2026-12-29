(() => {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = [
    '.custom-why-monarch__stats-intro',
    '.custom-why-monarch__intro',
    '.custom-why-monarch__scroll',
    '.custom-why-monarch__mobile-cards > li',
    '.custom-why-monarch__closing',
    '.custom-featured-projects__heading',
    '.custom-featured-projects__card',
    '.custom-reviews__header',
    '.custom-reviews__track',
    '.custom-booking__copy',
    '.custom-final-cta__wings',
    '.custom-final-cta__inner',
  ].join(',');

  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      target.classList.remove('monarch-pending');
      if (boundingClientRect.top > 0) target.classList.add('monarch-enter');
    }
  }, { root: document, rootMargin: '0px 0px -96px' });

  const prepare = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (isIntersecting || boundingClientRect.top <= 0) continue;
      target.classList.remove('monarch-enter');
      target.classList.add('monarch-pending');
      reveal.observe(target);
    }
  });

  function observe(section) {
    section.querySelectorAll(targets).forEach(element => prepare.observe(element));
  }

  observe(document.getElementById('MainContent'));
  document.addEventListener('shopify:section:load', event => observe(event.target));
  document.addEventListener('shopify:section:unload', event => {
    event.target.querySelectorAll(targets).forEach(element => {
      prepare.unobserve(element);
      reveal.unobserve(element);
    });
  });
})();
