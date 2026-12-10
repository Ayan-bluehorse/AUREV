class ProductForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    if (!this.form) return;
    this.submitButton = this.form.querySelector('[type="submit"]');
    this.form.addEventListener('submit', this.onSubmitHandler.bind(this));
  }

  async onSubmitHandler(evt) {
    evt.preventDefault();
    if (this.submitButton.getAttribute('aria-disabled') === 'true') return;

    const originalText = this.submitButton.textContent;
    this.submitButton.setAttribute('aria-disabled', 'true');
    this.submitButton.textContent = 'Adding...';
    const formData = new FormData(this.form);

    try {
      const response = await fetch(window.theme.routes.cart_add_url + '.js', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });
      const data = await response.json();
      if (!response.ok) {
        this.submitButton.textContent = originalText;
        const errorEl = this.querySelector('[data-product-form-error]');
        if (errorEl) {
          errorEl.textContent = data.description || window.theme.cartStrings.error;
          errorEl.hidden = false;
        }
        return;
      }

      // Show temporary "Added to your bag" confirmation directly inside the button
      this.submitButton.textContent = 'Added to your bag';
      setTimeout(() => {
        this.submitButton.textContent = originalText;
      }, 2500);

      const toast = document.getElementById('CartToast');
      const drawer = document.querySelector('cart-drawer');
      if (drawer) {
        await drawer.refresh();
        drawer.open(false);
      } else if (toast) {
        toast.hidden = false;
        setTimeout(() => (toast.hidden = true), 3000);
      } else {
        window.location = window.theme.routes.cart_url;
      }
    } finally {
      this.submitButton.removeAttribute('aria-disabled');
    }
  }
}
if (!customElements.get('product-form')) {
  customElements.define('product-form', ProductForm);
}
