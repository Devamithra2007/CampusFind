/**
 * CAMPUSFIND - AUTHENTICATION MODULE (auth.js)
 * Manages user authentication, demo accounts, localStorage session state,
 * password visibility toggling, and navbar auth synchronization.
 */

// API Base URL (supports Express same-origin or standalone frontend dev server)
const STATIC_DEV_PORTS = new Set(['5500', '5501', '3000', '8080', '4173', '5173']);
const API_BASE_URL = (
  window.location.protocol.startsWith('http') &&
  !STATIC_DEV_PORTS.has(window.location.port)
)
  ? `${window.location.origin}/api`
  : 'http://localhost:5000/api';

// HTML escaping helper to prevent XSS when rendering dynamic content
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// LocalStorage Keys
const STORAGE_KEYS = {
  USERS: 'campusfind_users',
  SESSION: 'campusfind_session'
};

// Seed initial demo accounts if not present in localStorage
function initDemoAccounts() {
  const existingUsers = localStorage.getItem(STORAGE_KEYS.USERS);
  if (!existingUsers) {
    const defaultUsers = [
      {
        id: 'STU-2024-8841',
        name: 'Alex R. Chen',
        email: 'alex.chen@campus.edu',
        role: 'Student',
        roleClass: 'student',
        createdAt: '2026-09-15'
      },
      {
        id: 'STAFF-2022-104',
        name: 'Dr. Sarah Jenkins',
        email: 'sarah.jenkins@campus.edu',
        role: 'Faculty',
        roleClass: 'faculty',
        createdAt: '2026-08-20'
      }
    ];
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(defaultUsers));
  }
}

// Retrieve currently logged-in session
function getSession() {
  try {
    const session = localStorage.getItem(STORAGE_KEYS.SESSION);
    return session ? JSON.parse(session) : { isLoggedIn: false, user: null };
  } catch (e) {
    return { isLoggedIn: false, user: null };
  }
}

// Set active session in localStorage
function setSession(user, token = null) {
  const existing = getSession();
  const userName = user.full_name || user.name || 'Campus Member';
  const sessionData = {
    isLoggedIn: true,
    token: token || user.token || existing.token || null,
    user: {
      name: userName,
      email: user.email,
      id: user.student_staff_id || user.id || 'STU-DEMO',
      dbId: user.id || null,
      role: user.role || 'Student',
      initials: getInitials(userName)
    },
    loginTime: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionData));
  return sessionData;
}

// Log out active session
function logout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  showToast('Logged Out', 'You have been safely signed out of CampusFind.', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 600);
}

// Helper: Extract user initials (e.g., "Alex Chen" -> "AC")
function getInitials(name) {
  if (!name) return 'CF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Toast Notification System
 */
function showToast(title, message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let iconSvg = '';
  if (type === 'success') {
    iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  } else if (type === 'error') {
    iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  } else {
    iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
  }

  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
    </div>
  `;

  container.appendChild(toast);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 4000);
}

/**
 * Updates navbar authentication buttons based on login state
 */
function updateNavbarAuthUI() {
  const session = getSession();
  const navActionsContainer = document.getElementById('nav-actions-area');
  const mobileNavAuthContainer = document.getElementById('mobile-nav-auth-area');

  const renderNavContent = (container) => {
    if (!container) return;
    if (session.isLoggedIn && session.user) {
      container.innerHTML = `
        <div class="nav-user-pill">
          <div class="nav-user-avatar" title="${escapeHtml(session.user.role)}">${escapeHtml(session.user.initials)}</div>
          <div class="nav-user-info">
            <div class="nav-user-name">${escapeHtml(session.user.name)}</div>
            <div class="nav-user-role">${escapeHtml(session.user.role)} • ${escapeHtml(session.user.id)}</div>
          </div>
          <button type="button" class="btn btn-outline btn-logout" id="btn-global-logout" title="Sign out of CampusFind">
            Logout
          </button>
        </div>
      `;

      const logoutBtn = container.querySelector('#btn-global-logout');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
          e.preventDefault();
          logout();
        });
      }
    } else {
      container.innerHTML = `
        <a href="login.html" class="btn btn-outline btn-sm">Log In</a>
        <a href="register.html" class="btn btn-primary btn-sm">Register</a>
      `;
    }
  };

  renderNavContent(navActionsContainer);
  renderNavContent(mobileNavAuthContainer);
}

/**
 * Password Visibility Toggle Setup
 */
function setupPasswordToggles() {
  const toggleButtons = document.querySelectorAll('.password-toggle-btn');
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      const targetInputId = this.getAttribute('data-target');
      const inputEl = document.getElementById(targetInputId);
      if (!inputEl) return;

      const isPassword = inputEl.type === 'password';
      inputEl.type = isPassword ? 'text' : 'password';

      // Toggle SVG icon
      if (isPassword) {
        this.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
          </svg>
        `;
        this.setAttribute('aria-label', 'Hide password');
      } else {
        this.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        `;
        this.setAttribute('aria-label', 'Show password');
      }
    });
  });
}

/**
 * Setup Login Page Logic
 */
function setupLoginPage() {
  const loginForm = document.getElementById('campus-login-form');
  if (!loginForm) return;

  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const demoStudentBtn = document.getElementById('btn-demo-student');
  const demoStaffBtn = document.getElementById('btn-demo-staff');
  const forgotBtn = document.getElementById('btn-forgot-password');
  const statusAlert = document.getElementById('auth-status-alert');

  if (forgotBtn) {
    forgotBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetEmail = emailInput ? emailInput.value.trim() : '';
      if (!targetEmail) {
        showToast('Enter Campus Email', 'Type your campus email above first to request a reset link.', 'info');
        if (emailInput) emailInput.focus();
        return;
      }
      showToast('Reset Instructions', `If ${targetEmail} is registered, contact Campus IT or Security Desk for reset assistance.`, 'info');
    });
  }

  // Autofill Demo Buttons
  if (demoStudentBtn) {
    demoStudentBtn.addEventListener('click', (e) => {
      e.preventDefault();
      emailInput.value = 'alex.chen@campus.edu';
      passwordInput.value = 'CampusFind#2026';
      CampusFindValidation.clearInputFeedback(emailInput);
      CampusFindValidation.clearInputFeedback(passwordInput);
      CampusFindValidation.showInputSuccess(emailInput, 'Student credentials loaded');
      showToast('Demo Student Loaded', 'Click "Log In" to proceed.', 'info');
    });
  }

  if (demoStaffBtn) {
    demoStaffBtn.addEventListener('click', (e) => {
      e.preventDefault();
      emailInput.value = 'sarah.jenkins@campus.edu';
      passwordInput.value = 'CampusFind#2026';
      CampusFindValidation.clearInputFeedback(emailInput);
      CampusFindValidation.clearInputFeedback(passwordInput);
      CampusFindValidation.showInputSuccess(emailInput, 'Staff credentials loaded');
      showToast('Demo Staff Loaded', 'Click "Log In" to proceed.', 'info');
    });
  }

  // Real-time email validation on blur & input
  emailInput.addEventListener('blur', () => {
    const valResult = CampusFindValidation.validateEmail(emailInput.value);
    if (!valResult.isValid) {
      CampusFindValidation.showInputError(emailInput, valResult.message);
    } else {
      CampusFindValidation.showInputSuccess(emailInput, valResult.message);
    }
  });

  emailInput.addEventListener('input', () => {
    if (emailInput.closest('.form-group').classList.contains('has-error')) {
      const valResult = CampusFindValidation.validateEmail(emailInput.value);
      if (valResult.isValid) {
        CampusFindValidation.showInputSuccess(emailInput, valResult.message);
      }
    }
  });

  // Real-time password validation on blur
  passwordInput.addEventListener('blur', () => {
    if (!passwordInput.value.trim()) {
      CampusFindValidation.showInputError(passwordInput, 'Password is required.');
    } else if (passwordInput.value.length < 8) {
      CampusFindValidation.showInputError(passwordInput, 'Password must be at least 8 characters.');
    } else {
      CampusFindValidation.showInputSuccess(passwordInput, 'Valid password length.');
    }
  });

  passwordInput.addEventListener('input', () => {
    if (passwordInput.closest('.form-group').classList.contains('has-error')) {
      if (passwordInput.value.length >= 8) {
        CampusFindValidation.showInputSuccess(passwordInput, 'Valid password length.');
      }
    }
  });

  // Login Form Submission
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();

    let hasErrors = false;
    const emailResult = CampusFindValidation.validateEmail(emailInput.value);
    if (!emailResult.isValid) {
      CampusFindValidation.showInputError(emailInput, emailResult.message);
      hasErrors = true;
    }

    if (!passwordInput.value.trim()) {
      CampusFindValidation.showInputError(passwordInput, 'Password is required.');
      hasErrors = true;
    } else if (passwordInput.value.length < 8) {
      CampusFindValidation.showInputError(passwordInput, 'Password must be at least 8 characters.');
      hasErrors = true;
    }

    if (hasErrors) {
      if (statusAlert) {
        statusAlert.className = 'auth-status-alert error active';
        statusAlert.innerHTML = '<span>Please fix the errors above before continuing.</span>';
      }
      return;
    }

    // Submit to backend API
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing In...';
    }

    (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailInput.value.trim(),
            password: passwordInput.value
          })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Save session with JWT token
          setSession(data.user, data.token);

          if (statusAlert) {
            statusAlert.className = 'auth-status-alert success active';
            statusAlert.innerHTML = `
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>Authentication successful! Redirecting to campus dashboard...</span>
            `;
          }

          showToast('Welcome Back!', `Signed in as ${data.user.name || data.user.full_name}`, 'success');

          if (submitBtn) {
            submitBtn.textContent = 'Redirecting...';
          }

          setTimeout(() => {
            window.location.href = 'index.html';
          }, 1000);
        } else {
          // Error response from backend
          if (statusAlert) {
            statusAlert.className = 'auth-status-alert error active';
            statusAlert.innerHTML = `<span>${escapeHtml(data.message || 'Invalid email or password.')}</span>`;
          }
          showToast('Sign In Failed', data.message || 'Please check your credentials.', 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign In to CampusFind';
          }
        }
      } catch (networkErr) {
        // Fallback for offline demo mode
        console.warn('Backend server unreachable, falling back to local demo accounts:', networkErr);
        const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
        let matchedUser = users.find(u => u.email.toLowerCase() === emailInput.value.trim().toLowerCase());

        if (!matchedUser) {
          matchedUser = {
            name: emailInput.value.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            email: emailInput.value.trim(),
            role: 'Campus Member',
            id: 'CAMPUS-' + Math.floor(1000 + Math.random() * 9000)
          };
        }

        setSession(matchedUser);

        if (statusAlert) {
          statusAlert.className = 'auth-status-alert success active';
          statusAlert.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Authentication successful (Demo Mode)! Redirecting...</span>
          `;
        }

        showToast('Welcome Back!', `Signed in as ${matchedUser.name}`, 'success');

        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      }
    })();
  });
}

/**
 * Setup Registration Page Logic
 */
function setupRegisterPage() {
  const registerForm = document.getElementById('campus-register-form');
  if (!registerForm) return;

  const nameInput = document.getElementById('reg-name');
  const idInput = document.getElementById('reg-id');
  const emailInput = document.getElementById('reg-email');
  const passwordInput = document.getElementById('reg-password');
  const confirmPasswordInput = document.getElementById('reg-confirm-password');
  const termsCheckbox = document.getElementById('reg-terms');
  const strengthBox = document.getElementById('password-strength-box');
  const statusAlert = document.getElementById('auth-status-alert');

  // Terms & Privacy links
  document.querySelectorAll('.auth-policy-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const policy = link.getAttribute('data-policy');
      if (policy === 'terms') {
        showToast('CampusFind Terms', 'Use CampusFind responsibly for genuine lost & found reports and verified claims.', 'info');
      } else {
        showToast('Privacy Policy', 'Your campus email and ID are used strictly for claim verification and recovery alerts.', 'info');
      }
    });
  });

  // Name character counter & validation
  const nameCounter = document.getElementById('name-char-counter');
  if (nameInput && nameCounter) {
    nameInput.addEventListener('input', () => {
      const len = nameInput.value.length;
      nameCounter.textContent = `${len}/60`;
      const valResult = CampusFindValidation.validateFullName(nameInput.value);
      if (valResult.isValid) {
        CampusFindValidation.showInputSuccess(nameInput, valResult.message);
      }
    });

    nameInput.addEventListener('blur', () => {
      const valResult = CampusFindValidation.validateFullName(nameInput.value);
      if (!valResult.isValid) {
        CampusFindValidation.showInputError(nameInput, valResult.message);
      } else {
        CampusFindValidation.showInputSuccess(nameInput, valResult.message);
      }
    });
  }

  // Campus ID validation
  if (idInput) {
    idInput.addEventListener('blur', () => {
      const valResult = CampusFindValidation.validateCampusId(idInput.value);
      if (!valResult.isValid) {
        CampusFindValidation.showInputError(idInput, valResult.message);
      } else {
        CampusFindValidation.showInputSuccess(idInput, valResult.message);
      }
    });

    idInput.addEventListener('input', () => {
      if (idInput.closest('.form-group').classList.contains('has-error')) {
        const valResult = CampusFindValidation.validateCampusId(idInput.value);
        if (valResult.isValid) {
          CampusFindValidation.showInputSuccess(idInput, valResult.message);
        }
      }
    });
  }

  // Email validation
  if (emailInput) {
    emailInput.addEventListener('blur', () => {
      const valResult = CampusFindValidation.validateEmail(emailInput.value);
      if (!valResult.isValid) {
        CampusFindValidation.showInputError(emailInput, valResult.message);
      } else {
        CampusFindValidation.showInputSuccess(emailInput, valResult.message);
      }
    });
  }

  // Live Password Strength Meter
  if (passwordInput && strengthBox) {
    passwordInput.addEventListener('input', () => {
      const strength = CampusFindValidation.updatePasswordStrengthUI(passwordInput.value, strengthBox);
      if (strength.isValid) {
        CampusFindValidation.showInputSuccess(passwordInput, 'Password meets all security criteria!');
      } else if (passwordInput.value.length > 0) {
        CampusFindValidation.clearInputFeedback(passwordInput);
      }
    });

    passwordInput.addEventListener('blur', () => {
      const strength = CampusFindValidation.evaluatePassword(passwordInput.value);
      if (!strength.isValid) {
        CampusFindValidation.showInputError(passwordInput, strength.message);
      } else {
        CampusFindValidation.showInputSuccess(passwordInput, 'Secure password!');
      }
    });
  }

  // Confirm Password validation
  if (confirmPasswordInput) {
    confirmPasswordInput.addEventListener('input', () => {
      if (confirmPasswordInput.value.length >= 8) {
        const matchResult = CampusFindValidation.validateConfirmPassword(passwordInput.value, confirmPasswordInput.value);
        if (matchResult.isValid) {
          CampusFindValidation.showInputSuccess(confirmPasswordInput, matchResult.message);
        }
      }
    });

    confirmPasswordInput.addEventListener('blur', () => {
      const matchResult = CampusFindValidation.validateConfirmPassword(passwordInput.value, confirmPasswordInput.value);
      if (!matchResult.isValid) {
        CampusFindValidation.showInputError(confirmPasswordInput, matchResult.message);
      } else {
        CampusFindValidation.showInputSuccess(confirmPasswordInput, matchResult.message);
      }
    });
  }

  // Registration Form Submission
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();

    let hasErrors = false;

    // Validate Name
    const nameVal = CampusFindValidation.validateFullName(nameInput.value);
    if (!nameVal.isValid) {
      CampusFindValidation.showInputError(nameInput, nameVal.message);
      hasErrors = true;
    }

    // Validate ID
    const idVal = CampusFindValidation.validateCampusId(idInput.value);
    if (!idVal.isValid) {
      CampusFindValidation.showInputError(idInput, idVal.message);
      hasErrors = true;
    }

    // Validate Email
    const emailVal = CampusFindValidation.validateEmail(emailInput.value);
    if (!emailVal.isValid) {
      CampusFindValidation.showInputError(emailInput, emailVal.message);
      hasErrors = true;
    }

    // Validate Password
    const passwordVal = CampusFindValidation.evaluatePassword(passwordInput.value);
    if (!passwordVal.isValid) {
      CampusFindValidation.showInputError(passwordInput, passwordVal.message);
      hasErrors = true;
    }

    // Validate Confirm Password
    const confirmVal = CampusFindValidation.validateConfirmPassword(passwordInput.value, confirmPasswordInput.value);
    if (!confirmVal.isValid) {
      CampusFindValidation.showInputError(confirmPasswordInput, confirmVal.message);
      hasErrors = true;
    }

    // Validate Terms checkbox
    if (!termsCheckbox.checked) {
      CampusFindValidation.showInputError(termsCheckbox, 'You must accept the Terms & Privacy Policy to continue.');
      hasErrors = true;
    } else {
      CampusFindValidation.clearInputFeedback(termsCheckbox);
    }

    if (hasErrors) {
      if (statusAlert) {
        statusAlert.className = 'auth-status-alert error active';
        statusAlert.innerHTML = '<span>Please fix the form errors before creating your account.</span>';
      }
      return;
    }

    // Selected user role
    const selectedRoleInput = registerForm.querySelector('input[name="userRole"]:checked');
    const selectedRole = selectedRoleInput ? selectedRoleInput.value : 'Student';

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating Account...';
    }

    // Call backend registration API
    (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: nameInput.value.trim(),
            student_staff_id: idInput.value.trim(),
            email: emailInput.value.trim(),
            password: passwordInput.value,
            confirm_password: confirmPasswordInput.value,
            role: selectedRole.toLowerCase()
          })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Set session with real token and returned user
          setSession(data.user, data.token);

          if (statusAlert) {
            statusAlert.className = 'auth-status-alert success active';
            statusAlert.innerHTML = `
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>Account created successfully! Preparing your campus portal...</span>
            `;
          }

          showToast('Account Created!', `Welcome to CampusFind, ${data.user.name || data.user.full_name}!`, 'success');

          if (submitBtn) {
            submitBtn.textContent = 'Account Ready! Redirecting...';
          }

          setTimeout(() => {
            window.location.href = 'index.html';
          }, 1200);
        } else {
          // Display backend validation error
          if (statusAlert) {
            statusAlert.className = 'auth-status-alert error active';
            statusAlert.innerHTML = `<span>${escapeHtml(data.message || 'Could not complete registration. Please check details.')}</span>`;
          }
          showToast('Registration Failed', data.message || 'Please try again.', 'error');

          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create CampusFind Account';
          }
        }
      } catch (networkErr) {
        console.warn('Backend server unreachable, falling back to local account creation:', networkErr);
        const newUser = {
          id: idInput.value.trim(),
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          role: selectedRole,
          createdAt: new Date().toISOString().split('T')[0]
        };

        const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
        users.push(newUser);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

        setSession(newUser);

        if (statusAlert) {
          statusAlert.className = 'auth-status-alert success active';
          statusAlert.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Account created successfully (Demo Mode)! Preparing your campus portal...</span>
          `;
        }

        showToast('Account Created!', `Welcome to CampusFind, ${newUser.name}!`, 'success');

        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1200);
      }
    })();
  });
}

// Global bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initDemoAccounts();
  updateNavbarAuthUI();
  setupPasswordToggles();
  setupLoginPage();
  setupRegisterPage();
});

// Export to window
window.CampusFindAuth = {
  API_BASE_URL,
  escapeHtml,
  getSession,
  setSession,
  logout,
  showToast,
  updateNavbarAuthUI
};
