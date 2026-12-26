if (!customElements.get('monarch-work-projects')) {
  customElements.define('monarch-work-projects', class extends HTMLElement {
    connectedCallback() {
      const filters = this.querySelector('.custom-work-projects__filters');
      const grid = this.querySelector('.custom-work-projects__grid');
      const empty = this.querySelector('.custom-work-projects__empty');
      const status = this.querySelector('[role="status"]');
      const labels = new Map();
      const projects = new Map();
      const normalize = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase();

      for (const card of grid.children) {
        const tags = new Set();
        for (const pill of card.querySelectorAll('.custom-work-projects__tags li')) {
          const key = normalize(pill.textContent);
          if (!key) continue;
          tags.add(key);
          if (!labels.has(key)) labels.set(key, pill.textContent.trim());
        }
        card.hidden = false;
        projects.set(card, tags);
      }

      grid.hidden = false;
      empty.hidden = true;
      filters.hidden = labels.size === 0;
      status.textContent = '';
      if (filters.hidden) return;

      this.listeners = new AbortController();
      const { signal } = this.listeners;
      const rows = [...filters.querySelectorAll('[data-filter-type]')];
      const selected = new Map();

      // Read from the actual project pills so unused settings never create empty tabs.
      const order = (type) => {
        const row = rows.find((el) => el.dataset.filterType === type);
        return new Set(row.dataset.order.split(/\r?\n/).map(normalize).filter((key) => labels.has(key)));
      };
      const business = order('business');
      const project = order('project');
      for (const key of [...labels.keys()].sort()) project.add(key);
      for (const key of business) project.delete(key);

      function renderResults() {
        const active = [...selected.values()].filter(Boolean);
        let count = 0;
        for (const [card, tags] of projects) {
          card.hidden = !active.every((key) => tags.has(key));
          if (!card.hidden) count++;
        }
        grid.hidden = count === 0;
        empty.hidden = count !== 0;
        status.textContent = count === 1 ? status.dataset.one : status.dataset.many.replace('[total]', count);
      }

      function reset() {
        selected.clear();
        for (const row of rows) {
          for (const button of row.querySelectorAll('[data-filter]')) {
            button.setAttribute('aria-pressed', String(button.dataset.filter === ''));
          }
          row.querySelector('.custom-work-projects__scroll').scrollLeft = 0;
        }
        renderResults();
      }

      for (const row of rows) {
        const keys = row.dataset.filterType === 'business' ? business : project;
        row.hidden = keys.size === 0;
        if (row.hidden) continue;

        const options = row.querySelector('.custom-work-projects__options');
        options.replaceChildren();
        for (const key of ['', ...keys]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = key ? labels.get(key) : options.dataset.all;
          button.dataset.filter = key;
          button.setAttribute('aria-controls', grid.id);
          button.setAttribute('aria-pressed', String(!key));
          options.append(button);
        }

        function select(button) {
          selected.set(row, button.dataset.filter);
          for (const tab of options.children) {
            tab.setAttribute('aria-pressed', String(tab === button));
          }
          renderResults();
          button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }

        options.addEventListener('click', (event) => {
          const button = event.target.closest('[data-filter]');
          if (button) select(button);
        }, { signal });

        options.addEventListener('keydown', (event) => {
          const next = {
            ArrowRight: event.target.nextElementSibling || options.firstElementChild,
            ArrowLeft: event.target.previousElementSibling || options.lastElementChild,
            Home: options.firstElementChild,
            End: options.lastElementChild,
          }[event.key];
          if (!next) return;
          event.preventDefault();
          next.focus({ preventScroll: true });
          select(next);
        }, { signal });

        this.setupScrolling(row, options, signal);
      }

      empty.querySelector('button').addEventListener('click', () => {
        reset();
        filters.querySelector('[data-filter-type]:not([hidden]) [data-filter]').focus();
      }, { signal });

      this.addEventListener('shopify:block:select', (event) => {
        if (event.target.closest('.custom-work-projects__card')?.hidden) reset();
      }, { signal });
    }

    setupScrolling(row, options, signal) {
      const rail = row.querySelector('.custom-work-projects__rail');
      const viewport = options.parentElement;
      const arrows = row.querySelector('.custom-work-projects__arrows');
      const [previous, next] = arrows.children;

      function updateEdges() {
        previous.disabled = viewport.scrollLeft <= 1;
        next.disabled = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;
        viewport.classList.toggle('can-scroll-left', !previous.disabled);
        viewport.classList.toggle('can-scroll-right', !next.disabled);
      }

      const observer = new ResizeObserver(() => {
        arrows.hidden = options.offsetWidth <= rail.clientWidth;
        updateEdges();
      });
      observer.observe(rail);
      observer.observe(options);
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
      viewport.addEventListener('scroll', updateEdges, { signal, passive: true });

      for (const arrow of [previous, next]) {
        arrow.addEventListener('click', () => {
          const direction = arrow === next ? 1 : -1;
          viewport.scrollBy({
            left: direction * (viewport.clientWidth - 32),
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          });
        }, { signal });
      }
    }

    disconnectedCallback() {
      this.listeners?.abort();
    }
  });
}
