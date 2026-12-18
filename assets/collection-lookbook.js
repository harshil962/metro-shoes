(() => {
  const initialize = (root = document) => {
    const sections = [];
    if (root instanceof Element && root.matches(".clb")) sections.push(root);
    sections.push(...root.querySelectorAll(".clb"));

    sections.forEach((section) => {
      if (section.dataset.initialized === "true") return;
      section.dataset.initialized = "true";

      const slides = Array.from(section.querySelectorAll("[data-slide]"));
      const list = section.querySelector("[data-list]");
      const previous = section.querySelector("[data-prev]");
      const next = section.querySelector("[data-next]");
      if (!slides.length || !list || !previous || !next) return;

      let active = 0;
      const total = slides.length;
      const maxBehind = 4;

      const syncProduct = (slide, shouldScroll = false) => {
        const handle = slide.getAttribute("data-product-handle");
        const cards = Array.from(list.querySelectorAll(".clb__card"));
        cards.forEach((card) => card.classList.remove("is-highlight"));
        if (!handle) return;

        const target = cards.find((card) => card.dataset.handle === handle);
        if (!target) return;

        target.classList.add("is-highlight");
        if (window.matchMedia("(max-width: 749px)").matches) {
          if (!shouldScroll) return;
          list.scrollTo({
            left:
              target.offsetLeft -
              list.offsetLeft -
              (list.clientWidth - target.clientWidth) / 2,
            behavior: "smooth",
          });
        } else {
          list.scrollTo({
            top:
              target.offsetTop -
              list.offsetTop -
              (list.clientHeight - target.clientHeight) / 2,
            behavior: "smooth",
          });
        }
      };

      const render = (shouldScrollProduct = false) => {
        slides.forEach((slide, index) => {
          // Circular depth: 0 is active, 1 is 1st behind, 2 is 2nd behind, etc.
          const depth = (index - active + total) % total;
          const visible = depth <= maxBehind;

          slide.classList.toggle("is-visible", visible);
          slide.classList.toggle("is-active", depth === 0);
          slide.classList.toggle("is-depth-1", depth === 1);
          slide.classList.toggle("is-depth-2", depth === 2);
          slide.classList.toggle("is-depth-3", depth === 3);
          slide.classList.toggle("is-depth-4", depth === 4);
          slide.classList.toggle("is-hidden", depth > 4);

          slide.style.setProperty("--depth", String(depth));
        });

        previous.disabled = false;
        next.disabled = false;

        syncProduct(slides[active], shouldScrollProduct);
      };

      const go = (index, shouldScrollProduct = true) => {
        active = ((index % total) + total) % total;
        render(shouldScrollProduct);
      };

      previous.addEventListener("click", () => go(active - 1));
      next.addEventListener("click", () => go(active + 1));
      section.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") go(active - 1);
        if (event.key === "ArrowRight") go(active + 1);
      });

      slides.forEach((slide, index) => {
        slide.addEventListener("click", () => go(index));
      });

      // Clicking a product card in the right column switches to that look if matched
      const productCards = Array.from(list.querySelectorAll(".clb__card"));
      productCards.forEach((card) => {
        card.addEventListener("click", (event) => {
          const handle = card.dataset.handle;
          const slideIndex = slides.findIndex(
            (s) => s.getAttribute("data-product-handle") === handle,
          );
          if (slideIndex >= 0 && slideIndex !== active) {
            event.preventDefault();
            go(slideIndex);
          }
        });
      });

      section.addEventListener("shopify:block:select", (event) => {
        const index = slides.indexOf(event.target);
        if (index >= 0) go(index);
      });

      go(0, false);
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initialize());
  } else {
    initialize();
  }
  document.addEventListener("shopify:section:load", (event) =>
    initialize(event.target),
  );
})();
