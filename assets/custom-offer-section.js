(() => {
  function initOfferSliders(root = document) {
    root.querySelectorAll("[data-offer-slider]").forEach((slider) => {
      if (slider.dataset.initialized === "true") return;

      slider.dataset.initialized = "true";

      const slides = slider.querySelectorAll("[data-offer-slide]");
      const dots = slider.querySelectorAll("[data-offer-dot]");

      const prevButton = slider.querySelector(".offer-prev");
      const nextButton = slider.querySelector(".offer-next");

      if (!slides.length) return;

      let currentSlide = 0;

      function showSlide(index) {
        currentSlide = (index + slides.length) % slides.length;

        slides.forEach((slide, i) => {
          slide.hidden = i !== currentSlide;
        });

        dots.forEach((dot, i) => {
          dot.classList.toggle("active", i === currentSlide);
          dot.setAttribute(
            "aria-current",
            i === currentSlide ? "true" : "false"
          );
        });
      }

      prevButton?.addEventListener("click", () => {
        showSlide(currentSlide - 1);
      });

      nextButton?.addEventListener("click", () => {
        showSlide(currentSlide + 1);
      });

      dots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const target = Number(dot.dataset.offerDot);
          if (Number.isInteger(target)) showSlide(target);
        });
      });

      showSlide(0);
    });
  }

  document.addEventListener("DOMContentLoaded", () => initOfferSliders(document));
  document.addEventListener("shopify:section:load", (event) => {
    initOfferSliders(event.target);
  });
})();