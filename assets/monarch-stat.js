(() => {
  if (customElements.get('monarch-stat') || !window.IntersectionObserver || !Element.prototype.animate) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  customElements.define('monarch-stat', class extends HTMLElement {
    disconnectedCallback() {
      this.animation?.cancel();
    }

    prepare() {
      if (this.counter) return;
      const value = this.textContent;
      const parts = value.match(/^(\D*)(\d+)(\D*)$/);
      if (!parts) return;
      const [, prefix, digits, suffix] = parts;
      const total = Number(digits);
      // Avoid building an unbounded strip for unusually large editor values.
      if (!total || total > 1000) return;

      // Keep the original number in flow and out of the temporary, decorative count.
      const reel = document.createElement('span');
      const track = document.createElement('span');
      const steps = document.createElement('span');
      reel.className = 'monarch-stat__reel';
      track.className = 'monarch-stat__track';
      steps.className = 'monarch-stat__steps';
      steps.setAttribute('aria-hidden', 'true');
      steps.textContent = '0';
      track.append(steps, digits);
      reel.append(track);
      this.replaceChildren(prefix, reel, suffix);
      this.counter = { reel, track, steps, total, digits };
    }

    roll() {
      if (!this.counter) return;
      const { reel, track, steps, total, digits } = this.counter;
      steps.textContent = Array.from({ length: total }, (_, i) => i).join('\n');
      const duration = Number(this.dataset.duration) * 1000 || 1500;
      this.animation = track.animate(
        [{ transform: `translateY(${total * 100}%)` }, { transform: 'translateY(0)' }],
        { duration, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' }
      );
      const restore = () => {
        reel.replaceWith(digits);
        this.counter = null;
        this.animation = null;
      };
      this.animation.finished.then(restore, restore);
    }
  });

  customElements.define('monarch-stat-group', class extends HTMLElement {
    connectedCallback() {
      if (this.played || reducedMotion.matches) return;
      const stats = this.querySelectorAll('monarch-stat');
      if (!stats.length) return;

      this.setAttribute('data-pending', '');
      // The first visible number starts one countdown for both rows.
      this.observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        this.observer.disconnect();
        this.startTimer = setTimeout(() => {
          this.played = true;
          this.removeAttribute('data-pending');
          if (!reducedMotion.matches) stats.forEach(stat => stat.roll());
        }, Number(this.dataset.delay ?? 0.5) * 1000);
      });
      stats.forEach(stat => {
        stat.prepare();
        this.observer.observe(stat);
      });
    }

    disconnectedCallback() {
      this.observer?.disconnect();
      clearTimeout(this.startTimer);
      this.removeAttribute('data-pending');
    }
  });
})();
