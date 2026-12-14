(() => {
  const storageKey = 'metro-delivery-pincode';
  let cartCountUnsubscribe = null;
  let cartCountRequestId = 0;

  function renderCartCount(count) {
    const header = document.querySelector('.custom-header');
    const cartLink = header?.querySelector('.header-cart');
    const countElement = header?.querySelector('[data-header-cart-count]');

    if (!cartLink || !countElement) return;

    const itemCount = Math.max(0, Number(count) || 0);
    countElement.textContent = String(itemCount);
    countElement.hidden = itemCount === 0;
    cartLink.setAttribute('aria-label', itemCount === 1 ? 'Cart, 1 item' : `Cart, ${itemCount} items`);
  }

  async function refreshCartCount() {
    const requestId = ++cartCountRequestId;

    try {
      const response = await fetch(`${window.routes.cart_url}.js`);
      if (!response.ok) throw new Error(`Cart request failed with status ${response.status}.`);

      const cart = await response.json();
      if (requestId === cartCountRequestId && Number.isFinite(Number(cart.item_count))) {
        renderCartCount(cart.item_count);
      }
    } catch (error) {
      console.error('Unable to update the custom header cart count.', error);
    }
  }

  function initializeCartCount() {
    if (cartCountUnsubscribe || !document.querySelector('.custom-header [data-header-cart-count]')) return;

    cartCountUnsubscribe = subscribe(PUB_SUB_EVENTS.cartUpdate, ({ cartData } = {}) => {
      if (Number.isFinite(Number(cartData?.item_count))) {
        cartCountRequestId += 1;
        renderCartCount(cartData.item_count);
      } else {
        refreshCartCount();
      }
    });

    refreshCartCount();
  }

  function initializeLocationDialog(root = document) {
    const header = root.matches?.('.custom-header') ? root : root.querySelector('.custom-header');
    if (!header || header.dataset.locationReady === 'true') return;

    const trigger = header.querySelector('[data-location-open]') || header.querySelector('.header-delivery');
    const dialog = header.querySelector('[data-location-dialog]');
    const closeButton = header.querySelector('[data-location-close]');
    const form = header.querySelector('[data-location-form]');
    const input = header.querySelector('[data-location-input]');
    const value = header.querySelector('[data-location-value]');
    const message = header.querySelector('[data-location-message]');
    const resultsContainer = header.querySelector('[data-location-results]');
    const detectButton = header.querySelector('[data-location-detect]');
    const notice = header.querySelector('.location-dialog__notice');
    const guideDialog = header.querySelector('[data-location-guide-dialog]');
    const guideCloseButton = guideDialog?.querySelector('[data-location-guide-close]');
    const guideConfirmButton = guideDialog?.querySelector('[data-location-guide-confirm]');
    const toast = header.querySelector('[data-location-toast]') || document.querySelector('[data-location-toast]');

    if (!trigger || !dialog || !closeButton || !form || !input || !value) return;
    header.dataset.locationReady = 'true';

    let toastTimeout = null;
    let hasPromptedForLocation = false;
    let browserPermissionState = 'prompt';

    function showPermissionDeniedToast() {
      if (!toast) return;

      if (toastTimeout) {
        clearTimeout(toastTimeout);
      }

      if (typeof toast.showPopover === 'function') {
        try {
          toast.showPopover();
        } catch (e) {
          toast.removeAttribute('hidden');
          toast.classList.add('is-visible');
        }
      } else {
        toast.removeAttribute('hidden');
        toast.classList.add('is-visible');
      }

      toastTimeout = setTimeout(() => {
        hidePermissionDeniedToast();
      }, 5000);
    }

    function hidePermissionDeniedToast() {
      if (!toast) return;
      if (toastTimeout) {
        clearTimeout(toastTimeout);
        toastTimeout = null;
      }
      if (typeof toast.hidePopover === 'function') {
        try {
          toast.hidePopover();
        } catch (e) {}
      }
      toast.classList.remove('is-visible');
      toast.setAttribute('hidden', '');
    }

    if (toast) {
      toast.addEventListener('click', () => {
        hidePermissionDeniedToast();
        if (guideDialog && typeof guideDialog.showModal === 'function' && !guideDialog.open) {
          guideDialog.showModal();
        }
      });
    }

    function hideNoticeBanner() {
      if (notice) notice.style.display = 'none';
      try {
        window.localStorage.setItem('location_permission_granted', 'true');
      } catch (e) {}
    }

    // Check if location permission was previously granted
    try {
      if (window.localStorage.getItem('location_permission_granted') === 'true') {
        if (notice) notice.style.display = 'none';
        browserPermissionState = 'granted';
      }
    } catch (e) {}

    // Check live browser permission status
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((permissionStatus) => {
          browserPermissionState = permissionStatus.state;
          if (permissionStatus.state === 'granted') {
            hideNoticeBanner();
          } else if (permissionStatus.state === 'denied') {
            hasPromptedForLocation = true;
          }

          permissionStatus.onchange = function () {
            browserPermissionState = this.state;
            if (this.state === 'granted') {
              hideNoticeBanner();
              hidePermissionDeniedToast();
              hasPromptedForLocation = false;
            } else if (this.state === 'prompt') {
              hasPromptedForLocation = false;
              try {
                window.localStorage.removeItem('location_permission_granted');
              } catch (e) {}
              if (notice) notice.style.display = '';
            } else if (this.state === 'denied') {
              hasPromptedForLocation = true;
              try {
                window.localStorage.removeItem('location_permission_granted');
              } catch (e) {}
              if (notice) notice.style.display = '';
            }
          };
        })
        .catch((error) => {
          console.log('Permissions query:', error);
        });
    }

    // PIN Code Serviceability Check
    function isPincodeServiceable(pincode) {
      if (!dialog.dataset.serviceabilityEnabled || dialog.dataset.serviceabilityEnabled === 'false') {
        return true;
      }
      const rawList = dialog.dataset.serviceablePincodes || '';
      const patterns = rawList
        .split(/[\r\n,]+/)
        .map((p) => p.trim())
        .filter(Boolean);

      if (patterns.length === 0) return true;

      const cleanPin = String(pincode).trim();
      return patterns.some((pattern) => {
        if (pattern.endsWith('*')) {
          const prefix = pattern.slice(0, -1);
          return cleanPin.startsWith(prefix);
        }
        return cleanPin === pattern;
      });
    }

    function updateDeliveryDisplay(loc) {
      if (!loc) return;
      const pin = loc.pincode || loc;
      const city = loc.city || '';
      const area = loc.area || '';
      const state = loc.state || '';

      if (city) {
        value.textContent = `${pin}, ${city}`;
      } else {
        value.textContent = pin;
      }

      trigger.title = area ? `Deliver to: ${area}, ${city}, ${state} - ${pin}` : `Deliver to: ${pin}`;
    }

    // Apply Location with Serviceability Check & Markets Event
    function applyLocation(loc, { autoClose = true, skipServiceability = false } = {}) {
      if (!loc || !loc.pincode) return false;
      const pincode = String(loc.pincode).trim();

      if (!skipServiceability && !isPincodeServiceable(pincode)) {
        if (message) {
          const nonServiceableMsg =
            dialog.dataset.nonServiceableMsg ||
            'Sorry, delivery is currently not available to this PIN code.';
          message.textContent = nonServiceableMsg;
          message.style.color = '#b0282f';
        }
        return false;
      }

      const selectedLocation = {
        pincode: pincode,
        city: loc.city || '',
        state: loc.state || '',
        area: loc.area || '',
        country: loc.country || 'India',
        country_code: dialog.dataset.marketCountry || 'IN',
        currency: dialog.dataset.marketCurrency || 'INR'
      };

      try {
        window.localStorage.setItem('selectedLocation', JSON.stringify(selectedLocation));
        window.localStorage.setItem(storageKey, pincode);
      } catch (e) {
        console.warn('Unable to persist location', e);
      }

      updateDeliveryDisplay(selectedLocation);

      // Dispatch global delivery event for Shopify Markets & storefront components
      try {
        window.dispatchEvent(
          new CustomEvent('shopify:delivery:change', {
            detail: selectedLocation,
            bubbles: true
          })
        );
      } catch (e) {}

      if (message) {
        const serviceableMsg =
          dialog.dataset.serviceableMsg ||
          (loc.city ? `Delivery available to ${loc.city} - ${pincode}` : `PIN code ${pincode} applied.`);
        message.textContent = serviceableMsg;
        message.style.color = '#2e7d32';
      }

      if (autoClose) {
        setTimeout(() => {
          dialog.close();
        }, 900);
      }

      return true;
    }

    // Load saved location on init
    try {
      const rawLocation = window.localStorage.getItem('selectedLocation');
      if (rawLocation) {
        const savedLoc = JSON.parse(rawLocation);
        if (savedLoc && savedLoc.pincode) {
          updateDeliveryDisplay(savedLoc);
          input.value = savedLoc.pincode;
        }
      } else {
        const savedPincode = window.localStorage.getItem(storageKey);
        if (savedPincode && /^[0-9]{6}$/.test(savedPincode)) {
          value.textContent = savedPincode;
          input.value = savedPincode;
        } else if (trigger.dataset.customerPincode) {
          const custLoc = {
            pincode: trigger.dataset.customerPincode,
            city: trigger.dataset.customerCity || ''
          };
          updateDeliveryDisplay(custLoc);
          input.value = custLoc.pincode;
        } else if (trigger.dataset.defaultPincode) {
          value.textContent = trigger.dataset.defaultPincode;
          input.value = trigger.dataset.defaultPincode;
        }
      }
    } catch (error) {
      if (message) message.textContent = 'Your saved location could not be loaded in this browser.';
    }

    trigger.addEventListener('click', () => {
      if (message) message.textContent = '';
      if (resultsContainer) {
        resultsContainer.innerHTML = '';
        resultsContainer.style.display = 'none';
      }
      dialog.showModal();
      input.focus();
    });

    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });

    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 6);
      input.setCustomValidity('');
      if (message) message.textContent = '';
    });

    // Pincode Search form
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const pincode = input.value.trim();

      // Validate PIN code
      if (!/^[0-9]{6}$/.test(pincode)) {
        if (message) {
          message.textContent = 'Please enter a valid 6-digit PIN code.';
          message.style.color = '#b0282f';
        }
        input.setCustomValidity('Enter a valid 6-digit pincode.');
        input.reportValidity();
        return;
      }

      // Check serviceability FIRST before querying external API
      if (!isPincodeServiceable(pincode)) {
        if (message) {
          const nonServiceableMsg =
            dialog.dataset.nonServiceableMsg ||
            'Sorry, delivery is currently not available to this PIN code.';
          message.textContent = nonServiceableMsg;
          message.style.color = '#b0282f';
        }
        return;
      }

      if (message) {
        message.textContent = 'Searching PIN code...';
        message.style.color = '#555555';
      }
      if (resultsContainer) {
        resultsContainer.innerHTML = '';
        resultsContainer.style.display = 'none';
      }

      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
        const data = await response.json();

        // Check API response
        if (
          !data ||
          !data[0] ||
          data[0].Status !== 'Success' ||
          !Array.isArray(data[0].PostOffice) ||
          data[0].PostOffice.length === 0
        ) {
          // If postal API has no records, fallback to direct application since PIN passed format
          applyLocation(
            {
              pincode: pincode,
              city: '',
              state: '',
              area: '',
              country: 'India'
            },
            { autoClose: true }
          );
          return;
        }

        const postOffices = data[0].PostOffice;

        if (postOffices.length === 1) {
          const office = postOffices[0];
          applyLocation(
            {
              pincode: pincode,
              city: office.District,
              state: office.State,
              area: office.Name,
              country: office.Country || 'India'
            },
            { autoClose: true }
          );
          return;
        }

        if (message) {
          message.textContent = `Found ${postOffices.length} areas for PIN ${pincode}. Select your area:`;
          message.style.color = '#171717';
        }

        if (resultsContainer) {
          resultsContainer.innerHTML = '';
          resultsContainer.style.display = 'block';

          postOffices.forEach((office) => {
            const result = document.createElement('div');
            result.className = 'location-dialog__result-item';

            const textWrap = document.createElement('span');
            textWrap.textContent = office.Name + ', ' + office.District + ', ' + office.State;
            result.appendChild(textWrap);

            if (office.DeliveryStatus === 'Delivery') {
              const badge = document.createElement('span');
              badge.className = 'location-dialog__result-badge';
              badge.textContent = 'Delivery';
              result.appendChild(badge);
            }

            result.addEventListener('click', () => {
              applyLocation(
                {
                  pincode: pincode,
                  city: office.District,
                  state: office.State,
                  area: office.Name,
                  country: office.Country || 'India'
                },
                { autoClose: true }
              );
            });

            resultsContainer.appendChild(result);
          });
        }
      } catch (error) {
        console.warn('Location API error, falling back to direct PIN code application:', error);
        applyLocation(
          {
            pincode: pincode,
            city: '',
            state: '',
            area: '',
            country: 'India'
          },
          { autoClose: true }
        );
      }
    });

    // Detect My Location
    function detectLocation() {
      if (!navigator.geolocation) {
        if (message) {
          message.textContent = 'Geolocation is not supported by your browser. Enter your PIN code instead.';
          message.style.color = '#b0282f';
        }
        return;
      }

      if (message) {
        message.textContent = 'Detecting your location...';
        message.style.color = '#555555';
      }
      if (resultsContainer) {
        resultsContainer.innerHTML = '';
        resultsContainer.style.display = 'none';
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          hasPromptedForLocation = false;
          browserPermissionState = 'granted';
          hideNoticeBanner();
          hidePermissionDeniedToast();
          const { latitude, longitude } = position.coords;

          if (message) {
            message.textContent = 'Finding your address...';
            message.style.color = '#555555';
          }

          const googleApiKey = dialog.dataset.googleApiKey;
          const apiUrl = googleApiKey
            ? `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${encodeURIComponent(googleApiKey)}`
            : `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;

          try {
            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error('Unable to fetch address');

            const data = await response.json();
            let city = '';
            let suburb = '';
            let state = '';
            let country = '';
            let postcode = '';

            if (googleApiKey && Array.isArray(data.results) && data.results.length > 0) {
              const res = data.results[0];
              const components = res.address_components || [];
              for (const comp of components) {
                const types = comp.types || [];
                if (types.includes('postal_code')) postcode = comp.long_name.replace(/\D/g, '').slice(0, 6);
                if (types.includes('locality')) city = comp.long_name;
                if (!city && types.includes('administrative_area_level_2')) city = comp.long_name;
                if (types.includes('sublocality') || types.includes('neighborhood')) suburb = comp.long_name;
                if (types.includes('administrative_area_level_1')) state = comp.long_name;
                if (types.includes('country')) country = comp.long_name;
              }
            } else {
              const address = data.address || {};
              city =
                address.city ||
                address.town ||
                address.village ||
                address.municipality ||
                address.state_district ||
                address.county ||
                '';
              suburb = address.suburb || address.neighbourhood || '';
              state = address.state || '';
              country = address.country || '';
              postcode = (address.postcode || '').replace(/\D/g, '').slice(0, 6);
            }

            // 1. Direct high-accuracy 6-digit PIN code returned
            if (postcode && postcode.length === 6) {
              input.value = postcode;
              applyLocation(
                {
                  pincode: postcode,
                  city: city,
                  state: state,
                  area: suburb || city,
                  country: country
                },
                { autoClose: true }
              );
              return;
            }

            // 2. City is known, but exact 6-digit PIN was not directly in reverse geocode.
            // Rather than blindly picking post office #0 (accuracy issue), ask customer to confirm area:
            if (city) {
              if (message) {
                message.textContent = `Finding delivery areas in ${city}...`;
                message.style.color = '#555555';
              }

              try {
                const pinRes = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(city)}`);
                const pinData = await pinRes.json();

                if (
                  pinData &&
                  pinData[0]?.Status === 'Success' &&
                  Array.isArray(pinData[0]?.PostOffice) &&
                  pinData[0].PostOffice.length > 0
                ) {
                  const postOffices = pinData[0].PostOffice;
                  if (message) {
                    message.textContent = `Location found near ${city}. Select your exact area:`;
                    message.style.color = '#171717';
                  }

                  if (resultsContainer) {
                    resultsContainer.innerHTML = '';
                    resultsContainer.style.display = 'block';

                    postOffices.forEach((office) => {
                      const result = document.createElement('div');
                      result.className = 'location-dialog__result-item';

                      const textWrap = document.createElement('span');
                      textWrap.textContent = `${office.Name} (${office.Pincode}), ${office.District || city}`;
                      result.appendChild(textWrap);

                      if (office.DeliveryStatus === 'Delivery') {
                        const badge = document.createElement('span');
                        badge.className = 'location-dialog__result-badge';
                        badge.textContent = 'Delivery';
                        result.appendChild(badge);
                      }

                      result.addEventListener('click', () => {
                        input.value = office.Pincode;
                        applyLocation(
                          {
                            pincode: office.Pincode,
                            city: office.District || city,
                            state: office.State || state,
                            area: office.Name,
                            country: office.Country || country || 'India'
                          },
                          { autoClose: true }
                        );
                      });

                      resultsContainer.appendChild(result);
                    });
                  }
                  return;
                }
              } catch (e) {
                console.warn('City postoffice search error:', e);
              }

              input.value = '';
              if (message) {
                message.textContent = `Location detected: ${[suburb, city, state].filter(Boolean).join(', ')}. Please enter your 6-digit PIN code.`;
                message.style.color = '#171717';
              }
              input.focus();
              return;
            }

            input.value = '';
            if (message) {
              message.textContent = `Location detected: ${[suburb, state, country].filter(Boolean).join(', ')}. Please enter your 6-digit PIN code.`;
              message.style.color = '#171717';
            }
            input.focus();
          } catch (error) {
            console.error('Reverse Geocode Error:', error);
            if (message) {
              message.textContent = 'Unable to find your address details. Enter your PIN code instead.';
              message.style.color = '#b0282f';
            }
          }
        },
        (error) => {
          hasPromptedForLocation = true;
          if (error.code === error.PERMISSION_DENIED) {
            browserPermissionState = 'denied';
            showPermissionDeniedToast();
            if (message) {
              message.textContent =
                'Location permission denied. Please allow access in your browser or enter your PIN code.';
              message.style.color = '#b0282f';
            }
            if (notice) notice.style.display = '';
          } else {
            if (message) {
              message.textContent = 'Unable to detect your location. Please enter your PIN code.';
              message.style.color = '#b0282f';
            }
          }
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    }

    detectButton?.addEventListener('click', () => {
      hasPromptedForLocation = true;
      detectLocation();
    });

    if (notice && guideDialog) {
      const handleNoticeClick = (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        // If permission has already been granted, do nothing and hide notice
        if (browserPermissionState === 'granted') {
          hideNoticeBanner();
          return;
        }

        // FIRST CLICK:
        // When location has NOT been prompted yet, request permission from browser.
        // The guide dialog MUST NOT OPEN on this click.
        if (!hasPromptedForLocation) {
          hasPromptedForLocation = true;
          detectLocation();
          return;
        }

        // SECOND CLICK (or subsequent click after permission was requested / denied):
        // Show the guide popup instructions!
        hidePermissionDeniedToast();
        if (typeof guideDialog.showModal === 'function' && !guideDialog.open) {
          guideDialog.showModal();
        }
      };

      notice.addEventListener('click', handleNoticeClick);
      notice.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleNoticeClick(event);
        }
      });

      guideCloseButton?.addEventListener('click', () => guideDialog.close());
      guideConfirmButton?.addEventListener('click', () => guideDialog.close());
      guideDialog.addEventListener('click', (event) => {
        if (event.target === guideDialog) guideDialog.close();
      });
    }
  }

  function initializeSearchPopup(root = document) {
    const searchWrapper = root.matches?.('.custom-header__search')
      ? root
      : (root.querySelector?.('.custom-header__search') || document.querySelector('.custom-header__search'));
    if (!searchWrapper || searchWrapper.dataset.searchPopupReady === 'true') return;
    searchWrapper.dataset.searchPopupReady = 'true';

    const input = searchWrapper.querySelector('.header-search__input');
    const resetBtn = searchWrapper.querySelector('.header-search__reset');
    const popup = searchWrapper.querySelector('[data-header-search-popup]');
    if (!input || !popup) return;

    const browseView = popup.querySelector('[data-search-browse-view]');
    const resultsView = popup.querySelector('[data-search-results-view]');
    const resultsGrid = popup.querySelector('[data-search-results-grid]');
    const resultsHeading = popup.querySelector('[data-search-results-heading]');
    const emptyState = popup.querySelector('[data-search-empty]');
    const emptyQueryText = popup.querySelector('[data-search-empty-query]');
    const viewAllLink = popup.querySelector('[data-search-view-all]');
    const queryText = popup.querySelector('[data-search-query-text]');
    const spinner = popup.querySelector('[data-search-spinner]');

    let debounceTimer = null;
    let abortController = null;

    function openPopup() {
      popup.classList.add('is-open');
      popup.setAttribute('aria-hidden', 'false');
      input.setAttribute('aria-expanded', 'true');
      const val = input.value.trim();
      if (!val) {
        showBrowseView();
      } else {
        triggerSearch(val);
      }
    }

    function closePopup() {
      popup.classList.remove('is-open');
      popup.setAttribute('aria-hidden', 'true');
      input.setAttribute('aria-expanded', 'false');
    }

    function showBrowseView() {
      if (browseView) browseView.style.display = 'flex';
      if (resultsView) resultsView.style.display = 'none';
      if (resetBtn && !input.value.trim()) resetBtn.classList.add('hidden');
    }

    function showResultsView(term) {
      if (browseView) browseView.style.display = 'none';
      if (resultsView) resultsView.style.display = 'flex';
      if (resultsHeading) resultsHeading.textContent = `Search Results for "${term}"`;
      if (queryText) queryText.textContent = term;
      if (emptyQueryText) emptyQueryText.textContent = term;
      if (viewAllLink) viewAllLink.href = `${window.routes?.search_url || '/search'}?q=${encodeURIComponent(term)}`;
      if (resetBtn) resetBtn.classList.remove('hidden');
    }

    const currencySymbol = popup.dataset.currencySymbol || '₹';

    function formatMoney(amount) {
      const num = Number(amount);
      if (isNaN(num)) return amount;
      return currencySymbol + ' ' + Math.round(num).toLocaleString('en-IN');
    }

    function renderProducts(products, term) {
      if (!resultsGrid) return;
      resultsGrid.innerHTML = '';

      if (!products.length) {
        if (emptyState) emptyState.style.display = 'block';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      products.forEach((product, idx) => {
        const card = document.createElement('a');
        card.className = 'search-popup__product-card';
        card.href = product.url;

        const bgModifier = idx % 3 === 0
          ? 'search-popup__product-media--tan'
          : (idx % 3 === 1 ? 'search-popup__product-media--white' : 'search-popup__product-media--sand');

        let priceHtml = `<span class="search-popup__price">${formatMoney(product.price)}</span>`;
        let discountHtml = '';

        if (product.compare_at_price_min && Number(product.compare_at_price_min) > Number(product.price)) {
          priceHtml += `<span class="search-popup__compare-price">MRP: ${formatMoney(product.compare_at_price_min)}</span>`;
          const disc = Math.round(((Number(product.compare_at_price_min) - Number(product.price)) / Number(product.compare_at_price_min)) * 100);
          if (disc > 0) {
            discountHtml = `<span class="search-popup__discount">${disc}% OFF</span>`;
          }
        }

        const imgUrl = product.image || product.featured_image?.url || '';

        card.innerHTML = `
          <div class="search-popup__product-media ${bgModifier}">
            ${imgUrl ? `<img src="${imgUrl}" alt="${product.title.replace(/"/g, '&quot;')}" loading="lazy" width="100" height="100">` : ''}
          </div>
          <div class="search-popup__product-info">
            <span class="search-popup__product-title">${product.title}</span>
            <div class="search-popup__price-row">${priceHtml}</div>
            ${discountHtml}
          </div>
        `;
        resultsGrid.appendChild(card);
      });
    }

    async function triggerSearch(rawTerm) {
      const term = rawTerm.trim();
      if (!term) {
        showBrowseView();
        return;
      }

      showResultsView(term);
      if (spinner) spinner.style.display = 'block';
      if (emptyState) emptyState.style.display = 'none';

      if (abortController) abortController.abort();
      abortController = new AbortController();

      try {
        const endpoint = `${window.routes?.predictive_search_url || '/search/suggest'}.json?q=${encodeURIComponent(term)}&resources[type]=product&resources[limit]=6`;
        const res = await fetch(endpoint, { signal: abortController.signal });
        if (!res.ok) throw new Error('Search request failed');
        const data = await res.json();
        const products = data?.resources?.results?.products || [];

        renderProducts(products, term);
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error('Search error:', err);
      } finally {
        if (spinner) spinner.style.display = 'none';
      }
    }

    // Input events
    input.addEventListener('focus', openPopup);
    input.addEventListener('click', openPopup);

    input.addEventListener('input', () => {
      const val = input.value;
      if (resetBtn) resetBtn.classList.toggle('hidden', !val.length);
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!val.trim()) {
          showBrowseView();
        } else {
          triggerSearch(val);
        }
      }, 200);
    });

    // Reset button
    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        input.value = '';
        input.focus();
        showBrowseView();
        resetBtn.classList.add('hidden');
      });
    }

    // Chip click -> fill and search immediately
    popup.querySelectorAll('[data-search-chip]').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        const term = chip.getAttribute('data-search-chip');
        if (term) {
          input.value = term;
          input.focus();
          triggerSearch(term);
        }
      });
    });

    // Close on outside click
    document.addEventListener('click', (event) => {
      if (!searchWrapper.contains(event.target)) {
        closePopup();
      }
    });

    // Close on Escape
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && popup.classList.contains('is-open')) {
        closePopup();
        input.blur();
      }
    });
  }

  document.addEventListener('shopify:section:load', (event) => {
    initializeLocationDialog(event.target);
    initializeCartCount();
    initializeSearchPopup(event.target);
  });

  initializeLocationDialog();
  initializeCartCount();
  initializeSearchPopup();
})();
