(() => {
  const tag = 'custom-client-slider';
  if (customElements.get(tag)) return;

  customElements.define(tag, class extends HTMLElement {
    connectedCallback() {
      const viewport = this.querySelector('.custom-client-slider__viewport');
      const list = this.querySelector('.custom-client-slider__list');
      const speed = Number(this.dataset.autoplay);
      if (this.cleanup || !viewport || !list || list.children.length < 2 || !(speed > 0)) return;

      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const direction = getComputedStyle(viewport).direction === 'rtl' ? -1 : 1;
      let clone;
      let cycle = 0;
      let frame = 0;
      let previousTime;
      let position = 0;
      let lastScrollLeft;
      let visible = false;

      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = undefined;
      };

      const update = () => {
        if (!cycle || !visible) {
          stop();
        } else if (!frame) {
          frame = requestAnimationFrame(advance);
        }
      };

      function advance(time) {
        if (previousTime !== undefined) {
          const scrollLeft = viewport.scrollLeft;
          if (scrollLeft !== lastScrollLeft) position = direction * scrollLeft;
          position = (Math.max(0, position) + speed * Math.min(time - previousTime, 50) / 1000) % cycle;
          viewport.scrollLeft = direction * position;
          lastScrollLeft = viewport.scrollLeft;
        }
        previousTime = time;
        frame = requestAnimationFrame(advance);
      }

      const configure = () => {
        stop();
        if (motion.matches || list.getBoundingClientRect().width <= viewport.clientWidth) {
          clone?.remove();
          clone = undefined;
          cycle = 0;
          return;
        }

        if (!clone) {
          clone = list.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('inert', '');
          clone.querySelectorAll('[data-shopify-editor-block]').forEach(card =>
            card.removeAttribute('data-shopify-editor-block')
          );
          list.after(clone);
        }

        cycle = Math.abs(clone.getBoundingClientRect().left - list.getBoundingClientRect().left);
        update();
      };

      motion.addEventListener('change', configure);

      const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      visibility.observe(viewport);
      const resize = new ResizeObserver(configure);
      resize.observe(viewport);
      resize.observe(list);

      this.cleanup = () => {
        motion.removeEventListener('change', configure);
        visibility.disconnect();
        resize.disconnect();
        stop();
        clone?.remove();
        this.cleanup = undefined;
      };
      configure();
    }

    disconnectedCallback() {
      this.cleanup?.();
    }
  });
})();
