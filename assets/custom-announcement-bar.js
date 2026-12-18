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

  function parseTimezoneOffsetMinutes(tz) {
    if (!tz || tz === 'Z' || tz === 'z') return 0;
    const match = tz.trim().match(/^([+-])(\d{2}):?(\d{2})$/);
    if (!match) return -new Date().getTimezoneOffset();
    const sign = match[1] === '-' ? -1 : 1;
    return sign * (Number(match[2]) * 60 + Number(match[3]));
  }

  function parseTimeParts(timeStr) {
    const match = (timeStr || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return [23, 59, 59];
    return [
      Math.min(23, Number(match[1])),
      Math.min(59, Number(match[2])),
      Math.min(59, Number(match[3] || 0)),
    ];
  }

  function parseDateParts(dateStr) {
    const raw = (dateStr || '').trim();
    if (!raw) return null;

    let year, month, day;
    let match = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (match) {
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
    } else {
      match = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
      if (match) {
        const first = Number(match[1]);
        const second = Number(match[2]);
        year = Number(match[3]);
        if (second > 12 && first <= 12) {
          month = first;
          day = second;
        } else {
          day = first;
          month = second;
        }
      } else {
        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) return null;
        year = parsed.getFullYear();
        month = parsed.getMonth() + 1;
        day = parsed.getDate();
      }
    }

    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return null;
    }

    return [year, month, day];
  }

  function getTargetTimestamp(countdown) {
    const offsetMs = parseTimezoneOffsetMinutes(countdown.dataset.timezone) * 60000;
    const [hh, mm, ss] = parseTimeParts(countdown.dataset.endTime);
    const customDate = parseDateParts(countdown.dataset.endDate);

    if (customDate) {
      const [year, month, day] = customDate;
      return Date.UTC(year, month - 1, day, hh, mm, ss) - offsetMs;
    }

    const mode = countdown.dataset.countdownMode || 'dynamic_month';
    if (mode === 'fixed') {
      return NaN;
    }

    const now = Date.now();
    const zonedNow = new Date(now + offsetMs);
    const year = zonedNow.getUTCFullYear();
    const month = zonedNow.getUTCMonth();
    const day = zonedNow.getUTCDate();

    if (mode === 'dynamic_day') {
      let target = Date.UTC(year, month, day, hh, mm, ss) - offsetMs;
      if (target <= now) {
        target = Date.UTC(year, month, day + 1, hh, mm, ss) - offsetMs;
      }
      return target;
    }

    let target = Date.UTC(year, month + 1, 0, hh, mm, ss) - offsetMs;
    if (target <= now) {
      target = Date.UTC(year, month + 2, 0, hh, mm, ss) - offsetMs;
    }
    return target;
  }

  function updateCountdown(countdown) {
    const targetTime = getTargetTimestamp(countdown);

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
      if (!countdown.hidden && getTargetTimestamp(countdown) > Date.now()) {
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
