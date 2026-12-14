(() => {
  const initialize = (root = document) => {
    const sections = [];
    if (root instanceof Element && root.matches("[data-customer-reviews]")) {
      sections.push(root);
    }
    sections.push(...root.querySelectorAll("[data-customer-reviews]"));

    sections.forEach((section) => {
      if (section.dataset.initialized === "true") return;

      const track = section.querySelector("[data-reviews-track]");
      const previous = section.querySelector("[data-reviews-previous]");
      const next = section.querySelector("[data-reviews-next]");
      const controls = section.querySelector(".customer-reviews__controls");
      if (!track || !previous || !next || !controls) return;

      section.dataset.initialized = "true";

      const updateControls = () => {
        const maxScroll = track.scrollWidth - track.clientWidth;
        controls.hidden = maxScroll <= 1;
        previous.disabled = track.scrollLeft <= 1;
        next.disabled = maxScroll <= 1 || track.scrollLeft >= maxScroll - 1;
      };

      const scroll = (direction) => {
        const card = track.querySelector(".customer-reviews__card");
        if (!card) return;
        const styles = window.getComputedStyle(track);
        const gap = Number.parseFloat(styles.columnGap) || 0;

        track.scrollBy({
          left: direction * (card.getBoundingClientRect().width + gap),
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        });
      };

      previous.addEventListener("click", () => scroll(-1));
      next.addEventListener("click", () => scroll(1));
      track.addEventListener("scroll", updateControls, { passive: true });

      if ("ResizeObserver" in window) {
        new ResizeObserver(updateControls).observe(track);
      } else {
        window.addEventListener("resize", updateControls);
      }

      updateControls();
    });
  };

  document.addEventListener("DOMContentLoaded", () => initialize());
  document.addEventListener("shopify:section:load", (event) =>
    initialize(event.target),
  );
})();
