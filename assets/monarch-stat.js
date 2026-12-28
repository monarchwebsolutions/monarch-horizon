(() => {
  if (customElements.get('monarch-stat') || !window.IntersectionObserver || !Element.prototype.animate) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const startDelay = 400;
  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      clearTimeout(target.startTimer);
      if (intersectionRatio < 0.5) continue;

      // Scrolling straight past a row shouldn't use up its one roll.
      target.startTimer = setTimeout(() => {
        observer.unobserve(target);
        target.removeAttribute('data-pending');
        if (!reducedMotion.matches) target.roll();
      }, startDelay);
    }
  }, { threshold: 0.5 });

  customElements.define('monarch-stat', class extends HTMLElement {
    connectedCallback() {
      if (this.played || reducedMotion.matches) return;
      this.setAttribute('data-pending', '');
      observer.observe(this);
    }

    disconnectedCallback() {
      observer.unobserve(this);
      clearTimeout(this.startTimer);
      this.removeAttribute('data-pending');
      this.animation?.cancel();
    }

    roll() {
      const value = this.textContent;
      const parts = value.match(/^(\D*)(\d+)(\D*)$/);
      if (!parts) return;
      const [, prefix, digits, suffix] = parts;
      const total = Number(digits);
      if (!total || !Number.isSafeInteger(total)) return;
      this.played = true;

      // Keep the original number in flow and out of the temporary, decorative count.
      const reel = document.createElement('span');
      const track = document.createElement('span');
      const steps = document.createElement('span');
      reel.className = 'monarch-stat__reel';
      track.className = 'monarch-stat__track';
      steps.className = 'monarch-stat__steps';
      steps.setAttribute('aria-hidden', 'true');
      // Roll through the last ten integers so larger stats move at the same pace.
      const count = Math.min(total, 10);
      const start = total - count;
      steps.textContent = Array.from({ length: count }, (_, i) => start + i).join('\n');
      track.append(steps, digits);
      reel.append(track);
      this.replaceChildren(prefix, reel, suffix);

      const duration = Number(this.dataset.duration) * 1000 || 1500;
      this.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      this.animation = track.animate(
        [{ transform: `translateY(${count * 100}%)` }, { transform: 'translateY(0)' }],
        { duration, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' }
      );
      const restore = () => {
        reel.replaceWith(digits);
        this.animation = null;
      };
      this.animation.finished.then(restore, restore);
    }
  });
})();
