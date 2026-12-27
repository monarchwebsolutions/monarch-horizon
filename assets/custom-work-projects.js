if (!customElements.get('monarch-work-projects')) {
  customElements.define('monarch-work-projects', class extends HTMLElement {
    connectedCallback() {
      const filters = this.querySelector('.custom-work-projects__filters');
      const grid = this.querySelector('.custom-work-projects__grid');
      const empty = this.querySelector('.custom-work-projects__empty');
      const status = this.querySelector('[role="status"]');
      const rows = [...filters.querySelectorAll('[data-filter-type]')];
      const labelsByType = new Map(rows.map((row) => [row.dataset.filterType, new Map()]));
      const projects = new Map();
      const normalize = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase();
      this.listeners = new AbortController();
      const { signal } = this.listeners;

      // Horizon dispatches this event on the dialog component after showModal().
      grid.addEventListener('dialog:open', (event) => {
        const body = event.target.querySelector('.custom-work-projects__dialog-body');
        if (!body) return;
        body.scrollTop = 0;
        body.tabIndex = body.scrollHeight > body.clientHeight ? 0 : -1;
      }, { capture: true, signal });

      for (const card of grid.children) {
        const tags = new Map();
        // The dialog repeats the card's pills for context.
        for (const list of card.querySelectorAll(':scope > .custom-work-projects__tag-groups [data-tag-type]')) {
          const type = list.dataset.tagType;
          const labels = labelsByType.get(type);
          const keys = new Set();
          for (const pill of list.children) {
            const key = normalize(pill.textContent);
            if (!key) continue;
            keys.add(key);
            if (!labels.has(key)) labels.set(key, pill.textContent.trim());
          }
          tags.set(type, keys);
        }
        card.hidden = false;
        projects.set(card, tags);
      }

      grid.hidden = false;
      empty.hidden = true;
      filters.hidden = ![...labelsByType.values()].some((labels) => labels.size);
      status.textContent = '';
      if (filters.hidden) return;

      const selected = new Map();

      function renderResults() {
        const active = [...selected];
        let count = 0;
        for (const [card, tags] of projects) {
          card.hidden = !active.every(([type, key]) => tags.get(type)?.has(key));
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
        const type = row.dataset.filterType;
        const labels = labelsByType.get(type);
        row.hidden = labels.size === 0;
        if (row.hidden) continue;

        // Each block assigns its tags to a row. Section settings only order that row.
        const order = (row.dataset.order || '').split(/\r?\n/).map(normalize);
        const keys = new Set(order.filter((key) => labels.has(key)));
        for (const key of [...labels.keys()].sort()) keys.add(key);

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
          if (button.dataset.filter) selected.set(type, button.dataset.filter);
          else selected.delete(type);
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
