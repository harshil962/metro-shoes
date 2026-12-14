/**
 * Desktop Login Modal Script
 * Controls interactive phone entry, 6-digit OTP verification, countdown timer, and modal dialog lifecycle.
 */
(() => {
  function initializeDesktopLoginModal(root = document) {
    const dialog = root.querySelector?.('[data-desktop-login-dialog]') || document.querySelector('[data-desktop-login-dialog]');
    if (!dialog || dialog.dataset.loginModalReady === 'true') return;
    dialog.dataset.loginModalReady = 'true';

    const closeBtn = dialog.querySelector('[data-login-modal-close]');
    const stepPhone = dialog.querySelector('[data-login-step="phone"]');
    const stepOtp = dialog.querySelector('[data-login-step="otp"]');
    const phoneForm = dialog.querySelector('[data-login-phone-form]');
    const phoneInputWrap = dialog.querySelector('.desktop-login-dialog__input-container');
    const phoneInput = dialog.querySelector('[data-login-phone-input]');
    const phoneError = dialog.querySelector('[data-login-phone-error]');
    const defaultPhoneError = phoneError?.dataset?.defaultError || 'Please enter a valid mobile number';
    const otpForm = dialog.querySelector('[data-login-otp-form]');
    const otpBoxes = dialog.querySelectorAll('.desktop-login-dialog__otp-cell');
    const otpError = dialog.querySelector('[data-login-otp-error]');
    const otpSuccess = dialog.querySelector('[data-login-otp-success]');
    const targetPhoneSpan = dialog.querySelector('[data-login-target-phone]');
    const editPhoneBtn = dialog.querySelector('[data-login-edit-btn]');
    const timerDisplay = dialog.querySelector('[data-login-timer-display]');
    const secondsSpan = dialog.querySelector('[data-login-seconds]');
    const resendBtn = dialog.querySelector('[data-login-resend-btn]');

    let resendInterval = null;
    let countdown = 30;

    function showPhoneError(msg) {
      if (phoneError) {
        phoneError.textContent = msg || defaultPhoneError;
        phoneError.style.display = 'block';
      }
      if (phoneInputWrap) phoneInputWrap.classList.add('has-error');
      phoneInput?.setAttribute('aria-invalid', 'true');
    }

    function clearPhoneError() {
      if (phoneError) {
        phoneError.textContent = '';
        phoneError.style.display = 'none';
      }
      if (phoneInputWrap) phoneInputWrap.classList.remove('has-error');
      phoneInput?.removeAttribute('aria-invalid');
    }

    function openModal() {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
        resetToPhoneStep();
        setTimeout(() => {
          phoneInput?.focus();
        }, 100);
      }
    }

    function closeModal() {
      if (dialog.open) {
        dialog.close();
      }
      clearInterval(resendInterval);
    }

    function resetToPhoneStep() {
      if (stepPhone && stepOtp) {
        stepPhone.style.display = '';
        stepOtp.style.display = 'none';
      }
      const getOtpBtn = phoneForm?.querySelector('[data-login-get-otp]');
      if (getOtpBtn) getOtpBtn.classList.remove('is-loading');
      const verifyBtn = otpForm?.querySelector('[data-login-verify-btn]');
      if (verifyBtn) verifyBtn.classList.remove('is-loading');

      clearPhoneError();
      if (otpError) {
        otpError.textContent = '';
        otpError.style.display = 'none';
      }
      if (otpSuccess) {
        otpSuccess.textContent = '';
        otpSuccess.style.display = 'none';
      }
      otpBoxes.forEach((box) => {
        box.value = '';
      });
      clearInterval(resendInterval);
    }

    function startTimer() {
      countdown = 30;
      if (timerDisplay) timerDisplay.style.display = '';
      if (resendBtn) resendBtn.style.display = 'none';
      if (secondsSpan) secondsSpan.textContent = countdown;

      clearInterval(resendInterval);
      resendInterval = setInterval(() => {
        countdown -= 1;
        if (secondsSpan) secondsSpan.textContent = countdown;

        if (countdown <= 0) {
          clearInterval(resendInterval);
          if (timerDisplay) timerDisplay.style.display = 'none';
          if (resendBtn) resendBtn.style.display = '';
        }
      }, 1000);
    }

    dialog._openModal = openModal;

    // Attach open triggers across the document with resilient delegation
    if (!document.__loginModalDelegatedBound) {
      document.__loginModalDelegatedBound = true;
      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-login-open]');
        if (!trigger) return;
        event.preventDefault();
        event.stopPropagation();
        const activeDialog = document.querySelector('[data-desktop-login-dialog]');
        if (activeDialog && typeof activeDialog._openModal === 'function') {
          activeDialog._openModal();
        } else if (activeDialog && typeof activeDialog.showModal === 'function' && !activeDialog.open) {
          activeDialog.showModal();
        }
      });
    }

    // Close button & backdrop handling
    closeBtn?.addEventListener('click', closeModal);
    dialog.addEventListener('cancel', () => {
      clearInterval(resendInterval);
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeModal();
    });

    // Format phone input to 10 digits
    phoneInput?.addEventListener('input', () => {
      phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
      clearPhoneError();
    });

    phoneInput?.addEventListener('blur', () => {
      const phoneVal = phoneInput.value.trim();
      if (phoneVal && !/^[0-9]{10}$/.test(phoneVal)) {
        showPhoneError();
      }
    });

    // Step 1: Submit Phone number -> GET OTP
    phoneForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const phoneVal = phoneInput?.value.trim() || '';

      if (!/^[0-9]{10}$/.test(phoneVal)) {
        showPhoneError();
        phoneInput?.focus();
        return;
      }

      clearPhoneError();

      const getOtpBtn = phoneForm.querySelector('[data-login-get-otp]');
      if (getOtpBtn) getOtpBtn.classList.add('is-loading');

      // Simulate sending OTP request
      setTimeout(() => {
        if (getOtpBtn) getOtpBtn.classList.remove('is-loading');

        // Transition to OTP step
        if (targetPhoneSpan) {
          targetPhoneSpan.textContent = `+91 ${phoneVal.slice(0, 5)} ${phoneVal.slice(5)}`;
        }

        if (stepPhone && stepOtp) {
          stepPhone.style.display = 'none';
          stepOtp.style.display = '';
        }

        startTimer();
        setTimeout(() => {
          otpBoxes[0]?.focus();
        }, 100);
      }, 700);
    });

    // Edit Phone button -> Back to step 1
    editPhoneBtn?.addEventListener('click', () => {
      if (stepPhone && stepOtp) {
        stepOtp.style.display = 'none';
        stepPhone.style.display = '';
      }
      phoneInput?.focus();
    });

    // Resend OTP
    resendBtn?.addEventListener('click', () => {
      startTimer();
      if (otpSuccess) {
        otpSuccess.textContent = 'A new OTP has been sent to your mobile number.';
        otpSuccess.style.display = 'block';
        setTimeout(() => {
          otpSuccess.style.display = 'none';
        }, 3000);
      }
    });

    // OTP Inputs navigation
    otpBoxes.forEach((box, index) => {
      box.addEventListener('input', (e) => {
        const val = e.target.value.replace(/\D/g, '');
        e.target.value = val ? val[val.length - 1] : '';

        if (otpError) {
          otpError.textContent = '';
          otpError.style.display = 'none';
        }

        if (e.target.value && index < otpBoxes.length - 1) {
          otpBoxes[index + 1].focus();
        }
      });

      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && index > 0) {
          otpBoxes[index - 1].focus();
        }
      });

      box.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData).getData('text');
        const digits = pasted.replace(/\D/g, '').slice(0, 6);

        digits.split('').forEach((digit, i) => {
          if (otpBoxes[i]) {
            otpBoxes[i].value = digit;
          }
        });

        const nextIndex = Math.min(digits.length, otpBoxes.length - 1);
        otpBoxes[nextIndex]?.focus();
      });
    });

    // Step 2: Submit OTP Verification
    otpForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      let enteredOtp = '';
      otpBoxes.forEach((box) => {
        enteredOtp += box.value.trim();
      });

      if (enteredOtp.length < 6) {
        if (otpError) {
          otpError.textContent = 'Please enter the complete 6-digit OTP.';
          otpError.style.display = 'block';
        }
        return;
      }

      const verifyBtn = otpForm.querySelector('[data-login-verify-btn]');
      if (verifyBtn) verifyBtn.classList.add('is-loading');

      setTimeout(() => {
        if (verifyBtn) verifyBtn.classList.remove('is-loading');

        // Verification feedback
        if (otpSuccess) {
          otpSuccess.textContent = 'Verification successful! Logging in...';
          otpSuccess.style.display = 'block';
        }

        setTimeout(() => {
          closeModal();
          // Redirect to homepage after login
          const homepageUrl = dialog.dataset.homeUrl || window.Shopify?.routes?.root || '/';
          window.location.href = homepageUrl;
        }, 1000);
      }, 700);
    });

    // Auto-open modal after page loading completes
    function setupAutoOpenAfterLoading() {
      if (dialog.dataset.autoOpen === 'false') return;
      if (window.Shopify && Shopify.designMode) return;

      try {
        if (sessionStorage.getItem('metro_login_auto_opened') === 'true') {
          return;
        }
      } catch (e) {}

      let autoOpened = false;
      const doAutoOpen = () => {
        if (autoOpened) return;
        autoOpened = true;
        const delay = (parseFloat(dialog.dataset.autoOpenDelay) || 0.8) * 1000;
        setTimeout(() => {
          if (!dialog.open) {
            openModal();
            try {
              sessionStorage.setItem('metro_login_auto_opened', 'true');
            } catch (e) {}
          }
        }, delay);
      };

      document.addEventListener('page-loader:hidden', doAutoOpen, { once: true });

      // Fallback if page loader is not present or already completed
      const pageLoader = document.querySelector('[data-page-loader]');
      if (!pageLoader || pageLoader.classList.contains('is-hidden')) {
        if (document.readyState === 'complete') {
          doAutoOpen();
        } else {
          window.addEventListener('load', doAutoOpen, { once: true });
        }
      }
    }

    setupAutoOpenAfterLoading();
  }

  // Lifecycle initialization
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initializeDesktopLoginModal());
  } else {
    initializeDesktopLoginModal();
  }

  document.addEventListener('shopify:section:load', (event) => {
    initializeDesktopLoginModal(event.target);
  });
})();
