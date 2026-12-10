class PredictiveSearch extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector('input[type="search"]');
    this.resultsContainer = this.querySelector('[data-predictive-search-results]');
    this.emptyTemplate = this.querySelector('[data-search-empty-state]');
    this.clearBtn = this.querySelector('[data-search-clear]');
    this.abortController = null;
    if (!this.input || !this.resultsContainer) return;

    this.input.addEventListener(
      'input',
      debounce(() => this.onChange(), 200)
    );
    this.input.addEventListener('focus', () => {
      this.syncClearBtn();
      if (!this.input.value.trim()) this.renderEmptyState();
    });

    if (this.clearBtn) {
      this.clearBtn.addEventListener('click', () => {
        this.input.value = '';
        this.syncClearBtn();
        this.renderEmptyState();
        this.input.focus();
      });
    }

    this.resultsContainer.addEventListener('click', (e) => {
      const termBtn = e.target.closest('[data-search-term]');
      if (!termBtn) return;
      const term = termBtn.dataset.searchTerm;
      if (!term) return;
      this.input.value = term;
      this.syncClearBtn();
      this.getSearchResults(term);
    });
  }

  syncClearBtn() {
    if (!this.clearBtn) return;
    this.clearBtn.hidden = !this.input.value.trim().length;
  }

  renderEmptyState() {
    if (this.emptyTemplate) {
      this.resultsContainer.innerHTML = '';
      this.resultsContainer.appendChild(this.emptyTemplate.content.cloneNode(true));
      this.resultsContainer.hidden = false;
      return;
    }
    const terms = (this.dataset.popularTerms || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!terms.length) return;
    this.resultsContainer.innerHTML = `
      <div class="search-results-stack">
        <div>
          <h3 class="search-section-heading">Popular Suggestions</h3>
          <div class="search-list">
            ${terms.map((t) => `<button type="button" class="search-suggestion-row" data-search-term="${t}"><span>${t}</span></button>`).join('')}
          </div>
        </div>
      </div>`;
    this.resultsContainer.hidden = false;
  }

  onChange() {
    this.syncClearBtn();
    const searchTerm = this.input.value.trim();
    if (!searchTerm.length) {
      this.renderEmptyState();
      return;
    }
    this.getSearchResults(searchTerm);
  }

  async getSearchResults(searchTerm) {
    if (this.abortController) this.abortController.abort();
    this.abortController = new AbortController();

    this.resultsContainer.innerHTML = '<div class="search-results-stack">' +
      Array.from({ length: 3 }, () =>
        '<div class="search-product-row"><div class="skeleton search-product-row__thumb"></div><div style="flex:1; display:grid; gap:0.5rem;"><div class="skeleton skeleton-card__line"></div><div class="skeleton skeleton-card__line skeleton-card__line--short"></div></div></div>'
      ).join('') + '</div>';
    this.resultsContainer.hidden = false;

    const url = `${window.theme.routes.predictive_search_url}?q=${encodeURIComponent(
      searchTerm
    )}&resources[type]=query,product,collection,article,page&resources[limit]=6&section_id=predictive-search`;
    try {
      const response = await fetch(url, { signal: this.abortController.signal });
      if (!response.ok) return;
      const text = await response.text();
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const markup = doc.querySelector('#shopify-section-predictive-search');
      this.resultsContainer.innerHTML = markup ? markup.innerHTML : text;
      this.resultsContainer.hidden = false;
    } catch (error) {
      if (error.name !== 'AbortError') this.resultsContainer.hidden = true;
    }
  }
}
if (!customElements.get('predictive-search')) {
  customElements.define('predictive-search', PredictiveSearch);
}
