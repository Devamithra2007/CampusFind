/**
 * CAMPUSFIND - REPORT PAGES JAVASCRIPT (js/report.js)
 * Clean, aligned, client-side interactions for Report Lost & Report Found pages.
 * Handles drag-and-drop image upload, preview & removal, dynamic "Other" location,
 * live character counter, comprehensive validation, and simulated submission.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Sync navbar authentication UI from auth.js if available
  if (window.CampusFindAuth && typeof window.CampusFindAuth.updateNavbarAuthUI === 'function') {
    window.CampusFindAuth.updateNavbarAuthUI();
  }

  initReportForm();
});

function initReportForm() {
  const form = document.getElementById('report-item-form');
  if (!form) return;

  const isLostPage = form.getAttribute('data-report-type') === 'lost';

  // --- 1. Date Input Setup (No future dates allowed) ---
  const dateInput = document.getElementById('item-date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('max', today);
    dateInput.value = today; // default to today for user convenience
  }

  // --- 2. Image Drag & Drop and Preview ---
  initImageUpload();

  // --- 3. Dynamic "Other" Location Toggle ---
  initLocationField();

  // --- 4. Live Character Counter for Description ---
  initDescriptionCounter();

  // --- 5. Real-Time Field Validation Setup ---
  initFieldValidation(isLostPage);

  // --- 6. Form Submission Handling ---
  initFormSubmit(form, isLostPage);
}

/**
 * Handles image drag-and-drop, file browsing, format & size validation, preview, and removal
 */
function initImageUpload() {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('item-photo-input');
  const previewWrapper = document.getElementById('image-preview-wrapper');
  const previewImage = document.getElementById('preview-image');
  const previewName = document.getElementById('preview-name');
  const previewSize = document.getElementById('preview-size');
  const removeBtn = document.getElementById('btn-remove-photo');
  const feedbackEl = document.getElementById('photo-feedback');

  if (!dropZone || !fileInput) return;

  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];

  // Prevent browser default open behaviors on drag events
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  });

  // Visual cues on dragover
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      dropZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      dropZone.classList.remove('dragover');
    });
  });

  // Handle dropped file
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files && files.length > 0) {
      handleImageFile(files[0]);
    }
  });

  // Keyboard accessibility for drop zone
  dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  // Handle browsed file selection
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      handleImageFile(fileInput.files[0]);
    }
  });

  // Remove photo button
  if (removeBtn) {
    removeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      clearImagePreview();
    });
  }

  function handleImageFile(file) {
    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      showPhotoError('Please upload a JPG or PNG image smaller than 5 MB.');
      return;
    }

    // Validate file size
    if (file.size > MAX_SIZE_BYTES) {
      showPhotoError('Image file is too large. Maximum file size is 5 MB.');
      return;
    }

    // Clear previous error
    clearPhotoFeedback();

    // Read file and render preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (previewImage) previewImage.src = e.target.result;
      if (previewName) previewName.textContent = file.name;
      if (previewSize) previewSize.textContent = formatFileSize(file.size);

      dropZone.style.display = 'none';
      if (previewWrapper) previewWrapper.classList.add('active');
    };
    reader.readAsDataURL(file);
  }

  function clearImagePreview() {
    fileInput.value = '';
    if (previewImage) previewImage.src = '';
    if (previewWrapper) previewWrapper.classList.remove('active');
    dropZone.style.display = 'flex';
    clearPhotoFeedback();
  }

  function showPhotoError(msg) {
    if (!feedbackEl) return;
    feedbackEl.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
      <span>${msg}</span>
    `;
    feedbackEl.className = 'field-feedback error';
  }

  function clearPhotoFeedback() {
    if (!feedbackEl) return;
    feedbackEl.innerHTML = '';
    feedbackEl.className = 'field-feedback';
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }
}

/**
 * Location dropdown with dynamic "Other" custom location field
 */
function initLocationField() {
  const locationSelect = document.getElementById('item-location');
  const otherGroup = document.getElementById('other-location-group');
  const otherInput = document.getElementById('item-location-other');

  if (!locationSelect || !otherGroup) return;

  locationSelect.addEventListener('change', () => {
    if (locationSelect.value === 'Other') {
      otherGroup.classList.add('active');
      if (otherInput) {
        otherInput.focus();
        otherInput.setAttribute('required', 'required');
      }
    } else {
      otherGroup.classList.remove('active');
      if (otherInput) {
        otherInput.removeAttribute('required');
        otherInput.value = '';
        clearFieldFeedback(otherInput);
      }
    }
  });
}

/**
 * Live character counter for description (0 / 300 characters)
 */
function initDescriptionCounter() {
  const descTextarea = document.getElementById('item-description');
  const counterEl = document.getElementById('desc-char-count');

  if (!descTextarea || !counterEl) return;

  descTextarea.addEventListener('input', () => {
    const len = descTextarea.value.length;
    counterEl.textContent = `${len} / 300 characters`;

    counterEl.classList.remove('limit-near', 'limit-reached');
    if (len >= 300) {
      counterEl.classList.add('limit-reached');
    } else if (len >= 260) {
      counterEl.classList.add('limit-near');
    }
  });
}

/**
 * Setup inline validation for individual fields on blur and input
 */
function initFieldValidation(isLostPage) {
  const nameInput = document.getElementById('item-name');
  const categorySelect = document.getElementById('item-category');
  const dateInput = document.getElementById('item-date');
  const locationSelect = document.getElementById('item-location');
  const otherLocationInput = document.getElementById('item-location-other');
  const descTextarea = document.getElementById('item-description');

  if (nameInput) {
    nameInput.addEventListener('blur', () => validateName(nameInput));
    nameInput.addEventListener('input', () => {
      if (nameInput.classList.contains('input-error')) validateName(nameInput);
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener('change', () => validateCategory(categorySelect));
  }

  if (dateInput) {
    dateInput.addEventListener('change', () => validateDate(dateInput, isLostPage));
    dateInput.addEventListener('blur', () => validateDate(dateInput, isLostPage));
  }

  if (locationSelect) {
    locationSelect.addEventListener('change', () => validateLocation(locationSelect));
  }

  if (otherLocationInput) {
    otherLocationInput.addEventListener('blur', () => validateOtherLocation(otherLocationInput));
    otherLocationInput.addEventListener('input', () => {
      if (otherLocationInput.classList.contains('input-error')) validateOtherLocation(otherLocationInput);
    });
  }

  if (descTextarea) {
    descTextarea.addEventListener('blur', () => validateDescription(descTextarea));
    descTextarea.addEventListener('input', () => {
      if (descTextarea.classList.contains('input-error')) validateDescription(descTextarea);
    });
  }
}

// Field Validators
function validateName(input) {
  const val = input.value.trim();
  if (!val) {
    setFieldError(input, 'Please enter the item name.');
    return false;
  }
  if (val.length < 3) {
    setFieldError(input, 'Item name must be at least 3 characters.');
    return false;
  }
  setFieldSuccess(input, 'Looks good');
  return true;
}

function validateCategory(select) {
  if (!select.value || select.value === '') {
    setFieldError(select, 'Please select an item category.');
    return false;
  }
  setFieldSuccess(select, 'Category selected');
  return true;
}

function validateDate(input, isLostPage) {
  const val = input.value;
  if (!val) {
    setFieldError(input, `Please select the date ${isLostPage ? 'lost' : 'found'}.`);
    return false;
  }

  const selectedDate = new Date(val);
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  if (selectedDate > today) {
    setFieldError(input, 'Date cannot be in the future.');
    return false;
  }

  setFieldSuccess(input, 'Valid date');
  return true;
}

function validateLocation(select) {
  if (!select.value || select.value === '') {
    setFieldError(select, 'Please select where the item was located.');
    return false;
  }
  setFieldSuccess(select, 'Location selected');
  return true;
}

function validateOtherLocation(input) {
  const select = document.getElementById('item-location');
  if (select && select.value === 'Other') {
    const val = input.value.trim();
    if (!val) {
      setFieldError(input, 'Please describe the campus location.');
      return false;
    }
    if (val.length < 3) {
      setFieldError(input, 'Location details must be at least 3 characters.');
      return false;
    }
    setFieldSuccess(input, 'Location specified');
    return true;
  }
  return true;
}

function validateDescription(textarea) {
  const val = textarea.value.trim();
  if (!val) {
    setFieldError(textarea, 'Please provide a brief description.');
    return false;
  }
  if (val.length < 10) {
    setFieldError(textarea, 'Please provide at least 10 characters describing the item.');
    return false;
  }
  setFieldSuccess(textarea, 'Description recorded');
  return true;
}

// Helpers for inline feedback rendering
function setFieldError(el, message) {
  el.classList.remove('input-success');
  el.classList.add('input-error');

  const group = el.closest('.report-form-group');
  if (!group) return;

  let feedback = group.querySelector('.field-feedback');
  if (!feedback) {
    feedback = document.createElement('div');
    feedback.className = 'field-feedback';
    group.appendChild(feedback);
  }

  feedback.className = 'field-feedback error';
  feedback.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
    <span>${message}</span>
  `;
}

function setFieldSuccess(el, message = '') {
  el.classList.remove('input-error');
  el.classList.add('input-success');

  const group = el.closest('.report-form-group');
  if (!group) return;

  let feedback = group.querySelector('.field-feedback');
  if (!feedback) {
    feedback = document.createElement('div');
    feedback.className = 'field-feedback';
    group.appendChild(feedback);
  }

  feedback.className = 'field-feedback success';
  feedback.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
    <span>${message}</span>
  `;
}

function clearFieldFeedback(el) {
  el.classList.remove('input-error', 'input-success');
  const group = el.closest('.report-form-group');
  if (group) {
    const feedback = group.querySelector('.field-feedback');
    if (feedback) {
      feedback.innerHTML = '';
      feedback.className = 'field-feedback';
    }
  }
}

/**
 * Handles Form Submission, Full Validation, and Simulated Success State
 */
function initFormSubmit(form, isLostPage) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('item-name');
    const categorySelect = document.getElementById('item-category');
    const dateInput = document.getElementById('item-date');
    const locationSelect = document.getElementById('item-location');
    const otherLocationInput = document.getElementById('item-location-other');
    const descTextarea = document.getElementById('item-description');
    const submitBtn = document.getElementById('btn-submit-report');

    // Run all validations
    const isNameValid = validateName(nameInput);
    const isCatValid = validateCategory(categorySelect);
    const isDateValid = validateDate(dateInput, isLostPage);
    const isLocValid = validateLocation(locationSelect);
    const isOtherLocValid = validateOtherLocation(otherLocationInput);
    const isDescValid = validateDescription(descTextarea);

    const isFormValid = isNameValid && isCatValid && isDateValid && isLocValid && isOtherLocValid && isDescValid;

    if (!isFormValid) {
      // Focus on first invalid input
      const firstInvalid = form.querySelector('.input-error');
      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Set loading state on submit button
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="spin-icon">
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
          <path d="M12 2a10 10 0 0 1 10 10"></path>
        </svg>
        <span>Submitting Report...</span>
      `;
    }

    const apiBase = (window.CampusFindAuth && window.CampusFindAuth.API_BASE_URL) ||
      (window.location.protocol.startsWith('http') ? `${window.location.origin}/api` : 'http://localhost:5000/api');
    const endpoint = isLostPage ? `${apiBase}/lost-items` : `${apiBase}/found-items`;

    // Collect all form data
    const timeInput = document.getElementById('item-time');
    const identifyingInput = document.getElementById('item-identifying');
    const valueInput = document.getElementById('item-value');
    const storageSelect = document.getElementById('item-storage');
    const photoFileInput = document.getElementById('item-photo-input');
    const contactMethodRadio = form.querySelector('input[name="contactMethod"]:checked');

    const formData = new FormData();
    formData.append('item_name', nameInput.value.trim());
    formData.append('category', categorySelect.value);
    formData.append(isLostPage ? 'date_lost' : 'date_found', dateInput.value);
    if (timeInput && timeInput.value) {
      formData.append(isLostPage ? 'time_lost' : 'time_found', timeInput.value);
    }
    formData.append('location', locationSelect.value);
    if (locationSelect.value === 'Other' && otherLocationInput && otherLocationInput.value.trim()) {
      formData.append('location_other', otherLocationInput.value.trim());
    }
    formData.append('description', descTextarea.value.trim());
    if (identifyingInput && identifyingInput.value.trim()) {
      formData.append('identifying_details', identifyingInput.value.trim());
    }
    if (isLostPage && valueInput && valueInput.value.trim()) {
      formData.append('approximate_value', valueInput.value.trim());
    }
    if (!isLostPage && storageSelect) {
      formData.append('current_location', storageSelect.value);
    }
    if (contactMethodRadio) {
      formData.append('contact_method', contactMethodRadio.value);
    }
    if (photoFileInput && photoFileInput.files && photoFileInput.files.length > 0) {
      formData.append('image', photoFileInput.files[0]);
    }

    // Get auth token if available
    const session = window.CampusFindAuth && typeof window.CampusFindAuth.getSession === 'function'
      ? window.CampusFindAuth.getSession()
      : null;
    const headers = {};
    if (session && session.token) {
      headers['Authorization'] = `Bearer ${session.token}`;
    }

    (async () => {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: formData
        });

        const data = await response.json();

        if (response.ok && data.success) {
          showSuccessScreen(data.ticketId || `CF-2026-${isLostPage ? 'L' : 'F'}${data.itemId || Math.floor(1000 + Math.random() * 9000)}`, isLostPage);
          if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
            window.CampusFindAuth.showToast(
              isLostPage ? 'Lost Report Filed' : 'Found Report Filed',
              `Reference #${data.ticketId || data.itemId} registered into campus database.`,
              'success'
            );
          }
        } else {
          const errMsg = data.message || 'Could not submit report. Please review your entries.';
          if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
            window.CampusFindAuth.showToast('Submission Error', errMsg, 'error');
          } else {
            alert(errMsg);
          }
        }
      } catch (networkErr) {
        console.error('Backend submission error:', networkErr);
        const errMsg = 'Could not connect to CampusFind server. Please ensure the backend is running.';
        if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
          window.CampusFindAuth.showToast('Submission Failed', errMsg, 'error');
        } else {
          alert(errMsg);
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = isLostPage ? 'Submit Lost Report' : 'Submit Found Report';
        }
      }
    })();
  });
}

function showSuccessScreen(ticketId, isLostPage) {
  const overlay = document.getElementById('success-screen-overlay');
  const ticketPill = document.getElementById('success-ticket-id');
  if (!overlay) return;

  if (ticketPill) {
    ticketPill.textContent = `Report Reference: #${ticketId}`;
  }

  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Keyboard accessibility: close on Escape
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);
}

// Add simple CSS spin animation for submit loader
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .spin-icon {
    animation: spin 0.8s linear infinite;
  }
`;
document.head.appendChild(styleSheet);
