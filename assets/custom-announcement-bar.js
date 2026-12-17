(() => {
  const timers = new WeakMap();
  const stickySectionTargets = [
    { selector: '.custom-announcement-bar', role: 'announcement' },
    { selector: '.custom-header', role: 'header' },
    { selector: '.custom-navigation', role: 'navigation' },
  ];
  const stickySections = new Set();
  const observedStickySections = new Set();
  let stickyResizeObserver = null;

  function updateCountdown(countdown) {
    const targetTime = Date.parse(countdown.dataset.target || '');

    const sectionContent = countdown.closest('.custom_inner');

    if (!Number.isFinite(targetTime) || targetTime <= Date.now()) {
      countdown.hidden = true;
      sectionContent?.classList.add('is-sale-expired');
      return false;
    }

    countdown.hidden = false;
    sectionContent?.classList.remove('is-sale-expired');
    const secondsLeft = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
    const values = {
      days: Math.floor(secondsLeft / 86400),
      hours: Math.floor((secondsLeft % 86400) / 3600),
      minutes: Math.floor((secondsLeft % 3600) / 60),
      seconds: secondsLeft % 60,
    };

    Object.entries(values).forEach(([unit, value]) => {
      const output = countdown.querySelector(`[data-countdown-${unit}]`);
      if (output) output.textContent = String(value).padStart(2, '0');
    });

    if (secondsLeft <= 0) {
      countdown.hidden = true;
      sectionContent?.classList.add('is-sale-expired');
      return false;
    }

    return true;
  }

  function updateStickyOffsets() {
    const targets = stickySectionTargets
      .map(({ selector, role }) => ({
        section: document.querySelector(selector)?.closest('.shopify-section-group-header-group'),
        role,
      }))
      .filter(({ section }) => section)
      .filter(({ section }, index, matches) => matches.findIndex((match) => match.section === section) === index);
    const sections = targets.map(({ section }) => section);

    stickySections.forEach((section) => {
      if (!sections.includes(section)) {
        section.classList.remove('custom-header-sticky-section');
        section.style.removeProperty('--custom-header-sticky-top');
        delete section.dataset.customStickySection;
        stickySections.delete(section);
        if (stickyResizeObserver && observedStickySections.has(section)) {
          stickyResizeObserver.unobserve(section);
          observedStickySections.delete(section);
        }
      }
    });

    let top = 0;
    targets.forEach(({ section, role }) => {
      section.classList.add('custom-header-sticky-section');
      section.dataset.customStickySection = role;
      section.style.setProperty('--custom-header-sticky-top', `${top}px`);
      stickySections.add(section);
      top += section.getBoundingClientRect().height;
      if (stickyResizeObserver && !observedStickySections.has(section)) {
        stickyResizeObserver.observe(section);
        observedStickySections.add(section);
      }
    });
  }

  function initializeStickyHeader() {
    updateStickyOffsets();
  }

  function initializeCountdowns(root = document) {
    const countdowns = [];

    if (root.matches?.('[data-countdown]')) countdowns.push(root);
    countdowns.push(...root.querySelectorAll('[data-countdown]'));

    countdowns.forEach((countdown) => {
      if (timers.has(countdown)) return;

      let timer = null;
      const tick = () => {
        if (!updateCountdown(countdown)) {
          if (timer !== null) window.clearInterval(timer);
          timers.delete(countdown);
        }
      };

      tick();
      if (!countdown.hidden && Date.parse(countdown.dataset.target) > Date.now()) {
        timer = window.setInterval(tick, 1000);
        timers.set(countdown, timer);
      }
    });
  }

  document.addEventListener('shopify:section:load', (event) => {
    initializeCountdowns(event.target);
    initializeStickyHeader();
  });

  document.addEventListener('shopify:section:unload', (event) => {
    event.target.querySelectorAll('[data-countdown]').forEach((countdown) => {
      const timer = timers.get(countdown);
      if (timer) window.clearInterval(timer);
      timers.delete(countdown);
    });
    window.requestAnimationFrame(initializeStickyHeader);
  });

  if ('ResizeObserver' in window) {
    stickyResizeObserver = new window.ResizeObserver(updateStickyOffsets);
  } else {
    window.addEventListener('resize', initializeStickyHeader);
  }

  initializeCountdowns();
  initializeStickyHeader();
})();
