document.querySelectorAll("[data-floorplan-browser]").forEach((browser) => {
  const buttons = Array.from(browser.querySelectorAll("[data-floorplan-button]"));
  const image = browser.querySelector("[data-floorplan-image]");
  const name = browser.querySelector("[data-floorplan-name]");
  const detail = browser.querySelector("[data-floorplan-detail]");

  if (!image || !name || !detail || buttons.length === 0) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });

      image.src = button.dataset.image;
      image.alt = button.dataset.alt;
      name.textContent = button.dataset.name;
      detail.textContent = button.dataset.detail;
    });
  });
});
