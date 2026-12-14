document.addEventListener("click", function (event) {
  const button = event.target.closest("[data-unit-button]");
  if (!button) return;

  const section = button.closest(".garment-measurement");
  if (!section) return;

  const unit = button.dataset.unitButton;

  section.querySelectorAll("[data-unit-button]").forEach((item) => {
    item.setAttribute("aria-pressed", String(item === button));
  });

  section.querySelectorAll("[data-unit-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.unitPanel !== unit;
  });
});
