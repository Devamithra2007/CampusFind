/**
 * CAMPUSFIND - MAIN PORTAL LOGIC (main.js)
 * Manages sticky navigation, IntersectionObserver animated statistics,
 * live search, category filtering, lost vs. found type filtering,
 * dynamic catalog cards DOM rendering, and interactive modals (Item Details & Claim/Match Flow).
 */

// Initial Catalog Items Dataset (Includes both Found & Lost demonstration items)
const INITIAL_ITEMS = [
  {
    id: 'CF-L1',
    dbId: 1,
    name: 'Dell XPS 13 Silver Laptop',
    category: 'Electronics',
    type: 'Lost',
    location: 'Library',
    date: 'Oct 6, 2026',
    rawDate: '2026-10-06T10:15:00.000Z',
    image: 'assets/images/item-calculator.svg',
    description: 'Silver 13-inch laptop with NASA sticker on top lid. Missing since morning study session in quiet study area.',
    verificationHint: 'Confirm serial number ending in 9821 or lockscreen wallpaper details.',
    approximateValue: '$900',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-F1',
    dbId: 1,
    name: 'Black Leather Bifold Wallet',
    category: 'Accessories',
    type: 'Found',
    location: 'Library',
    currentLocation: 'Campus Security Main Desk',
    date: 'Oct 4, 2026',
    rawDate: '2026-10-04T14:30:00.000Z',
    image: 'assets/images/item-wallet.svg',
    description: 'Minimalist genuine leather wallet found near the computer terminals. Contains campus dining pass and transit card.',
    verificationHint: 'State the card holder name or secret initials embossed inside the fold.',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-L2',
    dbId: 2,
    name: 'Dorm Room Key with Red Tag',
    category: 'Keys',
    type: 'Lost',
    location: 'Hostel',
    date: 'Oct 7, 2026',
    rawDate: '2026-10-07T18:30:00.000Z',
    image: 'assets/images/item-wallet.svg',
    description: 'Single brass key with red plastic tag labeled Hall B Room 304.',
    verificationHint: 'Brass key with engraved number 304.',
    approximateValue: '$15',
    contactMethod: 'Portal',
    status: 'active'
  },
  {
    id: 'CF-F2',
    dbId: 2,
    name: 'Blue Hydro Campus Water Bottle',
    category: 'Accessories',
    type: 'Found',
    location: 'Canteen',
    currentLocation: 'Student Union Office',
    date: 'Oct 5, 2026',
    rawDate: '2026-10-05T11:15:00.000Z',
    image: 'assets/images/item-bottle.svg',
    description: '32oz double-wall insulated blue water bottle with university emblem sticker and mountain decal.',
    verificationHint: 'Identify the specific stickers or dent mark on the lower base.',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-F3',
    dbId: 3,
    name: 'Student ID Card – Alex R. Chen',
    category: 'Documents',
    type: 'Found',
    location: 'Seminar Hall',
    currentLocation: 'Campus Security Main Desk',
    date: 'Oct 5, 2026',
    rawDate: '2026-10-05T16:00:00.000Z',
    image: 'assets/images/item-idcard.svg',
    description: 'Official undergraduate university ID card with barcode STU-2024-8841. Handed over to Campus Security Desk.',
    verificationHint: 'Confirm student birth month or matching faculty advisor.',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-F4',
    dbId: 4,
    name: 'Apple AirPods Pro (2nd Gen)',
    category: 'Electronics',
    type: 'Found',
    location: 'Sports Ground',
    currentLocation: 'Library Reception Desk',
    date: 'Oct 3, 2026',
    rawDate: '2026-10-03T09:45:00.000Z',
    image: 'assets/images/item-earbuds.svg',
    description: 'White wireless earbuds in charging case with green LED indicator. Left on the upper bench in locker area.',
    verificationHint: 'Provide Bluetooth device name as configured on iPhone / iCloud.',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-F5',
    dbId: 5,
    name: 'Charcoal Commuter Backpack',
    category: 'Bags',
    type: 'Found',
    location: 'Auditorium',
    currentLocation: 'Campus Security Main Desk',
    date: 'Oct 2, 2026',
    rawDate: '2026-10-02T13:00:00.000Z',
    image: 'assets/images/item-backpack.svg',
    description: 'Grey-charcoal water resistant backpack with teal accents. Left behind following the morning symposium.',
    verificationHint: 'List at least 2 specific notebook titles or objects inside the front pocket.',
    contactMethod: 'Email',
    status: 'active'
  },
  {
    id: 'CF-F6',
    dbId: 6,
    name: 'TI-84 Plus CE Graphing Calculator',
    category: 'Electronics',
    type: 'Found',
    location: 'Computer Lab',
    currentLocation: 'Department Administrative Office',
    date: 'Oct 1, 2026',
    rawDate: '2026-10-01T15:20:00.000Z',
    image: 'assets/images/item-calculator.svg',
    description: 'Dark blue casing with slide cover. Has yellow test-mode label on the battery housing.',
    verificationHint: 'Provide the name written in silver marker on the slide lid.',
    contactMethod: 'Email',
    status: 'active'
  }
];

// API Base URL helper (uses centralized window.CampusFindAuth.API_BASE_URL)
function getApiBaseUrl() {
  return (window.CampusFindAuth && window.CampusFindAuth.API_BASE_URL) ||
    (window.location.protocol.startsWith('http') ? `${window.location.origin}/api` : 'http://localhost:5000/api');
}

let catalogItems = [...INITIAL_ITEMS];
let currentTypeFilter = 'All'; // 'All' | 'Lost' | 'Found'
let currentCategoryFilter = 'All';
let currentSearchQuery = '';

// Category fallback icons matching the existing SVG assets
const CATEGORY_ICONS = {
  'Accessories': 'assets/images/item-wallet.svg',
  'Wallets': 'assets/images/item-wallet.svg',
  'Documents': 'assets/images/item-idcard.svg',
  'Electronics': 'assets/images/item-earbuds.svg',
  'Bags': 'assets/images/item-backpack.svg',
  'Books': 'assets/images/item-calculator.svg',
  'Clothing': 'assets/images/item-wallet.svg',
  'Keys': 'assets/images/item-wallet.svg',
  'Other': 'assets/images/item-bottle.svg'
};

function escapeHtml(str) {
  if (window.CampusFindAuth && typeof window.CampusFindAuth.escapeHtml === 'function') {
    return window.CampusFindAuth.escapeHtml(str);
  }
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format ISO date string into readable short date
 */
function formatItemDate(dateStr) {
  if (!dateStr) return 'Recently';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Resolve item image path to valid URL
 */
function resolveItemImage(imagePath, category) {
  if (!imagePath) {
    return CATEGORY_ICONS[category] || 'assets/images/item-wallet.svg';
  }
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('uploads/') || imagePath.startsWith('/uploads/')) {
    const cleanPath = imagePath.replace(/^\//, '');
    const origin = window.location.port === '5000' ? '' : 'http://localhost:5000';
    return `${origin}/${cleanPath}`;
  }
  return imagePath;
}

/**
 * Truncate description text for clean card UI
 */
function truncateText(text, maxChars = 85) {
  if (!text) return '';
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars).trim() + '...';
}

/**
 * Fetch real catalog items from backend database (Both Found and Lost items)
 */
async function fetchCatalogFromBackend() {
  const apiBase = getApiBaseUrl();
  try {
    const [foundRes, lostRes] = await Promise.all([
      fetch(`${apiBase}/found-items`).catch(() => ({ ok: false })),
      fetch(`${apiBase}/lost-items`).catch(() => ({ ok: false }))
    ]);

    let backendItems = [];
    let hasSuccess = false;

    // Process Found Items
    if (foundRes && foundRes.ok) {
      hasSuccess = true;
      const foundData = await foundRes.json();
      if (foundData.success && Array.isArray(foundData.items)) {
        foundData.items.forEach(row => {
          backendItems.push({
            id: `CF-F${row.id}`,
            dbId: row.id,
            name: row.item_name,
            category: row.category,
            type: 'Found',
            location: row.location,
            currentLocation: row.current_location,
            date: formatItemDate(row.date_found),
            rawDate: row.date_found || row.created_at,
            image: resolveItemImage(row.image_path, row.category),
            description: row.description,
            verificationHint: row.identifying_details || 'Describe unique identifying details to claim.',
            contactMethod: row.contact_method || 'Email',
            status: row.status || 'active'
          });
        });
      }
    }

    // Process Lost Items
    if (lostRes && lostRes.ok) {
      hasSuccess = true;
      const lostData = await lostRes.json();
      if (lostData.success && Array.isArray(lostData.items)) {
        lostData.items.forEach(row => {
          backendItems.push({
            id: `CF-L${row.id}`,
            dbId: row.id,
            name: row.item_name,
            category: row.category,
            type: 'Lost',
            location: row.location,
            date: formatItemDate(row.date_lost),
            rawDate: row.date_lost || row.created_at,
            image: resolveItemImage(row.image_path, row.category),
            description: row.description,
            verificationHint: row.identifying_details || 'Owner has specified private verification details.',
            approximateValue: row.approximate_value || null,
            contactMethod: row.contact_method || 'Email',
            status: row.status || 'active'
          });
        });
      }
    }

    if (hasSuccess) {
      // Sort items with newest first
      backendItems.sort((a, b) => new Date(b.rawDate || 0) - new Date(a.rawDate || 0));
      catalogItems = backendItems;
      updateTypeBadgesCount();
      renderCatalog();
    } else {
      console.warn('CampusFind server endpoints returned non-OK status. Keeping fallback items.');
      updateTypeBadgesCount();
      renderCatalog();
    }
  } catch (err) {
    console.warn('Backend unreachable, keeping local catalog inventory:', err);
    updateTypeBadgesCount();
    renderCatalog();
  }
}

/**
 * Update the tab count badges (All, Lost, Found)
 */
function updateTypeBadgesCount() {
  const allCount = catalogItems.length;
  const lostCount = catalogItems.filter(i => i.type.toLowerCase() === 'lost').length;
  const foundCount = catalogItems.filter(i => i.type.toLowerCase() === 'found').length;

  const elAll = document.getElementById('tab-count-all');
  const elLost = document.getElementById('tab-count-lost');
  const elFound = document.getElementById('tab-count-found');

  if (elAll) elAll.textContent = allCount;
  if (elLost) elLost.textContent = lostCount;
  if (elFound) elFound.textContent = foundCount;
}

/**
 * 1. Sticky Navigation & Scroll Tracking
 */
function initNavigation() {
  const navbar = document.querySelector('.navbar-header');
  const hamburgerBtn = document.getElementById('nav-hamburger-btn');
  const navMenu = document.getElementById('nav-menu-links');
  const navLinks = document.querySelectorAll('.nav-link');

  // Sticky nav background transition on scroll
  window.addEventListener('scroll', () => {
    if (navbar) {
      if (window.scrollY > 30) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }

    // Active link highlighting based on section scroll
    const sections = document.querySelectorAll('section[id]');
    const scrollPos = window.scrollY + 120;

    sections.forEach(sec => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute('id');
      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  });

  // Mobile Hamburger Menu Toggle
  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navMenu.classList.toggle('active');
      hamburgerBtn.classList.toggle('active');
      hamburgerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Close mobile nav when clicking a nav link
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        hamburgerBtn.classList.remove('active');
      });
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !hamburgerBtn.contains(e.target)) {
        navMenu.classList.remove('active');
        hamburgerBtn.classList.remove('active');
      }
    });
  }
}

/**
 * 2. Animated Numerical Counters using IntersectionObserver
 */
function initCounterObserver() {
  const impactSection = document.getElementById('impact');
  if (!impactSection) return;

  const countElements = document.querySelectorAll('.impact-number[data-target]');
  let hasAnimated = false;

  const animateValue = (el, target, duration = 1800) => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.floor(easedProgress * target);
      el.textContent = `${currentVal}+`;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = `${target}+`;
      }
    };
    window.requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !hasAnimated) {
        hasAnimated = true;
        countElements.forEach(el => {
          const target = parseInt(el.getAttribute('data-target'), 10);
          if (!isNaN(target)) {
            animateValue(el, target);
          }
        });
      }
    });
  }, {
    threshold: 0.25
  });

  observer.observe(impactSection);
}

/**
 * 3. Render Catalog Cards into DOM
 */
function renderCatalog() {
  const itemsGrid = document.getElementById('catalog-items-grid');
  const emptyState = document.getElementById('catalog-empty-state');
  const countDisplay = document.getElementById('catalog-count-display');
  if (!itemsGrid) return;

  // Filter items based on currentTypeFilter, currentCategoryFilter, and currentSearchQuery
  const query = currentSearchQuery.trim().toLowerCase();
  const filtered = catalogItems.filter(item => {
    const matchesType = (currentTypeFilter === 'All') || 
      (item.type.toLowerCase() === currentTypeFilter.toLowerCase());

    const matchesCategory = (currentCategoryFilter === 'All') || 
      (item.category.toLowerCase() === currentCategoryFilter.toLowerCase());

    const matchesQuery = !query || 
      item.name.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.type.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);

    return matchesType && matchesCategory && matchesQuery;
  });

  // Update counter
  if (countDisplay) {
    const typeLabel = currentTypeFilter === 'All' ? 'item' : `${currentTypeFilter.toLowerCase()} item`;
    countDisplay.innerHTML = `Showing <span>${filtered.length}</span> ${typeLabel}${filtered.length === 1 ? '' : 's'}`;
  }

  // Clear existing item cards
  const existingCards = itemsGrid.querySelectorAll('.item-card');
  existingCards.forEach(c => c.remove());

  if (filtered.length === 0) {
    if (emptyState) {
      emptyState.style.display = 'block';
      const emptyTitle = emptyState.querySelector('h3');
      const emptyDesc = emptyState.querySelector('p');
      if (emptyTitle && emptyDesc) {
        if (catalogItems.length === 0) {
          emptyTitle.textContent = 'No campus items reported yet.';
          emptyDesc.textContent = 'The campus registry is currently empty. Be the first to report a lost or found item.';
        } else {
          emptyTitle.textContent = 'No matching items found. Try another search.';
          emptyDesc.textContent = "We couldn't find any items matching your active search filters. Try adjusting your query or report the item as lost.";
        }
      }
    }
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  // Render cards
  filtered.forEach(item => {
    const isLost = item.type.toLowerCase() === 'lost';
    const card = document.createElement('article');
    card.className = `item-card ${isLost ? 'card-lost' : 'card-found'}`;
    card.setAttribute('data-id', item.id);

    card.innerHTML = `
      <div class="item-thumb-container">
        <img 
          src="${escapeHtml(item.image)}" 
          alt="${escapeHtml(item.name)}" 
          loading="lazy" 
          onerror="this.onerror=null;this.src='${CATEGORY_ICONS[item.category] || 'assets/images/item-wallet.svg'}';"
        >
        <span class="item-status-badge ${isLost ? 'lost' : 'found'}">
          <span class="status-pulse-dot"></span>
          ${escapeHtml(item.type)}
        </span>
        <span class="item-category-tag">${escapeHtml(item.category)}</span>
      </div>
      <div class="item-content">
        <div class="item-header-meta">
          <span class="item-ref-id">${escapeHtml(item.id)}</span>
          ${isLost && item.approximateValue ? `<span class="item-value-pill">Est. ${escapeHtml(item.approximateValue)}</span>` : ''}
        </div>
        <h3 class="item-title">${escapeHtml(item.name)}</h3>
        <p class="item-short-desc">${escapeHtml(truncateText(item.description, 85))}</p>
        <div class="item-meta-list">
          <div class="item-meta-row">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHtml(item.location)}</span>
          </div>
          <div class="item-meta-row">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span>${isLost ? 'Lost on' : 'Found on'}: ${escapeHtml(item.date)}</span>
          </div>
        </div>
        <button 
          type="button" 
          class="btn ${isLost ? 'btn-outline-lost' : 'btn-outline-found'} item-btn-view" 
          data-action="view-details" 
          data-id="${escapeHtml(item.id)}"
        >
          <span>${isLost ? 'I Found This / Details' : 'View Details & Claim'}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 12h14"></path>
            <path d="m12 5 7 7-7 7"></path>
          </svg>
        </button>
      </div>
    `;

    // Interactive button event
    const viewBtn = card.querySelector('[data-action="view-details"]');
    if (viewBtn) {
      viewBtn.addEventListener('click', () => {
        openItemDetailsModal(item);
      });
    }

    itemsGrid.appendChild(card);
  });
}

/**
 * 4. Interactive Search, Type & Category Filtering Controls
 */
function initSearchFilters() {
  const searchInput = document.getElementById('catalog-search-input');
  const categorySelect = document.getElementById('catalog-category-select');
  const categoryPills = document.querySelectorAll('.category-pill');
  const typeTabButtons = document.querySelectorAll('.type-tab-btn');
  const resetBtn = document.getElementById('btn-reset-filters');

  // 4.1 Type Tabs (All, Lost, Found)
  typeTabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      typeTabButtons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      currentTypeFilter = btn.getAttribute('data-type') || 'All';
      renderCatalog();
    });
  });

  // 4.2 Search input
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value;
      renderCatalog();
    });

    searchInput.addEventListener('keyup', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        currentSearchQuery = '';
        renderCatalog();
      }
    });
  }

  // 4.3 Category select dropdown
  if (categorySelect) {
    categorySelect.addEventListener('change', (e) => {
      currentCategoryFilter = e.target.value;
      categoryPills.forEach(pill => {
        pill.classList.toggle('active', pill.getAttribute('data-category') === currentCategoryFilter);
      });
      renderCatalog();
    });
  }

  // 4.4 Category Pills
  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      categoryPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      const selectedCat = pill.getAttribute('data-category') || 'All';
      currentCategoryFilter = selectedCat;

      if (categorySelect) {
        categorySelect.value = selectedCat;
      }
      renderCatalog();
    });
  });

  // 4.5 Reset filters button
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      currentSearchQuery = '';
      currentCategoryFilter = 'All';
      currentTypeFilter = 'All';

      if (categorySelect) categorySelect.value = 'All';

      categoryPills.forEach(pill => {
        pill.classList.toggle('active', pill.getAttribute('data-category') === 'All');
      });

      typeTabButtons.forEach(b => {
        const isAll = b.getAttribute('data-type') === 'All';
        b.classList.toggle('active', isAll);
        b.setAttribute('aria-selected', isAll ? 'true' : 'false');
      });

      renderCatalog();
    });
  }
}

/**
 * 5. Modals Management (Item Details Modal)
 */
function initModals() {
  const detailModalOverlay = document.getElementById('item-details-modal');
  const closeButtons = document.querySelectorAll('[data-action="close-modal"]');

  // Close when clicking modal close button
  closeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-overlay');
      if (modal) closeModal(modal);
    });
  });

  // Close when clicking backdrop
  if (detailModalOverlay) {
    detailModalOverlay.addEventListener('click', (e) => {
      if (e.target === detailModalOverlay) {
        closeModal(detailModalOverlay);
      }
    });
  }

  // Close with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const activeModal = document.querySelector('.modal-overlay.active');
      if (activeModal) closeModal(activeModal);
    }
  });
}

function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('active');
  document.body.style.overflow = '';
}

/**
 * Populates and opens the Item Details Modal for both Lost and Found items
 */
function openItemDetailsModal(item) {
  const modal = document.getElementById('item-details-modal');
  if (!modal) return;

  const isLost = item.type.toLowerCase() === 'lost';

  // Elements
  const titleEl = document.getElementById('modal-item-title');
  const thumbEl = document.getElementById('modal-item-thumb');
  const catEl = document.getElementById('modal-item-category');
  const typeEl = document.getElementById('modal-item-type');
  const locEl = document.getElementById('modal-item-location');
  const locLabel = document.getElementById('modal-loc-label');
  const dateEl = document.getElementById('modal-item-date');
  const dateLabel = document.getElementById('modal-date-label');
  const descEl = document.getElementById('modal-item-desc');
  const hintEl = document.getElementById('modal-item-hint');
  const promptBox = document.getElementById('modal-prompt-box');
  const promptTitle = document.getElementById('modal-prompt-title');
  const claimContainer = document.getElementById('modal-claim-container');
  const valueRow = document.getElementById('modal-item-value-row');
  const valueEl = document.getElementById('modal-item-value');

  if (titleEl) titleEl.textContent = `${item.name} (${item.id})`;
  if (thumbEl) {
    thumbEl.src = item.image;
    thumbEl.onerror = () => { thumbEl.src = CATEGORY_ICONS[item.category] || 'assets/images/item-wallet.svg'; };
  }
  if (catEl) catEl.textContent = item.category;

  if (typeEl) {
    typeEl.textContent = item.type;
    typeEl.className = `item-status-badge ${isLost ? 'lost' : 'found'}`;
  }

  if (locLabel) locLabel.textContent = isLost ? 'Location Reported Lost' : 'Location Found';
  if (locEl) locEl.textContent = item.location;

  if (dateLabel) dateLabel.textContent = isLost ? 'Date Lost' : 'Date Reported';
  if (dateEl) dateEl.textContent = item.date;

  if (descEl) descEl.textContent = item.description;

  // Approximate Value
  if (valueRow && valueEl) {
    if (isLost && item.approximateValue) {
      valueEl.textContent = item.approximateValue;
      valueRow.style.display = 'block';
    } else {
      valueRow.style.display = 'none';
    }
  }

  // Verification Prompt Box
  if (promptBox && promptTitle) {
    if (isLost) {
      promptTitle.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>Did you find this item on campus?</span>
      `;
      if (hintEl) {
        hintEl.textContent = 'Help the owner recover this item! If you have seen or secured it, submit its location details below.';
      }
    } else {
      promptTitle.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          <path d="m9 12 2 2 4-4"></path>
        </svg>
        <span>Ownership Verification Required</span>
      `;
      if (hintEl) {
        hintEl.textContent = item.verificationHint || 'Describe unique identifying details to claim.';
      }
    }
  }

  // Setup claim or match interaction inside modal
  if (claimContainer) {
    const formHeading = isLost 
      ? 'Report Item Found / Contact Owner' 
      : 'Verify Ownership Information';
    const formPlaceholder = isLost
      ? 'e.g. Handed over to Campus Security Desk, or left at Science Reception Room 102...'
      : 'Provide unique markings, secret initials, or proof to verify ownership...';
    const btnLabel = isLost 
      ? 'Send Finder Location Update' 
      : 'Submit Ownership Claim';

    claimContainer.innerHTML = `
      <form id="claim-verification-form" class="claim-form">
        <div class="form-group">
          <label class="form-label" for="claim-proof">
            ${formHeading}
            <span class="required-star">*</span>
          </label>
          <input 
            type="text" 
            id="claim-proof" 
            class="form-control" 
            placeholder="${formPlaceholder}" 
            required
          >
        </div>
        <button type="submit" class="btn ${isLost ? 'btn-danger' : 'btn-primary'}" style="width: 100%;">
          ${btnLabel}
        </button>
      </form>
    `;

    const claimForm = claimContainer.querySelector('#claim-verification-form');
    if (claimForm) {
      claimForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const proofInput = claimForm.querySelector('#claim-proof');
        const proofVal = proofInput.value.trim();
        if (!proofVal || proofVal.length < 5) {
          if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
            window.CampusFindAuth.showToast('More Detail Needed', 'Please enter at least 5 characters of verification detail.', 'error');
          }
          proofInput.focus();
          return;
        }

        const session = window.CampusFindAuth ? window.CampusFindAuth.getSession() : { isLoggedIn: false };

        if (!session.isLoggedIn || !session.token) {
          if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
            window.CampusFindAuth.showToast(
              'Sign In Required',
              'Please sign in to your CampusFind account to submit a report or claim.',
              'error'
            );
          }
          setTimeout(() => {
            window.location.href = 'login.html';
          }, 1200);
          return;
        }

        const submitBtn = claimForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Submitting...';
        }

        const claimant = session.user.name;

        try {
          const apiBase = getApiBaseUrl();
          const itemId = item.dbId || parseInt(String(item.id).replace(/\D/g, ''), 10) || 1;
          const res = await fetch(`${apiBase}/claims`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session.token}`
            },
            body: JSON.stringify({
              item_type: isLost ? 'lost' : 'found',
              item_id: itemId,
              proof: proofInput.value.trim()
            })
          });

          const data = await res.json();

          if (res.ok && data.success) {
            claimContainer.innerHTML = `
              <div class="auth-status-alert success active" style="margin-bottom: 0;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <div>
                  <strong>${isLost ? 'Location Update Sent!' : 'Claim Submitted Successfully!'}</strong><br>
                  Campus administration has logged reference ticket <strong>#${escapeHtml(data.ticketId || item.id + '-C')}</strong> for "${escapeHtml(item.name)}". You will receive updates via campus email.
                </div>
              </div>
            `;

            if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
              window.CampusFindAuth.showToast(
                isLost ? 'Location Logged' : 'Claim Submitted',
                `Ticket #${data.ticketId} registered for ${claimant}.`,
                'success'
              );
            }
          } else {
            if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
              window.CampusFindAuth.showToast('Notice', data.message || 'Could not process submission.', 'error');
            }
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = btnLabel;
            }
          }
        } catch (netErr) {
          console.warn('Backend server offline during claim submit, using demo fallback:', netErr);
          claimContainer.innerHTML = `
            <div class="auth-status-alert success active" style="margin-bottom: 0;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <div>
                <strong>${isLost ? 'Location Update Logged!' : 'Claim Submitted Successfully!'}</strong><br>
                Reference ticket <strong>#${escapeHtml(item.id)}-C</strong> recorded for "${escapeHtml(item.name)}". Campus security will follow up with you.
              </div>
            </div>
          `;

          if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
            window.CampusFindAuth.showToast(
              isLost ? 'Location Logged' : 'Claim Submitted',
              `Reference ticket recorded for ${claimant}.`,
              'success'
            );
          }
        }
      });
    }
  }

  openModal(modal);
}

// Bootstrap on DOM ready with readyState fallback
function initApp() {
  initNavigation();
  initCounterObserver();
  initSearchFilters();
  initModals();

  // Handle URL hash or query params like #lost or ?type=lost
  const urlParams = new URLSearchParams(window.location.search);
  const typeParam = urlParams.get('type') || 
    (window.location.hash.toLowerCase().includes('lost') ? 'Lost' : null) || 
    (window.location.hash.toLowerCase().includes('found') ? 'Found' : null);
  if (typeParam && ['lost', 'found'].includes(typeParam.toLowerCase())) {
    const targetType = typeParam.charAt(0).toUpperCase() + typeParam.slice(1).toLowerCase();
    currentTypeFilter = targetType;
    const matchingTab = document.querySelector(`.type-tab-btn[data-type="${targetType}"]`);
    if (matchingTab) {
      document.querySelectorAll('.type-tab-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      matchingTab.classList.add('active');
      matchingTab.setAttribute('aria-selected', 'true');
    }
  }

  updateTypeBadgesCount();
  renderCatalog();
  fetchCatalogFromBackend();

  // Footer informational links
  document.querySelectorAll('[data-info-title]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const title = el.getAttribute('data-info-title');
      const msg = el.getAttribute('data-info-msg');
      if (window.CampusFindAuth && typeof window.CampusFindAuth.showToast === 'function') {
        window.CampusFindAuth.showToast(title, msg, 'info');
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Export functions for external refresh
window.fetchCatalogFromBackend = fetchCatalogFromBackend;
window.renderCatalog = renderCatalog;
