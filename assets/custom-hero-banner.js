function initHeroSliders() {
  document.querySelectorAll("[data-hero-slider]").forEach((slider) => {
    if (slider.dataset.initialized === "true") return;

    const getSlides = () => Array.from(slider.querySelectorAll("[data-slide]"));
    const getPagination = () =>
      Array.from(slider.querySelectorAll("[data-slide-to]"));
    const prevButton = slider.querySelector(".hero-prev");
    const nextButton = slider.querySelector(".hero-next");

    if (getSlides().length === 0) return;

    slider.dataset.initialized = "true";
    let currentSlide = 0;
    let transitionTimeout;

    function showSlide(index, animate = true) {
      const slides = getSlides();
      if (slides.length === 0) return;

      const nextSlideIndex = Number.isInteger(index)
        ? ((index % slides.length) + slides.length) % slides.length
        : 0;
      window.clearTimeout(transitionTimeout);

      slides.forEach((slide) => {
        slide.classList.remove("hero-slide-enter", "hero-slide-exit");
        slide.hidden = true;
      });

      if (animate && nextSlideIndex !== currentSlide) {
        const outgoingSlide = slides[currentSlide];
        const incomingSlide = slides[nextSlideIndex];
        outgoingSlide.hidden = false;
        incomingSlide.hidden = false;
        outgoingSlide.classList.add("hero-slide-exit");
        incomingSlide.classList.add("hero-slide-enter");
        currentSlide = nextSlideIndex;

        transitionTimeout = window.setTimeout(() => {
          outgoingSlide.classList.remove("hero-slide-exit");
          outgoingSlide.hidden = true;
        }, 300);
      } else {
        currentSlide = nextSlideIndex;
        slides[currentSlide].hidden = false;
      }

      getPagination().forEach((button, i) => {
        button.classList.toggle("active", i === currentSlide);
        button.setAttribute(
          "aria-current",
          i === currentSlide ? "true" : "false"
        );
      });
    }

    const pagination = getPagination();

    prevButton?.addEventListener("click", () => {
      showSlide(currentSlide - 1);
    });

    nextButton?.addEventListener("click", () => {
      showSlide(currentSlide + 1);
    });

    pagination.forEach((button) => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.slideTo);
        showSlide(Number.isInteger(index) ? index : 0);
      });
    });

    slider.addEventListener("shopify:block:select", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const slide = target.matches("[data-slide]")
        ? target
        : target.closest("[data-slide]");
      if (!slide) return;

      const index = getSlides().indexOf(slide);
      if (index !== -1) showSlide(index);
    });

    slider.addEventListener("shopify:section:reorder", () => {
      showSlide(currentSlide, false);
    });

    const sectionWrapper = slider.closest(".shopify-section") || slider;
    sectionWrapper.addEventListener("shopify:section:unload", () => {
      window.clearInterval(autoplayTimer);
      window.clearTimeout(transitionTimeout);
    });

    showSlide(0, false);
    const autoplayTimer = window.setInterval(() => {
      showSlide(currentSlide + 1);
    }, 3000);
  });
}

document.addEventListener("DOMContentLoaded", initHeroSliders);
document.addEventListener("shopify:section:load", initHeroSliders);
