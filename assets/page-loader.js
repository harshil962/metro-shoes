(() => {
  const loader = document.querySelector('[data-page-loader]');
  if (!loader) return;

  // Don't show it inside the theme editor
  if (window.Shopify && Shopify.designMode) {
    loader.remove();
    return;
  }

  const fill = loader.querySelector('[data-page-loader-fill]');
  const MIN_TIME = 600; // Show for at least 0.6s so it doesn't flash
  const MAX_TIME = 8000; // Safety timeout: never stay visible longer than 8s
  const start = performance.now();
  let hidden = false;

  // Animate initial progress safely
  if (fill) {
    setTimeout(() => {
      if (fill && !hidden) {
        fill.style.width = '85%';
      }
    }, 50);
  }

  function hideLoader() {
    if (hidden || !loader) return;
    hidden = true;

    if (fill) {
      fill.style.transition = 'width 0.25s ease';
      fill.style.width = '100%';
    }

    setTimeout(() => {
      if (loader) {
        loader.classList.add('is-hidden');
        loader.setAttribute('aria-hidden', 'true');
        document.dispatchEvent(new CustomEvent('page-loader:hidden'));
      }
    }, 250);
  }

  function onPageLoaded() {
    const elapsed = performance.now() - start;
    setTimeout(hideLoader, Math.max(0, MIN_TIME - elapsed));
  }

  if (document.readyState === 'complete') {
    onPageLoaded();
  } else {
    window.addEventListener('load', onPageLoaded, { once: true });
  }

  // Safety fallback
  setTimeout(hideLoader, MAX_TIME);

  // Restore page on bfcache / browser back/forward or tab switch
  window.addEventListener('pageshow', () => {
    hideLoader();
  });

  function showLoader() {
    if (!loader) return;
    hidden = false;
    loader.setAttribute('aria-hidden', 'false');

    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '0';
      void fill.offsetWidth; // Force reflow so transition restarts cleanly
      fill.style.transition = '';
      setTimeout(() => {
        if (fill && !hidden) {
          fill.style.width = '85%';
        }
      }, 50);
    }

    loader.classList.remove('is-hidden');
  }

  // Intercept navigation links with guards
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-no-loader')) return;

    // Skip buttons and interactive controls (modals, drawers, disclosures)
    if (
      link.getAttribute('role') === 'button' ||
      link.hasAttribute('aria-controls') ||
      link.hasAttribute('aria-haspopup') ||
      link.closest('.cart-drawer, .header__icon--cart, [data-location-open], [data-cart-drawer]')
    ) {
      return;
    }

    let url;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return;
    }

    // Only handle valid HTTP/HTTPS navigations to same origin
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    // Check on next tick so event handlers calling e.preventDefault() (like cart drawer, tabs, filters) are respected
    setTimeout(() => {
      if (e.defaultPrevented) return;
      showLoader();
    }, 15);
  });
})();
