# Dawn theme instructions

- Follow Online Store 2.0 theme conventions.
- Preserve existing section setting IDs and merchant configuration.
- Prefer small, reusable snippets over duplicated Liquid markup.
- Keep changes compatible with the theme editor.

---

## Project Documentation & Reports Index

Markdown documents and reports stored in this repository root:

- [`CONTACT-FORM-REQUIRED-FIELDS-REPORT.md`](CONTACT-FORM-REQUIRED-FIELDS-REPORT.md) — Report documenting `required` attributes, `aria-required="true"`, and `.required-asterisk` markers on `sections/contact-form.liquid`. *(Current repo state: `sections/contact-form.liquid` reflects Dawn defaults on name/phone/comment, while `templates/page.contact.json` disables `contact-form` in favor of a Shopify Forms app block whose floating-label/star styles are injected via `layout/theme.liquid`.)*
- [`CUSTOM-HEADER-STICKY-REPORT.md`](CUSTOM-HEADER-STICKY-REPORT.md) — Documents sticky behavior and dynamic vertical offset stacking (`--custom-header-sticky-top`) across `custom-announcement-bar`, `custom-header`, and `custom-navigation`. *(Active in the codebase via `assets/custom-announcement-bar.js`, `assets/custom-announcement-bar.css`, `assets/custom-header.css`, and `assets/custom-navigation.css`.)*
- [`WISHLIST-IMPLEMENTATION-REPORT.md`](WISHLIST-IMPLEMENTATION-REPORT.md) — Historical implementation report describing a wishlist page flow (`assets/wishlist.js`, `assets/wishlist.css`, `sections/main-page.liquid`, `templates/page.wishlist.json`). *(Current repo state: those standalone wishlist files/template are not present; wishlist toggle state currently lives on favorite product cards in `sections/custom-product-section-1.liquid` / `assets/custom-product-section-1.js` with the wishlist header link in `sections/custom-header.liquid`.)*

---

## External Platform Docs, APIs & Libraries Used

- **Shopify Liquid & Online Store 2.0** ([Shopify Liquid Docs](https://shopify.dev/docs/api/liquid)): JSON templates (`templates/*.json`), section groups (`sections/header-group.json`, `sections/footer-group.json`), `{% schema %}` configuration, responsive `image_url` / `image_tag`, `inline_asset_content`, and Theme Editor events (`shopify:section:load`, `shopify:section:unload`, `shopify:block:select`, `shopify:block:deselect`).
- **Shopify Dawn Architecture**: Shared CSS design tokens and layout helpers (`assets/base.css` including `.custom-container`), Web Components & pub/sub event bus (`assets/constants.js`, `assets/pubsub.js`, `assets/global.js`), Predictive Search (`assets/predictive-search.js`), Cart & notifications (`assets/cart.js`, `assets/cart-notification.js`, `assets/cart-drawer.js`), Theme Editor hooks (`assets/theme-editor.js`), and Shopify Product Disclosures (`sections/disclosures.liquid`, `snippets/product-disclosures.liquid`, `snippets/cart-disclosure-indicator.liquid`, `assets/disclosures.js`, `assets/cart-disclosure-modal.js`, `assets/cart-disclosure-tooltip.js`).
- **Google Fonts**:
  - `layout/theme.liquid`: Loads `Anybody`, `Baloo Bhaina 2`, `Google Sans Flex`, `Montserrat`, `Poppins`, `Roboto`, `Rubik`, `Sofia`, and `Work Sans`.
  - `assets/custom-hero-banner.css`: Imports `Anybody` (weights `700;800;900`) and `Roboto` (`400;500;700`). Custom storefront sections primarily use `Roboto` with Figma typography metrics.
- **Shopify Storefront Standard Events**: Loaded via ES module in `layout/theme.liquid` from `https://cdn.shopify.com/storefront/standard-events.js` (`window.StandardEvents`, `<collection-component>`, `<product-component>`, `PageViewEvent`), paired with `assets/standard-actions-override.js`.
- **Shopify Forms App Embed**: Inline app block (`shopify://apps/forms/blocks/inline/8744a304-fcb1-4347-b211-bb6b4759a76a`) active in `templates/index.json` and `templates/page.contact.json`. Custom styling for `form[data-testid="form"]` is injected into Shadow DOM roots by the inline script in `layout/theme.liquid` (`style[data-req-stars]`).
- **Shopify Model Viewer UI & Browser APIs**: `model-viewer-ui.css` (`https://cdn.shopify.com/shopifycloud/model-viewer-ui/assets/v1.0/model-viewer-ui.css`) in product/featured-product sections; native HTML `<dialog>`, `ResizeObserver`, and `window.matchMedia` in custom sections.

---

## Storefront Layout, Groups & Templates

- **Header group (`sections/header-group.json`)**: Stock `header` is disabled; active stacked sections are:
  1. `custom-announcement-bar`
  2. `custom-header`
  3. `custom-navigation`
- **Footer group (`sections/footer-group.json`)**: Stock `footer` is disabled; active section is `custom-footer`.
- **Homepage (`templates/index.json`)**: Stock `featured-collection` is disabled; active custom section flow:
  `custom-hero-banner` -> `category-slider` -> `custom-offer-section` -> `custom-product-section-1` -> `shoe-type-collections` -> `new-collection-trending` -> `trending-now` -> `watch-and-buy` -> `collection-lookbook` -> `sports-collection` -> `most-popular-brands` -> `about-metro` -> `instagram-gallery` -> `customer-reviews` -> `service-benefits` -> `popular-searches` -> `newsletter-banner` -> Shopify Forms app block.
- **Product template (`templates/product.json`)**: `main-product` -> `disclosures` -> `related-products`.
- **Contact template (`templates/page.contact.json`)**: `main-page` -> disabled `contact-form` -> Shopify Forms app block.

---

## Custom Sections, Snippets & Assets Reference

### Global Header & Footer
- `sections/custom-announcement-bar.liquid` + `assets/custom-announcement-bar.css` + `assets/custom-announcement-bar.js` (uses `.custom-container` from `assets/base.css`; countdown timer and `ResizeObserver` sticky offset `--custom-header-sticky-top`)
- `sections/custom-header.liquid` + `assets/custom-header.css` + `assets/custom-header.js` (`<dialog>` pincode delivery selector, predictive search, header cart badge synced via `PUB_SUB_EVENTS`, cart notification)
- `sections/custom-navigation.liquid` + `assets/custom-navigation.css` (desktop hover/focus mega-menu with price/color filters and promotional banners)
- `sections/custom-footer.liquid` + `assets/custom-footer.css` + `snippets/custom-footer-links.liquid`, `snippets/custom-footer-social.liquid`, `snippets/custom-footer-payments.liquid`

### Homepage Custom Sections
- `sections/custom-hero-banner.liquid` + `assets/custom-hero-banner.css` + `assets/custom-hero-banner.js`
- `sections/category-slider.liquid` + `assets/category-slider.css` + `assets/category-slider.js`
- `sections/custom-offer-section.liquid` + `assets/custom-offer-section.css` + `assets/custom-offer-section.js`
- `sections/custom-product-section-1.liquid` + `assets/custom-product-section-1.css` + `assets/custom-product-section-1.js`
- `sections/shoe-type-collections.liquid` (inline `<style>` + `<script>`)
- `sections/new-collection-trending.liquid` (inline `<style>`)
- `sections/trending-now.liquid` (inline `<style>`)
- `sections/watch-and-buy.liquid` + `assets/watch-and-buy.css` + `assets/watch-and-buy.js`
- `sections/collection-lookbook.liquid` + `assets/collection-lookbook.css` + `assets/collection-lookbook.js`
- `sections/sports-collection.liquid` + `assets/sports-collection.css`
- `sections/most-popular-brands.liquid` + `assets/most-popular-brands.css` + `assets/most-popular-brands.js`
- `sections/about-metro.liquid` + `assets/about-metro.css` (expects `--about-metro-height` from `section.settings.height`)
- `sections/instagram-gallery.liquid` + `assets/instagram-gallery.css`
- `sections/customer-reviews.liquid` + `assets/customer-reviews.css` + `assets/customer-reviews.js`
- `sections/service-benefits.liquid` + `assets/service-benefits.css`
- `sections/popular-searches.liquid` + `assets/popular-searches.css` + `assets/popular-searches.js` + `snippets/popular-searches-links.liquid`
- `sections/newsletter-banner.liquid` + `assets/newsletter-banner.css` + `snippets/newsletter-banner-form.liquid`
- `sections/home-page.liquid` (minimal custom placeholder/section)

### Product Detail & Measurement Sections/Snippets
- `sections/garment_measurement.liquid` + `assets/garment-measurement.css` + `assets/garment-measurement.js`
- `sections/product-specifications.liquid` + `assets/product-specifications.css`
- `sections/product-specifications-metaobject.liquid` + `assets/product-specifications.css` (`assets/product-specifications-metaobject.css` also present)
- `sections/disclosures.liquid` + `snippets/product-disclosures.liquid` + `snippets/cart-disclosure-indicator.liquid` + `assets/disclosures.js`
- `snippets/size-guide-drawer.liquid` + `snippets/size-guide-content.liquid` + `assets/size-guide.css`

---

## Metafields & Metaobjects Schema Dependencies

- **Product card enhancements (`custom-product-section-1`)**: `custom.subtitle`, `custom.delivery_estimate`, `custom.monthly_views`, `reviews.rating`, `reviews.rating_count`.
- **Garment measurements & size guide**:
  - `garment_measurement.liquid`: `custom.garment_measurements`, `custom.garment_measurements_inches`.
  - `snippets/size-guide-content.liquid`: `custom.size_guide_image`, `custom.garment_measurements_titles`, `custom.eu_france`, `custom.germany`, `custom.italy`, `custom.uk_ireland`, `custom.us`, `custom.garment_measurements_values_cm`, `custom.garment_measurements_values_inch`, `custom.how_to_take_measurements_titles`, `custom.how_to_take_measurements_descriptions`.
- **Product specifications (`product-specifications` & `product-specifications-metaobject`)**:
  - Metaobjects: `custom.movement`, `custom.case_band`, `custom.other_details`.
  - Fields (also read flat on `custom.*`): `caliber_number`, `movement_type`, `precision`, `power_reserve`, `jewels`, `functions`, `case_material`, `case_size`, `crystal`, `crystal_coating`, `lumibrite`, `clasp`, `distance_between_lugs`, `water_resistance`, `magnetic_resistance`, `weight`, `features`, `warranty`.
- **Shopify Disclosures**: `product.metafields.shopify.disclosure.value | applicable_disclosures`.

---

## Theme Coding Conventions & Verification

- **`inline_asset_content`**: Always pass exact filenames including `.svg` (for example `'icon-error.svg' | inline_asset_content`, `'icon-3d-model.svg' | inline_asset_content`).
- **`image_tag` filter precedence**: Never place `| default: ...` after `| image_tag: ...` expecting fallback `alt` text; compute fallback alt variables before piping into `image_tag`.
- **Section schemas**: Keep `{% schema %}` strictly valid JSON with no trailing commas.
- **Theme Editor lifecycle**: Initialize interactive JS on both `DOMContentLoaded` and `shopify:section:load` with element-level `dataset.*` guards to prevent duplicate listeners.
- **Checks**: Run `shopify theme check --output text` and `node --check` on `assets/*.js` after edits (note: stock Dawn `applicable_disclosures` filter produces 2 `UnknownFilter` notices in Shopify Theme Check on `cart-disclosure-indicator.liquid` and `product-disclosures.liquid`).
