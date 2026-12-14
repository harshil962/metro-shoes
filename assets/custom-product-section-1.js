(function () {
  const KEY = "metro_wishlist";
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch (e) {
      return [];
    }
  };
  const write = (v) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e) {}
  };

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

  function sync(root) {
    if (window.MetroWishlist) {
      window.MetroWishlist.updateButtons(root);
      return;
    }
    const list = read();
    (root || document).querySelectorAll(".favorite-card").forEach((card) => {
      const btn = card.querySelector("[data-wishlist-toggle]");
      if (btn)
        btn.setAttribute(
          "aria-pressed",
          list.includes(card.dataset.productId) || list.includes(card.dataset.productHandle) ? "true" : "false",
        );
    });
  }

  document.addEventListener("click", (e) => {
    // If centralized MetroWishlist is loaded, let it manage wishlist events globally
    if (window.MetroWishlist) return;

    const btn = e.target.closest("[data-wishlist-toggle]");
    if (!btn) return;
    const card = btn.closest(".favorite-card");
    if (!card) return;
    let list = read();
    const id = card.dataset.productHandle || card.dataset.productId;
    list = list.includes(id) ? list.filter((x) => x !== id) : list.concat(id);
    write(list);
    sync();
  });

  document.addEventListener("DOMContentLoaded", () => {
    sync();
    initPagination();
  });
  document.addEventListener("shopify:section:load", (e) => {
    sync(e.target);
    initPagination(e.target);
  });
})();
