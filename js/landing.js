/**
 * ══════════════════════════════════════════════════════════════════════
 * SELLERBOX-INSPIRED LANDING PAGE INTERACTIVITY & CLIENT ROUTING
 * ══════════════════════════════════════════════════════════════════════
 */
import { renderInfoPage, INFO_PAGES } from './infoPages.js';
import { buildBlogIndexHtml, buildBlogPostHtml, BLOG_POSTS } from './blog.js';
import { mountLabelSorter, setMarketplace, resetForMarketplaceSwitch } from './labelSorter.js';
import { mountShopifyCalculator } from './shopifyCalculator.js';
import { initMotionPrimitives } from './motionPrimitives.js';
import { applySeo } from './seo.js';

// Feature Showcase Tab Definitions
const FEATURE_TABS = {
  label: {
    title: "Meesho & Marketplace Shipping Label Crop & Sorter",
    desc: "Automatically crop unnecessary invoice sections, arrange labels strictly by SKU or courier partner, and stamp custom messages & scannable QR codes for 3x faster dispatch packing.",
    bullets: [
      "Dynamic cropping right below product details (Crop1 reference)",
      "Standard 4×4 thermal crop with whitespace trim",
      "Instant Courier partner grouping (Xpress Bees, Valmo, Shadowfax, Delhivery)",
      "Live scannable QR code generator for social / warranty links",
      "Zero server upload — 100% private & client-side"
    ],
    previewHtml: `
      <div style="background: white; border-radius: 12px; padding: 14px; border: 1px solid #E3E3E3; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #ECECEC; padding-bottom: 8px; gap: 8px;">
          <span style="font-weight: 600; color: #8B1874; font-size: 13px; white-space: nowrap;">🏷️ Thermal Label Preview</span>
          <span style="background: #FBF0F7; color: #8B1874; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px; white-space: nowrap; flex-shrink: 0;">Cropped Details</span>
        </div>
        <div style="background: #FAFAFA; border: 1px dashed #D1D5DB; border-radius: 8px; padding: 12px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px;">
            <strong>COURIER: Xpress Bees</strong>
            <span style="color: #6B6B6B;">SKU: KURTI-RED-XL</span>
          </div>
          <div style="height: 36px; background: #1A1A1A; border-radius: 6px; display: flex; align-items: center; justify-content: center; color: white; font-family: monospace; font-size: 12px; letter-spacing: 2px; margin-bottom: 10px;">
            ||||| 892019482910 |||||
          </div>
          <div style="display: flex; gap: 8px; align-items: center; background: white; padding: 8px; border-radius: 6px; border: 1px solid #E3E3E3;">
            <div style="width: 28px; height: 28px; background: #FBF0F7; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0;">📱</div>
            <div style="font-size: 12px; line-height: 1.35;">
              <strong>Custom Message + QR:</strong><br><span style="color: #6B6B6B;">Thank you for your order! Please leave a 5-star review.</span>
            </div>
          </div>
        </div>
      </div>
    `
  },
  profit: {
    title: "Real-Time SKU Profit & Loss Engine",
    desc: "Stop relying on chaotic spreadsheets. Calculate true net profit per SKU by subtracting product manufacturing costs, actual marketplace commissions, shipping deductions, and RTO return penalties.",
    bullets: [
      "SKU-level net profit margin analysis",
      "Automatic factoring of TDS, TCS, and GST deductions",
      "Real return loss calculation (Courier RTO vs Customer Return)",
      "High-margin vs losing SKU identification alerts"
    ],
    previewHtml: `
      <div style="background: white; border-radius: 12px; padding: 14px; border: 1px solid #E2E8F0; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px;">
          <span style="font-weight: 600; font-size: 13px; color: #111827; white-space: nowrap;">📊 SKU Profitability</span>
          <span style="color: #10B981; font-weight: 600; font-size: 12px; white-space: nowrap; flex-shrink: 0;">+24.8% Margin</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div style="background: #F8FAFC; padding: 8px 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 6px;">
            <div style="min-width: 0; flex: 1;">
              <div style="font-weight: 600; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #111827;">SANGANERI-BEDSHEET-DBL</div>
              <div style="font-size: 11px; color: #64748B;">420 Orders • ₹1,42,800</div>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
              <div style="font-weight: 700; color: #10B981; font-size: 13px;">+₹48,200</div>
              <div style="font-size: 11px; color: #10B981;">33.7% Profit</div>
            </div>
          </div>
          <div style="background: #FFF1F2; padding: 8px 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #FECDD3; gap: 6px;">
            <div style="min-width: 0; flex: 1;">
              <div style="font-weight: 600; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #9F1239;">COTTON-SHIRT-BLUE-M</div>
              <div style="font-size: 11px; color: #E11D48;">High RTO (28%)</div>
            </div>
            <div style="text-align: right; flex-shrink: 0;">
              <div style="font-weight: 700; color: #E11D48; font-size: 13px;">-₹6,400</div>
              <div style="font-size: 11px; color: #E11D48;">Loss Maker</div>
            </div>
          </div>
        </div>
      </div>
    `
  },
  orders: {
    title: "Order Flow & Returns / RTO Tracking",
    desc: "Unify all dispatch orders and return reports from Meesho supplier panel. Immediately distinguish between delivered orders, customer returns, and courier RTOs.",
    bullets: [
      "Separate Customer Returns from in-transit Courier RTOs",
      "Monitor return percentage across SKUs and regions",
      "Track order delivery timelines and avoid logistics penalties",
      "Historical month-on-month trend comparisons"
    ],
    previewHtml: `
      <div style="background: white; border-radius: 12px; padding: 14px; border: 1px solid #E2E8F0; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px;">
          <span style="font-weight: 600; font-size: 13px; color: #111827; white-space: nowrap;">📦 Order Status Distribution</span>
          <span style="font-size: 11px; font-weight: 500; color: #64748B; white-space: nowrap; flex-shrink: 0;">Last 30 Days</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; text-align: center;">
          <div style="background: #F0FDF4; border: 1px solid #BBF7D0; padding: 8px 4px; border-radius: 8px;">
            <div style="font-size: 10px; color: #166534; font-weight: 600; letter-spacing: 0.02em;">DELIVERED</div>
            <div style="font-size: 17px; font-weight: 700; color: #15803D; margin-top: 2px;">78.4%</div>
          </div>
          <div style="background: #FEF3C7; border: 1px solid #FDE68A; padding: 8px 4px; border-radius: 8px;">
            <div style="font-size: 10px; color: #92400E; font-weight: 600; letter-spacing: 0.02em;">COURIER RTO</div>
            <div style="font-size: 17px; font-weight: 700; color: #B45309; margin-top: 2px;">14.2%</div>
          </div>
          <div style="background: #FEE2E2; border: 1px solid #FECACA; padding: 8px 4px; border-radius: 8px;">
            <div style="font-size: 10px; color: #991B1B; font-weight: 600; letter-spacing: 0.02em;">CUST RETURN</div>
            <div style="font-size: 17px; font-weight: 700; color: #B91C1C; margin-top: 2px;">7.4%</div>
          </div>
        </div>
      </div>
    `
  },
  reconciliation: {
    title: "Smart Settlement & Payout Reconciliation",
    desc: "Catch payment leakages automatically. Compare your actual bank account credits against Meesho settlement reports to detect incorrect fee deductions and missing compensation.",
    bullets: [
      "Detect missing payouts and delayed payments instantly",
      "Verify marketplace return freight charges",
      "Reconcile multiple seller accounts seamlessly in one place",
      "Export audit-ready Excel and CSV reports"
    ],
    previewHtml: `
      <div style="background: white; border-radius: 12px; padding: 14px; border: 1px solid #E2E8F0; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px;">
          <span style="font-weight: 600; font-size: 13px; color: #111827; white-space: nowrap;">⚖️ Settlement Reconciliation</span>
          <span style="background: #F0FDF4; color: #166534; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px; white-space: nowrap; flex-shrink: 0;">Reconciled</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #F8FAFC; border-radius: 6px;">
            <span style="color: #64748B; font-size: 12px;">Total Expected:</span>
            <strong style="font-size: 13px;">₹2,48,910</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #F8FAFC; border-radius: 6px;">
            <span style="color: #64748B; font-size: 12px;">Bank Deposited:</span>
            <strong style="color: #10B981; font-size: 13px;">₹2,48,910</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; background: #F0FDF4; border-radius: 6px; border: 1px solid #BBF7D0;">
            <span style="color: #166534; font-weight: 600; font-size: 12px;">Discrepancies:</span>
            <strong style="color: #166534; font-size: 13px;">₹0.00 (100% Match)</strong>
          </div>
        </div>
      </div>
    `
  }
};

/**
 * Initialize Landing Page interactivity
 */
export function initLandingPage() {
  initFeatureTabs();
  initFaqAccordion();
  initProfitCalculator();
  initMobileMenu();
  initLoginScreen();
  initLabelCropPage();
  initMotionPrimitives();
  setupClientRouting();
}

/**
 * Public Label Crop & Sort Page Interactivity
 */
function initLabelCropPage() {
  const scrollBtn = document.getElementById('sbScrollToMeeshoTool');
  if (scrollBtn) {
    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const meeshoTool = document.getElementById('meeshoTool');
      if (meeshoTool) {
        meeshoTool.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
}

/**
 * Login Screen — OTP Auth (wired from js/auth.js after init)
 * This function is intentionally minimal; full OTP flow is handled in js/auth.js
 */
function initLoginScreen() {
  // OTP auth flow is initialized in js/auth.js via window.fcAuthInit()
  // This stub exists to prevent legacy code from breaking
}

/**
 * Feature Tab Switching
 */
function initFeatureTabs() {
  const tabButtons = document.querySelectorAll('.sb-tab-btn');
  const titleEl = document.getElementById('sbShowcaseTitle');
  const descEl = document.getElementById('sbShowcaseDesc');
  const listEl = document.getElementById('sbShowcaseBullets');
  const previewEl = document.getElementById('sbShowcasePreview');

  if (!tabButtons.length) return;

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabKey = btn.dataset.tab;
      if (!tabKey || !FEATURE_TABS[tabKey]) return;

      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const data = FEATURE_TABS[tabKey];
      if (titleEl) titleEl.textContent = data.title;
      if (descEl) descEl.textContent = data.desc;
      if (listEl) {
        listEl.innerHTML = data.bullets.map(b => `
          <li><span class="sb-check-icon">✓</span> ${b}</li>
        `).join('');
      }
      if (previewEl) {
        previewEl.innerHTML = data.previewHtml;
      }
    });
  });
}

/**
 * FAQ Accordion Toggling
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.sb-faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.sb-faq-question');
    if (!question) return;
    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      // Close others
      faqItems.forEach(i => i.classList.remove('open'));
      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });
}

/**
 * Live Interactive Meesho Profit Margin Calculator Widget
 */
function initProfitCalculator() {
  const priceInput = document.getElementById('calcSalePrice');
  const costInput = document.getElementById('calcProductCost');
  const shippingInput = document.getElementById('calcShippingCost');
  const commissionInput = document.getElementById('calcCommissionRate');
  const returnRateInput = document.getElementById('calcReturnRate');

  if (!priceInput) return;

  function calculate() {
    const salePrice = parseFloat(priceInput.value) || 0;
    const productCost = parseFloat(costInput.value) || 0;
    const shippingCost = parseFloat(shippingInput.value) || 0;
    const commissionPercent = parseFloat(commissionInput.value) || 0;
    const returnRatePercent = parseFloat(returnRateInput.value) || 0;

    // Platform Fee (Commission + GST on commission 18%)
    const commissionVal = salePrice * (commissionPercent / 100);
    const gstOnCommission = commissionVal * 0.18;
    const totalPlatformDeductions = commissionVal + gstOnCommission;

    // Shipping + 18% GST on shipping
    const shippingTotal = shippingCost * 1.18;

    // Net Payout per delivered order
    const netPayoutDelivered = salePrice - totalPlatformDeductions - shippingTotal;
    const profitOnDelivered = netPayoutDelivered - productCost;

    // Return Loss per RTO order (Usually shipping fee charged both ways or return penalty)
    const returnLossPerUnit = shippingCost * 1.5; // Average return logistics cost

    // Blended Unit Profit taking return rate into account
    const returnFraction = returnRatePercent / 100;
    const deliveredFraction = 1 - returnFraction;
    const blendedNetProfit = (profitOnDelivered * deliveredFraction) - (returnLossPerUnit * returnFraction);
    const netMarginPercent = salePrice > 0 ? (blendedNetProfit / salePrice) * 100 : 0;

    // Update DOM
    const elPlatformFee = document.getElementById('calcResPlatformFee');
    const elShippingFee = document.getElementById('calcResShippingFee');
    const elPayoutDelivered = document.getElementById('calcResPayoutDelivered');
    const elProfitDelivered = document.getElementById('calcResProfitDelivered');
    const elBlendedProfit = document.getElementById('calcResBlendedProfit');
    const elMarginPercent = document.getElementById('calcResMarginPercent');

    if (elPlatformFee) elPlatformFee.textContent = `₹${totalPlatformDeductions.toFixed(1)}`;
    if (elShippingFee) elShippingFee.textContent = `₹${shippingTotal.toFixed(1)}`;
    if (elPayoutDelivered) elPayoutDelivered.textContent = `₹${netPayoutDelivered.toFixed(1)}`;
    if (elProfitDelivered) elProfitDelivered.textContent = `₹${profitOnDelivered.toFixed(1)}`;
    
    if (elBlendedProfit) {
      elBlendedProfit.textContent = `₹${blendedNetProfit.toFixed(1)}`;
      elBlendedProfit.style.color = blendedNetProfit >= 0 ? '#10B981' : '#EF4444';
    }
    if (elMarginPercent) {
      elMarginPercent.textContent = `${netMarginPercent.toFixed(1)}%`;
      elMarginPercent.style.color = netMarginPercent >= 0 ? '#10B981' : '#EF4444';
    }
  }

  [priceInput, costInput, shippingInput, commissionInput, returnRateInput].forEach(inp => {
    inp?.addEventListener('input', calculate);
  });

  calculate();
}

/**
 * Mobile Drawer Menu
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById('sbMobileMenuToggle');
  const navDrawer = document.getElementById('sbMobileDrawer');
  if (!toggleBtn || !navDrawer) return;

  toggleBtn.addEventListener('click', () => {
    navDrawer.classList.toggle('open');
  });

  const links = navDrawer.querySelectorAll('a, button');
  links.forEach(l => {
    l.addEventListener('click', () => {
      navDrawer.classList.remove('open');
    });
  });
}

/**
 * Universal Client Routing between Landing Page, Info Pages, Login Screen, & App Dashboard
 */
/**
 * Universal Client Routing — uses HTML5 History API (clean URLs, no hashes)
 * URL map:
 *   /              → Home (landing)
 *   /dashboard     → Dashboard app (auth-guarded)
 *   /login         → Login / OTP screen
 *   /labels/meesho → Public label crop tool
 *   /labels        → Label marketplace selector
 *   /privacy       → Privacy policy
 *   /terms         → Terms of service
 *   /about         → About
 *   /cookies       → Cookie policy
 *   /disclaimer    → Disclaimer
 *   /contact       → Contact
 */
export function closeMobileDrawer() {
  document.body.classList.remove('sidebar-open');
  document.body.style.removeProperty('overflow');
  document.documentElement.style.removeProperty('overflow');
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.remove('open');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (backdrop) backdrop.classList.remove('active');
  document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
}

export function navigateTo(route, { pushState: doPush = true } = {}) {
  const publicSite = document.getElementById('publicSite');
  const landingView = document.getElementById('landingView');
  const appLayout = document.getElementById('appLayout');
  const infoPageView = document.getElementById('infoPageView');
  const loginView = document.getElementById('loginView');
  const labelCropView = document.getElementById('labelCropView');
  const labelCropMeeshoView = document.getElementById('labelCropMeeshoView');
  const profitCalcView = document.getElementById('profitCalcView');
  const shopifyCalcView = document.getElementById('shopifyCalcView');
  const blogView = document.getElementById('blogView');
  const footer = document.querySelector('.sb-footer');

  if (!landingView || !appLayout) return;

  // Update title / meta description / canonical / OG / robots for this route
  applySeo(route);

  // Clean up any mobile drawers or scroll locks when leaving app layout
  if (route !== 'dashboard' && route !== 'app') {
    closeMobileDrawer();
  }

  // Blog & Shopify Calc views are opt-in: hide by default on every navigation
  if (blogView) blogView.style.display = 'none';
  if (shopifyCalcView) shopifyCalcView.style.display = 'none';

  // Normalize info page routes
  const infoMap = {
    'about': 'about',
    'about-us': 'about',
    'privacy': 'privacy',
    'privacy-policy': 'privacy',
    'terms': 'terms',
    'terms-and-conditions': 'terms',
    'terms-conditions': 'terms',
    'cookies': 'cookies',
    'cookie-policy': 'cookies',
    'disclaimer': 'disclaimer',
    'contact': 'contact',
    'contact-us': 'contact'
  };

  // Helper: push or replace browser history without hash
  const pushCleanUrl = (path) => {
    if (doPush && window.location.pathname !== path) {
      history.pushState({ route }, '', path);
    } else if (!doPush && window.location.pathname !== path) {
      history.replaceState({ route }, '', path);
    }
  };

  if (route === 'dashboard' || route === 'app') {
    // Auth guard: redirect to /login if not authenticated
    const token = localStorage.getItem('fc_auth_token');
    if (!token) {
      navigateTo('login');
      return;
    }
    if (publicSite) publicSite.style.display = 'none';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    appLayout.style.display = 'flex';
    pushCleanUrl('/dashboard');
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (route === 'label-sort-crop/flipkart' || route === 'label-sort-crop-flipkart' || route === 'labels/flipkart') {
    // Public Flipkart Label Crop & Sort Page (no login required)
    const wasAlreadyOnTool = labelCropMeeshoView && labelCropMeeshoView.style.display === 'block';
    mountLabelSorter('public');
    if (typeof resetForMarketplaceSwitch === 'function') resetForMarketplaceSwitch();
    setMarketplace('flipkart');
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'block';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/labels/flipkart');
    if (!wasAlreadyOnTool) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  } else if (route === 'label-sort-crop/meesho' || route === 'label-sort-crop-meesho' || route === 'labels/meesho' || route === 'label-sort' || route === 'labels') {
    // Public Meesho Label Crop & Sort Page (no login required)
    const wasAlreadyOnTool = labelCropMeeshoView && labelCropMeeshoView.style.display === 'block';
    mountLabelSorter('public');
    if (typeof resetForMarketplaceSwitch === 'function') resetForMarketplaceSwitch();
    setMarketplace('meesho');
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'block';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/labels/meesho');
    if (!wasAlreadyOnTool) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  } else if (route === 'label-sort-crop') {
    // Marketplace Label Selector Directory
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'block';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/labels');
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (route === 'login' || route === 'signin') {
    // Auth guard: If user is already authenticated, prevent accessing login page and redirect to dashboard
    const token = localStorage.getItem('fc_auth_token');
    if (token) {
      navigateTo('dashboard', { pushState: doPush });
      return;
    }

    // Dedicated Login / OTP Authentication Screen
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    if (loginView) loginView.style.display = 'flex';
    if (footer) footer.style.display = 'none';
    appLayout.style.display = 'none';
    pushCleanUrl('/login');
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Re-initialize OTP flow in case user navigated back
    if (typeof window.fcAuthInit === 'function') window.fcAuthInit();
  } else if (route === 'meesho-profit-calculator' || route === 'profit-calculator') {
    // Standalone Meesho Profit Calculator page (public, SEO)
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    const profitCalcView = document.getElementById('profitCalcView');
    if (profitCalcView) profitCalcView.style.display = 'block';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/meesho-profit-calculator');
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (route === 'shopify-price-calculator' || route === 'shopify-calculator') {
    // Standalone Shopify Product Price Calculator page (public)
    mountShopifyCalculator('public');
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    if (shopifyCalcView) shopifyCalcView.style.display = 'block';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/shopify-price-calculator');
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (route === 'blog' || route.startsWith('blog/')) {
    // Blog index and blog posts (public, SEO)
    const slug = route === 'blog' ? null : route.slice('blog/'.length);
    const validPost = slug && Object.prototype.hasOwnProperty.call(BLOG_POSTS, slug);
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    if (blogView) {
      blogView.innerHTML = validPost ? buildBlogPostHtml(slug) : buildBlogIndexHtml();
      blogView.style.display = 'block';
    }
    pushCleanUrl(validPost ? '/blog/' + slug : '/blog');
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (infoMap[route]) {
    // Information Pages
    const pageKey = infoMap[route];
    if (publicSite) publicSite.style.display = 'block';
    landingView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    if (footer) footer.style.display = 'block';
    appLayout.style.display = 'none';
    if (infoPageView) {
      infoPageView.style.display = 'block';
      renderInfoPage(pageKey);
    }
    pushCleanUrl('/' + route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    // Landing page / home
    if (publicSite) publicSite.style.display = 'block';
    if (infoPageView) infoPageView.style.display = 'none';
    if (loginView) loginView.style.display = 'none';
    if (labelCropView) labelCropView.style.display = 'none';
    if (profitCalcView) profitCalcView.style.display = 'none';
    if (labelCropMeeshoView) labelCropMeeshoView.style.display = 'none';
    if (footer) footer.style.display = 'block';
    landingView.style.display = 'block';
    appLayout.style.display = 'none';
    pushCleanUrl('/');

    if (route && route !== 'home') {
      const targetEl = document.getElementById(route);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}

function setupClientRouting() {
  // Delegate clicks on any router triggers
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-sb-route]');
    if (target) {
      e.preventDefault();
      const route = target.getAttribute('data-sb-route');
      navigateTo(route);
    }
  });

  // Logo click → navigate to website home
  const sidebarLogo = document.getElementById('sidebarLogoHome');
  if (sidebarLogo) {
    sidebarLogo.addEventListener('click', (e) => {
      if (e.target.closest('.mobile-sidebar-close')) return;
      closeMobileDrawer();
      navigateTo('home');
    });
    sidebarLogo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeMobileDrawer();
        navigateTo('home');
      }
    });
  }

  const mobileBrand = document.getElementById('mobileBrandHome');
  if (mobileBrand) {
    mobileBrand.addEventListener('click', () => {
      closeMobileDrawer();
      navigateTo('home');
    });
    mobileBrand.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeMobileDrawer();
        navigateTo('home');
      }
    });
  }

  // Handle browser back/forward navigation (History API popstate)
  window.addEventListener('popstate', handlePathname);

  // Handle initial load from pathname (supports direct URL loads like /dashboard)
  handlePathname();
}

/**
 * Route based on current pathname (History API)
 * Also supports legacy hash URLs as a fallback redirect
 */
function handlePathname() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace('#', '').trim();

  // Legacy hash redirect: if someone navigates to /#dashboard, convert to /dashboard
  if (hash && !path.startsWith('/api')) {
    const hashToPath = {
      'dashboard': '/dashboard',
      'login': '/login',
      'signin': '/login',
      'labels/meesho': '/labels/meesho',
      'label-sort': '/labels/meesho',
      'label-sort-crop/meesho': '/labels/meesho',
      'label-sort-crop': '/labels',
      'privacy': '/privacy',
      'privacy-policy': '/privacy',
      'terms': '/terms',
      'terms-and-conditions': '/terms',
      'about': '/about',
      'contact': '/contact',
      'cookies': '/cookies',
      'disclaimer': '/disclaimer'
    };
    if (hashToPath[hash]) {
      history.replaceState(null, '', hashToPath[hash]);
      handlePathname();
      return;
    }
  }

  // Route by clean pathname
  if (path === '/dashboard') {
    navigateTo('dashboard', { pushState: false });
  } else if (path === '/labels/meesho') {
    navigateTo('labels/meesho', { pushState: false });
  } else if (path === '/labels') {
    navigateTo('label-sort-crop', { pushState: false });
  } else if (path === '/login' || path === '/signin') {
    const token = localStorage.getItem('fc_auth_token');
    if (token) {
      history.replaceState({ route: 'dashboard' }, '', '/dashboard');
      navigateTo('dashboard', { pushState: false });
    } else {
      navigateTo('login', { pushState: false });
    }
  } else if (path === '/meesho-profit-calculator' || path === '/profit-calculator') {
    navigateTo('meesho-profit-calculator', { pushState: false });
  } else if (path === '/shopify-price-calculator' || path === '/shopify-calculator') {
    navigateTo('shopify-price-calculator', { pushState: false });
  } else if (path === '/blog') {
    navigateTo('blog', { pushState: false });
  } else if (path.startsWith('/blog/')) {
    navigateTo('blog/' + path.slice('/blog/'.length), { pushState: false });
  } else if (path === '/privacy' || path === '/privacy-policy') {
    navigateTo('privacy', { pushState: false });
  } else if (path === '/terms' || path === '/terms-and-conditions') {
    navigateTo('terms', { pushState: false });
  } else if (path === '/about' || path === '/about-us') {
    navigateTo('about', { pushState: false });
  } else if (path === '/cookies' || path === '/cookie-policy') {
    navigateTo('cookies', { pushState: false });
  } else if (path === '/disclaimer') {
    navigateTo('disclaimer', { pushState: false });
  } else if (path === '/contact' || path === '/contact-us') {
    navigateTo('contact', { pushState: false });
  } else {
    // Home or any unrecognized path → landing page
    navigateTo('home', { pushState: false });
  }
}
