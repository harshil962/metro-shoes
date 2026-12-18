(function () {
  function updateDropdownMaxHeight(nav) {
    if (!nav) return;
    const rect = nav.getBoundingClientRect();
    const available = Math.max(200, Math.floor(window.innerHeight - rect.bottom - 12));
    const nextValue = available + 'px';
    if (nav.style.getPropertyValue('--custom-nav-max-height') !== nextValue) {
      nav.style.setProperty('--custom-nav-max-height', nextValue);
    }
  }

  function updateCompactDropdownPosition(nav, item) {
    const menu = item && item.querySelector('.custom-navigation__mega-menu--compact');
    if (!menu) return;
    if (!window.matchMedia('(min-width: 750px)').matches) {
      menu.style.left = '';
      menu.classList.remove('is-positioned');
      return;
    }
    const trigger = item.querySelector('.custom-navigation__link') || item.querySelector('.custom-navigation__item-head') || item;
    const navRect = nav.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();
    const triggerPadLeft = parseFloat(window.getComputedStyle(trigger).paddingLeft) || 0;
    const menuPadLeft = parseFloat(window.getComputedStyle(menu).paddingLeft) || 28;
    const menuWidth = menu.offsetWidth > 0 ? menu.offsetWidth : Math.min(340, Math.max(200, navRect.width - 32));
    const maxLeft = Math.max(16, Math.floor(navRect.width - menuWidth - 16));
    const desiredLeft = Math.round(triggerRect.left + triggerPadLeft - navRect.left - menuPadLeft);
    const clampedLeft = Math.max(16, Math.min(desiredLeft, maxLeft));
    menu.style.left = clampedLeft + 'px';
    menu.classList.add('is-positioned');
  }

  function updateAllCompactPositions(nav) {
    if (!nav) return;
    nav.querySelectorAll('.custom-navigation__item--has-children').forEach(function (item) {
      updateCompactDropdownPosition(nav, item);
    });
  }

  let activeHoveredChildItem = null;
  let activeFocusedChildItem = null;
  let scrollLockTimer = null;
  let isScrollLocked = false;
  let savedBodyPaddingRight = '';

  function isItemDropdownOpen(item) {
    if (!item || !item.classList.contains('custom-navigation__item--has-children')) return false;
    if (item.classList.contains('is-closed')) return false;
    if (item.classList.contains('is-open')) return true;
    if (activeHoveredChildItem === item && window.matchMedia('(min-width: 750px)').matches) return true;

    const megaMenu = item.querySelector('.custom-navigation__mega-menu');
    if (megaMenu) {
      const display = window.getComputedStyle(megaMenu).display;
      if (display !== 'none') return true;
    }
    return false;
  }

  function isChildMenuOpen() {
    const openItem = document.querySelector('.custom-navigation__item--has-children.is-open:not(.is-closed)');
    if (openItem) {
      return true;
    }
    if (window.matchMedia('(min-width: 750px)').matches) {
      if (activeHoveredChildItem && activeHoveredChildItem.isConnected && activeHoveredChildItem.classList.contains('custom-navigation__item--has-children') && !activeHoveredChildItem.classList.contains('is-closed')) {
        return true;
      }
      if (activeFocusedChildItem && activeFocusedChildItem.isConnected && activeFocusedChildItem.classList.contains('custom-navigation__item--has-children') && !activeFocusedChildItem.classList.contains('is-closed')) {
        return true;
      }
    }
    return false;
  }

  function handleScrollLockWheel(event) {
    if (!isScrollLocked) return;

    const megaMenu = event.target.closest('.custom-navigation__mega-menu');
    const drawer = event.target.closest('.custom-navigation.is-mobile-open .navigation-inner');
    const scrollAreas = [megaMenu, drawer].filter(Boolean);
    const delta = event.deltaY || 0;

    for (const area of scrollAreas) {
      if (area.scrollHeight <= area.clientHeight + 1) continue;
      const atTop = area.scrollTop <= 0 && delta < 0;
      const atBottom = area.scrollTop + area.clientHeight >= area.scrollHeight - 1 && delta > 0;
      if (atTop || atBottom) event.preventDefault();
      return;
    }

    event.preventDefault();
  }

  function handleScrollLockTouchMove(event) {
    if (!isScrollLocked) return;

    // Permit native touch scrolling inside the open drawer. Its submenu panels
    // have their own bounded scroll area; overscroll is contained by CSS.
    const nav = event.target.closest('.custom-navigation.is-mobile-open');
    if (nav) {
      const scrollAreas = [
        event.target.closest('.custom-navigation__mega-menu'),
        nav.querySelector('.navigation-inner')
      ].filter(Boolean);
      if (scrollAreas.some((area) => area.scrollHeight > area.clientHeight + 1)) return;
    }

    event.preventDefault();
  }

  function lockBodyScroll() {
    if (isScrollLocked) return;
    isScrollLocked = true;

    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    savedBodyPaddingRight = document.body.style.paddingRight || '';

    if (scrollbarWidth > 0) {
      document.documentElement.style.setProperty('--custom-nav-scrollbar-width', scrollbarWidth + 'px');
      document.body.style.paddingRight = scrollbarWidth + 'px';
    }

    document.body.classList.add('custom-nav-scroll-locked');

    window.addEventListener('wheel', handleScrollLockWheel, { passive: false });
    window.addEventListener('touchmove', handleScrollLockTouchMove, { passive: false });
  }

  function unlockBodyScroll() {
    if (!isScrollLocked) return;
    isScrollLocked = false;

    document.body.classList.remove('custom-nav-scroll-locked');

    if (savedBodyPaddingRight) {
      document.body.style.paddingRight = savedBodyPaddingRight;
    } else {
      document.body.style.paddingRight = '';
    }
    savedBodyPaddingRight = '';
    document.documentElement.style.removeProperty('--custom-nav-scrollbar-width');

    window.removeEventListener('wheel', handleScrollLockWheel, { passive: false });
    window.removeEventListener('touchmove', handleScrollLockTouchMove, { passive: false });
  }

  function syncScrollLock() {
    if (isChildMenuOpen()) {
      lockBodyScroll();
    } else {
      unlockBodyScroll();
    }
  }

  function scheduleScrollLockSync() {
    if (scrollLockTimer) {
      clearTimeout(scrollLockTimer);
    }
    scrollLockTimer = setTimeout(function () {
      scrollLockTimer = null;
      syncScrollLock();
    }, 40);
  }

  function closeAllItems(nav, exceptItem, blurActive) {
    nav.querySelectorAll('.custom-navigation__item').forEach(function (item) {
      if (item === exceptItem) return;
      item.classList.remove('is-open');
      if (blurActive) {
        item.classList.remove('is-closed');
      }
      const btn = item.querySelector('.custom-navigation__toggle');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      const link = item.querySelector('.custom-navigation__link');
      if (link && item.classList.contains('custom-navigation__item--has-children')) {
        link.setAttribute('aria-expanded', 'false');
      }
    });
    if (blurActive && document.activeElement && nav.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    syncScrollLock();
  }

  function setItemOpen(nav, item, isOpen) {
    if (isOpen) {
      closeAllItems(nav, item, false);
      item.classList.remove('is-closed');
      item.classList.add('is-open');
      activeHoveredChildItem = item;
      updateDropdownMaxHeight(nav);
      updateCompactDropdownPosition(nav, item);
    } else {
      item.classList.remove('is-open');
      item.classList.add('is-closed');
      if (activeHoveredChildItem === item) {
        activeHoveredChildItem = null;
      }
      if (activeFocusedChildItem === item) {
        activeFocusedChildItem = null;
      }
    }
    const btn = item.querySelector('.custom-navigation__toggle');
    if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    const link = item.querySelector('.custom-navigation__link');
    if (link && item.classList.contains('custom-navigation__item--has-children')) {
      link.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    syncScrollLock();
  }

  function shouldUseTapToggle(item, pointerType) {
    if (pointerType === 'touch') return true;
    const toggle = item.querySelector('.custom-navigation__toggle');
    if (toggle && window.getComputedStyle(toggle).display !== 'none') return true;
    return window.matchMedia('(max-width: 749px), (hover: none)').matches;
  }

  function bindGlobalListeners() {
    if (window.__customNavGlobalBound) return;
    window.__customNavGlobalBound = true;

    let rafId = 0;
    let wasDesktop = window.matchMedia('(min-width: 750px)').matches;

    function syncAllNavHeights(closeOnBreakpointChange) {
      const isDesktop = window.matchMedia('(min-width: 750px)').matches;
      const crossedBreakpoint = closeOnBreakpointChange && isDesktop !== wasDesktop;
      wasDesktop = isDesktop;

      document.querySelectorAll('.custom-navigation').forEach(function (nav) {
        if (crossedBreakpoint) {
          closeAllItems(nav, null);
        }
        if (closeOnBreakpointChange) {
          updateAllCompactPositions(nav);
        }
        if (nav.querySelector('.custom-navigation__item.is-open, .custom-navigation__item--has-children:hover, .custom-navigation__item--has-children:focus-within')) {
          updateDropdownMaxHeight(nav);
        }
      });
    }

    function scheduleHeightSync(closeOnBreakpointChange) {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        syncAllNavHeights(closeOnBreakpointChange);
      });
    }

    document.addEventListener('click', function (event) {
      document.querySelectorAll('.custom-navigation').forEach(function (nav) {
        if (!nav.contains(event.target) || !event.target.closest('.custom-navigation__mega-menu, .custom-navigation__item-head')) {
          closeAllItems(nav, null, true);
        }
      });
    });

    document.addEventListener('focusin', function (event) {
      document.querySelectorAll('.custom-navigation').forEach(function (nav) {
        if (!nav.contains(event.target)) {
          closeAllItems(nav, null, false);
        }
      });
      const focusedItem = event.target.closest('.custom-navigation__item--has-children');
      activeFocusedChildItem = focusedItem || null;
      scheduleScrollLockSync();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      document.querySelectorAll('.custom-navigation').forEach(function (nav) {
        closeAllItems(nav, null, true);
      });
      activeHoveredChildItem = null;
      activeFocusedChildItem = null;
      scheduleScrollLockSync();
    });

    window.addEventListener('resize', function () {
      scheduleHeightSync(true);
      scheduleScrollLockSync();
    });

    window.addEventListener('pagehide', function () {
      unlockBodyScroll();
    });

    window.addEventListener('beforeunload', function () {
      unlockBodyScroll();
    });

    window.addEventListener('scroll', function () {
      scheduleHeightSync(false);
    }, { passive: true });

    document.addEventListener('shopify:section:load', function (event) {
      initCustomNavigation(event.target);
    });

    document.addEventListener('shopify:block:select', function (event) {
      const item = event.target.closest('.custom-navigation__item');
      const nav = event.target.closest('.custom-navigation');
      if (!nav || !item) return;
      setItemOpen(nav, item, true);
    });

    document.addEventListener('shopify:block:deselect', function (event) {
      const nav = event.target.closest('.custom-navigation');
      if (nav) closeAllItems(nav, null);
    });
  }

  function initCustomNavigation(root) {
    const scope = root || document;
    const navs = scope.matches && scope.matches('.custom-navigation')
      ? [scope]
      : Array.from(scope.querySelectorAll('.custom-navigation'));

    navs.forEach(function (nav) {
      if (nav.dataset.customNavInit === 'true') return;
      nav.dataset.customNavInit = 'true';

      const mobileNavToggle = document.querySelector('[data-mobile-nav-toggle]');
      function setMobileNavigationOpen(isOpen) {
        if (!window.matchMedia('(max-width: 749px)').matches) return;
        nav.classList.toggle('is-mobile-open', isOpen);
        if (mobileNavToggle) {
          mobileNavToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          mobileNavToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        }
        if (isOpen) {
          // Every drawer opening starts with all submenu levels collapsed.
          closeAllItems(nav, null, true);
          lockBodyScroll();
        } else {
          closeAllItems(nav, null, true);
          unlockBodyScroll();
        }
      }
      if (mobileNavToggle && mobileNavToggle.dataset.mobileNavBound !== 'true') {
        mobileNavToggle.dataset.mobileNavBound = 'true';
        mobileNavToggle.addEventListener('click', function () {
          setMobileNavigationOpen(!nav.classList.contains('is-mobile-open'));
        });
      }
      nav.querySelectorAll('[data-mobile-nav-close]').forEach(function (closeControl) {
        closeControl.addEventListener('click', function () { setMobileNavigationOpen(false); });
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && nav.classList.contains('is-mobile-open')) {
          setMobileNavigationOpen(false);
        }
      });
      nav.addEventListener('click', function (event) {
        if (event.target.closest('.custom-navigation__mega-menu a')) {
          setMobileNavigationOpen(false);
        }
      });


      let lastPointerType = '';

      nav.addEventListener('pointerdown', function (event) {
        lastPointerType = event.pointerType || '';
      });

      updateAllCompactPositions(nav);

      nav.querySelectorAll('.custom-navigation__item').forEach(function (item) {
        item.addEventListener('pointerenter', function (event) {
          if (event.pointerType === 'touch') return;
          if (!window.matchMedia('(min-width: 750px)').matches) return;
          closeAllItems(nav, item);
          if (item.classList.contains('custom-navigation__item--has-children') && !item.classList.contains('is-closed')) {
            activeHoveredChildItem = item;
            updateDropdownMaxHeight(nav);
            updateCompactDropdownPosition(nav, item);
            syncScrollLock();
          } else {
            activeHoveredChildItem = null;
            scheduleScrollLockSync();
          }
        });

        item.addEventListener('pointerleave', function (event) {
          if (event.pointerType === 'touch') return;
          item.classList.remove('is-closed');
          if (activeHoveredChildItem === item) {
            activeHoveredChildItem = null;
            scheduleScrollLockSync();
          }
        });
      });

      nav.addEventListener('pointerleave', function (event) {
        if (event.pointerType === 'touch') return;
        activeHoveredChildItem = null;
        scheduleScrollLockSync();
      });

      nav.addEventListener('focusin', function (event) {
        const focusedItem = event.target.closest('.custom-navigation__item');
        closeAllItems(nav, focusedItem);
        if (focusedItem && focusedItem.classList.contains('custom-navigation__item--has-children') && !focusedItem.classList.contains('is-closed')) {
          activeFocusedChildItem = focusedItem;
          updateDropdownMaxHeight(nav);
          updateCompactDropdownPosition(nav, focusedItem);
          syncScrollLock();
        } else {
          activeFocusedChildItem = null;
          scheduleScrollLockSync();
        }
      });

      nav.addEventListener('focusout', function (event) {
        if (!event.relatedTarget || !nav.contains(event.relatedTarget)) {
          activeFocusedChildItem = null;
          scheduleScrollLockSync();
        }
      });

      nav.addEventListener('keydown', function (event) {
        if (event.key === ' ' || event.key === 'Spacebar') {
          const topLink = event.target.closest('.custom-navigation__link');
          if (topLink) {
            const item = topLink.closest('.custom-navigation__item');
            if (item && item.classList.contains('custom-navigation__item--has-children')) {
              event.preventDefault();
              topLink.click();
            }
          }
        }
      });

      nav.addEventListener('click', function (event) {
        if (event.target.closest('.custom-navigation__backdrop')) {
          closeAllItems(nav, null, true);
          activeHoveredChildItem = null;
          activeFocusedChildItem = null;
          unlockBodyScroll();
          return;
        }

        const toggle = event.target.closest('.custom-navigation__toggle');
        const topLink = event.target.closest('.custom-navigation__link');
        const itemHead = event.target.closest('.custom-navigation__item-head');

        if (toggle || topLink || itemHead) {
          const item = (toggle || topLink || itemHead).closest('.custom-navigation__item');
          if (item && item.classList.contains('custom-navigation__item--has-children')) {
            event.preventDefault();
            const openNow = isItemDropdownOpen(item);
            if (openNow) {
              setItemOpen(nav, item, false);
            } else {
              setItemOpen(nav, item, true);
            }
            return;
          } else if (topLink) {
            closeAllItems(nav, null, false);
            const rawHref = (topLink.getAttribute('href') || '').trim();
            if (rawHref === '' || rawHref === '#') {
              event.preventDefault();
            }
            return;
          }
        }

        const menuLink = event.target.closest('.custom-navigation__mega-menu a');
        if (menuLink) {
          const rawHref = (menuLink.getAttribute('href') || '').trim();
          if (rawHref === '' || rawHref === '#') {
            event.preventDefault();
          }
          closeAllItems(nav, null, true);
          activeHoveredChildItem = null;
          activeFocusedChildItem = null;
          unlockBodyScroll();
        }
      });
    });

    bindGlobalListeners();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initCustomNavigation(document);
    });
  } else {
    initCustomNavigation(document);
  }
})();
