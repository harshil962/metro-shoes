(function () {
  'use strict';

  if (window.__metroSizeGuideInitialized) return;
  window.__metroSizeGuideInitialized = true;

  let activeDrawer = null;
  const inertSnapshots = new Map();

  function toJsEndpoint(url, fallback) {
    const base = String(url || fallback).split('?')[0].replace(/\/$/, '');
    return base.endsWith('.js') ? base : `${base}.js`;
  }

  function setBackgroundInert(drawer, makeInert) {
    if (makeInert) {
      Array.from(document.body.children).forEach((child) => {
        if (!(child instanceof HTMLElement)) return;
        if (child === drawer || child.hasAttribute('data-size-guide-drawer')) return;
        if (!inertSnapshots.has(child)) {
          inertSnapshots.set(child, child.inert === true);
        }
        child.inert = true;
      });
    } else if (!document.querySelector('[data-size-guide-drawer].is-open')) {
      inertSnapshots.forEach((wasInert, child) => {
        if (child.isConnected) {
          child.inert = wasInert;
        }
      });
      inertSnapshots.clear();
    }
  }

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      if (el.hidden) return false;
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  }

  function findNavTarget(query) {
    if (!query) return null;
    const trimmed = query.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('#') || trimmed.startsWith('.')) {
      try {
        return document.querySelector(trimmed);
      } catch (e) {
        return null;
      }
    }

    const needle = trimmed.toLowerCase();
    const candidates = document.querySelectorAll(
      'main .product__accordion summary, main .accordion__title, main .product__description, main h2, main h3'
    );

    for (const el of candidates) {
      if (el.closest('[data-size-guide-drawer]')) continue;
      if (el.textContent && el.textContent.trim().toLowerCase().includes(needle)) {
        return el.closest('details, .product__accordion, .product__description') || el;
      }
    }

    if (needle.includes('description')) {
      return document.querySelector('main .product__description');
    }

    return null;
  }

  function cleanupDrawer(drawer) {
    if (!drawer) return;
    if (typeof drawer._sgCleanup === 'function') {
      drawer._sgCleanup();
    }
  }

  function initDrawer(drawer) {
    if (!drawer || drawer.dataset.sgDrawerReady === 'true') return;
    drawer.dataset.sgDrawerReady = 'true';

    const drawerId = drawer.id;
    const section = drawer.closest('.shopify-section');
    const sectionId = section ? section.id : '';
    if (sectionId) {
      drawer.dataset.sgSectionId = sectionId;
    }

    if (drawerId) {
      document.body.querySelectorAll(`[id="${drawerId}"]`).forEach((el) => {
        if (el !== drawer && el.parentNode === document.body) {
          cleanupDrawer(el);
          el.remove();
        }
      });
    }
    document.body.appendChild(drawer);

    const trigger = drawerId ? document.querySelector(`[data-size-guide-open="${drawerId}"]`) : null;
    const panel = drawer.querySelector('.size-guide-drawer__panel');
    const closeButtons = drawer.querySelectorAll('[data-size-guide-close]');

    function open() {
      if (activeDrawer && activeDrawer !== drawer && typeof activeDrawer._sgClose === 'function') {
        activeDrawer._sgClose({ restoreFocus: false });
      }

      activeDrawer = drawer;
      drawer.classList.add('is-open');
      document.body.classList.add('size-guide-open');
      setBackgroundInert(drawer, true);
      if (trigger) trigger.setAttribute('aria-expanded', 'true');

      const closeBtn = drawer.querySelector('.size-guide-drawer__close');
      const focusTarget = closeBtn || panel;
      if (typeof trapFocus === 'function' && panel) {
        trapFocus(panel, focusTarget);
      } else if (focusTarget) {
        focusTarget.focus();
      }
    }

    function close(options) {
      const shouldRestoreFocus = !options || options.restoreFocus !== false;
      if (!drawer.classList.contains('is-open')) return;

      drawer.classList.remove('is-open');
      if (activeDrawer === drawer) {
        activeDrawer = null;
      }

      if (!document.querySelector('[data-size-guide-drawer].is-open')) {
        document.body.classList.remove('size-guide-open');
      }
      setBackgroundInert(drawer, false);

      if (typeof removeTrapFocus === 'function') {
        removeTrapFocus(shouldRestoreFocus && trigger && trigger.isConnected ? trigger : null);
      } else if (shouldRestoreFocus && trigger && trigger.isConnected) {
        trigger.focus();
      }

      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    }

    function onTriggerClick() {
      open();
    }

    function onDrawerClick(event) {
      if (panel && !panel.contains(event.target)) {
        close();
      }
    }

    function onKeyDown(event) {
      if (!drawer.isConnected || activeDrawer !== drawer || !drawer.classList.contains('is-open')) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }

      if (event.key === 'Tab' && panel) {
        const focusables = getFocusableElements(panel);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    if (trigger && trigger.dataset.sgTriggerBound !== 'true') {
      trigger.dataset.sgTriggerBound = 'true';
      trigger.addEventListener('click', onTriggerClick);
    }

    closeButtons.forEach((btn) => {
      btn.addEventListener('click', () => close());
    });

    drawer.addEventListener('click', onDrawerClick);
    document.addEventListener('keydown', onKeyDown);

    drawer.querySelectorAll('[data-size-guide-nav]').forEach((navBtn) => {
      const target = findNavTarget(navBtn.dataset.sizeGuideNav);
      if (!target) {
        navBtn.hidden = true;
        return;
      }

      navBtn.addEventListener('click', () => {
        close({ restoreFocus: false });
        const details = target.matches('details') ? target : target.closest('details');
        if (details && !details.open) {
          details.open = true;
        }
        window.requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    });

    drawer._sgClose = close;
    drawer._sgCleanup = () => {
      if (drawer.classList.contains('is-open')) {
        close({ restoreFocus: false });
      }
      if (trigger) {
        trigger.removeEventListener('click', onTriggerClick);
        delete trigger.dataset.sgTriggerBound;
      }
      drawer.removeEventListener('click', onDrawerClick);
      document.removeEventListener('keydown', onKeyDown);
      drawer.querySelectorAll('[data-size-guide]').forEach((sgRoot) => {
        if (typeof sgRoot._sgContentCleanup === 'function') {
          sgRoot._sgContentCleanup();
        }
      });
    };
  }

  function initSizeGuideContent(root) {
    if (!root || root.dataset.sgContentReady === 'true') return;
    root.dataset.sgContentReady = 'true';

    const select = root.querySelector('[data-size-select]');
    const priceEl = root.querySelector('[data-price]');
    const badgeEl = root.querySelector('[data-size-badge]');
    const atcBtn = root.querySelector('[data-size-guide-atc]');
    const statusEl = root.querySelector('[data-size-guide-atc-status]');
    const variantsScript = root.querySelector('[data-size-guide-variants]');
    const sizeOptionIndex = Number(root.dataset.sizeOptionIndex ?? -1);

    let variants = [];
    if (variantsScript) {
      try {
        variants = JSON.parse(variantsScript.textContent || '[]');
      } catch (e) {
        variants = [];
      }
    }

    let currentOptions = null;
    const pdpVariantId =
      document.querySelector('product-form form[action*="/cart/add"] input[name="id"]')?.value ||
      (atcBtn ? atcBtn.dataset.variantId : '');
    if (pdpVariantId && variants.length) {
      const initial = variants.find((v) => String(v.id) === String(pdpVariantId));
      if (initial && Array.isArray(initial.options)) {
        currentOptions = initial.options.slice();
        if (select && sizeOptionIndex >= 0 && initial.options[sizeOptionIndex] != null) {
          const targetSize = String(initial.options[sizeOptionIndex]).trim().toLowerCase();
          const matchIdx = Array.from(select.options).findIndex(
            (opt) => String(opt.dataset.sizeLabel || opt.value).trim().toLowerCase() === targetSize
          );
          if (matchIdx >= 0) {
            select.selectedIndex = matchIdx;
          }
        }
      }
    }

    function findVariantForSize(sizeLabel, fallbackId) {
      const cleanSize = String(sizeLabel || '').trim().toLowerCase();
      if (!variants.length || sizeOptionIndex < 0 || !cleanSize) {
        return variants.find((v) => String(v.id) === String(fallbackId)) || null;
      }

      if (currentOptions) {
        const hasNonSizeOptions = currentOptions.some((_, idx) => idx !== sizeOptionIndex);
        const exactMatch = variants.find((v) => {
          if (String(v.options[sizeOptionIndex] || '').trim().toLowerCase() !== cleanSize) return false;
          return v.options.every((opt, idx) => idx === sizeOptionIndex || opt === currentOptions[idx]);
        });
        if (exactMatch) return exactMatch;
        if (hasNonSizeOptions) return null;
      }

      return (
        variants.find(
          (v) => v.available && String(v.options[sizeOptionIndex] || '').trim().toLowerCase() === cleanSize
        ) ||
        variants.find((v) => String(v.options[sizeOptionIndex] || '').trim().toLowerCase() === cleanSize) ||
        variants.find((v) => String(v.id) === String(fallbackId)) ||
        null
      );
    }

    function cmToInches(cmVal) {
      const num = Number(cmVal);
      if (!Number.isFinite(num)) return '';
      return String(Math.round((num / 2.54) * 10) / 10);
    }

    function updateCalloutTags(colIndex, matchedVariant) {
      const measurements = matchedVariant && matchedVariant.measurements ? matchedVariant.measurements : null;
      const measurementRows = root.querySelectorAll('tr[data-measurement-row]');

      root.querySelectorAll('[data-tag-row]').forEach((tag, idx) => {
        const key = tag.dataset.measurementKey;
        const variantCm = measurements && key ? measurements[key] : null;

        let cmVal = '';
        let inVal = '';
        if (variantCm != null && variantCm !== '') {
          cmVal = `${String(variantCm).trim()}cm`;
          inVal = `${cmToInches(variantCm)}in`;
        } else {
          const row = measurementRows[idx];
          const activeCell = row ? row.querySelector(`td[data-col="${colIndex}"]`) : null;
          if (activeCell) {
            cmVal = (activeCell.querySelector('.cm')?.textContent || '').replace(/\s+/g, '');
            inVal = (activeCell.querySelector('.in')?.textContent || '').replace(/\s+/g, '');
          } else {
            const cmArr = (tag.dataset.cmValues || '').split(',');
            const inArr = (tag.dataset.inValues || '').split(',');
            cmVal = cmArr[colIndex] ? `${cmArr[colIndex].trim()}cm` : '';
            inVal = inArr[colIndex] ? `${inArr[colIndex].trim()}in` : '';
          }
        }

        const cmSpan = tag.querySelector('.tag_value .cm');
        const inSpan = tag.querySelector('.tag_value .in');
        if (cmSpan) cmSpan.textContent = cmVal;
        if (inSpan) inSpan.textContent = inVal;
      });
    }

    function updateTableColumnMeasurements(colIndex, matchedVariant) {
      const measurements = matchedVariant && matchedVariant.measurements ? matchedVariant.measurements : null;
      if (!measurements) return;

      root.querySelectorAll('tr[data-measurement-row]').forEach((row) => {
        const key = row.dataset.measurementRow;
        const variantCm = key ? measurements[key] : null;
        if (variantCm == null || variantCm === '') return;

        const cell = row.querySelector(`td[data-col="${colIndex}"]`);
        if (!cell) return;

        const cmSpan = cell.querySelector('.cm');
        const inSpan = cell.querySelector('.in');
        if (cmSpan) cmSpan.textContent = `${String(variantCm).trim()} cm`;
        if (inSpan) inSpan.textContent = `${cmToInches(variantCm)} in`;
      });
    }

    function resolveConversionColumn(wrap, sizeLabel, fallbackCol) {
      const firstRowCols = wrap.querySelectorAll('tr:first-child td[data-col]').length;
      if (select && firstRowCols === select.options.length) {
        return fallbackCol;
      }
      const clean = String(sizeLabel || '').trim().toLowerCase();
      if (clean) {
        const match = Array.from(wrap.querySelectorAll('td[data-col]')).find(
          (td) => td.textContent.trim().toLowerCase() === clean
        );
        if (match) return Number(match.dataset.col);
      }
      return fallbackCol;
    }

    function syncPdpSizeSelection(sizeLabel) {
      if (sizeOptionIndex < 0 || !sizeLabel) return;

      const variantPicker =
        document.querySelector('product-info variant-selects') ||
        document.querySelector('variant-selects');
      if (!variantPicker) return;

      const optionGroups = Array.from(
        variantPicker.querySelectorAll('fieldset, .product-form__input--dropdown')
      );
      const sizeGroup = optionGroups[sizeOptionIndex];
      if (!sizeGroup) return;

      const targetSize = String(sizeLabel).trim().toLowerCase();
      const pdpSelect = sizeGroup.querySelector('select');
      if (pdpSelect) {
        const matchingOption = Array.from(pdpSelect.options).find(
          (option) => String(option.value).trim().toLowerCase() === targetSize
        );
        if (!matchingOption || pdpSelect.value === matchingOption.value) return;

        pdpSelect.value = matchingOption.value;
        pdpSelect.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }

      const matchingRadio = Array.from(sizeGroup.querySelectorAll('input[type="radio"]')).find(
        (input) => String(input.value).trim().toLowerCase() === targetSize
      );
      if (!matchingRadio || matchingRadio.checked) return;

      matchingRadio.checked = true;
      matchingRadio.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function updateFromSelection() {
      if (!select || select.selectedIndex < 0) return;

      const selectedIndex = select.selectedIndex;
      const selectedOption = select.options[selectedIndex];
      const sizeLabel = selectedOption.dataset.sizeLabel || selectedOption.value;

      root.querySelectorAll('.size_table_wrap').forEach((wrap) => {
        const targetCol = wrap.hasAttribute('data-conversion-table')
          ? resolveConversionColumn(wrap, sizeLabel, selectedIndex)
          : selectedIndex;

        wrap.querySelectorAll('td[data-col]').forEach((cell) => {
          cell.classList.toggle('is-active', Number(cell.dataset.col) === targetCol);
        });

        const activeCell = wrap.querySelector(`td[data-col="${targetCol}"]`);
        if (!activeCell) return;
        const wrapRect = wrap.getBoundingClientRect();
        const cellRect = activeCell.getBoundingClientRect();
        const stickyHeader = wrap.querySelector('th');
        const leftBound = wrapRect.left + (stickyHeader ? stickyHeader.getBoundingClientRect().width : 0);
        if (cellRect.right > wrapRect.right) {
          wrap.scrollLeft += cellRect.right - wrapRect.right + 12;
        } else if (cellRect.left < leftBound) {
          wrap.scrollLeft -= leftBound - cellRect.left + 12;
        }
      });

      if (badgeEl && sizeLabel) {
        badgeEl.textContent = sizeLabel;
      }

      const matched = findVariantForSize(sizeLabel, selectedOption.dataset.variantId);
      updateCalloutTags(selectedIndex, matched);
      updateTableColumnMeasurements(selectedIndex, matched);

      if (matched) {
        currentOptions = Array.isArray(matched.options) ? matched.options.slice() : currentOptions;
        if (priceEl && matched.price_formatted) {
          priceEl.textContent = matched.price_formatted;
        }
        if (atcBtn) {
          atcBtn.dataset.variantId = String(matched.id);
          atcBtn.disabled = !matched.available;
          atcBtn.textContent = matched.available ? 'Add to cart' : 'Sold out';
        }
      } else if (!currentOptions && selectedOption.dataset.variantId) {
        const fallbackPrice = selectedOption.dataset.price;
        const fallbackAvailable = selectedOption.dataset.available !== 'false';
        if (priceEl && fallbackPrice) {
          priceEl.textContent = fallbackPrice;
        }
        if (atcBtn) {
          atcBtn.dataset.variantId = selectedOption.dataset.variantId;
          atcBtn.disabled = !fallbackAvailable;
          atcBtn.textContent = fallbackAvailable ? 'Add to cart' : 'Sold out';
        }
      } else if (atcBtn) {
        atcBtn.dataset.variantId = '';
        atcBtn.disabled = true;
        atcBtn.textContent = 'Unavailable';
      }
    }

    if (select) {
      select.addEventListener('change', () => {
        updateFromSelection();
        const selectedOption = select.options[select.selectedIndex];
        syncPdpSizeSelection(selectedOption?.dataset.sizeLabel || selectedOption?.value);
      });
      updateFromSelection();
    }

    root.querySelectorAll('.size_table td[data-col]').forEach((cell) => {
      cell.setAttribute('tabindex', '0');
      cell.setAttribute('role', 'button');

      const activateColumn = () => {
        const colIndex = Number(cell.dataset.col);
        if (!Number.isInteger(colIndex) || colIndex < 0) return;
        if (select) {
          const convWrap = cell.closest('[data-conversion-table]');
          const firstRowCols = convWrap ? convWrap.querySelectorAll('tr:first-child td[data-col]').length : 0;
          if (convWrap && firstRowCols !== select.options.length) {
            const clickedText = cell.textContent.trim().toLowerCase();
            const optIdx = Array.from(select.options).findIndex(
              (opt) => String(opt.dataset.sizeLabel || opt.value).trim().toLowerCase() === clickedText
            );
            if (optIdx >= 0) {
              select.selectedIndex = optIdx;
              select.dispatchEvent(new Event('change', { bubbles: true }));
            }
            return;
          }
          if (colIndex < select.options.length) {
            select.selectedIndex = colIndex;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            return;
          }
        }
        updateFromSelection();
      };

      cell.addEventListener('click', activateColumn);
      cell.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activateColumn();
        }
      });
    });

    const unitRadios = root.querySelectorAll('.js-unit-cm, .js-unit-in');
    unitRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        const isInches = Boolean(root.querySelector('.js-unit-in')?.checked);
        root.classList.toggle('is-unit-inches', isInches);
      });
    });

    let unsubscribeVariantChange = null;
    if (typeof PUB_SUB_EVENTS !== 'undefined' && PUB_SUB_EVENTS.variantChange && typeof subscribe === 'function') {
      unsubscribeVariantChange = subscribe(PUB_SUB_EVENTS.variantChange, (event) => {
        if (!root.isConnected) return;
        const variant = event?.data?.variant;
        if (!variant || !Array.isArray(variant.options)) return;

        currentOptions = variant.options.slice();
        if (select && sizeOptionIndex >= 0 && variant.options[sizeOptionIndex] != null) {
          const targetSize = String(variant.options[sizeOptionIndex]).trim().toLowerCase();
          const matchIdx = Array.from(select.options).findIndex(
            (opt) => String(opt.dataset.sizeLabel || opt.value).trim().toLowerCase() === targetSize
          );
          if (matchIdx >= 0 && select.selectedIndex !== matchIdx) {
            select.selectedIndex = matchIdx;
          }
        }
        updateFromSelection();
      });
    }

    root._sgContentCleanup = () => {
      if (typeof unsubscribeVariantChange === 'function') {
        unsubscribeVariantChange();
        unsubscribeVariantChange = null;
      }
    };

    if (atcBtn) {
      atcBtn.addEventListener('click', async () => {
        const variantId = atcBtn.dataset.variantId;
        if (!variantId || atcBtn.disabled) return;

        const originalText = atcBtn.textContent;
        atcBtn.disabled = true;
        atcBtn.textContent = 'Adding...';
        if (statusEl) {
          statusEl.hidden = true;
          statusEl.textContent = '';
        }

        const cartAddEndpoint = toJsEndpoint(window.routes && window.routes.cart_add_url, '/cart/add');
        const cartDrawer = document.querySelector('cart-drawer');
        const cartNotification = document.querySelector('cart-notification');
        const cartTarget =
          (cartDrawer && typeof cartDrawer.renderContents === 'function' && cartDrawer) ||
          (cartNotification && typeof cartNotification.renderContents === 'function' && cartNotification) ||
          null;

        const sectionsToRender =
          cartTarget && typeof cartTarget.getSectionsToRender === 'function'
            ? cartTarget.getSectionsToRender().map((s) => s.section || s.id).filter(Boolean)
            : [];

        const requestBody = {
          items: [{ id: Number(variantId), quantity: 1 }],
        };
        if (sectionsToRender.length) {
          requestBody.sections = sectionsToRender;
          requestBody.sections_url = window.location.pathname;
        }

        try {
          const res = await fetch(cartAddEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(requestBody),
          });

          const data = await res.json();
          if (!res.ok || data.status) {
            throw new Error(data.description || data.message || 'Could not add item to cart');
          }

          if (typeof PUB_SUB_EVENTS !== 'undefined' && PUB_SUB_EVENTS.cartUpdate && typeof publish === 'function') {
            const cartEndpoint = toJsEndpoint(window.routes && window.routes.cart_url, '/cart');
            const cartRes = await fetch(cartEndpoint);
            const cartData = await cartRes.json();
            publish(PUB_SUB_EVENTS.cartUpdate, { source: 'size-guide', cartData });
          }

          const drawer = root.closest('[data-size-guide-drawer]');
          if (cartTarget && data.sections) {
            atcBtn.textContent = originalText;
            atcBtn.disabled = false;
            if (drawer && typeof drawer._sgClose === 'function') {
              drawer._sgClose({ restoreFocus: false });
            }
            const addedItem = Array.isArray(data.items) ? data.items[0] : data;
            cartTarget.renderContents({
              ...data,
              id: addedItem?.id || data.id,
              key: addedItem?.key || data.key,
            });
          } else {
            atcBtn.textContent = 'Added to cart';
            setTimeout(() => {
              atcBtn.textContent = originalText;
              atcBtn.disabled = false;
              if (drawer && typeof drawer._sgClose === 'function') {
                drawer._sgClose();
              }
            }, 600);
          }
        } catch (err) {
          atcBtn.textContent = originalText;
          atcBtn.disabled = false;
          if (statusEl) {
            statusEl.textContent = err.message || 'Unable to add to cart.';
            statusEl.hidden = false;
          }
        }
      });
    }
  }

  function unloadSection(section) {
    if (!section) return;
    const sectionId = section.id;

    section.querySelectorAll('[data-size-guide-open]').forEach((trigger) => {
      const drawerId = trigger.dataset.sizeGuideOpen;
      const drawer = drawerId ? document.getElementById(drawerId) : null;
      if (drawer) {
        cleanupDrawer(drawer);
        drawer.remove();
      }
    });

    if (sectionId) {
      document.body.querySelectorAll(`[data-size-guide-drawer][data-sg-section-id="${sectionId}"]`).forEach((drawer) => {
        cleanupDrawer(drawer);
        drawer.remove();
      });
    }
  }

  function initAll(scope) {
    const root = scope || document;
    root.querySelectorAll('[data-size-guide-drawer]').forEach(initDrawer);
    root.querySelectorAll('[data-size-guide]').forEach(initSizeGuideContent);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll(document));
  } else {
    initAll(document);
  }

  document.addEventListener('shopify:section:load', (event) => {
    initAll(event.target);
  });

  document.addEventListener('shopify:section:unload', (event) => {
    unloadSection(event.target);
  });
})();
