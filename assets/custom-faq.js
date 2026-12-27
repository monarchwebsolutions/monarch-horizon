if (!customElements.get('monarch-faq')) {
  customElements.define('monarch-faq', class extends HTMLElement {
    constructor() {
      super();
      this.addEventListener('shopify:block:select', (event) => {
        const item = event.target.closest('details.custom-faq__item');
        if (item) item.open = true;
      });
    }
  });
}
