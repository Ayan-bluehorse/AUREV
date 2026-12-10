class FacetFiltersForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    if (!this.form) return;
    this.form.addEventListener('input', debounce(() => this.onSubmit(), 280));
    this.form.addEventListener('change', () => this.onSubmit());
    this.addEventListener('click', (evt) => {
      const removeLink = evt.target.closest('[data-filter-remove], [data-filter-clear]');
      if (!removeLink) return;
      evt.preventDefault();
      const targetUrl = new URL(removeLink.href, window.location.origin);
      this.renderUrl(targetUrl.pathname + targetUrl.search);
    });

    // Close other filter dropdowns when one opens, and close on outside click or Escape
    this.addEventListener(
      'toggle',
      (evt) => {
        const disclosure = evt.target;
        if (!disclosure.matches || !disclosure.matches('details.facets__disclosure') || !disclosure.open) return;
        this.querySelectorAll('details.facets__disclosure[open]').forEach((other) => {
          if (other !== disclosure) other.open = false;
        });
      },
      true
    );

    if (!window._aurevFacetOutsideBound) {
      window._aurevFacetOutsideBound = true;
      document.addEventListener('click', (evt) => {
        if (evt.target.closest('details.facets__disclosure')) return;
        document.querySelectorAll('details.facets__disclosure[open]').forEach((d) => {
          d.open = false;
        });
      });
      document.addEventListener('keydown', (evt) => {
        if (evt.key !== 'Escape') return;
        document.querySelectorAll('details.facets__disclosure[open]').forEach((d) => {
          d.open = false;
        });
      });
    }
  }

  onSubmit() {
    const formData = new FormData(this.form);
    const params = new URLSearchParams();
    const pr = this.querySelector('price-range');
    const minBound = pr ? pr.dataset.min : '';
    const maxBound = pr ? pr.dataset.max : '';
    for (const [key, val] of formData.entries()) {
      if (key === 'filter.v.price.gte' && (val === '' || val === minBound)) continue;
      if (key === 'filter.v.price.lte' && (val === '' || val === maxBound)) continue;
      params.append(key, val);
    }
    const url = `${window.location.pathname}?${params.toString()}`;
    this.renderUrl(url);
  }

  async renderUrl(url) {
    const sectionEl = document.getElementById('ProductGridContainer');
    if (!sectionEl) return;
    const sectionId = sectionEl.dataset.id;
    const grid = sectionEl.querySelector('.grid');
    if (grid) {
      grid.innerHTML = Array.from({ length: 8 }, () =>
        '<div class="skeleton-card"><div class="skeleton skeleton-card__media"></div><div class="skeleton skeleton-card__line"></div><div class="skeleton skeleton-card__line skeleton-card__line--short"></div></div>'
      ).join('');
    }
    const fetchUrl = new URL(url, window.location.origin);
    fetchUrl.searchParams.set('section_id', sectionId);
    const response = await fetch(fetchUrl.toString());
    if (!response.ok) return;
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const newGrid = doc.getElementById('ProductGridContainer');
    if (newGrid) {
      sectionEl.innerHTML = newGrid.innerHTML;
      if (window.initAurevUI) window.initAurevUI(sectionEl);
    }

    const newChips = doc.getElementById('ActiveFiltersBar');
    const curChips = document.getElementById('ActiveFiltersBar');
    if (newChips && curChips) {
      curChips.innerHTML = newChips.innerHTML;
      curChips.style.display = newChips.style.display;
    }

    const newGroups = doc.getElementById('FilterGroups');
    const curGroups = document.getElementById('FilterGroups');
    if (newGroups && curGroups) {
      curGroups.innerHTML = newGroups.innerHTML;
      if (window.initAurevUI) window.initAurevUI(curGroups);
    }

    const newFooter = doc.getElementById('FilterDrawerFooter');
    const curFooter = document.getElementById('FilterDrawerFooter');
    if (newFooter && curFooter) {
      curFooter.innerHTML = newFooter.innerHTML;
      if (window.initAurevUI) window.initAurevUI(curFooter);
    }

    window.history.pushState({}, '', url);
  }
}
if (!customElements.get('facet-filters-form')) {
  customElements.define('facet-filters-form', FacetFiltersForm);
}

class PriceRange extends HTMLElement {
  constructor() {
    super();
    this.minRange = this.querySelector('[data-range-min]');
    this.maxRange = this.querySelector('[data-range-max]');
    this.minInput = this.querySelector('[data-price-min]');
    this.maxInput = this.querySelector('[data-price-max]');
    this.minTotal = Number(this.dataset.min) || 0;
    this.maxTotal = Number(this.dataset.max) || 100;

    this.minRange?.addEventListener('input', () => this.syncFromSlider('min'));
    this.maxRange?.addEventListener('input', () => this.syncFromSlider('max'));
    this.minInput?.addEventListener('input', () => this.syncFromInput());
    this.maxInput?.addEventListener('input', () => this.syncFromInput());
  }

  syncFromSlider(changed) {
    let minVal = Number(this.minRange.value);
    let maxVal = Number(this.maxRange.value);
    if (minVal > maxVal) {
      if (changed === 'min') {
        minVal = maxVal;
        this.minRange.value = minVal;
      } else {
        maxVal = minVal;
        this.maxRange.value = maxVal;
      }
    }
    this.minInput.value = minVal;
    this.maxInput.value = maxVal;
    this.updateFill(minVal, maxVal);
  }

  syncFromInput() {
    const minVal = Math.max(this.minTotal, Number(this.minInput.value) || this.minTotal);
    const maxVal = Math.min(this.maxTotal, Number(this.maxInput.value) || this.maxTotal);
    this.minRange.value = minVal;
    this.maxRange.value = maxVal;
    this.updateFill(minVal, maxVal);
  }

  updateFill(minVal, maxVal) {
    const span = Math.max(1, this.maxTotal - this.minTotal);
    this.style.setProperty('--range-min', `${((minVal - this.minTotal) / span) * 100}%`);
    this.style.setProperty('--range-max', `${((maxVal - this.minTotal) / span) * 100}%`);
  }
}
if (!customElements.get('price-range')) {
  customElements.define('price-range', PriceRange);
}
