import { prefersReducedMotion } from '@theme/utilities';
import { Component } from '@theme/component';
import { getScrollContainer, getScrollTop } from '@theme/scroll-container';

/**
 * Handles entrance effects and descender spacing for fixed-size jumbo text.
 */
class JumboText extends Component {
  connectedCallback() {
    super.connectedCallback();

    if (this.dataset.capText !== 'true') {
      this.#trimObserver.observe(this);
    }

    if (!this.dataset.textEffect || this.dataset.textEffect === 'none' || prefersReducedMotion()) return;

    this.classList.add('ready');
    this.#intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;

        // Long wrapped text can be taller than the viewport and never reach the usual threshold.
        const tall = entry.boundingClientRect.height > (entry.rootBounds?.height ?? window.innerHeight);
        const visible = entry.isIntersecting && (tall || entry.intersectionRatio >= 0.3);
        this.classList.toggle('jumbo-text-visible', visible);
        if (visible && this.dataset.animationRepeat === 'false') {
          this.#intersectionObserver?.disconnect();
        }
      },
      { threshold: [0, 0.3] }
    );
    this.#intersectionObserver.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#trimObserver.disconnect();
    this.#intersectionObserver?.disconnect();
  }

  // Reserve space for descenders when a wrapped line reaches the bottom of the page.
  #trimObserver = new ResizeObserver(() => {
    const sections = document.querySelectorAll('.shopify-section');
    const lastSection = sections[sections.length - 1];
    if (lastSection && !lastSection.contains(this)) return;

    const bottom = this.getBoundingClientRect().bottom + getScrollTop();
    if (getScrollContainer().scrollHeight - bottom <= 100) {
      this.dataset.capText = 'true';
      this.#trimObserver.disconnect();
    }
  });

  /** @type {IntersectionObserver | null} */
  #intersectionObserver = null;
}

if (!customElements.get('jumbo-text')) {
  customElements.define('jumbo-text', JumboText);
}
