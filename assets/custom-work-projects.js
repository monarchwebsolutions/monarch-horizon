if (!customElements.get('monarch-work-projects')) {
  customElements.define('monarch-work-projects', class extends HTMLElement {
    connectedCallback() {
      const filters = this.querySelector('.custom-work-projects__filters');
      const grid = this.querySelector('.custom-work-projects__grid');
      const status = this.querySelector('[role="status"]');
      const labels = new Map();
      const projects = new Map();

      for (const card of grid.children) {
        const tags = new Set();
        for (const pill of card.querySelectorAll('.custom-work-projects__tags li')) {
          const label = pill.textContent.trim().replace(/\s+/g, ' ');
          const key = label.toLowerCase();
          if (!key) continue;
          tags.add(key);
          if (!labels.has(key)) labels.set(key, label);
        }
        card.hidden = false;
        projects.set(card, tags);
      }

      filters.replaceChildren();
      filters.hidden = labels.size === 0;
      status.textContent = '';
      if (filters.hidden) return;

      this.listeners = new AbortController();
      const { signal } = this.listeners;

      function select(button) {
        for (const tab of filters.children) {
          tab.setAttribute('aria-pressed', String(tab === button));
        }
        const key = button.dataset.filter;
        let count = 0;
        for (const [card, tags] of projects) {
          card.hidden = key !== '' && !tags.has(key);
          if (!card.hidden) count++;
        }
        status.textContent = count + (count === 1 ? ' project shown' : ' projects shown');
        if (filters.scrollWidth > filters.clientWidth) {
          button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }

      for (const [key, label] of [['', 'All Projects'], ...labels]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.dataset.filter = key;
        button.setAttribute('aria-controls', grid.id);
        button.setAttribute('aria-pressed', String(key === ''));
        button.addEventListener('click', () => select(button), { signal });
        filters.append(button);
      }

      filters.addEventListener('keydown', (event) => {
        const next = {
          ArrowRight: event.target.nextElementSibling || filters.firstElementChild,
          ArrowLeft: event.target.previousElementSibling || filters.lastElementChild,
          Home: filters.firstElementChild,
          End: filters.lastElementChild,
        }[event.key];
        if (!next) return;
        event.preventDefault();
        next.focus();
        select(next);
      }, { signal });

      this.addEventListener('shopify:block:select', (event) => {
        if (event.target.closest('.custom-work-projects__card')?.hidden) select(filters.firstElementChild);
      }, { signal });
    }

    disconnectedCallback() {
      this.listeners?.abort();
    }
  });
}
