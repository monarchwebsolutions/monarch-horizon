if (!customElements.get('monarch-faq')) {
  customElements.define('monarch-faq', class extends HTMLElement {
    connectedCallback() {
      if (this.listeners) return;
      this.listeners = new AbortController();
      const { signal } = this.listeners;

      this.groups = Array.from(this.querySelectorAll('[data-faq-group]'));
      this.categories = Array.from(this.querySelectorAll('[data-faq-category]'));
      this.items = Array.from(this.querySelectorAll('[data-faq-item]'));
      const categoryList = this.querySelector('[data-faq-categories]');

      for (const button of this.categories) {
        button.hidden = !this.groups.some((group) => group.dataset.faqGroup === button.dataset.faqCategory);
      }
      categoryList.hidden = this.groups.length === 0;
      for (const label of this.querySelectorAll('[data-faq-static]')) label.hidden = true;
      for (const item of this.items) item.querySelector('[data-faq-toggle]').hidden = false;

      if (this.groups.length) this.showGroup(this.groups[0]);

      this.addEventListener('click', (event) => {
        const category = event.target.closest('[data-faq-category]');
        if (category) {
          const group = this.groups.find((entry) => entry.dataset.faqGroup === category.dataset.faqCategory);
          if (group) this.showGroup(group);
          return;
        }
        const toggle = event.target.closest('[data-faq-toggle]');
        if (toggle) {
          const item = toggle.closest('[data-faq-item]');
          this.openItem(toggle.getAttribute('aria-expanded') === 'true' ? null : item);
        }
      }, { signal });

      this.addEventListener('shopify:block:select', (event) => {
        const item = event.target.closest('[data-faq-item]');
        if (this.items.includes(item)) this.showGroup(item.closest('[data-faq-group]'), item);
      }, { signal });
    }

    disconnectedCallback() {
      this.listeners?.abort();
      this.listeners = null;
    }

    showGroup(group, item = group.querySelector('[data-faq-item]')) {
      for (const entry of this.groups) entry.hidden = entry !== group;
      for (const button of this.categories) {
        button.setAttribute('aria-pressed', String(button.dataset.faqCategory === group.dataset.faqGroup));
      }
      this.openItem(item);
    }

    openItem(active) {
      for (const item of this.items) {
        const expanded = item === active;
        item.querySelector('[data-faq-toggle]').setAttribute('aria-expanded', String(expanded));
        item.querySelector('[data-faq-answer]').hidden = !expanded;
      }
    }
  });
}
