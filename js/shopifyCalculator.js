/**
 * shopifyCalculator.js — Shopify Product Selling Price & Margin Calculator
 * Forward calculation: Product Raw Cost + GST + Target Profit + Ads + Delivery + Razorpay + Shopify fees -> Recommended Shopify Price
 * Reverse calculation: Custom Shopify Listing Price -> Exact Fee Breakdown & Actual Net Profit
 */

import { showToast } from './ui.js';
import { skuManager } from './skuManager.js';
import { authState } from './auth.js';

export const DEFAULT_SHOPIFY_SETTINGS = Object.freeze({
  productGstPct: 5,
  targetProfit: 200,
  adsCost: 200,
  deliveryCost: 100,
  extraCost: 0,
  razorpayFeePct: 2.5,
  razorpayGstPct: 18,
  shopifyFeePct: 2,
  shopifyGstPct: 18
});

const DEFAULTS_KEY_PREFIX = 'fc_shopify_calc_defaults_v1';
const CATALOG_KEY_PREFIX = 'fc_shopify_calc_catalog_v1';

function getStorageKey(prefix) {
  const uid = authState.user?.id || 'guest';
  return `${prefix}_${uid}`;
}

function toNonNegNumber(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount, decimals = 2) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

/**
 * Compute full deduction and profit breakdown for any given customer selling price.
 * Clothing GST is inclusive in sellingPrice: sellingPrice * (gst / (1 + gst)).
 * Payment and platform fees are percentage of customer sellingPrice (order value),
 * with 18% (configurable) GST applied on each fee.
 */
export function computeBreakdownForSellingPrice(sellingPrice, params) {
  const rawCost = toNonNegNumber(params.rawCost, 0);
  const targetProfit = toNonNegNumber(params.targetProfit, 0);
  const adsCost = toNonNegNumber(params.adsCost, 0);
  const deliveryCost = toNonNegNumber(params.deliveryCost, 0);
  const extraCost = toNonNegNumber(params.extraCost, 0);

  const productGstPct = toNonNegNumber(params.productGstPct, 0);
  const razorpayFeePct = toNonNegNumber(params.razorpayFeePct, 0);
  const razorpayGstPct = toNonNegNumber(params.razorpayGstPct, 0);
  const shopifyFeePct = toNonNegNumber(params.shopifyFeePct, 0);
  const shopifyGstPct = toNonNegNumber(params.shopifyGstPct, 0);

  const price = toNonNegNumber(sellingPrice, 0);
  const gstRate = productGstPct / 100;

  const clothingGst = gstRate > 0 ? price * (gstRate / (1 + gstRate)) : 0;
  const razorpayFee = price * (razorpayFeePct / 100);
  const razorpayGst = razorpayFee * (razorpayGstPct / 100);
  const shopifyFee = price * (shopifyFeePct / 100);
  const shopifyGst = shopifyFee * (shopifyGstPct / 100);

  const totalRazorpayCharge = razorpayFee + razorpayGst;
  const totalShopifyCharge = shopifyFee + shopifyGst;
  const totalGatewayAndPlatformFees = totalRazorpayCharge + totalShopifyCharge;
  const totalChargesAndGst = clothingGst + totalGatewayAndPlatformFees;

  const amountRemaining = price - totalChargesAndGst;
  const totalExpensesExProfit = rawCost + adsCost + deliveryCost + extraCost;
  const netProfit = amountRemaining - totalExpensesExProfit;
  const requiredAmount = totalExpensesExProfit + targetProfit;

  const netMarginPct = price > 0 ? (netProfit / price) * 100 : 0;
  const roiOnCostPct = rawCost > 0 ? (netProfit / rawCost) * 100 : 0;
  const effectiveChargesPct = price > 0 ? (totalChargesAndGst / price) * 100 : 0;

  return {
    sellingPrice: price,
    rawCost,
    targetProfit,
    adsCost,
    deliveryCost,
    extraCost,
    requiredAmount,
    totalExpensesExProfit,
    productGstPct,
    razorpayFeePct,
    razorpayGstPct,
    shopifyFeePct,
    shopifyGstPct,
    clothingGst,
    razorpayFee,
    razorpayGst,
    totalRazorpayCharge,
    shopifyFee,
    shopifyGst,
    totalShopifyCharge,
    totalGatewayAndPlatformFees,
    totalChargesAndGst,
    amountRemaining,
    netProfit,
    profitDeltaFromTarget: netProfit - targetProfit,
    netMarginPct,
    roiOnCostPct,
    effectiveChargesPct
  };
}

/**
 * Forward Calculation: Given product raw cost, target profit, fixed costs, GST & platform fee rates,
 * compute the exact Shopify selling price to list so that net profit equals targetProfit.
 */
export function calculateShopifyPrice(params) {
  const rawCost = toNonNegNumber(params.rawCost, 0);
  const targetProfit = toNonNegNumber(params.targetProfit, 0);
  const adsCost = toNonNegNumber(params.adsCost, 0);
  const deliveryCost = toNonNegNumber(params.deliveryCost, 0);
  const extraCost = toNonNegNumber(params.extraCost, 0);

  const productGstPct = toNonNegNumber(params.productGstPct, 0);
  const razorpayFeePct = toNonNegNumber(params.razorpayFeePct, 0);
  const razorpayGstPct = toNonNegNumber(params.razorpayGstPct, 0);
  const shopifyFeePct = toNonNegNumber(params.shopifyFeePct, 0);
  const shopifyGstPct = toNonNegNumber(params.shopifyGstPct, 0);

  const requiredAmount = rawCost + targetProfit + adsCost + deliveryCost + extraCost;
  const gstRate = productGstPct / 100;
  const razorpayTotalRate = (razorpayFeePct / 100) * (1 + razorpayGstPct / 100);
  const shopifyTotalRate = (shopifyFeePct / 100) * (1 + shopifyGstPct / 100);

  const retentionMultiplier = (1 / (1 + gstRate)) - razorpayTotalRate - shopifyTotalRate;

  if (retentionMultiplier <= 0) {
    return {
      valid: false,
      error: 'Combined Product GST and payment/platform fees reach or exceed 100% of the selling price.',
      requiredAmount,
      retentionMultiplier,
      sellingPrice: 0,
      breakdown: computeBreakdownForSellingPrice(0, params)
    };
  }

  const sellingPrice = requiredAmount / retentionMultiplier;
  const breakdown = computeBreakdownForSellingPrice(sellingPrice, params);

  return {
    valid: true,
    error: null,
    requiredAmount,
    retentionMultiplier,
    sellingPrice,
    razorpayEffectivePct: razorpayTotalRate * 100,
    shopifyEffectivePct: shopifyTotalRate * 100,
    breakdown
  };
}

/**
 * Reverse Calculation: Given a custom selling price, compute actual breakdown & profit.
 */
export function calculateReverseShopifyBreakdown(customSellingPrice, params) {
  return computeBreakdownForSellingPrice(customSellingPrice, params);
}

/**
 * Suggest psychological / clean rounded Shopify prices >= exact recommended price.
 */
function buildSuggestedPrices(exactPrice) {
  if (!Number.isFinite(exactPrice) || exactPrice <= 0) return [];
  const ceilWhole = Math.ceil(exactPrice);
  const candidates = new Set([ceilWhole]);

  // Nearest ..49 or ..99 at or above exactPrice
  const baseHundred = Math.floor(ceilWhole / 100) * 100;
  [baseHundred + 49, baseHundred + 99, baseHundred + 149, baseHundred + 199].forEach(p => {
    if (p >= ceilWhole) candidates.add(p);
  });

  // Also nearest multiple of 10 or 50 above exact
  const ceilTen = Math.ceil(ceilWhole / 10) * 10;
  if (ceilTen > ceilWhole) candidates.add(ceilTen);

  return [...candidates]
    .sort((a, b) => a - b)
    .slice(0, 4);
}

// ── State & Persistence ──

function loadSavedDefaults() {
  try {
    const raw = localStorage.getItem(getStorageKey(DEFAULTS_KEY_PREFIX));
    if (!raw) return { ...DEFAULT_SHOPIFY_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      productGstPct: toNonNegNumber(parsed.productGstPct, DEFAULT_SHOPIFY_SETTINGS.productGstPct),
      targetProfit: toNonNegNumber(parsed.targetProfit, DEFAULT_SHOPIFY_SETTINGS.targetProfit),
      adsCost: toNonNegNumber(parsed.adsCost, DEFAULT_SHOPIFY_SETTINGS.adsCost),
      deliveryCost: toNonNegNumber(parsed.deliveryCost, DEFAULT_SHOPIFY_SETTINGS.deliveryCost),
      extraCost: toNonNegNumber(parsed.extraCost, DEFAULT_SHOPIFY_SETTINGS.extraCost),
      razorpayFeePct: toNonNegNumber(parsed.razorpayFeePct, DEFAULT_SHOPIFY_SETTINGS.razorpayFeePct),
      razorpayGstPct: toNonNegNumber(parsed.razorpayGstPct, DEFAULT_SHOPIFY_SETTINGS.razorpayGstPct),
      shopifyFeePct: toNonNegNumber(parsed.shopifyFeePct, DEFAULT_SHOPIFY_SETTINGS.shopifyFeePct),
      shopifyGstPct: toNonNegNumber(parsed.shopifyGstPct, DEFAULT_SHOPIFY_SETTINGS.shopifyGstPct)
    };
  } catch {
    return { ...DEFAULT_SHOPIFY_SETTINGS };
  }
}

function saveUserDefaults(settings) {
  try {
    localStorage.setItem(getStorageKey(DEFAULTS_KEY_PREFIX), JSON.stringify(settings));
  } catch (e) {
    console.warn('[ShopifyCalc] Failed to save defaults:', e);
  }
}

function clearUserDefaults() {
  try {
    localStorage.removeItem(getStorageKey(DEFAULTS_KEY_PREFIX));
  } catch {}
}

function loadCatalogItems() {
  try {
    const raw = localStorage.getItem(getStorageKey(CATALOG_KEY_PREFIX));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCatalogItems(items) {
  try {
    localStorage.setItem(getStorageKey(CATALOG_KEY_PREFIX), JSON.stringify(items));
  } catch (e) {
    console.warn('[ShopifyCalc] Failed to save catalog items:', e);
  }
}

// ── UI Controller ──

let isInitialized = false;
let catalogItems = [];
let reversePriceOverride = null; // null = match recommended price, number = custom test price

function getFormValues() {
  const num = (id, fb = 0) => {
    const el = document.getElementById(id);
    return el ? toNonNegNumber(el.value, fb) : fb;
  };
  return {
    productName: (document.getElementById('scProductName')?.value || '').trim(),
    rawCost: num('scRawCost', 0),
    productGstPct: num('scProductGstPct', 0),
    targetProfit: num('scTargetProfit', 0),
    adsCost: num('scAdsCost', 0),
    deliveryCost: num('scDeliveryCost', 0),
    extraCost: num('scExtraCost', 0),
    razorpayFeePct: num('scRazorpayFeePct', 0),
    razorpayGstPct: document.getElementById('scRazorpayGstToggle')?.checked ? num('scRazorpayGstPct', 18) : 0,
    shopifyFeePct: num('scShopifyFeePct', 0),
    shopifyGstPct: document.getElementById('scShopifyGstToggle')?.checked ? num('scShopifyGstPct', 18) : 0
  };
}

function applyDefaultsToInputs(defaults) {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal('scProductGstPct', defaults.productGstPct);
  setVal('scTargetProfit', defaults.targetProfit);
  setVal('scAdsCost', defaults.adsCost);
  setVal('scDeliveryCost', defaults.deliveryCost);
  setVal('scExtraCost', defaults.extraCost);
  setVal('scRazorpayFeePct', defaults.razorpayFeePct);
  setVal('scRazorpayGstPct', defaults.razorpayGstPct || 18);
  setVal('scShopifyFeePct', defaults.shopifyFeePct);
  setVal('scShopifyGstPct', defaults.shopifyGstPct || 18);

  const rzToggle = document.getElementById('scRazorpayGstToggle');
  if (rzToggle) rzToggle.checked = defaults.razorpayGstPct > 0;
  const shToggle = document.getElementById('scShopifyGstToggle');
  if (shToggle) shToggle.checked = defaults.shopifyGstPct > 0;

  syncGstQuickPills(defaults.productGstPct);
  syncFeeRateHints();
}

function syncGstQuickPills(activeGst) {
  document.querySelectorAll('.sc-gst-pill').forEach(btn => {
    const pillVal = Number(btn.dataset.gst);
    btn.classList.toggle('active', pillVal === Number(activeGst));
  });
}

function syncFeeRateHints() {
  const vals = getFormValues();
  const rzEff = vals.razorpayFeePct * (1 + vals.razorpayGstPct / 100);
  const shEff = vals.shopifyFeePct * (1 + vals.shopifyGstPct / 100);
  const rzHint = document.getElementById('scRazorpayEffHint');
  const shHint = document.getElementById('scShopifyEffHint');
  const rzPctInp = document.getElementById('scRazorpayGstPct');
  const shPctInp = document.getElementById('scShopifyGstPct');
  const rzToggle = document.getElementById('scRazorpayGstToggle');
  const shToggle = document.getElementById('scShopifyGstToggle');

  if (rzPctInp && rzToggle) rzPctInp.disabled = !rzToggle.checked;
  if (shPctInp && shToggle) shPctInp.disabled = !shToggle.checked;

  if (rzHint) rzHint.textContent = `Effective: ${rzEff.toFixed(2)}%`;
  if (shHint) shHint.textContent = `Effective: ${shEff.toFixed(2)}%`;
}

function renderCalculatorMarkup() {
  const root = document.getElementById('shopifyCalcRoot');
  if (!root) return;

  root.innerHTML = `
    <div class="sc-layout">
      <!-- ── Left Column: Product Cost & Default Charges ── -->
      <div class="sc-inputs-col">
        <!-- Primary Product Input Card -->
        <div class="sc-card sc-card-primary">
          <div class="sc-card-head">
            <div>
              <h3>1. Product Cost &amp; GST</h3>
              <p class="sc-card-sub">Enter your product raw cost and GST rate to get the exact Shopify listing price</p>
            </div>
            <span class="sc-badge-default">Live Calc</span>
          </div>

          <!-- Optional SKU Group Preset (shown when logged in with SKU groups) -->
          <div class="sc-sku-preset-row" id="scSkuPresetWrap" style="display: none;">
            <label for="scSkuGroupSelect">Quick-load Raw Cost from SKU Group:</label>
            <select class="form-input sc-select-sm" id="scSkuGroupSelect">
              <option value="">-- Choose SKU Group --</option>
            </select>
          </div>

          <div class="sc-form-grid">
            <div class="form-group sc-col-span-2">
              <label class="form-label" for="scProductName">Product / SKU Name <span class="sc-optional">(optional, for saving to pricing list)</span></label>
              <input type="text" class="form-input" id="scProductName" placeholder="e.g., Vastraksh Cotton Anarkali Kurti">
            </div>

            <div class="form-group">
              <label class="form-label" for="scRawCost">Product Raw Cost (₹) *</label>
              <div class="sc-input-affix">
                <span class="sc-affix-prefix">₹</span>
                <input type="number" class="form-input sc-input-lg" id="scRawCost" value="683" min="0" step="0.01" placeholder="683">
              </div>
              <span class="sc-field-hint">Clothing purchase / making cost</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="scProductGstPct">Clothing / Product GST (%)</label>
              <div class="sc-input-affix">
                <input type="number" class="form-input sc-input-lg" id="scProductGstPct" value="5" min="0" max="50" step="0.1">
                <span class="sc-affix-suffix">%</span>
              </div>
              <div class="sc-gst-pills" role="group" aria-label="Quick GST Presets">
                <button type="button" class="sc-gst-pill" data-gst="0">0%</button>
                <button type="button" class="sc-gst-pill active" data-gst="5">5%</button>
                <button type="button" class="sc-gst-pill" data-gst="12">12%</button>
                <button type="button" class="sc-gst-pill" data-gst="18">18%</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Expenses & Target Profit Card -->
        <div class="sc-card">
          <div class="sc-card-head">
            <div>
              <h3>2. Order Expenses &amp; Target Profit</h3>
              <p class="sc-card-sub">Default per-order expenses included in your required settlement</p>
            </div>
            <span class="sc-required-pill" id="scRequiredPill">Required: ₹1,183.00</span>
          </div>

          <div class="sc-form-grid">
            <div class="form-group">
              <label class="form-label" for="scTargetProfit">Target Net Profit (₹)</label>
              <div class="sc-input-affix">
                <span class="sc-affix-prefix">₹</span>
                <input type="number" class="form-input" id="scTargetProfit" value="200" min="0" step="1">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="scAdsCost">FB / Instagram Ads (₹)</label>
              <div class="sc-input-affix">
                <span class="sc-affix-prefix">₹</span>
                <input type="number" class="form-input" id="scAdsCost" value="200" min="0" step="1">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="scDeliveryCost">Delivery / Free Shipping (₹)</label>
              <div class="sc-input-affix">
                <span class="sc-affix-prefix">₹</span>
                <input type="number" class="form-input" id="scDeliveryCost" value="100" min="0" step="1">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="scExtraCost">Packaging / Extra Cost (₹)</label>
              <div class="sc-input-affix">
                <span class="sc-affix-prefix">₹</span>
                <input type="number" class="form-input" id="scExtraCost" value="0" min="0" step="1">
              </div>
            </div>
          </div>
        </div>

        <!-- Payment Gateway & Platform Charges Card -->
        <div class="sc-card">
          <div class="sc-card-head">
            <div>
              <h3>3. Payment &amp; Platform Charges (Defaults)</h3>
              <p class="sc-card-sub">Percentage fees charged on total customer order value</p>
            </div>
            <div class="sc-defaults-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="scSaveDefaultsBtn" title="Save current charges as your default preset">💾 Save Defaults</button>
              <button type="button" class="btn btn-secondary btn-sm" id="scResetDefaultsBtn" title="Restore Vastraksh Ethnic default charges">↺ Reset</button>
            </div>
          </div>

          <div class="sc-fee-blocks">
            <div class="sc-fee-block">
              <div class="sc-fee-block-top">
                <span class="sc-fee-title">💳 Razorpay Payment Fee</span>
                <span class="sc-fee-eff" id="scRazorpayEffHint">Effective: 2.95%</span>
              </div>
              <div class="sc-form-grid">
                <div class="form-group">
                  <label class="form-label" for="scRazorpayFeePct">Gateway Fee (%)</label>
                  <div class="sc-input-affix">
                    <input type="number" class="form-input" id="scRazorpayFeePct" value="2.5" min="0" max="50" step="0.05">
                    <span class="sc-affix-suffix">%</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label sc-toggle-label">
                    <span>GST on Razorpay Fee (%)</span>
                    <label class="sc-inline-check">
                      <input type="checkbox" id="scRazorpayGstToggle" checked>
                      <span>Apply</span>
                    </label>
                  </label>
                  <div class="sc-input-affix">
                    <input type="number" class="form-input" id="scRazorpayGstPct" value="18" min="0" max="50" step="0.5">
                    <span class="sc-affix-suffix">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="sc-fee-block">
              <div class="sc-fee-block-top">
                <span class="sc-fee-title">🛍️ Shopify Basic 3rd-Party Fee</span>
                <span class="sc-fee-eff" id="scShopifyEffHint">Effective: 2.36%</span>
              </div>
              <div class="sc-form-grid">
                <div class="form-group">
                  <label class="form-label" for="scShopifyFeePct">Platform Fee (%)</label>
                  <div class="sc-input-affix">
                    <input type="number" class="form-input" id="scShopifyFeePct" value="2" min="0" max="50" step="0.05">
                    <span class="sc-affix-suffix">%</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label sc-toggle-label">
                    <span>GST on Shopify Fee (%)</span>
                    <label class="sc-inline-check">
                      <input type="checkbox" id="scShopifyGstToggle" checked>
                      <span>Apply</span>
                    </label>
                  </label>
                  <div class="sc-input-affix">
                    <input type="number" class="form-input" id="scShopifyGstPct" value="18" min="0" max="50" step="0.5">
                    <span class="sc-affix-suffix">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Right Column: Recommended Price & Full Breakdown ── -->
      <div class="sc-results-col">
        <!-- Hero Price Recommendation Card -->
        <div class="sc-result-hero" id="scResultHero">
          <div class="sc-result-hero-top">
            <div>
              <div class="sc-result-eyebrow">Recommended Shopify Product Price</div>
              <div class="sc-result-price-row">
                <div class="sc-result-price" id="scResSellingPrice">₹1,315.50</div>
                <button type="button" class="sc-copy-btn" id="scCopyPriceBtn" title="Copy recommended price">📋 Copy</button>
              </div>
            </div>
            <div class="sc-result-kpis">
              <div class="sc-kpi-chip">
                <span>Target Profit</span>
                <strong id="scResTargetProfit">₹200.00</strong>
              </div>
              <div class="sc-kpi-chip">
                <span>Net Margin</span>
                <strong id="scResMarginPct">15.20%</strong>
              </div>
            </div>
          </div>

          <div class="sc-error-banner" id="scErrorBanner" style="display: none;"></div>

          <!-- Suggested MRP / Clean Rounding Chips -->
          <div class="sc-round-suggestions" id="scRoundSuggestionsWrap">
            <span class="sc-round-label">Quick round-up check:</span>
            <div class="sc-round-pills" id="scRoundPills"></div>
          </div>

          <!-- Summary Strip -->
          <div class="sc-summary-strip">
            <div class="sc-strip-item">
              <span>Required After Fees</span>
              <strong id="scResRequired">₹1,183.00</strong>
            </div>
            <div class="sc-strip-item">
              <span>Total GST + Fees</span>
              <strong class="sc-text-danger" id="scResTotalCharges">₹132.50</strong>
            </div>
            <div class="sc-strip-item">
              <span>Deduction Rate</span>
              <strong id="scResDeductionPct">10.07%</strong>
            </div>
            <div class="sc-strip-item">
              <span>ROI on Raw Cost</span>
              <strong class="sc-text-success" id="scResRoiPct">29.28%</strong>
            </div>
          </div>

          <!-- Stacked Allocation Bar -->
          <div class="sc-alloc-wrap">
            <div class="sc-alloc-bar" id="scAllocBar" aria-label="Selling Price Cost Allocation">
              <div class="sc-alloc-seg seg-raw" id="scSegRaw" title="Raw Cost"></div>
              <div class="sc-alloc-seg seg-ops" id="scSegOps" title="Ads & Delivery"></div>
              <div class="sc-alloc-seg seg-gst" id="scSegGst" title="Product GST"></div>
              <div class="sc-alloc-seg seg-fees" id="scSegFees" title="Razorpay & Shopify Fees"></div>
              <div class="sc-alloc-seg seg-profit" id="scSegProfit" title="Target Profit"></div>
            </div>
            <div class="sc-alloc-legend" id="scAllocLegend"></div>
          </div>

          <div class="sc-hero-actions">
            <button type="button" class="btn btn-primary" id="scAddToSheetBtn">+ Save to Product Pricing List</button>
          </div>
        </div>

        <!-- Detailed Charge Breakdown Table -->
        <div class="sc-card">
          <div class="sc-card-head">
            <div>
              <h3>Charge &amp; Settlement Breakdown</h3>
              <p class="sc-card-sub">Exact deductions on the recommended selling price</p>
            </div>
            <span class="sc-exact-note">Exact % math</span>
          </div>

          <div class="sc-breakdown-list" id="scBreakdownList"></div>
        </div>

        <!-- Reverse Price Check Card -->
        <div class="sc-card sc-reverse-card">
          <div class="sc-card-head">
            <div>
              <h3>Test Custom Shopify Price (Reverse Check)</h3>
              <p class="sc-card-sub">Check actual profit if you list at a rounded price (e.g. ₹1,349 or ₹1,399)</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="scResetReverseBtn">Match Exact</button>
          </div>

          <div class="sc-reverse-input-row">
            <div class="sc-input-affix" style="flex: 1;">
              <span class="sc-affix-prefix">₹</span>
              <input type="number" class="form-input" id="scCustomPriceInput" min="0" step="1" placeholder="Enter custom Shopify selling price">
            </div>
            <div class="sc-reverse-result-pill" id="scReverseProfitPill">
              Actual Profit: <strong id="scReverseProfitVal">₹200.00</strong>
            </div>
          </div>

          <div class="sc-reverse-mini-grid" id="scReverseMiniGrid"></div>
        </div>
      </div>
    </div>

    <!-- ── Saved Product Pricing Sheet ── -->
    <div class="table-container mt-lg">
      <div class="table-header">
        <div>
          <h3>📋 Saved Shopify Product Pricing List</h3>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Compare raw costs, total deductions, and final Shopify listing prices across your catalog</span>
        </div>
        <div class="table-controls">
          <button type="button" class="btn btn-secondary btn-sm" id="scExportCsvBtn">📄 Export CSV</button>
          <button type="button" class="btn btn-secondary btn-sm" id="scClearSheetBtn">🗑 Clear List</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product / SKU</th>
              <th>Raw Cost</th>
              <th>GST %</th>
              <th>Ads + Delivery</th>
              <th>Total Charges</th>
              <th>Shopify Price</th>
              <th>Net Profit</th>
              <th>Margin %</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="scCatalogTableBody"></tbody>
        </table>
      </div>
    </div>
  `;
}

function updateDisplay() {
  const vals = getFormValues();
  syncFeeRateHints();

  const result = calculateShopifyPrice(vals);
  const b = result.breakdown;

  // Required pill in card 2
  const reqPill = document.getElementById('scRequiredPill');
  if (reqPill) reqPill.textContent = `Required: ${formatInr(result.requiredAmount)}`;

  const errorBanner = document.getElementById('scErrorBanner');
  const roundWrap = document.getElementById('scRoundSuggestionsWrap');

  if (!result.valid) {
    if (errorBanner) {
      errorBanner.textContent = result.error;
      errorBanner.style.display = 'block';
    }
    if (roundWrap) roundWrap.style.display = 'none';
    document.getElementById('scResSellingPrice').textContent = '—';
    document.getElementById('scResRequired').textContent = formatInr(result.requiredAmount);
    document.getElementById('scResTotalCharges').textContent = '—';
    document.getElementById('scResDeductionPct').textContent = '—';
    document.getElementById('scResRoiPct').textContent = '—';
    document.getElementById('scBreakdownList').innerHTML = '';
    return;
  }

  if (errorBanner) errorBanner.style.display = 'none';
  if (roundWrap) roundWrap.style.display = 'flex';

  document.getElementById('scResSellingPrice').textContent = formatInr(b.sellingPrice);
  document.getElementById('scResTargetProfit').textContent = formatInr(b.targetProfit);
  document.getElementById('scResMarginPct').textContent = `${b.netMarginPct.toFixed(2)}%`;
  document.getElementById('scResRequired').textContent = formatInr(b.requiredAmount);
  document.getElementById('scResTotalCharges').textContent = formatInr(b.totalChargesAndGst);
  document.getElementById('scResDeductionPct').textContent = `${b.effectiveChargesPct.toFixed(2)}%`;
  document.getElementById('scResRoiPct').textContent = `${b.roiOnCostPct.toFixed(1)}%`;

  // Quick round-up pills
  const roundPillsEl = document.getElementById('scRoundPills');
  if (roundPillsEl) {
    const suggestions = buildSuggestedPrices(b.sellingPrice);
    roundPillsEl.innerHTML = suggestions.map(p => `
      <button type="button" class="sc-round-pill ${reversePriceOverride === p ? 'active' : ''}" data-round-price="${p}">
        ${formatInr(p, 0)}
      </button>
    `).join('');
  }

  // Allocation bar
  const price = b.sellingPrice || 1;
  const pct = (val) => Math.max(0, (val / price) * 100);
  const opsCost = b.adsCost + b.deliveryCost + b.extraCost;

  const setSeg = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.style.width = `${pct(value).toFixed(2)}%`;
  };
  setSeg('scSegRaw', b.rawCost);
  setSeg('scSegOps', opsCost);
  setSeg('scSegGst', b.clothingGst);
  setSeg('scSegFees', b.totalGatewayAndPlatformFees);
  setSeg('scSegProfit', b.netProfit);

  const legendEl = document.getElementById('scAllocLegend');
  if (legendEl) {
    legendEl.innerHTML = `
      <span><i class="sc-dot seg-raw"></i> Raw Cost (${pct(b.rawCost).toFixed(1)}%)</span>
      <span><i class="sc-dot seg-ops"></i> Ads &amp; Delivery (${pct(opsCost).toFixed(1)}%)</span>
      <span><i class="sc-dot seg-gst"></i> Product GST (${pct(b.clothingGst).toFixed(1)}%)</span>
      <span><i class="sc-dot seg-fees"></i> Razorpay + Shopify (${pct(b.totalGatewayAndPlatformFees).toFixed(1)}%)</span>
      <span><i class="sc-dot seg-profit"></i> Profit (${pct(b.netProfit).toFixed(1)}%)</span>
    `;
  }

  // Detailed Breakdown Rows
  const pctOfPrice = (val) => b.sellingPrice > 0 ? `${((val / b.sellingPrice) * 100).toFixed(2)}%` : '0.00%';
  const breakdownEl = document.getElementById('scBreakdownList');
  if (breakdownEl) {
    breakdownEl.innerHTML = `
      <div class="sc-bd-row sc-bd-head">
        <span>Customer Selling Price (Shopify Listing)</span>
        <strong>${formatInr(b.sellingPrice)}</strong>
      </div>

      <div class="sc-bd-group-title">Taxes &amp; Platform Deductions</div>
      <div class="sc-bd-row sc-bd-deduct">
        <span>Clothing / Product GST (${b.productGstPct}% inclusive) <small>${pctOfPrice(b.clothingGst)}</small></span>
        <strong>− ${formatInr(b.clothingGst)}</strong>
      </div>
      <div class="sc-bd-row sc-bd-deduct">
        <span>Razorpay Fee (${b.razorpayFeePct}%) <small>${pctOfPrice(b.razorpayFee)}</small></span>
        <strong>− ${formatInr(b.razorpayFee)}</strong>
      </div>
      <div class="sc-bd-row sc-bd-deduct">
        <span>GST on Razorpay Fee (${b.razorpayGstPct}% of fee) <small>${pctOfPrice(b.razorpayGst)}</small></span>
        <strong>− ${formatInr(b.razorpayGst)}</strong>
      </div>
      <div class="sc-bd-row sc-bd-deduct">
        <span>Shopify Basic Fee (${b.shopifyFeePct}%) <small>${pctOfPrice(b.shopifyFee)}</small></span>
        <strong>− ${formatInr(b.shopifyFee)}</strong>
      </div>
      <div class="sc-bd-row sc-bd-deduct">
        <span>GST on Shopify Fee (${b.shopifyGstPct}% of fee) <small>${pctOfPrice(b.shopifyGst)}</small></span>
        <strong>− ${formatInr(b.shopifyGst)}</strong>
      </div>
      <div class="sc-bd-row sc-bd-subtotal">
        <span>Total GST &amp; Fees Deducted <small>${pctOfPrice(b.totalChargesAndGst)}</small></span>
        <strong>− ${formatInr(b.totalChargesAndGst)}</strong>
      </div>

      <div class="sc-bd-row sc-bd-highlight">
        <span>Amount Remaining After GST &amp; Fees</span>
        <strong>${formatInr(b.amountRemaining)}</strong>
      </div>

      <div class="sc-bd-group-title">Your Product &amp; Order Expenses</div>
      <div class="sc-bd-row">
        <span>Clothing Raw Cost</span>
        <strong>− ${formatInr(b.rawCost)}</strong>
      </div>
      <div class="sc-bd-row">
        <span>Facebook / Instagram Ads</span>
        <strong>− ${formatInr(b.adsCost)}</strong>
      </div>
      <div class="sc-bd-row">
        <span>Delivery (Free for Customer)</span>
        <strong>− ${formatInr(b.deliveryCost)}</strong>
      </div>
      ${b.extraCost > 0 ? `
      <div class="sc-bd-row">
        <span>Packaging / Extra Cost</span>
        <strong>− ${formatInr(b.extraCost)}</strong>
      </div>` : ''}

      <div class="sc-bd-row sc-bd-profit">
        <span>Final Net Profit per Order</span>
        <strong>${formatInr(b.netProfit)}</strong>
      </div>
    `;
  }

  // Reverse Price Check Panel
  const customInput = document.getElementById('scCustomPriceInput');
  const testPrice = reversePriceOverride !== null ? reversePriceOverride : Math.round(b.sellingPrice * 100) / 100;
  if (customInput && document.activeElement !== customInput) {
    customInput.value = testPrice.toFixed(2);
  }
  renderReverseCheck(testPrice, vals);
}

function renderReverseCheck(customPrice, vals) {
  const rev = calculateReverseShopifyBreakdown(customPrice, vals);
  const valEl = document.getElementById('scReverseProfitVal');
  const pillEl = document.getElementById('scReverseProfitPill');
  const miniGrid = document.getElementById('scReverseMiniGrid');

  if (valEl) {
    valEl.textContent = formatInr(rev.netProfit);
  }
  if (pillEl) {
    pillEl.classList.toggle('is-profit', rev.netProfit >= 0);
    pillEl.classList.toggle('is-loss', rev.netProfit < 0);
  }
  if (miniGrid) {
    const deltaSign = rev.profitDeltaFromTarget >= 0 ? '+' : '';
    miniGrid.innerHTML = `
      <div class="sc-mini-stat">
        <span>Product GST</span>
        <strong>${formatInr(rev.clothingGst)}</strong>
      </div>
      <div class="sc-mini-stat">
        <span>Razorpay + GST</span>
        <strong>${formatInr(rev.totalRazorpayCharge)}</strong>
      </div>
      <div class="sc-mini-stat">
        <span>Shopify + GST</span>
        <strong>${formatInr(rev.totalShopifyCharge)}</strong>
      </div>
      <div class="sc-mini-stat">
        <span>Remaining Settlement</span>
        <strong>${formatInr(rev.amountRemaining)}</strong>
      </div>
      <div class="sc-mini-stat">
        <span>Net Margin</span>
        <strong>${rev.netMarginPct.toFixed(2)}%</strong>
      </div>
      <div class="sc-mini-stat">
        <span>vs Target Profit</span>
        <strong class="${rev.profitDeltaFromTarget >= 0 ? 'sc-text-success' : 'sc-text-danger'}">${deltaSign}${formatInr(rev.profitDeltaFromTarget)}</strong>
      </div>
    `;
  }
}

function renderCatalogTable() {
  const tbody = document.getElementById('scCatalogTableBody');
  if (!tbody) return;

  if (catalogItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 36px; color: var(--text-muted);">
          No products saved yet. Enter a product raw cost above and click <strong>+ Save to Product Pricing List</strong>.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = catalogItems.map((item, idx) => `
    <tr>
      <td><strong>${escapeHtml(item.name || `Product #${idx + 1}`)}</strong></td>
      <td>${formatInr(item.rawCost)}</td>
      <td>${Number(item.productGstPct).toFixed(1)}%</td>
      <td>${formatInr(item.adsCost + item.deliveryCost + (item.extraCost || 0))}</td>
      <td class="negative">-${formatInr(item.totalChargesAndGst)}</td>
      <td><strong style="color: var(--color-primary);">${formatInr(item.sellingPrice)}</strong></td>
      <td class="amount positive">+${formatInr(item.netProfit)}</td>
      <td>${Number(item.netMarginPct).toFixed(2)}%</td>
      <td>
        <div style="display: flex; gap: 6px; align-items: center;">
          <button type="button" class="btn btn-secondary btn-sm sc-row-load" data-idx="${idx}" title="Load into calculator">Load</button>
          <button type="button" class="btn btn-secondary btn-sm sc-row-copy" data-price="${item.sellingPrice.toFixed(2)}" title="Copy Shopify price">📋</button>
          <button type="button" class="btn btn-secondary btn-sm sc-row-del" data-idx="${idx}" title="Remove row">✕</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function copyText(text, label = 'Price') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(`${label} (${text}) copied to clipboard`, 'success'))
      .catch(() => showToast('Could not copy to clipboard', 'error'));
  } else {
    showToast(`${label}: ${text}`, 'info');
  }
}

function exportCatalogCsv() {
  if (catalogItems.length === 0) {
    showToast('Add at least one product to the pricing list first', 'info');
    return;
  }
  const headers = [
    'Product Name',
    'Raw Cost',
    'Product GST %',
    'Target Profit',
    'Ads Cost',
    'Delivery Cost',
    'Extra Cost',
    'Product GST Amount',
    'Razorpay Fee',
    'GST on Razorpay',
    'Shopify Fee',
    'GST on Shopify',
    'Total GST + Fees',
    'Recommended Shopify Price',
    'Net Profit',
    'Net Margin %'
  ];
  const rows = catalogItems.map(item => [
    `"${String(item.name || '').replace(/"/g, '""')}"`,
    item.rawCost.toFixed(2),
    item.productGstPct.toFixed(2),
    item.targetProfit.toFixed(2),
    item.adsCost.toFixed(2),
    item.deliveryCost.toFixed(2),
    (item.extraCost || 0).toFixed(2),
    item.clothingGst.toFixed(2),
    item.razorpayFee.toFixed(2),
    item.razorpayGst.toFixed(2),
    item.shopifyFee.toFixed(2),
    item.shopifyGst.toFixed(2),
    item.totalChargesAndGst.toFixed(2),
    item.sellingPrice.toFixed(2),
    item.netProfit.toFixed(2),
    item.netMarginPct.toFixed(2)
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shopify-pricing-list-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Shopify pricing list exported as CSV', 'success');
}

function bindEvents() {
  const root = document.getElementById('shopifyCalcRoot');
  if (!root) return;

  const recalcIds = [
    'scRawCost',
    'scProductGstPct',
    'scTargetProfit',
    'scAdsCost',
    'scDeliveryCost',
    'scExtraCost',
    'scRazorpayFeePct',
    'scRazorpayGstPct',
    'scShopifyFeePct',
    'scShopifyGstPct'
  ];

  recalcIds.forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      if (id === 'scProductGstPct') {
        syncGstQuickPills(document.getElementById(id).value);
      }
      reversePriceOverride = null;
      updateDisplay();
    });
  });

  ['scRazorpayGstToggle', 'scShopifyGstToggle'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => {
      reversePriceOverride = null;
      updateDisplay();
    });
  });

  // GST quick preset pills
  root.addEventListener('click', (e) => {
    const gstBtn = e.target.closest('.sc-gst-pill');
    if (gstBtn) {
      const gst = Number(gstBtn.dataset.gst);
      const gstInp = document.getElementById('scProductGstPct');
      if (gstInp) gstInp.value = gst;
      syncGstQuickPills(gst);
      reversePriceOverride = null;
      updateDisplay();
      return;
    }

    const roundBtn = e.target.closest('.sc-round-pill');
    if (roundBtn) {
      const price = Number(roundBtn.dataset.roundPrice);
      reversePriceOverride = price;
      const customInp = document.getElementById('scCustomPriceInput');
      if (customInp) customInp.value = price.toFixed(2);
      updateDisplay();
      return;
    }

    const loadBtn = e.target.closest('.sc-row-load');
    if (loadBtn) {
      const item = catalogItems[Number(loadBtn.dataset.idx)];
      if (!item) return;
      document.getElementById('scProductName').value = item.name || '';
      document.getElementById('scRawCost').value = item.rawCost;
      applyDefaultsToInputs(item);
      reversePriceOverride = null;
      updateDisplay();
      showToast(`Loaded "${item.name}" into calculator`, 'info');
      return;
    }

    const copyRowBtn = e.target.closest('.sc-row-copy');
    if (copyRowBtn) {
      copyText(copyRowBtn.dataset.price, 'Shopify price');
      return;
    }

    const delBtn = e.target.closest('.sc-row-del');
    if (delBtn) {
      const idx = Number(delBtn.dataset.idx);
      catalogItems.splice(idx, 1);
      saveCatalogItems(catalogItems);
      renderCatalogTable();
    }
  });

  // Custom reverse price input
  document.getElementById('scCustomPriceInput')?.addEventListener('input', (e) => {
    const raw = e.target.value;
    if (raw === '') {
      reversePriceOverride = null;
      return;
    }
    const price = toNonNegNumber(raw, 0);
    reversePriceOverride = price;
    renderReverseCheck(price, getFormValues());
  });

  document.getElementById('scResetReverseBtn')?.addEventListener('click', () => {
    reversePriceOverride = null;
    updateDisplay();
  });

  // Copy recommended price
  document.getElementById('scCopyPriceBtn')?.addEventListener('click', () => {
    const res = calculateShopifyPrice(getFormValues());
    if (!res.valid) return;
    copyText(res.sellingPrice.toFixed(2), 'Recommended Shopify price');
  });

  // Save / Reset Defaults
  document.getElementById('scSaveDefaultsBtn')?.addEventListener('click', () => {
    const vals = getFormValues();
    saveUserDefaults({
      productGstPct: vals.productGstPct,
      targetProfit: vals.targetProfit,
      adsCost: vals.adsCost,
      deliveryCost: vals.deliveryCost,
      extraCost: vals.extraCost,
      razorpayFeePct: vals.razorpayFeePct,
      razorpayGstPct: vals.razorpayGstPct,
      shopifyFeePct: vals.shopifyFeePct,
      shopifyGstPct: vals.shopifyGstPct
    });
    showToast('Default charges saved for future calculations', 'success');
  });

  document.getElementById('scResetDefaultsBtn')?.addEventListener('click', () => {
    clearUserDefaults();
    applyDefaultsToInputs(DEFAULT_SHOPIFY_SETTINGS);
    reversePriceOverride = null;
    updateDisplay();
    showToast('Restored default charges (5% GST, ₹200 profit/ads, ₹100 delivery, Razorpay 2.5%, Shopify 2%)', 'info');
  });

  // Add to pricing sheet
  document.getElementById('scAddToSheetBtn')?.addEventListener('click', () => {
    const vals = getFormValues();
    const res = calculateShopifyPrice(vals);
    if (!res.valid) {
      showToast(res.error, 'error');
      return;
    }
    const b = res.breakdown;
    const item = {
      name: vals.productName || `Product (Cost ₹${vals.rawCost})`,
      ...b,
      savedAt: Date.now()
    };
    catalogItems.unshift(item);
    saveCatalogItems(catalogItems);
    renderCatalogTable();
    showToast(`Saved "${item.name}" at ${formatInr(b.sellingPrice)}`, 'success');
  });

  document.getElementById('scExportCsvBtn')?.addEventListener('click', exportCatalogCsv);

  document.getElementById('scClearSheetBtn')?.addEventListener('click', () => {
    if (catalogItems.length === 0) return;
    catalogItems = [];
    saveCatalogItems(catalogItems);
    renderCatalogTable();
    showToast('Cleared saved Shopify pricing list', 'info');
  });

  // SKU Group Quick-fill
  document.getElementById('scSkuGroupSelect')?.addEventListener('change', (e) => {
    const groupId = e.target.value;
    if (!groupId) return;
    const group = skuManager.groups.find(g => String(g.id) === String(groupId));
    if (!group) return;
    const rawInp = document.getElementById('scRawCost');
    const nameInp = document.getElementById('scProductName');
    if (rawInp && Number.isFinite(Number(group.rawCost))) {
      rawInp.value = Number(group.rawCost);
    }
    if (nameInp && !nameInp.value.trim()) {
      nameInp.value = group.name || '';
    }
    reversePriceOverride = null;
    updateDisplay();
    showToast(`Loaded raw cost ₹${group.rawCost} from "${group.name}"`, 'info');
  });
}

/**
 * Refresh SKU Group preset dropdown & reload user-scoped storage after auth changes
 */
export function refreshShopifyCalculatorUserContext() {
  if (!isInitialized) return;
  catalogItems = loadCatalogItems();
  renderCatalogTable();
  refreshShopifySkuPresets();
}

export function refreshShopifySkuPresets() {
  const wrap = document.getElementById('scSkuPresetWrap');
  const select = document.getElementById('scSkuGroupSelect');
  if (!wrap || !select) return;

  const groups = (authState.token && authState.user && Array.isArray(skuManager.groups))
    ? skuManager.groups
    : [];

  if (groups.length === 0) {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'flex';
  select.innerHTML = `<option value="">-- Choose SKU Group (${groups.length}) --</option>` +
    groups.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)} (₹${Number(g.rawCost || 0)})</option>`).join('');
}

/**
 * Mount the shared #shopifyCalcRoot inside either dashboard or public view
 */
export function mountShopifyCalculator(destination = 'dashboard') {
  initShopifyCalculator();
  const root = document.getElementById('shopifyCalcRoot');
  if (!root) return;

  const targetId = destination === 'public' ? 'publicShopifyCalcMount' : 'dashboardShopifyCalcMount';
  const target = document.getElementById(targetId);
  if (target && root.parentElement !== target) {
    target.appendChild(root);
  }
}

/**
 * Initialize the Shopify Price Calculator once
 */
export function initShopifyCalculator() {
  if (isInitialized) return;
  const root = document.getElementById('shopifyCalcRoot');
  if (!root) return;

  renderCalculatorMarkup();
  const defaults = loadSavedDefaults();
  applyDefaultsToInputs(defaults);
  catalogItems = loadCatalogItems();
  bindEvents();
  refreshShopifySkuPresets();
  updateDisplay();
  renderCatalogTable();
  isInitialized = true;
}
