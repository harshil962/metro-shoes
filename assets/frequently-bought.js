function initFrequentlyBought() {
  const containers = document.querySelectorAll('.Frequently_Bought_Together_container');
  if (!containers.length) return;

  containers.forEach(function (container) {
    if (container.dataset.initialized) return;
    container.dataset.initialized = 'true';

    const totalPriceElement = container.querySelector('#total-price');
    const discountedPriceElement = container.querySelector('#discounted-price');
    const payPriceElement = container.querySelector('#pay-price');
    const countElement = container.querySelector('#total-mrp-count');
    const buyButton =
      container.querySelector('#buy-bundle-btn') ||
      container.querySelector('.frequently-buy-btn') ||
      container.querySelector('.frequently-total button');

    function formatPriceWithComma(priceInPaise) {
      const num = Number(priceInPaise);
      if (isNaN(num)) return '₹ 0';
      const val = Math.round(num / 100);
      return '₹ ' + val.toLocaleString('en-IN');
    }

    function formatCardPrice(priceInPaise) {
      const num = Number(priceInPaise);
      if (isNaN(num)) return '₹ 0';
      const val = Math.round(num / 100);
      return '₹ ' + val;
    }

    function updateTotal() {
      let totalPrice = 0;
      let youPay = 0;
      let checkedCount = 0;

      const currentCheckboxes = container.querySelectorAll('.product-checkbox');
      currentCheckboxes.forEach(function (checkbox) {
        if (checkbox.checked && checkbox.style.display !== 'none') {
          checkedCount++;
          const price = Number(checkbox.dataset.price || 0);
          const comparePrice = Number(checkbox.dataset.comparePrice || price);
          totalPrice += Math.max(price, comparePrice);
          youPay += price;
        }
      });

      const discount = Math.max(0, totalPrice - youPay);

      if (countElement) {
        countElement.textContent = `(${checkedCount} items)`;
      }

      if (totalPriceElement) {
        totalPriceElement.textContent = formatPriceWithComma(totalPrice);
      }

      if (discountedPriceElement) {
        discountedPriceElement.textContent =
          discount > 0 ? `- ${formatPriceWithComma(discount)}` : `- ${formatPriceWithComma(0)}`;
      }

      if (payPriceElement) {
        payPriceElement.textContent = formatPriceWithComma(youPay);
      }

      if (buyButton) {
        buyButton.disabled = checkedCount === 0;
      }
    }

    // Handle manual checkbox toggle
    container.addEventListener('change', function (e) {
      if (e.target && e.target.classList.contains('product-checkbox')) {
        updateTotal();
      }
    });

    // Handle size select change
    container.addEventListener('change', function (e) {
      if (e.target && e.target.classList.contains('frequently-card__size-select')) {
        const select = e.target;
        const card = select.closest('.frequently-card');
        if (!card) return;

        const selectedOption = select.options[select.selectedIndex];
        if (!selectedOption) return;

        const variantId = selectedOption.dataset.variantId || selectedOption.value;
        const price = Number(selectedOption.dataset.price);
        const comparePrice = Number(selectedOption.dataset.comparePrice || price);
        const isAvailable = selectedOption.dataset.available === 'true';
        const imageUrl = selectedOption.dataset.image;

        // Find checkbox inside this card
        const checkbox = card.querySelector('.product-checkbox');
        if (checkbox) {
          checkbox.dataset.variantId = variantId;
          checkbox.dataset.price = price;
          checkbox.dataset.comparePrice = comparePrice;

          if (isAvailable) {
            checkbox.style.display = '';
            checkbox.checked = true;
          } else {
            checkbox.style.display = 'none';
            checkbox.checked = false;
          }
        }

        // Update card price displays
        const sellingPriceEl = card.querySelector('.selling-price');
        const comparePriceEl = card.querySelector('.compare-price');
        const discountBadgeEl = card.querySelector('.discount-badge');
        const soldOutBadgeEl = card.querySelector('.sold-out-badge');

        if (sellingPriceEl) {
          sellingPriceEl.textContent = formatCardPrice(price);
        }

        if (isAvailable) {
          if (soldOutBadgeEl) soldOutBadgeEl.style.display = 'none';

          if (comparePrice > price) {
            if (comparePriceEl) {
              comparePriceEl.textContent = `MRP: ${formatCardPrice(comparePrice)}`;
              comparePriceEl.style.display = '';
            }
            if (discountBadgeEl) {
              const discountPercent = Math.round(((comparePrice - price) * 100) / comparePrice);
              discountBadgeEl.textContent = `${discountPercent}% OFF`;
              discountBadgeEl.style.display = '';
            }
          } else {
            if (comparePriceEl) comparePriceEl.style.display = 'none';
            if (discountBadgeEl) discountBadgeEl.style.display = 'none';
          }
        } else {
          if (soldOutBadgeEl) soldOutBadgeEl.style.display = '';
          if (discountBadgeEl) discountBadgeEl.style.display = 'none';
          if (comparePriceEl) comparePriceEl.style.display = 'none';
        }

        // Update card image if variant image exists
        if (imageUrl) {
          const img = card.querySelector('.frequently-card__media img');
          if (img) img.src = imageUrl;
        }

        // Recalculate bundle totals
        updateTotal();
      }
    });

    // Sync with Dawn's main product variant change (if customer picks a size in main product form above)
    if (typeof PUB_SUB_EVENTS !== 'undefined' && PUB_SUB_EVENTS.variantChange && typeof subscribe === 'function') {
      subscribe(PUB_SUB_EVENTS.variantChange, function (event) {
        const variant = event?.data?.variant;
        if (!variant) return;

        const currentProductCard = container.querySelector('.current-product__card');
        if (!currentProductCard) return;

        const select = currentProductCard.querySelector('.frequently-card__size-select');

        // Products without a size selector still need to follow the PDP's selected variant.
        if (!select) {
          const checkbox = currentProductCard.querySelector('.product-checkbox');
          const price = Number(variant.price || 0);
          const comparePrice = Number(variant.compare_at_price || price);
          const isAvailable = variant.available === true;

          if (checkbox) {
            checkbox.dataset.variantId = variant.id;
            checkbox.dataset.price = price;
            checkbox.dataset.comparePrice = comparePrice;
            checkbox.style.display = isAvailable ? '' : 'none';
            checkbox.checked = isAvailable;
          }

          const sellingPriceEl = currentProductCard.querySelector('.selling-price');
          const comparePriceEl = currentProductCard.querySelector('.compare-price');
          const discountBadgeEl = currentProductCard.querySelector('.discount-badge');
          const soldOutBadgeEl = currentProductCard.querySelector('.sold-out-badge');

          if (sellingPriceEl) sellingPriceEl.textContent = formatCardPrice(price);

          if (isAvailable && comparePrice > price) {
            if (comparePriceEl) {
              comparePriceEl.textContent = `MRP: ${formatCardPrice(comparePrice)}`;
              comparePriceEl.style.display = '';
            }
            if (discountBadgeEl) {
              const discountPercent = Math.round(((comparePrice - price) * 100) / comparePrice);
              discountBadgeEl.textContent = `${discountPercent}% OFF`;
              discountBadgeEl.style.display = '';
            }
          } else {
            if (comparePriceEl) comparePriceEl.style.display = 'none';
            if (discountBadgeEl) discountBadgeEl.style.display = 'none';
          }

          if (soldOutBadgeEl) soldOutBadgeEl.style.display = isAvailable ? 'none' : '';
          updateTotal();
          return;
        }

        // Re-map every size to the selected PDP colour/style combination before syncing.
        // The Liquid-rendered size options initially reflect only the page's first variant.
        let productVariants = [];
        try {
          productVariants = JSON.parse(currentProductCard.dataset.variants || '[]');
        } catch (error) {
          console.error('FBT: Could not read current product variants.', error);
        }

        const sizeOptionIndex = Number(currentProductCard.dataset.sizeOptionPosition || 0) - 1;
        const selectedOptions = variant.options || [variant.option1, variant.option2, variant.option3];

        if (Array.isArray(productVariants) && sizeOptionIndex >= 0) {
          Array.from(select.options).forEach((sizeOption) => {
            const sizeValue = sizeOption.dataset.sizeValue;
            const matchingVariant = productVariants.find((candidate) => {
              const candidateOptions = candidate.options || [
                candidate.option1,
                candidate.option2,
                candidate.option3
              ];
              return (
                candidateOptions[sizeOptionIndex] === sizeValue &&
                candidateOptions.every((value, index) => index === sizeOptionIndex || value === selectedOptions[index])
              );
            });

            const fallbackVariant = productVariants.find((candidate) => {
              const candidateOptions = candidate.options || [
                candidate.option1,
                candidate.option2,
                candidate.option3
              ];
              return candidateOptions[sizeOptionIndex] === sizeValue;
            });
            const mappedVariant = matchingVariant || fallbackVariant;

            if (!mappedVariant) {
              sizeOption.disabled = true;
              sizeOption.dataset.available = 'false';
              sizeOption.textContent = `Size : ${sizeValue} (Unavailable)`;
              return;
            }

            const available = matchingVariant ? mappedVariant.available === true : false;
            sizeOption.value = String(mappedVariant.id);
            sizeOption.dataset.variantId = String(mappedVariant.id);
            sizeOption.dataset.price = mappedVariant.price;
            sizeOption.dataset.comparePrice = mappedVariant.compare_at_price || mappedVariant.price;
            sizeOption.dataset.available = available ? 'true' : 'false';
            sizeOption.disabled = !matchingVariant;
            sizeOption.textContent = `Size : ${sizeValue}${available ? '' : matchingVariant ? ' (Sold Out)' : ' (Unavailable)'}`;

            const image = mappedVariant.featured_image;
            if (image && image.src) {
              sizeOption.dataset.image = image.src;
            } else {
              delete sizeOption.dataset.image;
            }
          });

          const selectedSize = selectedOptions[sizeOptionIndex];
          const selectedSizeOption = Array.from(select.options).find(
            (sizeOption) => sizeOption.dataset.sizeValue === selectedSize
          );

          if (selectedSizeOption) {
            select.value = selectedSizeOption.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    }

    // Buy bundle click logic
    if (buyButton) {
      buyButton.addEventListener('click', async function () {
        const allCheckboxes = container.querySelectorAll('.product-checkbox:checked');
        const items = [];

        allCheckboxes.forEach(function (checkbox) {
          if (checkbox.style.display === 'none') return;
          const variantId = checkbox.dataset.variantId;
          if (variantId) {
            items.push({
              id: Number(variantId),
              quantity: 1
            });
          }
        });

        if (items.length === 0) {
          alert('Please select at least one available product.');
          return;
        }

        const originalText = buyButton.textContent;
        buyButton.textContent = 'Adding...';
        buyButton.disabled = true;

        const cartDrawer = document.querySelector('cart-drawer');
        const cartNotification = document.querySelector('cart-notification');
        const cartUI = cartDrawer || cartNotification;
        const sectionsToRender =
          cartUI && typeof cartUI.getSectionsToRender === 'function'
            ? cartUI.getSectionsToRender().map((section) => section.id)
            : [];

        const cartAddUrl = (window.routes && window.routes.cart_add_url) || '/cart/add.js';
        const cartUrl = (window.routes && window.routes.cart_url) || '/cart';

        try {
          const response = await fetch(cartAddUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({
              items: items,
              sections: sectionsToRender,
              sections_url: window.location.pathname
            })
          });

          const data = await response.json();

          if (!response.ok || data.status) {
            throw new Error(data.description || data.message || 'Failed to add bundle to cart');
          }

          const cartResponse = await fetch(cartUrl + '.js');
          if (!cartResponse.ok) throw new Error('Items were added, but the updated cart could not be loaded.');
          const cartData = await cartResponse.json();

          if (cartDrawer && typeof cartDrawer.renderContents === 'function' && data.sections) {
            cartDrawer.renderContents(data);
          } else if (cartNotification && typeof cartNotification.renderContents === 'function' && data.sections) {
            // Multi-item /cart/add.js responses do not consistently include a top-level line-item key.
            // The notification section contains all cart lines, so use the final cart line's key.
            const lastCartItem = cartData.items && cartData.items[cartData.items.length - 1];
            if (lastCartItem) {
              cartNotification.renderContents({ ...data, key: lastCartItem.key });
            } else {
              window.location.href = cartUrl;
            }
          } else {
            window.location.href = cartUrl;
          }

          // Notify theme subscribers, including the custom header cart badge.
          if (typeof PUB_SUB_EVENTS !== 'undefined' && typeof publish === 'function') {
            publish(PUB_SUB_EVENTS.cartUpdate, {
              source: 'frequently-bought',
              cartData: cartData
            });
          }
        } catch (error) {
          console.error('Bundle Add Error:', error);
          alert(error.message || 'Could not add items to cart. Please try again.');
        } finally {
          buyButton.textContent = originalText;
          updateTotal();
        }
      });
    }

    updateTotal();
  });
}

document.addEventListener('DOMContentLoaded', initFrequentlyBought);
document.addEventListener('shopify:section:load', initFrequentlyBought);
