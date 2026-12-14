function initPracticeProductCard() {
  const selects = document.querySelectorAll('.variant-select');

  selects.forEach(function (select) {
    if (select.dataset.initialized) return;
    select.dataset.initialized = 'true';

    select.addEventListener('change', function () {
      const card = select.closest('.product-card');
      if (!card) return;

      const priceElement = card.querySelector('.variant-price');
      const selectedOption = select.options[select.selectedIndex];

      if (priceElement && selectedOption && selectedOption.dataset.price) {
        const priceNum = Number(selectedOption.dataset.price) / 100;
        const currency = window.Shopify?.currency?.active || 'INR';

        try {
          priceElement.textContent = new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: priceNum % 1 === 0 ? 0 : 2,
            maximumFractionDigits: 2,
          }).format(priceNum);
        } catch (e) {
          priceElement.textContent = '₹' + priceNum.toFixed(2);
        }
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', initPracticeProductCard);
document.addEventListener('shopify:section:load', initPracticeProductCard);
