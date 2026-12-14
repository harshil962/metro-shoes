/* Custom Product Video Slider */
(function () {
  'use strict';

  function initCustomProductVideoSlider(container) {
    if (!container || container.dataset.videoSliderInitialized === 'true') return;
    container.dataset.videoSliderInitialized = 'true';

    const slider = container.querySelector('.custom-product-video__list');
    const prevButton = container.querySelector('.video-prev');
    const nextButton = container.querySelector('.video-next');
    const arrowsWrapper = container.querySelector('.custom-product-video__arrows');

    if (!slider) return;

    function updateArrowStates() {
      if (!prevButton || !nextButton) return;

      const isScrollable = slider.scrollWidth > slider.clientWidth + 6;
      if (!isScrollable) {
        if (arrowsWrapper) arrowsWrapper.style.display = 'none';
        prevButton.disabled = true;
        nextButton.disabled = true;
        return;
      }

      if (arrowsWrapper) arrowsWrapper.style.display = 'flex';

      const maxScrollLeft = slider.scrollWidth - slider.clientWidth - 6;
      prevButton.disabled = slider.scrollLeft <= 4;
      nextButton.disabled = slider.scrollLeft >= maxScrollLeft;
    }

    function slideVideos(direction) {
      const items = slider.querySelectorAll('.custom-product-video__item');
      if (!items.length) return;

      const firstItem = items[0];
      const gap = parseFloat(window.getComputedStyle(slider).gap) || 20;
      const scrollAmount = (firstItem.offsetWidth + gap) * direction;

      slider.scrollBy({
        left: scrollAmount,
        behavior: 'smooth',
      });
    }

    if (prevButton) {
      prevButton.addEventListener('click', function () {
        slideVideos(-1);
      });
    }

    if (nextButton) {
      nextButton.addEventListener('click', function () {
        slideVideos(1);
      });
    }

    slider.addEventListener('scroll', updateArrowStates, { passive: true });
    window.addEventListener('resize', updateArrowStates);

    updateArrowStates();
    setTimeout(updateArrowStates, 350);
  }

  function initAllVideoSliders() {
    const sections = document.querySelectorAll('[data-custom-product-video]');
    sections.forEach(initCustomProductVideoSlider);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllVideoSliders);
  } else {
    initAllVideoSliders();
  }

  document.addEventListener('shopify:section:load', function (event) {
    const section = event.target.querySelector('[data-custom-product-video]');
    if (section) {
      initCustomProductVideoSlider(section);
    }
  });
})();
