(() => {
  const initialize = (root = document) => {
    const sections = [];
    if (root instanceof Element && root.matches("[data-popular-brands]")) {
      sections.push(root);
    }
    sections.push(...root.querySelectorAll("[data-popular-brands]"));

    sections.forEach((section) => {
      const track = section.querySelector("[data-brands-track]");
      const viewport = section.querySelector("[data-brands-viewport]");
      if (!track || !viewport || track.dataset.initialized === "true") return;
      track.dataset.initialized = "true";

      const items = Array.from(track.children);
      if (items.length < 2) return;

      items.forEach((item) => {
        const clone = item.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.inert = true;
        track.append(clone);
      });

      const update = () => {
        const overflowing = track.scrollWidth / 2 > viewport.clientWidth;
        track.classList.toggle("is-ready", overflowing);
      };

      if ("ResizeObserver" in window) {
        new ResizeObserver(update).observe(section);
      } else {
        window.addEventListener("resize", update);
      }

      window.addEventListener("load", update, { once: true });
      update();
    });
  };

  document.addEventListener("DOMContentLoaded", () => initialize());
  document.addEventListener("shopify:section:load", (event) =>
    initialize(event.target),
  );
})();
