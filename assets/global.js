function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

window.aurevAnnounce = function (message) {
  const region = document.getElementById('A11yLiveRegion');
  if (!region || !message) return;
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
};

class QuantityInput extends HTMLElement {
  constructor() {
    super();
    this.input = this.querySelector('input');
    this.changeEvent = new Event('change', { bubbles: true });
    this.querySelectorAll('button').forEach((button) =>
      button.addEventListener('click', this.onButtonClick.bind(this))
    );
  }

  onButtonClick(event) {
    event.preventDefault();
    const previousValue = this.input.value;
    if (event.currentTarget.name === 'plus') {
      this.input.stepUp();
    } else {
      this.input.stepDown();
    }
    if (previousValue !== this.input.value) {
      this.input.dispatchEvent(this.changeEvent);
    }
  }
}
if (!customElements.get('quantity-input')) {
  customElements.define('quantity-input', QuantityInput);
}

class LocalizationForm extends HTMLElement {
  constructor() {
    super();
    this.querySelectorAll('select').forEach((select) =>
      select.addEventListener('change', () => {
        const form = this.querySelector('form');
        if (form) form.submit();
      })
    );
  }
}
if (!customElements.get('localization-form')) {
  customElements.define('localization-form', LocalizationForm);
}

class CartDrawer extends HTMLElement {
  constructor() {
    super();
    this.lastFocusedElement = null;
    this.addEventListener('keyup', (evt) => evt.code === 'Escape' && this.close());
    this.addEventListener('click', (evt) => {
      if (evt.target === this || evt.target.closest('[data-close-drawer]')) {
        this.close();
      }
    });
    this.addEventListener('click', (evt) => this.handleCartAction(evt));
    this.addEventListener('click', (evt) => this.handleDiscountApply(evt));
    this.addEventListener('change', (evt) => this.handleCartField(evt));
  }

  async handleDiscountApply(evt) {
    const applyBtn = evt.target.closest('[data-cart-discount-apply]');
    if (!applyBtn) return;
    evt.preventDefault();
    const input = this.querySelector('[data-cart-discount-input]');
    const status = this.querySelector('[data-cart-discount-status]');
    const code = input ? input.value.trim() : '';
    if (!code) return;
    applyBtn.disabled = true;
    await fetch(`${window.theme.routes.root_url}discount/${encodeURIComponent(code)}`);
    await this.refresh();
    if (status) {
      status.textContent = `Coupon "${code}" will be applied at checkout.`;
      status.hidden = false;
    }
    applyBtn.disabled = false;
  }

  async handleCartField(evt) {
    const noteEl = evt.target.closest('[data-cart-note]');
    const giftEl = evt.target.closest('[data-cart-gift]');
    if (!noteEl && !giftEl) return;
    const payload = noteEl ? { note: noteEl.value } : { attributes: { 'Gift Message': giftEl.value } };
    await fetch(window.theme.routes.cart_update_url + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });
  }

  open(showAdded = false) {
    this.lastFocusedElement = document.activeElement;
    const banner = this.querySelector('#CartAddedBanner');
    if (banner) banner.hidden = !showAdded;
    this.removeAttribute('hidden');
    requestAnimationFrame(() => this.classList.add('is-open'));
    const closeBtn = this.querySelector('[data-close-drawer]');
    if (closeBtn) closeBtn.focus();
  }

  close() {
    this.classList.remove('is-open');
    setTimeout(() => {
      if (!this.classList.contains('is-open')) this.setAttribute('hidden', '');
    }, 300);
    if (this.lastFocusedElement && typeof this.lastFocusedElement.focus === 'function') {
      this.lastFocusedElement.focus();
    }
  }

  async handleCartAction(evt) {
    const btn = evt.target.closest('[data-cart-change]');
    if (!btn) return;
    evt.preventDefault();
    const line = btn.dataset.line;
    const quantity = Number(btn.dataset.quantity);
    await fetch(window.theme.routes.cart_change_url + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ line, quantity })
    });
    await this.refresh();
    window.aurevAnnounce('Bag updated');
  }

  async refresh() {
    const res = await fetch(`${window.theme.routes.cart_url}?section_id=cart-drawer`);
    if (!res.ok) return;
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const newBody = doc.querySelector('#CartDrawerBody');
    const currentBody = this.querySelector('#CartDrawerBody');
    if (newBody && currentBody) {
      currentBody.innerHTML = newBody.innerHTML;
      const count = newBody.dataset.cartCount;
      document.querySelectorAll('.site-header__cart-count, [data-drawer-count]').forEach((el) => {
        el.textContent = count && Number(count) > 0 ? count : '0';
      });
    }
  }
}
if (!customElements.get('cart-drawer')) {
  customElements.define('cart-drawer', CartDrawer);
}

class VariantSelects extends HTMLElement {
  constructor() {
    super();
    this.addEventListener('change', this.onVariantChange.bind(this));
  }

  getVariantData() {
    this.variantData = this.variantData || JSON.parse(this.querySelector('script[type="application/json"]').textContent);
    return this.variantData;
  }

  onVariantChange() {
    const options = Array.from(this.querySelectorAll('select, input[type="radio"]:checked')).map((el) => el.value);
    const variant = this.getVariantData().find((v) => v.options.every((opt, i) => opt === options[i]));
    if (!variant) return;

    const form = document.getElementById('MainProductForm');
    if (form) {
      const idInput = form.querySelector('input[name="id"]');
      if (idInput) idInput.value = variant.id;
      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = !variant.available;
        if (submitBtn.dataset.labelAdd && submitBtn.dataset.labelSold) {
          submitBtn.textContent = variant.available ? submitBtn.dataset.labelAdd : submitBtn.dataset.labelSold;
        }
      }
    }

    const stickyBtn = document.querySelector('[data-sticky-atc-btn]');
    if (stickyBtn) {
      stickyBtn.disabled = !variant.available;
      stickyBtn.textContent = variant.available
        ? (stickyBtn.dataset.labelAdd || 'Add to Bag')
        : (stickyBtn.dataset.labelSold || 'Sold Out');
    }

    const skuEl = document.querySelector('[data-product-sku]');
    if (skuEl) skuEl.textContent = variant.sku ? `SKU: ${variant.sku}` : '';

    this.querySelectorAll('input[type="radio"]').forEach((radio) => {
      const chip = radio.nextElementSibling;
      if (chip) chip.classList.toggle('button--secondary', !radio.checked);
    });

    window.history.replaceState({}, '', `${this.dataset.url}?variant=${variant.id}`);

    if (variant.featured_media) {
      const sliderWrap = this.closest('.pdp-grid')?.querySelector('[data-pdp-slider]');
      if (sliderWrap) {
        const slides = Array.from(sliderWrap.querySelectorAll('.pdp-slide'));
        const thumbs = sliderWrap.querySelectorAll('[data-pdp-thumb]');
        const targetIdx = slides.findIndex((s) => Number(s.dataset.mediaId) === variant.featured_media.id);
        if (targetIdx !== -1) {
          slides.forEach((s, i) => { s.hidden = i !== targetIdx; });
          thumbs.forEach((t, i) => {
            t.style.borderColor = i === targetIdx ? 'var(--color-foreground)' : 'var(--color-border)';
          });
        }
      }
    }
  }
}
if (!customElements.get('variant-selects')) {
  customElements.define('variant-selects', VariantSelects);
}

function initAurevUI(root = document) {
  root.querySelectorAll('[data-open-cart-drawer]').forEach((trigger) => {
    if (trigger.dataset.bound) return;
    trigger.dataset.bound = 'true';
    trigger.addEventListener('click', (e) => {
      const drawer = document.querySelector('cart-drawer');
      if (drawer) {
        e.preventDefault();
        drawer.open();
      }
    });
  });

  root.querySelectorAll('[data-open-target]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.openTarget);
      if (!target) return;
      target.dataset.returnFocusId = btn.id || '';
      target.removeAttribute('hidden');
      requestAnimationFrame(() => target.classList.add('is-open'));
      const focusEl = target.querySelector('input, button, a');
      if (focusEl) focusEl.focus();
    });
  });

  root.querySelectorAll('[data-close-target]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeTarget);
      if (!target) return;
      target.classList.remove('is-open');
      setTimeout(() => target.setAttribute('hidden', ''), 280);
    });
  });

  const animElements = root.querySelectorAll('[data-animate]');
  if ('IntersectionObserver' in window && animElements.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    animElements.forEach((el) => observer.observe(el));
  } else {
    animElements.forEach((el) => el.classList.add('is-visible'));
  }

  // Announcement rotator
  root.querySelectorAll('.announcement-rotator').forEach((rotator) => {
    if (rotator.dataset.bound) return;
    rotator.dataset.bound = 'true';
    const slides = rotator.querySelectorAll('.announcement-rotator__slide');
    if (slides.length < 2) return;
    let idx = 0;
    const ms = Number(rotator.dataset.interval) || 5000;
    setInterval(() => {
      slides[idx].hidden = true;
      idx = (idx + 1) % slides.length;
      slides[idx].hidden = false;
    }, ms);
  });

  // Genuine ISO countdown timer
  root.querySelectorAll('[data-countdown-end]').forEach((el) => {
    if (el.dataset.bound) return;
    el.dataset.bound = 'true';
    const target = Date.parse(el.dataset.countdownEnd);
    if (Number.isNaN(target)) return;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        el.textContent = 'Ended';
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      el.textContent = `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    };
    tick();
    setInterval(tick, 1000);
  });

  // Slideshow controls (dots, arrows, autoplay, swipe)
  root.querySelectorAll('[data-slideshow]').forEach((show) => {
    if (show.dataset.bound) return;
    show.dataset.bound = 'true';
    const slides = show.querySelectorAll('.slideshow__slide');
    const dots = show.querySelectorAll('[data-slide-dot]');
    if (slides.length < 2) return;
    let current = 0;
    const go = (next) => {
      slides[current].hidden = true;
      dots[current]?.classList.remove('is-active');
      current = (next + slides.length) % slides.length;
      slides[current].hidden = false;
      dots[current]?.classList.add('is-active');
    };
    show.querySelector('[data-slide-prev]')?.addEventListener('click', () => go(current - 1));
    show.querySelector('[data-slide-next]')?.addEventListener('click', () => go(current + 1));
    dots.forEach((dot) => {
      dot.addEventListener('click', () => go(Number(dot.dataset.slideDot)));
    });
    if (show.dataset.autoplay === 'true') {
      let timer = setInterval(() => go(current + 1), Number(show.dataset.speed) || 5000);
      show.addEventListener('mouseenter', () => clearInterval(timer));
      show.addEventListener('mouseleave', () => {
        timer = setInterval(() => go(current + 1), Number(show.dataset.speed) || 5000);
      });
    }
  });

  // Lazy-load product recommendations only when near viewport
  root.querySelectorAll('[data-product-recommendations]').forEach((rec) => {
    if (rec.dataset.bound) return;
    rec.dataset.bound = 'true';
    const loadRecs = async () => {
      if (rec.dataset.loaded) return;
      rec.dataset.loaded = 'true';
      const res = await fetch(rec.dataset.url);
      if (!res.ok) return;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const content = doc.querySelector('[data-product-recommendations]');
      if (content) {
        rec.innerHTML = content.innerHTML;
        initAurevUI(rec);
      }
    };
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          obs.disconnect();
          loadRecs();
        }
      }, { rootMargin: '250px' });
      obs.observe(rec);
    } else {
      loadRecs();
    }
  });

  // Smooth lazy-image reveal
  root.querySelectorAll('img[loading="lazy"]').forEach((img) => {
    if (img.dataset.lazyBound) return;
    img.dataset.lazyBound = 'true';
    if (img.complete) {
      img.classList.add('is-loaded');
    } else {
      img.classList.add('is-loading');
      const done = () => {
        img.classList.remove('is-loading');
        img.classList.add('is-loaded');
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  });

  // PLP Load More & Infinite Scroll lazy loading
  root.querySelectorAll('[data-load-more]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    const loadNext = async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      const nextUrl = btn.dataset.loadMore;
      const res = await fetch(nextUrl);
      if (!res.ok) return;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const grid = document.querySelector('#ProductGridContainer .grid');
      const newCards = doc.querySelectorAll('#ProductGridContainer .grid > *');
      if (grid && newCards.length) {
        newCards.forEach((c) => grid.appendChild(c));
        initAurevUI(grid);
      }
      const nextBtn = doc.querySelector('[data-load-more]');
      if (nextBtn) {
        btn.dataset.loadMore = nextBtn.dataset.loadMore;
        btn.disabled = false;
      } else {
        btn.remove();
      }
    };
    btn.addEventListener('click', loadNext);
    if (btn.hasAttribute('data-infinite-scroll') && 'IntersectionObserver' in window) {
      const infObs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) loadNext();
      }, { rootMargin: '200px' });
      infObs.observe(btn);
    }
  });

  // Reusable Carousel controls
  root.querySelectorAll('[data-carousel]').forEach((wrap) => {
    if (wrap.dataset.bound) return;
    wrap.dataset.bound = 'true';
    const track = wrap.querySelector('.carousel-track');
    if (!track) return;
    const step = () => Math.max(track.clientWidth * 0.75, 260);
    wrap.querySelector('[data-carousel-prev]')?.addEventListener('click', () => {
      track.scrollBy({ left: -step(), behavior: 'smooth' });
    });
    wrap.querySelector('[data-carousel-next]')?.addEventListener('click', () => {
      track.scrollBy({ left: step(), behavior: 'smooth' });
    });
  });

  // PLP live grid column switcher (desktop & mobile)
  root.querySelectorAll('[data-grid-switch]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      const grid = document.querySelector('#ProductGridContainer .grid');
      if (!grid) return;
      root.querySelectorAll('[data-grid-switch]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      grid.classList.add('is-grid-switching');
      grid.classList.remove('grid--2-col-desktop', 'grid--3-col-desktop', 'grid--4-col-desktop', 'grid--5-col-desktop');
      grid.classList.add(`grid--${btn.dataset.gridSwitch}-col-desktop`);
      requestAnimationFrame(() => {
        setTimeout(() => grid.classList.remove('is-grid-switching'), 220);
      });
    });
  });

  root.querySelectorAll('[data-grid-switch-mobile]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      const grid = document.querySelector('#ProductGridContainer .grid');
      if (!grid) return;
      root.querySelectorAll('[data-grid-switch-mobile]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      grid.classList.add('is-grid-switching');
      grid.classList.remove('grid--1-col', 'grid--2-col');
      grid.classList.add(`grid--${btn.dataset.gridSwitchMobile}-col`);
      requestAnimationFrame(() => {
        setTimeout(() => grid.classList.remove('is-grid-switching'), 220);
      });
    });
  });

  // Sticky Add-to-Cart visibility (only show after scrolling PAST the main Buy Button)
  const stickyAtc = document.getElementById('StickyAtcBar');
  const mainBuyBtn = document.querySelector('#MainProductForm [type="submit"]');
  if (stickyAtc && mainBuyBtn && 'IntersectionObserver' in window) {
    const atcObs = new IntersectionObserver((entries) => {
      const entry = entries[0];
      stickyAtc.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
    });
    atcObs.observe(mainBuyBtn);
  }

  // Product tabs
  root.querySelectorAll('[data-product-tabs]').forEach((wrap) => {
    if (wrap.dataset.bound) return;
    wrap.dataset.bound = 'true';
    const tabs = wrap.querySelectorAll('[role="tab"]');
    const panels = wrap.querySelectorAll('[role="tabpanel"]');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => {
          t.setAttribute('aria-selected', 'false');
          t.classList.add('button--secondary');
        });
        panels.forEach((p) => (p.hidden = true));
        tab.setAttribute('aria-selected', 'true');
        tab.classList.remove('button--secondary');
        const panel = wrap.querySelector(`#${tab.dataset.tabTarget}`);
        if (panel) panel.hidden = false;
      });
    });
  });

  // Quick View modal
  root.querySelectorAll('[data-quick-view]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', async () => {
      const modal = document.getElementById('QuickViewModal');
      const body = document.getElementById('QuickViewBody');
      if (!modal || !body) return;
      const wlDrawer = btn.closest('#WishlistDrawer');
      if (wlDrawer) {
        wlDrawer.classList.remove('is-open');
        setTimeout(() => wlDrawer.setAttribute('hidden', ''), 280);
      }
      const cartDrawer = btn.closest('cart-drawer');
      if (cartDrawer) {
        if (typeof cartDrawer.close === 'function') cartDrawer.close();
        else {
          cartDrawer.classList.remove('is-open');
          setTimeout(() => cartDrawer.setAttribute('hidden', ''), 280);
        }
      }
      body.innerHTML = '<div class="skeleton" style="height:18rem;"></div>';
      modal.removeAttribute('hidden');
      requestAnimationFrame(() => modal.classList.add('is-open'));
      const qUrl = new URL(btn.dataset.quickView, window.location.origin);
      qUrl.searchParams.set('section_id', 'quick-view');
      const res = await fetch(qUrl.toString());
      if (res.ok) {
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const content = doc.getElementById('QuickViewContent') || doc.querySelector('#MainContent');
        body.innerHTML = content ? content.outerHTML : '<p>Unable to load product preview.</p>';
        initQuickViewContent(body);
      }
    });
  });

  function initQuickViewContent(scope) {
    const track = scope.querySelector('[data-qv-track]');
    const slides = scope.querySelectorAll('[data-qv-slide]');
    const thumbsWrap = scope.querySelector('[data-qv-thumbs]');
    const thumbs = scope.querySelectorAll('[data-qv-thumb]');
    let activeIdx = 0;

    const goToSlide = (idx) => {
      if (!track || !slides.length) return;
      activeIdx = (idx + slides.length) % slides.length;
      track.scrollTo({ left: slides[activeIdx].offsetLeft, behavior: 'smooth' });
      thumbs.forEach((t, i) => t.classList.toggle('is-active', i === activeIdx));
      thumbs[activeIdx]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };

    scope.querySelector('[data-qv-prev]')?.addEventListener('click', () => goToSlide(activeIdx - 1));
    scope.querySelector('[data-qv-next]')?.addEventListener('click', () => goToSlide(activeIdx + 1));
    thumbs.forEach((t) => t.addEventListener('click', () => goToSlide(Number(t.dataset.qvThumb))));
    scope.querySelector('[data-qv-thumbs-prev]')?.addEventListener('click', () => {
      thumbsWrap?.scrollBy({ left: -180, behavior: 'smooth' });
    });
    scope.querySelector('[data-qv-thumbs-next]')?.addEventListener('click', () => {
      thumbsWrap?.scrollBy({ left: 180, behavior: 'smooth' });
    });
    thumbsWrap?.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        thumbsWrap.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    const variantsEl = scope.querySelector('[data-qv-variants]');
    if (!variantsEl) return;
    const variants = JSON.parse(variantsEl.textContent || '[]');
    const optionBtns = scope.querySelectorAll('[data-qv-option]');
    const idInput = scope.querySelector('[data-qv-variant-id]');
    const priceEl = scope.querySelector('[data-qv-price]');
    const submitBtn = scope.querySelector('[data-qv-submit]');

    const getSelectedOptions = () => {
      const selected = [];
      scope.querySelectorAll('.qv-option-group').forEach((group, idx) => {
        const active = group.querySelector('[data-qv-option].is-selected');
        selected[idx] = active ? active.dataset.optionValue : '';
      });
      return selected;
    };

    const syncAvailability = () => {
      const selected = getSelectedOptions();
      optionBtns.forEach((btn) => {
        const idx = Number(btn.dataset.optionIndex);
        const testOpts = [...selected];
        testOpts[idx] = btn.dataset.optionValue;
        const match = variants.find((v) => v.options.every((o, i) => o === testOpts[i]));
        btn.classList.toggle('is-unavailable', !match || !match.available);
      });
    };
    syncAvailability();

    optionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.dataset.optionIndex;
        const val = btn.dataset.optionValue;
        scope.querySelectorAll(`[data-qv-option][data-option-index="${idx}"]`).forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-selected', active);
          b.classList.toggle('button--secondary', !active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        const labelEl = scope.querySelector(`[data-qv-option-label="${idx}"]`);
        if (labelEl) labelEl.textContent = val;

        const selected = getSelectedOptions();
        let match = variants.find((v) => v.options.every((o, i) => o === selected[i]));
        if (!match) {
          match = variants.find((v) => v.options[Number(idx)] === val);
        }
        syncAvailability();
        if (!match) return;

        if (idInput) idInput.value = match.id;
        if (priceEl) {
          priceEl.innerHTML = match.compare_at_price
            ? `<s class="price__compare">${match.compare_at_price}</s> <span class="price__sale">${match.price}</span>`
            : `<span>${match.price}</span>`;
        }
        if (submitBtn) {
          submitBtn.disabled = !match.available;
          submitBtn.textContent = match.available ? submitBtn.dataset.labelAdd : submitBtn.dataset.labelSold;
        }
        if (match.media_id) {
          const targetIdx = Array.from(slides).findIndex((s) => Number(s.dataset.qvSlide) === match.media_id);
          if (targetIdx >= 0) goToSlide(targetIdx);
        }
      });
    });
  }

  // Card image carousel (< > + dots)
  root.querySelectorAll('[data-card-carousel]').forEach((wrap) => {
    if (wrap.dataset.carouselBound) return;
    wrap.dataset.carouselBound = 'true';
    const imgs = wrap.querySelectorAll('.product-card__slide-img');
    const dots = wrap.querySelectorAll('.product-card__dot');
    if (imgs.length < 2) return;
    let idx = 0;
    const show = (next) => {
      wrap.classList.add('is-carousel-active');
      imgs[idx].style.display = 'none';
      dots[idx]?.classList.remove('is-active');
      idx = (next + imgs.length) % imgs.length;
      imgs[idx].style.display = 'block';
      dots[idx]?.classList.add('is-active');
    };
    wrap.querySelector('[data-card-prev]')?.addEventListener('click', (e) => { e.preventDefault(); show(idx - 1); });
    wrap.querySelector('[data-card-next]')?.addEventListener('click', (e) => { e.preventDefault(); show(idx + 1); });
  });

  // Card variant swatch image swap & variant link selection
  root.querySelectorAll('[data-card-swatch]').forEach((swatch) => {
    if (swatch.dataset.bound) return;
    swatch.dataset.bound = 'true';
    const activateSwatch = () => {
      const card = swatch.closest('.product-card');
      if (!card) return;
      card.querySelectorAll('[data-card-swatch]').forEach((s) => {
        s.classList.toggle('is-active', s === swatch);
      });
      const variantUrl = swatch.dataset.variantUrl;
      if (variantUrl) {
        card.querySelectorAll('[data-card-link]').forEach((link) => {
          link.href = variantUrl;
        });
        card.querySelectorAll('[data-quick-view]').forEach((qv) => {
          qv.dataset.quickView = variantUrl;
        });
      }
      const imgUrl = swatch.dataset.cardSwatch;
      if (!imgUrl) return;
      const primaryImg = card.querySelector('.product-card__img-primary');
      if (primaryImg) {
        primaryImg.srcset = '';
        primaryImg.src = imgUrl;
        return;
      }
      const mediaWrap = card.querySelector('[data-card-carousel]');
      const slideImgs = mediaWrap ? Array.from(mediaWrap.querySelectorAll('.product-card__slide-img')) : [];
      if (slideImgs.length) {
        const visibleImg = slideImgs.find((im) => im.style.display === 'block') || slideImgs[0];
        if (visibleImg) {
          visibleImg.srcset = '';
          visibleImg.src = imgUrl;
        }
      }
    };
    swatch.addEventListener('mouseenter', activateSwatch);
    swatch.addEventListener('focus', activateSwatch);
    swatch.addEventListener('click', activateSwatch);
  });

  // PDP Slider with Left / Bottom Thumbnails + Bottom-Center Arrows
  root.querySelectorAll('[data-pdp-slider]').forEach((wrap) => {
    if (wrap.dataset.sliderBound) return;
    wrap.dataset.sliderBound = 'true';
    const slides = wrap.querySelectorAll('.pdp-slide');
    const thumbs = wrap.querySelectorAll('[data-pdp-thumb]');
    if (slides.length < 2) return;
    let idx = Array.from(slides).findIndex((s) => !s.hidden);
    if (idx < 0) idx = 0;
    const go = (next) => {
      slides[idx].hidden = true;
      if (thumbs[idx]) thumbs[idx].style.borderColor = 'var(--color-border)';
      idx = (next + slides.length) % slides.length;
      slides[idx].hidden = false;
      if (thumbs[idx]) thumbs[idx].style.borderColor = 'var(--color-foreground)';
    };
    wrap.querySelector('[data-pdp-prev]')?.addEventListener('click', () => go(idx - 1));
    wrap.querySelector('[data-pdp-next]')?.addEventListener('click', () => go(idx + 1));
    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => go(Number(thumb.dataset.pdpThumb)));
    });
  });

  // PDP Media Zoom Lightbox (with all product images, prev/next & thumbs)
  const zoomTriggers = Array.from(root.querySelectorAll('[data-media-zoom]'));
  if (zoomTriggers.length) {
    const modal = document.getElementById('MediaZoomModal');
    const body = document.getElementById('MediaZoomBody');
    const counter = document.getElementById('MediaZoomCounter');
    const thumbsWrap = document.getElementById('MediaZoomThumbs');
    const prevBtn = document.getElementById('MediaZoomPrev');
    const nextBtn = document.getElementById('MediaZoomNext');
    let zoomIdx = 0;

    const showZoom = (index) => {
      zoomIdx = (index + zoomTriggers.length) % zoomTriggers.length;
      const trg = zoomTriggers[zoomIdx];
      if (body) body.innerHTML = `<img src="${trg.dataset.mediaZoom}" alt="${trg.dataset.mediaAlt || ''}" style="max-height:58vh; max-width:100%; width:auto; margin:0 auto; display:block;">`;
      if (counter) counter.textContent = zoomTriggers.length > 1 ? `(${zoomIdx + 1} / ${zoomTriggers.length})` : '';
      if (thumbsWrap) {
        thumbsWrap.querySelectorAll('button').forEach((b, i) => {
          b.style.borderColor = i === zoomIdx ? 'var(--color-foreground)' : 'var(--color-border)';
        });
      }
    };

    if (thumbsWrap && !thumbsWrap.dataset.built) {
      thumbsWrap.dataset.built = 'true';
      thumbsWrap.innerHTML = zoomTriggers.map((t, i) =>
        `<button type="button" data-zoom-thumb="${i}" style="padding:0; width:3.5rem; height:4.25rem; flex-shrink:0; cursor:pointer; background:none; border:2px solid var(--color-border); overflow:hidden;"><img src="${t.dataset.mediaZoom}" alt="" style="width:100%; height:100%; object-fit:cover;"></button>`
      ).join('');
      thumbsWrap.addEventListener('click', (e) => {
        const b = e.target.closest('[data-zoom-thumb]');
        if (b) showZoom(Number(b.dataset.zoomThumb));
      });
    }

    if (prevBtn && !prevBtn.dataset.bound) {
      prevBtn.dataset.bound = 'true';
      prevBtn.addEventListener('click', () => showZoom(zoomIdx - 1));
    }
    if (nextBtn && !nextBtn.dataset.bound) {
      nextBtn.dataset.bound = 'true';
      nextBtn.addEventListener('click', () => showZoom(zoomIdx + 1));
    }

    zoomTriggers.forEach((btn, i) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', () => {
        if (!modal) return;
        showZoom(i);
        modal.removeAttribute('hidden');
        requestAnimationFrame(() => modal.classList.add('is-open'));
      });
    });
  }

  // Customer-scoped Wishlist (zero metafields/metaobjects)
  const wishlistKey = `aurev_wishlist_${window.theme?.customerId || 'guest'}`;
  const getWishlist = () => {
    try { return JSON.parse(localStorage.getItem(wishlistKey) || '[]'); } catch { return []; }
  };
  const setWishlist = (list) => {
    localStorage.setItem(wishlistKey, JSON.stringify(list));
  };
  const formatWishlistMoney = (cents) => {
    const val = (Number(cents || 0) / 100);
    try {
      return new Intl.NumberFormat(window.theme?.locale || 'en', {
        style: 'currency',
        currency: window.theme?.currency || 'USD'
      }).format(val);
    } catch {
      return val.toFixed(2);
    }
  };
  const syncWishlistUI = () => {
    const blocked = window.theme?.wishlistRequireLogin && !window.theme?.isLoggedIn;
    const list = blocked ? [] : getWishlist();
    document.querySelectorAll('[data-wishlist-count]').forEach((el) => { el.textContent = String(list.length); });
    document.querySelectorAll('[data-wishlist-badge]').forEach((el) => {
      el.textContent = String(list.length);
      el.hidden = list.length === 0;
    });
    document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
      const saved = list.includes(btn.dataset.productHandle);
      btn.classList.toggle('is-wishlisted', saved);
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      const lbl = btn.querySelector('[data-wishlist-label]');
      if (lbl) lbl.textContent = saved ? 'Saved in Wishlist' : 'Add to Wishlist';
    });
  };
  const renderWishlistDrawer = async () => {
    const body = document.getElementById('WishlistDrawerBody');
    if (!body) return;
    if (window.theme?.wishlistRequireLogin && !window.theme?.isLoggedIn) {
      body.innerHTML = `<p class="text-muted">Please sign in to save and view your wishlist.</p><a href="${window.theme?.loginUrl || '/account/login'}" class="button button--full">Sign in</a>`;
      return;
    }
    const list = getWishlist();
    if (!list.length) {
      body.innerHTML = `<p class="text-muted">Your wishlist is empty.</p><a href="${window.theme?.routes?.root_url || '/'}collections/all" class="button button--full">Explore products</a>`;
      return;
    }
    body.innerHTML = list.map(() => '<div class="skeleton" style="height:5.5rem;"></div>').join('');
    const items = await Promise.all(
      list.map(async (handle) => {
        try {
          const res = await fetch(`${window.theme?.routes?.root_url || '/'}products/${encodeURIComponent(handle)}.js`);
          return res.ok ? await res.json() : null;
        } catch {
          return null;
        }
      })
    );
    const valid = items.filter(Boolean);
    if (!valid.length) {
      body.innerHTML = '<p class="text-muted">Your wishlist is empty.</p>';
      return;
    }
    body.innerHTML = valid.map((p) => {
      const img = p.featured_image ? `<img src="${p.featured_image}" alt="${p.title.replace(/"/g, '&quot;')}" loading="lazy">` : '';
      const v = p.variants?.[0];
      const action = p.variants?.length === 1 && v?.available
        ? `<product-form><form action="${window.theme?.routes?.cart_add_url || '/cart/add'}" method="post"><input type="hidden" name="id" value="${v.id}"><button type="submit" class="button button--sm">Add to Bag</button></form></product-form>`
        : `<button type="button" class="button button--sm button--secondary" data-quick-view="/products/${p.handle}">Quick View</button>`;
      return `
        <div class="wishlist-row">
          <a href="${p.url}" class="wishlist-row__thumb">${img}</a>
          <div style="flex:1; min-width:0; display:grid; gap:0.3rem;">
            <div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:start;">
              <a href="${p.url}" style="text-decoration:none; font-weight:500; font-size:0.9rem;">${p.title}</a>
              <button type="button" class="icon-btn" data-wishlist-toggle data-product-handle="${p.handle}" aria-label="Remove from wishlist" style="min-width:28px; min-height:28px;">&times;</button>
            </div>
            <div class="text-muted" style="font-size:0.8125rem;">${formatWishlistMoney(p.price)}</div>
            <div style="margin-top:0.2rem;">${action}</div>
          </div>
        </div>`;
    }).join('');
    initAurevUI(body);
    syncWishlistUI();
  };

  const renderAccountWishlist = async () => {
    const grid = document.getElementById('AccountWishlistGrid');
    if (!grid) return;
    const list = getWishlist();
    if (!list.length) {
      grid.innerHTML = `<p class="text-muted">You haven't saved any items to your wishlist yet.</p>`;
      return;
    }
    const items = await Promise.all(
      list.map(async (handle) => {
        try {
          const res = await fetch(`${window.theme?.routes?.root_url || '/'}products/${encodeURIComponent(handle)}.js`);
          return res.ok ? await res.json() : null;
        } catch {
          return null;
        }
      })
    );
    const valid = items.filter(Boolean);
    if (!valid.length) {
      grid.innerHTML = `<p class="text-muted">You haven't saved any items to your wishlist yet.</p>`;
      return;
    }
    grid.innerHTML = valid.map((p) => {
      const img = p.featured_image ? `<img src="${p.featured_image}" alt="${p.title.replace(/"/g, '&quot;')}" loading="lazy" style="width:100%; height:100%; object-fit:cover; object-position:top center;">` : '';
      return `
        <article class="product-card">
          <a href="${p.url}" class="product-card__media" style="display:block;">${img}</a>
          <h3 class="product-card__title"><a href="${p.url}" class="link-underline">${p.title}</a></h3>
          <div class="text-muted" style="font-size:0.875rem;">${formatWishlistMoney(p.price)}</div>
        </article>`;
    }).join('');
  };

  syncWishlistUI();
  renderAccountWishlist();
  root.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
    if (btn.dataset.wishlistBound) return;
    btn.dataset.wishlistBound = 'true';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (window.theme?.wishlistRequireLogin && !window.theme?.isLoggedIn) {
        const loginModal = document.getElementById('WishlistLoginModal');
        if (loginModal) {
          loginModal.removeAttribute('hidden');
          requestAnimationFrame(() => loginModal.classList.add('is-open'));
        } else {
          window.location.href = window.theme?.loginUrl || '/account/login';
        }
        return;
      }
      const handle = btn.dataset.productHandle;
      if (!handle) return;
      let list = getWishlist();
      if (list.includes(handle)) {
        list = list.filter((h) => h !== handle);
      } else {
        list = [handle, ...list].slice(0, 50);
      }
      setWishlist(list);
      syncWishlistUI();
      if (btn.closest('#WishlistDrawerBody')) renderWishlistDrawer();
    });
  });
  root.querySelectorAll('[data-open-target="WishlistDrawer"]').forEach((trigger) => {
    if (trigger.dataset.wishlistOpenBound) return;
    trigger.dataset.wishlistOpenBound = 'true';
    trigger.addEventListener('click', () => renderWishlistDrawer());
  });
}

window.initAurevUI = initAurevUI;

document.addEventListener('DOMContentLoaded', () => initAurevUI(document));
document.addEventListener('shopify:section:load', (evt) => initAurevUI(evt.target));
document.addEventListener('keydown', (evt) => {
  if (evt.code !== 'Escape') return;
  document.querySelectorAll('.drawer:not([hidden]), .search-overlay:not([hidden])').forEach((el) => {
    el.classList.remove('is-open');
    setTimeout(() => el.setAttribute('hidden', ''), 280);
  });
});
