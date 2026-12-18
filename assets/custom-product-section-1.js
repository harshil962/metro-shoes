(function () {
  function initPagination(root) {
    (root || document)
      .querySelectorAll("[data-favorites-slider]")
      .forEach((slider) => {
        if (slider.dataset.paginationInitialized === "true") return;
        const pagination = slider.parentElement.querySelector(
          "[data-favorites-pagination]",
        );
        const thumb = pagination?.querySelector(
          "[data-favorites-pagination-thumb]",
        );
        if (!pagination || !thumb) return;

        slider.dataset.paginationInitialized = "true";

        const updatePagination = () => {
          const maxScroll = slider.scrollWidth - slider.clientWidth;
          if (maxScroll <= 0) {
            pagination.hidden = true;
            return;
          }

          pagination.hidden = false;
          const visibleRatio = slider.clientWidth / slider.scrollWidth;
          const progress = slider.scrollLeft / maxScroll;
          thumb.style.width = `${visibleRatio * 100}%`;
          thumb.style.transform = `translateX(${
            progress * (pagination.clientWidth - thumb.offsetWidth)
          }px)`;
          pagination.setAttribute(
            "aria-valuenow",
            String(Math.round(progress * 100)),
          );
        };

        slider.addEventListener("scroll", updatePagination, { passive: true });
        window.addEventListener("resize", updatePagination);
        updatePagination();
      });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPagination();
  });
  document.addEventListener("shopify:section:load", (e) => {
    initPagination(e.target);
  });
})();
