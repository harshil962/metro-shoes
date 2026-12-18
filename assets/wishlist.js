/**
 * Metro Wishlist System
 * Centralized client-side wishlist management using localStorage ('metro_wishlist')
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'metro_wishlist';

  /**
   * Safe read from localStorage
   * @returns {string[]}
   */
  function readStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return [];
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
      return [];
    } catch (e) {
      console.warn('[MetroWishlist] Error reading localStorage:', e);
      return [];
    }
  }

  /**
   * Safe write to localStorage and dispatch update event
   * @param {string[]} list
   */
  function writeStorage(list) {
    try {
      const unique = Array.from(new Set(list.map((item) => String(item).trim()).filter(Boolean)));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
      window.dispatchEvent(
        new CustomEvent('wishlist:updated', {
          detail: { wishlist: unique },
        })
      );
    } catch (e) {
      console.warn('[MetroWishlist] Error writing localStorage:', e);
    }
  }

  /**
   * Check if handle or ID is present in wishlist
   * @param {string} [handle]
   * @param {string|number} [id]
   * @returns {boolean}
   */
  function hasItem(handle, id) {
    const list = readStorage();
    const cleanHandle = handle ? String(handle).trim() : '';
    const cleanId = id != null ? String(id).trim() : '';

    // Product handles are unique and take priority. Only fall back to IDs
    // for buttons that do not provide a handle.
    return cleanHandle !== '' ? list.includes(cleanHandle) : cleanId !== '' && list.includes(cleanId);
  }

  /**
   * Add item (prefers handle, falls back to id)
   * @param {string} [handle]
   * @param {string|number} [id]
   * @returns {string[]}
   */
  function addItem(handle, id) {
    const list = readStorage();
    const primaryKey = (handle ? String(handle).trim() : '') || (id != null ? String(id).trim() : '');
    if (!primaryKey) return list;

    if (!hasItem(handle, id)) {
      list.push(primaryKey);
      writeStorage(list);
      syncUI();
    }
    return list;
  }

  /**
   * Remove item matching handle or id
   * @param {string} [handle]
   * @param {string|number} [id]
   * @returns {string[]}
   */
  function removeItem(handle, id) {
    let list = readStorage();
    const cleanHandle = handle ? String(handle).trim() : '';
    const cleanId = id != null ? String(id).trim() : '';

    // When a handle is available, remove only that product's handle.
    // Avoid removing unrelated products that may share a fallback ID.
    list = list.filter((item) => {
      if (cleanHandle) return item !== cleanHandle;
      if (cleanId) return item !== cleanId;
      return true;
    });

    writeStorage(list);
    syncUI();
    return list;
  }

  /**
   * Toggle item
   * @param {string} [handle]
   * @param {string|number} [id]
   * @returns {boolean} is now added
   */
  function toggleItem(handle, id) {
    if (hasItem(handle, id)) {
      removeItem(handle, id);
      return false;
    } else {
      addItem(handle, id);
      return true;
    }
  }

  /**
   * Update header count badges
   */
  function updateHeaderCount() {
    const list = readStorage();
    const count = list.length;
    const badges = document.querySelectorAll('[data-header-wishlist-count]');

    badges.forEach((badge) => {
      badge.textContent = String(count);
      if (count > 0) {
        badge.removeAttribute('hidden');
      } else {
        badge.setAttribute('hidden', '');
      }
    });

    // Also update any page-level counts on the wishlist page
    const pageCounts = document.querySelectorAll('[data-wishlist-page-count]');
    pageCounts.forEach((el) => {
      el.textContent = count > 0 ? `(${count})` : '';
    });
  }

  /**
   * Sync active states across all buttons on the page
   * @param {HTMLElement|Document} [root]
   */
  function updateButtons(root) {
    const scope = root || document;
    const list = readStorage();

    // Standard card buttons, product detail buttons, and favorite-section buttons
    const buttons = scope.querySelectorAll(
      '[data-wishlist-button], [data-wishlist-toggle], .card__wishlist-button, .favorite-card__wishlist, .product-form__wishlist'
    );

    buttons.forEach((btn) => {
      // Find handle & id from button or enclosing card/container
      const card = btn.closest('[data-product-handle], [data-product-id], .card, .favorite-card, .product');
      const handle =
        btn.dataset.productHandle ||
        (card && card.dataset.productHandle) ||
        '';
      const id =
        btn.dataset.productId ||
        (card && card.dataset.productId) ||
        '';

      // Prefer the unique product handle; use the ID only as a fallback.
      const isSaved = handle !== '' ? list.includes(handle) : id !== '' && list.includes(id);

      btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');

      // Update text label if present
      const label = btn.querySelector('[data-wishlist-text]');
      if (label) {
        label.textContent = isSaved ? 'Remove from Wishlist' : 'Add to Wishlist';
      }

      // Update aria-label
      const productTitle =
        btn.getAttribute('data-product-title') ||
        (card && (card.querySelector('.card__heading a, .favorite-card__title, .product__title')?.textContent || '').trim()) ||
        '';

      if (productTitle) {
        btn.setAttribute(
          'aria-label',
          isSaved
            ? `Remove ${productTitle} from wishlist`
            : `Add ${productTitle} to wishlist`
        );
      }
    });
  }

  /**
   * Full UI Sync
   * @param {HTMLElement|Document} [root]
   */
  function syncUI(root) {
    updateHeaderCount();
    updateButtons(root);
  }

  /**
   * Handle wishlist button click
   * @param {Event} e
   */
  function handleWishlistClick(e) {
    const btn = e.target.closest('[data-wishlist-button], [data-wishlist-toggle], .card__wishlist-button, .favorite-card__wishlist, .product-form__wishlist');
    if (!btn) return;

    // Prevent navigation if button is inside an anchor tag
    e.preventDefault();
    e.stopPropagation();

    const card = btn.closest('[data-product-handle], [data-product-id], .card, .favorite-card, .product');
    const handle =
      btn.dataset.productHandle ||
      (card && card.dataset.productHandle) ||
      '';
    const id =
      btn.dataset.productId ||
      (card && card.dataset.productId) ||
      '';

    if (!handle && !id) {
      console.warn('[MetroWishlist] No product handle or ID found on button:', btn);
      return;
    }

    // Micro-interaction animation
    btn.style.transform = 'scale(0.85)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 180);

    toggleItem(handle, id);
  }

  /**
   * Handle remove click (e.g. from /pages/wishlist)
   * @param {Event} e
   */
  function handleRemoveClick(e) {
    const btn = e.target.closest('[data-wishlist-remove]');
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();

    const handle = btn.dataset.productHandle || '';
    const id = btn.dataset.productId || '';
    const card = btn.closest('.wishlist-card, [data-wishlist-card]');

    if (card) {
      card.classList.add('is-removing');
      setTimeout(() => {
        removeItem(handle, id);
      }, 250);
    } else {
      removeItem(handle, id);
    }
  }

  // Bind global event listeners once
  if (!window.__metroWishlistInitialized) {
    window.__metroWishlistInitialized = true;

    document.addEventListener('click', handleWishlistClick, false);
    document.addEventListener('click', handleRemoveClick, false);

    // Sync across browser tabs
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        syncUI();
      }
    });

    // Theme Editor & DOM Lifecycle hooks
    document.addEventListener('DOMContentLoaded', () => {
      syncUI();
    });

    document.addEventListener('shopify:section:load', (e) => {
      syncUI(e.target);
    });

    // Sync immediately if DOM is already ready
    if (document.readyState === 'interactive' || document.readyState === 'complete') {
      syncUI();
    }
  }

  // Public API
  window.MetroWishlist = {
    KEY: STORAGE_KEY,
    getWishlist: readStorage,
    has: hasItem,
    add: addItem,
    remove: removeItem,
    toggle: toggleItem,
    updateHeaderCount: updateHeaderCount,
    updateButtons: updateButtons,
    sync: syncUI,
  };
})();
