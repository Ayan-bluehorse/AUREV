# Aurev — Merchant & Developer Guide

## Overview
Aurev is a Shopify Online Store 2.0 theme built for fashion, apparel, luxury, streetwear, footwear, jewellery, and lifestyle brands.

## Global Customization (Theme Settings)
Open **Online Store → Themes → Customize → Theme settings**:
1. **Brand & Logo**: Upload desktop/mobile logo, transparent header logo, and favicon.
2. **Colour Schemes**: Configure unlimited schemes (`background`, `secondary_background`, `text`, `muted_text`, `button`, `border`, `accent`, `sale_price`, `badge`).
3. **Typography**: Independent Shopify `font_picker` for Headings and Body, plus scales and letter spacing.
4. **Layout & Spacing**: Narrow/Standard/Wide page width, gutters, grid gaps, and card/input corner radii.
5. **Buttons & Icons**: 6 button styles (`solid-square`, `outline-square`, `rounded`, `pill`, `minimal-link`, `underline-link`) and 3 SVG icon stroke weights (`thin`, `rounded`, `bold`).
6. **Product Cards, Cart & Search**: Card styles, aspect ratios, secondary hover image, quick-add, cart drawer position (`right`, `left`, `bottom`), free shipping threshold, and predictive search.
7. **Animations**: Toggle scroll-reveal and hover animations with automatic `prefers-reduced-motion` support.

## Alternate Templates
Assign alternate templates in the Shopify Admin:
- **Products**: `product.editorial`, `product.luxury`
- **Collections**: `collection.editorial`, `collection.sidebar`
- **Pages**: `page.about`, `page.contact`, `page.faq`, `page.lookbook`

## Commands
```bash
shopify theme dev --store your-store.myshopify.com
shopify theme check
shopify theme package
```
