(() => {
  function initPopularSearches(root = document) {
    const sections = [];
    if (root.matches?.('[data-popular-searches]')) sections.push(root);
    sections.push(...root.querySelectorAll('[data-popular-searches]'));

    sections.forEach((section) => {
      if (section.dataset.popularSearchesReady === 'true') return;
      section.dataset.popularSearchesReady = 'true';

      const toggle = section.querySelector('[data-popular-searches-toggle]');
      const body = section.querySelector('[data-popular-searches-body]');
      const tabs = Array.from(section.querySelectorAll('[data-popular-searches-tab]'));
      const panels = Array.from(section.querySelectorAll('[data-popular-searches-panel]'));

      const setExpanded = (expanded) => {
        if (!toggle || !body) return;
        toggle.setAttribute('aria-expanded', String(expanded));
        body.hidden = !expanded;
      };

      const activateTab = (tab) => {
        if (!tab) return;
        const key = tab.dataset.popularSearchesTab;
        tabs.forEach((item) => {
          const isSelected = item === tab;
          item.classList.toggle('is-active', isSelected);
          item.setAttribute('aria-selected', String(isSelected));
          item.tabIndex = isSelected ? 0 : -1;
        });
        panels.forEach((panel) => {
          panel.hidden = panel.dataset.popularSearchesPanel !== key;
        });
      };

      toggle?.addEventListener('click', () => {
        const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
        setExpanded(!isExpanded);
      });

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activateTab(tab));
        tab.addEventListener('keydown', (event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          let nextIndex = index;
          if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
          if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
          if (event.key === 'Home') nextIndex = 0;
          if (event.key === 'End') nextIndex = tabs.length - 1;
          tabs[nextIndex].focus();
          activateTab(tabs[nextIndex]);
        });
      });

      section._popularSearchesApi = { setExpanded, activateTab };
    });
  }

  document.addEventListener('shopify:section:load', (event) => {
    initPopularSearches(event.target);
  });

  document.addEventListener('shopify:block:select', (event) => {
    const panel = event.target?.closest?.('[data-popular-searches-panel]');
    const section = event.target?.closest?.('[data-popular-searches]');
    if (!section || !panel) return;
    const key = panel.dataset.popularSearchesPanel;
    const tab = section.querySelector(`[data-popular-searches-tab="${key}"]`);
    section._popularSearchesApi?.setExpanded(true);
    section._popularSearchesApi?.activateTab(tab);
  });

  initPopularSearches();
})();

