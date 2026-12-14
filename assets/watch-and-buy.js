(() => {
  const initialize = (root = document) => {
    const sections = [];
    if (root instanceof Element && root.matches("[data-watch-and-buy]")) {
      sections.push(root);
    }
    sections.push(...root.querySelectorAll("[data-watch-and-buy]"));

    sections.forEach((section) => {
      if (section.dataset.initialized === "true") return;
      section.dataset.initialized = "true";

      const track = section.querySelector("[data-watch-buy-track]");
      const previous = section.querySelector("[data-watch-buy-previous]");
      const next = section.querySelector("[data-watch-buy-next]");
      if (!track || !previous || !next) return;

      const updateArrows = () => {
        const hasOverflow = track.scrollWidth > track.clientWidth + 1;
        previous.hidden = !hasOverflow;
        next.hidden = !hasOverflow;
        previous.disabled = track.scrollLeft <= 1;
        next.disabled =
          track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      };

      const scrollTrack = (direction) => {
        const card = track.querySelector(".watch-and-buy__card");
        if (!card) return;

        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        track.scrollBy({
          left: direction * (card.getBoundingClientRect().width + gap),
          behavior: "smooth",
        });
      };

      previous.addEventListener("click", () => scrollTrack(-1));
      next.addEventListener("click", () => scrollTrack(1));
      track.addEventListener("scroll", updateArrows, { passive: true });
      window.addEventListener("resize", updateArrows);
      updateArrows();
    });
  };

  document.addEventListener("DOMContentLoaded", () => initialize());
  document.addEventListener("shopify:section:load", (event) =>
    initialize(event.target),
  );
})();
