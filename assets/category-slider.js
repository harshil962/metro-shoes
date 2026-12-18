function initCategorySliders() {
  document.querySelectorAll("[data-category-slider]").forEach((slider) => {
    if (slider.dataset.initialized === "true") return;

    const track = slider.querySelector("[data-category-track]");
    const prev = slider.querySelector("[data-category-prev]");
    const next = slider.querySelector("[data-category-next]");

    if (!track) return;
    slider.dataset.initialized = "true";

    function update() {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const currentScroll = Math.max(0, track.scrollLeft);
      const hasOverflow = maxScroll > 2;

      if (prev) {
        prev.hidden = !hasOverflow;
        prev.disabled = !hasOverflow || currentScroll <= 2;
      }

      if (next) {
        next.hidden = !hasOverflow;
        next.disabled = !hasOverflow || currentScroll >= maxScroll - 2;
      }
    }

    function scrollPage(direction) {
      track.scrollBy({
        left: direction * Math.max(track.clientWidth * 0.8, 160),
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    }

    prev?.addEventListener("click", () => scrollPage(-1));
    next?.addEventListener("click", () => scrollPage(1));

    track.addEventListener("scroll", update, { passive: true });

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(track);
    } else {
      window.addEventListener("resize", update);
    }

    track.querySelectorAll("img").forEach((image) => {
      if (!image.complete) {
        image.addEventListener("load", update, { once: true });
        image.addEventListener("error", update, { once: true });
      }
    });

    update();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCategorySliders, { once: true });
} else {
  initCategorySliders();
}

document.addEventListener("shopify:section:load", initCategorySliders);
