function initCategorySliders() {
  document.querySelectorAll("[data-category-slider]").forEach((slider) => {
    if (slider.dataset.initialized === "true") return;

    const track = slider.querySelector("[data-category-track]");
    const prev = slider.querySelector("[data-category-prev]");
    const next = slider.querySelector("[data-category-next]");

    if (!track) return;
    slider.dataset.initialized = "true";

    function update() {
      const max = track.scrollWidth - track.clientWidth;
      const hasOverflow = max > 2;

      if (prev) prev.hidden = !hasOverflow || track.scrollLeft <= 2;
      if (next) next.hidden = !hasOverflow || track.scrollLeft >= max - 2;
    }

    function scrollPage(direction) {
      track.scrollBy({
        left: direction * track.clientWidth * 0.9,
        behavior: "smooth",
      });
    }

    prev?.addEventListener("click", () => scrollPage(-1));
    next?.addEventListener("click", () => scrollPage(1));

    track.addEventListener("scroll", update, { passive: true });

    if ("ResizeObserver" in window) {
      new ResizeObserver(update).observe(track);
    } else {
      window.addEventListener("resize", update);
    }

    // Images load lazily and can change the scroll width
    window.addEventListener("load", update);
    update();
  });
}

document.addEventListener("DOMContentLoaded", initCategorySliders);
document.addEventListener("shopify:section:load", initCategorySliders);