/**
 * CAMPUSFIND - FORM VALIDATION MODULE (validation.js)
 * Comprehensive client-side validation, regex rules, password strength meter,
 * and DOM error/success styling handlers.
 */

// --- Regular Expression Rules ---
const VALIDATION_PATTERNS = {
  // Standard RFC 5322 compatible email regex
  EMAIL: /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/,
  
  // Preferable campus email domain (.edu or containing campus/college/uni)
  CAMPUS_EMAIL: /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?(edu|ac\.[a-z]{2}|college\.edu|university\.edu)$/i,
  
  // Name: At least 3 chars, letters, apostrophes, hyphens, and spaces only
  NAME: /^[a-zA-ZÀ-ÿ\s'.-]{3,60}$/,
  
  // Student/Staff ID: Min 3 chars alphanumeric with optional dashes
  CAMPUS_ID: /^[a-zA-Z0-9-_]{3,25}$/,
  
  // Password rules
  PASSWORD_UPPER: /[A-Z]/,
  PASSWORD_LOWER: /[a-z]/,
  PASSWORD_NUMBER: /[0-9]/,
  PASSWORD_SPECIAL: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/
};

/**
 * Validates an email address.
 * Returns an object: { isValid: boolean, message: string, isCampusEmail: boolean }
 */
function validateEmail(email, requireCampusDomain = false) {
  const trimmed = email ? email.trim() : '';
  
  if (!trimmed) {
    return { isValid: false, message: 'Campus email address is required.' };
  }
  
  if (!VALIDATION_PATTERNS.EMAIL.test(trimmed)) {
    return { isValid: false, message: 'Please enter a valid email format (e.g., student@college.edu).' };
  }

  const isCampus = VALIDATION_PATTERNS.CAMPUS_EMAIL.test(trimmed);
  if (requireCampusDomain && !isCampus) {
    return { 
      isValid: false, 
      message: 'Please use an official campus email address (e.g., username@college.edu).' 
    };
  }

  return { 
    isValid: true, 
    message: isCampus ? 'Official campus email verified.' : 'Valid email format.',
    isCampusEmail: isCampus 
  };
}

/**
 * Validates a user's full name.
 */
function validateFullName(name) {
  const trimmed = name ? name.trim() : '';
  if (!trimmed) {
    return { isValid: false, message: 'Full name is required.' };
  }
  if (trimmed.length < 3) {
    return { isValid: false, message: 'Full name must be at least 3 characters long.' };
  }
  if (!VALIDATION_PATTERNS.NAME.test(trimmed)) {
    return { isValid: false, message: 'Name should contain alphabetic letters and spaces only.' };
  }
  return { isValid: true, message: 'Looks good!' };
}

/**
 * Validates a student or staff campus ID.
 */
function validateCampusId(id) {
  const trimmed = id ? id.trim() : '';
  if (!trimmed) {
    return { isValid: false, message: 'Student or Staff ID is required.' };
  }
  if (!VALIDATION_PATTERNS.CAMPUS_ID.test(trimmed)) {
    return { isValid: false, message: 'ID should contain letters, numbers, or hyphens (min 3 chars).' };
  }
  return { isValid: true, message: 'Valid campus ID format.' };
}

/**
 * Calculates password strength and validates complex security rules.
 * Returns { score: 0-4, level: 'weak'|'fair'|'good'|'strong', checks: {...}, isValid: boolean, message: string }
 */
function evaluatePassword(password) {
  const val = password || '';
  
  const checks = {
    minLen: val.length >= 8,
    hasUpper: VALIDATION_PATTERNS.PASSWORD_UPPER.test(val),
    hasLower: VALIDATION_PATTERNS.PASSWORD_LOWER.test(val),
    hasNumber: VALIDATION_PATTERNS.PASSWORD_NUMBER.test(val),
    hasSpecial: VALIDATION_PATTERNS.PASSWORD_SPECIAL.test(val)
  };

  // Calculate score (0 to 4)
  let score = 0;
  if (checks.minLen) score++;
  if (checks.hasUpper && checks.hasLower) score++;
  if (checks.hasNumber) score++;
  if (checks.hasSpecial) score++;

  let level = 'weak';
  if (score >= 4) level = 'strong';
  else if (score === 3) level = 'good';
  else if (score === 2) level = 'fair';
  else level = 'weak';

  // Overall validation requirement for registration
  const isValid = checks.minLen && checks.hasUpper && checks.hasLower && checks.hasNumber && checks.hasSpecial;

  let message = '';
  if (!val) {
    message = 'Password is required (min 8 characters).';
  } else if (!checks.minLen) {
    message = 'Password must be at least 8 characters long.';
  } else if (!isValid) {
    message = 'Include uppercase, lowercase, number, and special character.';
  } else {
    message = 'Strong, secure password!';
  }

  return {
    score,
    level,
    checks,
    isValid,
    message
  };
}

/**
 * Validates confirm password against original password.
 */
function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return { isValid: false, message: 'Please re-enter your password to confirm.' };
  }
  if (password !== confirmPassword) {
    return { isValid: false, message: 'Passwords do not match. Please check again.' };
  }
  return { isValid: true, message: 'Passwords match!' };
}

/**
 * DOM Helper: Shows error message and applies error class to form group.
 */
function showInputError(inputEl, message) {
  if (!inputEl) return;
  const formGroup = inputEl.closest('.form-group');
  if (!formGroup) return;

  formGroup.classList.remove('has-success');
  formGroup.classList.add('has-error');

  let feedbackEl = formGroup.querySelector('.form-feedback.error-msg');
  if (!feedbackEl) {
    feedbackEl = document.createElement('div');
    feedbackEl.className = 'form-feedback error-msg';
    formGroup.appendChild(feedbackEl);
  }
  
  feedbackEl.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="12" y1="8" x2="12" y2="12"></line>
      <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
    <span>${message}</span>
  `;
  feedbackEl.style.display = 'flex';

  const successEl = formGroup.querySelector('.form-feedback.success-msg');
  if (successEl) successEl.style.display = 'none';
}

/**
 * DOM Helper: Shows success state and optional helper message.
 */
function showInputSuccess(inputEl, message = '') {
  if (!inputEl) return;
  const formGroup = inputEl.closest('.form-group');
  if (!formGroup) return;

  formGroup.classList.remove('has-error');
  formGroup.classList.add('has-success');

  const errorEl = formGroup.querySelector('.form-feedback.error-msg');
  if (errorEl) errorEl.style.display = 'none';

  if (message) {
    let successEl = formGroup.querySelector('.form-feedback.success-msg');
    if (!successEl) {
      successEl = document.createElement('div');
      successEl.className = 'form-feedback success-msg';
      formGroup.appendChild(successEl);
    }
    successEl.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span>${message}</span>
    `;
    successEl.style.display = 'flex';
  }
}

/**
 * DOM Helper: Clears error and success classes on a form group.
 */
function clearInputFeedback(inputEl) {
  if (!inputEl) return;
  const formGroup = inputEl.closest('.form-group');
  if (!formGroup) return;

  formGroup.classList.remove('has-error', 'has-success');
  const errorEl = formGroup.querySelector('.form-feedback.error-msg');
  if (errorEl) errorEl.style.display = 'none';
  const successEl = formGroup.querySelector('.form-feedback.success-msg');
  if (successEl) successEl.style.display = 'none';
}

/**
 * Updates the visual password strength indicator in the registration form.
 */
function updatePasswordStrengthUI(passwordVal, containerEl) {
  if (!containerEl) return;

  const result = evaluatePassword(passwordVal);

  // Remove existing strength classes
  containerEl.classList.remove('strength-weak', 'strength-fair', 'strength-good', 'strength-strong');

  if (passwordVal.length > 0) {
    containerEl.classList.add(`strength-${result.level}`);
  }

  const statusTextEl = containerEl.querySelector('.strength-status-text');
  if (statusTextEl) {
    statusTextEl.textContent = passwordVal ? result.level.toUpperCase() : 'ENTER PASSWORD';
  }

  // Update check items
  const updateItem = (selector, isMet) => {
    const el = containerEl.querySelector(selector);
    if (!el) return;
    if (isMet) {
      el.classList.add('met');
      const icon = el.querySelector('svg');
      if (icon) icon.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
    } else {
      el.classList.remove('met');
      const icon = el.querySelector('svg');
      if (icon) icon.innerHTML = '<circle cx="12" cy="12" r="10"></circle>';
    }
  };

  updateItem('[data-crit="minLen"]', result.checks.minLen);
  updateItem('[data-crit="hasUpper"]', result.checks.hasUpper);
  updateItem('[data-crit="hasLower"]', result.checks.hasLower);
  updateItem('[data-crit="hasNumber"]', result.checks.hasNumber);
  updateItem('[data-crit="hasSpecial"]', result.checks.hasSpecial);

  return result;
}

// Export to global scope for browser usage
window.CampusFindValidation = {
  PATTERNS: VALIDATION_PATTERNS,
  validateEmail,
  validateFullName,
  validateCampusId,
  evaluatePassword,
  validateConfirmPassword,
  showInputError,
  showInputSuccess,
  clearInputFeedback,
  updatePasswordStrengthUI
};
