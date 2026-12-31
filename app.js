/* Janani Plushie Store — App State, Shopping Bag, Card Payment & Delivery Tracker */

(function () {
  "use strict";

  const DATA = window.JANANI_DATA;
  const STORAGE_KEYS = {
    cart: "janani_plushie_cart_v2_my",
    orders: "janani_plushie_orders_v2_my",
    promo: "janani_plushie_promo_v2_my"
  };

  /* -------------------- State -------------------- */
  const state = {
    view: "shop",
    category: "all",
    search: "",
    sort: "featured",
    cart: loadJSON(STORAGE_KEYS.cart, []),
    orders: loadOrders(),
    promoCode: loadJSON(STORAGE_KEYS.promo, ""),
    shippingSpeed: "standard",
    activeOrderId: null,
    lastCreatedOrder: null,
    modalProduct: null,
    modalSize: "classic",
    modalGiftWrap: false,
    modalGiftNote: ""
  };

  if (state.orders.length > 0) {
    state.activeOrderId = state.orders[0].orderId;
  }

  /* -------------------- Helpers -------------------- */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }

  function loadOrders() {
    const saved = loadJSON(STORAGE_KEYS.orders, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    return JSON.parse(JSON.stringify(DATA.SEED_ORDERS));
  }

  function fmtMoney(n) {
    return (DATA.CURRENCY_SYMBOL || "RM ") + Number(n).toFixed(2);
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNowReadable() {
    const now = new Date();
    const datePart = now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    const timePart = now.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit"
    });
    return `${datePart} • ${timePart}`;
  }

  function computeEtaDate(speed) {
    const d = new Date();
    d.setDate(d.getDate() + (speed === "express" ? 2 : 4));
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function getTotals(shippingSpeedOverride) {
    const speed = shippingSpeedOverride || state.shippingSpeed;
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const promo = state.promoCode ? DATA.PROMO_CODES[state.promoCode] : null;
    const discount = promo && promo.percent ? +(subtotal * (promo.percent / 100)).toFixed(2) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);

    let shipping = 0;
    if (state.cart.length > 0) {
      if (speed === "express") {
        shipping = DATA.EXPRESS_SHIPPING_FEE;
      } else {
        const qualifiesFree =
          afterDiscount >= DATA.FREE_SHIPPING_THRESHOLD || (promo && promo.freeShipping);
        shipping = qualifiesFree ? 0 : DATA.STANDARD_SHIPPING_FEE;
      }
    }

    const tax = +(afterDiscount * DATA.TAX_RATE).toFixed(2);
    const total = +(afterDiscount + shipping + tax).toFixed(2);

    return { subtotal, discount, afterDiscount, shipping, tax, total, promo };
  }

  function getCartCount() {
    return state.cart.reduce((sum, i) => sum + i.qty, 0);
  }

  /* -------------------- Card Detection & Validation -------------------- */
  function detectCardBrand(digits) {
    if (/^4/.test(digits)) return "Visa";
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "Mastercard";
    if (/^3[47]/.test(digits)) return "Amex";
    if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
    return "Card";
  }

  function formatCardNumber(raw) {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    const brand = detectCardBrand(digits);
    if (brand === "Amex") {
      const a = digits.slice(0, 4);
      const b = digits.slice(4, 10);
      const c = digits.slice(10, 15);
      return [a, b, c].filter(Boolean).join(" ");
    }
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }

  function luhnCheck(numStr) {
    const digits = numStr.replace(/\D/g, "");
    if (digits.length < 13) return false;
    let sum = 0;
    let doubleDigit = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = parseInt(digits[i], 10);
      if (doubleDigit) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      doubleDigit = !doubleDigit;
    }
    return sum % 10 === 0;
  }

  function validateExpiry(val) {
    const match = val.trim().match(/^(\d{2})\/(\d{2})$/);
    if (!match) return { valid: false, msg: "Use MM/YY format." };
    const month = parseInt(match[1], 10);
    const year = 2000 + parseInt(match[2], 10);
    if (month < 1 || month > 12) return { valid: false, msg: "Month must be 01–12." };
    const now = new Date();
    const expiryEnd = new Date(year, month, 0, 23, 59, 59);
    if (expiryEnd < now) return { valid: false, msg: "This card has expired." };
    return { valid: true, msg: "" };
  }

  /* -------------------- Navigation / Views -------------------- */
  function navigateTo(view, orderId) {
    if (!["shop", "checkout", "track"].includes(view)) view = "shop";
    state.view = view;

    if (orderId) {
      state.activeOrderId = orderId;
    }

    document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === view);
    });

    if (view === "shop") {
      document.getElementById("viewShop").classList.add("active");
    } else if (view === "checkout") {
      document.getElementById("viewCheckout").classList.add("active");
      document.getElementById("orderConfirmation").classList.add("hidden");
      renderCheckout();
    } else if (view === "track") {
      document.getElementById("viewTrack").classList.add("active");
      renderTrackingView();
    }

    const hashTarget = view === "track" && state.activeOrderId ? `#track/${state.activeOrderId}` : `#${view}`;
    if (window.location.hash !== hashTarget) {
      try {
        history.replaceState(null, "", hashTarget);
      } catch {
        // Ignore for restricted file:// history APIs
      }
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* -------------------- Catalog Rendering -------------------- */
  function renderCategoryFilters() {
    const bar = document.getElementById("categoryFilters");
    bar.innerHTML = DATA.CATEGORIES.map(
      (cat) => `
      <button
        type="button"
        class="filter-chip ${state.category === cat.id ? "active" : ""}"
        data-category="${cat.id}"
        role="tab"
        aria-selected="${state.category === cat.id}"
      >${escHtml(cat.label)}</button>
    `
    ).join("");
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = DATA.PRODUCTS.filter((p) => {
      const catMatch = state.category === "all" || p.category === state.category;
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });

    if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (state.sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }

  function renderProducts() {
    const grid = document.getElementById("productGrid");
    const empty = document.getElementById("catalogEmptyState");
    const items = getFilteredProducts();

    if (items.length === 0) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    grid.innerHTML = items
      .map(
        (p) => `
      <article class="product-card" data-product-id="${p.id}">
        <div class="product-img-wrap" data-quick-view="${p.id}">
          <img src="${p.image}" alt="${escHtml(p.name)}" loading="lazy" />
          ${
            p.badge
              ? `<span class="product-badge ${p.badgeType}">${escHtml(p.badge)}</span>`
              : ""
          }
          <button type="button" class="quick-view-pill" data-quick-view="${p.id}">Quick View</button>
        </div>
        <div class="product-body">
          <div class="product-meta-row">
            <span>${escHtml(getCategoryLabel(p.category))}</span>
            <span class="product-rating">★ ${p.rating.toFixed(1)} (${p.reviews})</span>
          </div>
          <h3 class="product-title" data-quick-view="${p.id}">${escHtml(p.name)}</h3>
          <p class="product-desc">${escHtml(p.shortDesc)}</p>
          <div class="product-foot">
            <span class="product-price">${fmtMoney(p.price)}</span>
            <button type="button" class="add-btn" data-quick-add="${p.id}">+ Add to Bag</button>
          </div>
        </div>
      </article>
    `
      )
      .join("");
  }

  function getCategoryLabel(catId) {
    const found = DATA.CATEGORIES.find((c) => c.id === catId);
    return found ? found.label : "";
  }

  /* -------------------- Product Quick-View Modal -------------------- */
  function openProductModal(productId) {
    const p = DATA.PRODUCTS.find((x) => x.id === productId);
    if (!p) return;
    state.modalProduct = p;
    state.modalSize = "classic";
    state.modalGiftWrap = false;
    state.modalGiftNote = "";
    renderProductModal();
    const overlay = document.getElementById("productModalOverlay");
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeProductModal() {
    const overlay = document.getElementById("productModalOverlay");
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    state.modalProduct = null;
  }

  function renderProductModal() {
    const p = state.modalProduct;
    if (!p) return;
    const sizeObj = DATA.SIZES.find((s) => s.id === state.modalSize) || DATA.SIZES[1];
    const computedPrice = Math.max(12, p.price + sizeObj.delta);

    const content = document.getElementById("productModalContent");
    content.innerHTML = `
      <div class="modal-image-side">
        <img src="${p.image}" alt="${escHtml(p.name)}" />
      </div>
      <div class="modal-info-side">
        <p class="eyebrow">${escHtml(getCategoryLabel(p.category))}</p>
        <h2 class="modal-title" id="modalProductTitle">${escHtml(p.name)}</h2>
        <div class="modal-rating-row">
          <span class="product-rating">★ ${p.rating.toFixed(1)}</span>
          <span>${p.reviews} happy homes</span>
        </div>
        <div class="modal-price">${fmtMoney(computedPrice)}</div>
        <p class="modal-desc">${escHtml(p.fullDesc)}</p>

        <span class="size-picker-label">Choose Size</span>
        <div class="size-options">
          ${DATA.SIZES.map((s) => {
            const sPrice = Math.max(12, p.price + s.delta);
            return `
              <button
                type="button"
                class="size-option ${state.modalSize === s.id ? "active" : ""}"
                data-size-pick="${s.id}"
              >
                ${escHtml(s.label)}
                <span>${fmtMoney(sPrice)}</span>
              </button>
            `;
          }).join("")}
        </div>

        <label class="gift-toggle">
          <input type="checkbox" id="modalGiftCheck" ${state.modalGiftWrap ? "checked" : ""} />
          <span>Add complimentary gift wrap &amp; card note</span>
        </label>
        <textarea
          id="modalGiftNoteInput"
          class="gift-note-input ${state.modalGiftWrap ? "" : "hidden"}"
          rows="2"
          maxlength="120"
          placeholder="Write a warm note for the recipient..."
        >${escHtml(state.modalGiftNote)}</textarea>

        <button type="button" class="btn btn-primary btn-lg btn-full" id="modalAddToBagBtn">
          Add to Bag — ${fmtMoney(computedPrice)}
        </button>

        <div class="modal-specs">
          ${p.specs.map((spec) => `<span class="spec-pill">${escHtml(spec)}</span>`).join("")}
        </div>
      </div>
    `;

    content.querySelectorAll("[data-size-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.modalSize = btn.dataset.sizePick;
        renderProductModal();
      });
    });

    const giftCheck = document.getElementById("modalGiftCheck");
    const giftNote = document.getElementById("modalGiftNoteInput");
    giftCheck.addEventListener("change", (e) => {
      state.modalGiftWrap = e.target.checked;
      giftNote.classList.toggle("hidden", !state.modalGiftWrap);
    });
    giftNote.addEventListener("input", (e) => {
      state.modalGiftNote = e.target.value;
    });

    document.getElementById("modalAddToBagBtn").addEventListener("click", () => {
      addToCart(p.id, state.modalSize, state.modalGiftWrap, state.modalGiftNote.trim());
      closeProductModal();
      openCartDrawer();
    });
  }

  /* -------------------- Shopping Bag / Cart -------------------- */
  function addToCart(productId, sizeId = "classic", giftWrap = false, giftNote = "") {
    const product = DATA.PRODUCTS.find((p) => p.id === productId);
    const size = DATA.SIZES.find((s) => s.id === sizeId) || DATA.SIZES[1];
    if (!product) return;

    const unitPrice = Math.max(12, product.price + size.delta);
    const key = `${productId}__${size.id}__${giftWrap ? "g" : "n"}__${giftNote}`;
    const existing = state.cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        image: product.image,
        sizeId: size.id,
        sizeLabel: size.label,
        price: unitPrice,
        qty: 1,
        giftWrap,
        giftNote
      });
    }

    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateCartBadge(true);
    renderCartDrawer();
    showToast(`Added ${product.name} to your bag`);
  }

  function updateItemQty(key, delta) {
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateCartBadge();
    renderCartDrawer();
    if (state.view === "checkout") renderCheckout();
  }

  function removeItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateCartBadge();
    renderCartDrawer();
    if (state.view === "checkout") renderCheckout();
  }

  function updateCartBadge(animate = false) {
    const badge = document.getElementById("cartCountBadge");
    const count = getCartCount();
    badge.textContent = count;
    if (animate) {
      badge.classList.remove("pop");
      void badge.offsetWidth;
      badge.classList.add("pop");
      setTimeout(() => badge.classList.remove("pop"), 220);
    }
  }

  function openCartDrawer() {
    renderCartDrawer();
    document.getElementById("cartOverlay").classList.add("open");
    const drawer = document.getElementById("cartDrawer");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeCartDrawer() {
    document.getElementById("cartOverlay").classList.remove("open");
    const drawer = document.getElementById("cartDrawer");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function renderTotalsMarkup(totals) {
    return `
      <div class="total-row">
        <span>Subtotal</span>
        <span>${fmtMoney(totals.subtotal)}</span>
      </div>
      ${
        totals.discount > 0
          ? `<div class="total-row discount">
               <span>Promo (${escHtml(state.promoCode)})</span>
               <span>−${fmtMoney(totals.discount)}</span>
             </div>`
          : ""
      }
      <div class="total-row">
        <span>Shipping</span>
        <span>${totals.shipping === 0 ? "Free" : fmtMoney(totals.shipping)}</span>
      </div>
      <div class="total-row">
        <span>SST (6%)</span>
        <span>${fmtMoney(totals.tax)}</span>
      </div>
      <div class="total-row grand">
        <span>Total</span>
        <span>${fmtMoney(totals.total)}</span>
      </div>
    `;
  }

  function renderCartDrawer() {
    const count = getCartCount();
    document.getElementById("cartDrawerSubtitle").textContent =
      count === 1 ? "1 plushie" : `${count} plushies`;

    const totals = getTotals("standard");
    const remaining = Math.max(0, DATA.FREE_SHIPPING_THRESHOLD - totals.afterDiscount);
    const pct = Math.min(100, (totals.afterDiscount / DATA.FREE_SHIPPING_THRESHOLD) * 100);
    document.getElementById("freeShipFill").style.width = `${pct}%`;
    document.getElementById("freeShipText").textContent =
      remaining <= 0 && count > 0
        ? "You unlocked free Standard Cozy Post MY shipping!"
        : `Add ${fmtMoney(remaining)} more for free shipping`;

    const itemsWrap = document.getElementById("cartDrawerItems");
    const foot = document.getElementById("cartDrawerFoot");

    if (state.cart.length === 0) {
      itemsWrap.innerHTML = `
        <div class="drawer-empty">
          <strong>Your bag is empty</strong>
          <p>Pick a plushie friend to begin your adoption order.</p>
          <button type="button" class="btn btn-primary btn-sm" id="drawerBrowseBtn">Browse Plushies</button>
        </div>
      `;
      foot.classList.add("hidden");
      document.getElementById("drawerBrowseBtn").addEventListener("click", () => {
        closeCartDrawer();
        navigateTo("shop");
      });
      return;
    }

    foot.classList.remove("hidden");
    itemsWrap.innerHTML = state.cart
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${escHtml(item.name)}" />
        <div>
          <div class="cart-item-top">
            <span class="cart-item-title">${escHtml(item.name)}</span>
            <button type="button" class="cart-remove-btn" data-remove="${escHtml(item.key)}">Remove</button>
          </div>
          <div class="cart-item-meta">${escHtml(item.sizeLabel)} • ${fmtMoney(item.price)} each</div>
          ${item.giftWrap ? `<span class="gift-tag">Gift Wrapped${item.giftNote ? " + Note" : ""}</span>` : ""}
          <div class="cart-item-bottom">
            <div class="qty-stepper">
              <button type="button" data-dec="${escHtml(item.key)}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-inc="${escHtml(item.key)}" aria-label="Increase quantity">+</button>
            </div>
            <strong>${fmtMoney(item.price * item.qty)}</strong>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    document.getElementById("cartDrawerTotals").innerHTML = renderTotalsMarkup(totals);
    document.getElementById("drawerPromoInput").value = state.promoCode;
    updatePromoFeedback("drawerPromoFeedback");

    itemsWrap.querySelectorAll("[data-dec]").forEach((btn) => {
      btn.addEventListener("click", () => updateItemQty(btn.dataset.dec, -1));
    });
    itemsWrap.querySelectorAll("[data-inc]").forEach((btn) => {
      btn.addEventListener("click", () => updateItemQty(btn.dataset.inc, 1));
    });
    itemsWrap.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", () => removeItem(btn.dataset.remove));
    });
  }

  function applyPromoCode(rawCode, feedbackId) {
    const code = rawCode.trim().toUpperCase();
    const feedback = document.getElementById(feedbackId);

    if (!code) {
      state.promoCode = "";
      saveJSON(STORAGE_KEYS.promo, "");
      feedback.textContent = "";
      feedback.className = "promo-feedback";
      renderCartDrawer();
      if (state.view === "checkout") renderCheckout();
      return;
    }

    if (DATA.PROMO_CODES[code]) {
      state.promoCode = code;
      saveJSON(STORAGE_KEYS.promo, code);
      updatePromoFeedback(feedbackId);
      renderCartDrawer();
      if (state.view === "checkout") renderCheckout();
      showToast(`Promo code ${code} applied!`);
    } else {
      feedback.textContent = "Code not found. Try CUDDLE10 or JANANI15.";
      feedback.className = "promo-feedback err";
    }
  }

  function updatePromoFeedback(feedbackId) {
    const el = document.getElementById(feedbackId);
    if (!el) return;
    if (state.promoCode && DATA.PROMO_CODES[state.promoCode]) {
      el.textContent = `Applied ${state.promoCode}: ${DATA.PROMO_CODES[state.promoCode].label}`;
      el.className = "promo-feedback ok";
    } else {
      el.textContent = "";
      el.className = "promo-feedback";
    }
  }

  /* -------------------- Checkout & Card Payment -------------------- */
  function renderCheckout() {
    const emptyEl = document.getElementById("checkoutEmptyState");
    const formWrap = document.getElementById("checkoutFormWrap");
    const receiptWrap = document.getElementById("orderConfirmation");

    if (!receiptWrap.classList.contains("hidden")) {
      emptyEl.classList.add("hidden");
      formWrap.classList.add("hidden");
      return;
    }

    if (state.cart.length === 0) {
      emptyEl.classList.remove("hidden");
      formWrap.classList.add("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    formWrap.classList.remove("hidden");

    const stdTotals = getTotals("standard");
    document.getElementById("standardShipPrice").textContent =
      stdTotals.shipping === 0 ? "Free" : fmtMoney(stdTotals.shipping);

    const totals = getTotals(state.shippingSpeed);
    document.getElementById("checkoutItems").innerHTML = state.cart
      .map(
        (item) => `
      <div class="summary-item">
        <img src="${item.image}" alt="${escHtml(item.name)}" />
        <div class="summary-item-info">
          <span class="summary-item-title">${escHtml(item.name)} × ${item.qty}</span>
          <span class="summary-item-meta">${escHtml(item.sizeLabel)}${item.giftWrap ? " • Gift Wrapped" : ""}</span>
        </div>
        <span class="summary-item-price">${fmtMoney(item.price * item.qty)}</span>
      </div>
    `
      )
      .join("");

    document.getElementById("checkoutPromoInput").value = state.promoCode;
    updatePromoFeedback("checkoutPromoFeedback");
    document.getElementById("checkoutTotals").innerHTML = renderTotalsMarkup(totals);
    document.getElementById("payNowLabel").textContent = `Pay ${fmtMoney(totals.total)}`;
  }

  function updateCardPreview() {
    const numInput = document.getElementById("cardNumber");
    const holderInput = document.getElementById("cardHolder");
    const expInput = document.getElementById("cardExpiry");
    const cvvInput = document.getElementById("cardCvv");

    const digits = numInput.value.replace(/\D/g, "");
    const brand = detectCardBrand(digits);

    document.getElementById("previewBrand").textContent = brand.toUpperCase();
    document.getElementById("detectedBrandBadge").textContent = brand;
    document.getElementById("previewNumber").textContent = numInput.value || "•••• •••• •••• ••••";
    document.getElementById("previewName").textContent =
      holderInput.value.trim().toUpperCase() || "YOUR NAME";
    document.getElementById("previewExpiry").textContent = expInput.value || "MM/YY";
    document.getElementById("previewCvv").textContent = cvvInput.value
      ? cvvInput.value.replace(/./g, "•")
      : "•••";

    const frontFace = document.getElementById("cardFrontFace");
    frontFace.className = "card-face card-front";
    if (brand !== "Card") {
      frontFace.classList.add(`brand-${brand.toLowerCase()}`);
    }
  }

  function clearFieldErrors() {
    document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
    document.querySelectorAll(".field input.invalid").forEach((el) => el.classList.remove("invalid"));
  }

  function setFieldError(id, msg) {
    const input = document.getElementById(id);
    const err = document.querySelector(`.field-error[data-for="${id}"]`);
    if (input) input.classList.add("invalid");
    if (err) err.textContent = msg;
  }

  function validatePaymentForm() {
    clearFieldErrors();
    let ok = true;

    const shipName = document.getElementById("shipName").value.trim();
    const shipEmail = document.getElementById("shipEmail").value.trim();
    const shipPhone = document.getElementById("shipPhone").value.trim();
    const shipAddress = document.getElementById("shipAddress").value.trim();
    const shipCity = document.getElementById("shipCity").value.trim();
    const shipPostal = document.getElementById("shipPostal").value.trim();

    const cardHolder = document.getElementById("cardHolder").value.trim();
    const cardNumber = document.getElementById("cardNumber").value.replace(/\D/g, "");
    const cardExpiry = document.getElementById("cardExpiry").value.trim();
    const cardCvv = document.getElementById("cardCvv").value.replace(/\D/g, "");
    const brand = detectCardBrand(cardNumber);

    if (shipName.length < 2) {
      setFieldError("shipName", "Please enter the recipient's full name.");
      ok = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipEmail)) {
      setFieldError("shipEmail", "Enter a valid email address.");
      ok = false;
    }
    if (shipPhone.replace(/\D/g, "").length < 7) {
      setFieldError("shipPhone", "Enter a reachable phone number.");
      ok = false;
    }
    if (shipAddress.length < 5) {
      setFieldError("shipAddress", "Enter your street address.");
      ok = false;
    }
    if (shipCity.length < 2) {
      setFieldError("shipCity", "Enter your city.");
      ok = false;
    }
    if (shipPostal.length < 5) {
      setFieldError("shipPostal", "Enter a 5-digit Malaysian postcode.");
      ok = false;
    }

    if (cardHolder.length < 2) {
      setFieldError("cardHolder", "Enter the name printed on your card.");
      ok = false;
    }
    if (!luhnCheck(cardNumber)) {
      setFieldError("cardNumber", "Invalid card number. Try 'Fill test card' above.");
      ok = false;
    }
    const expCheck = validateExpiry(cardExpiry);
    if (!expCheck.valid) {
      setFieldError("cardExpiry", expCheck.msg);
      ok = false;
    }
    const expectedCvv = brand === "Amex" ? 4 : 3;
    if (cardCvv.length !== expectedCvv) {
      setFieldError("cardCvv", `Enter ${expectedCvv} digits.`);
      ok = false;
    }

    return ok;
  }

  function generateOrderIds() {
    const num = Math.floor(10000 + Math.random() * 89999);
    const trk = Math.floor(1000 + Math.random() * 8999);
    return {
      orderId: `JPS-${num}`,
      trackingNumber: `JN-MY-2026-${trk}`,
      authCode: `AUTH-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    };
  }

  function handlePaymentSubmit(e) {
    e.preventDefault();
    if (state.cart.length === 0) return;

    if (!validatePaymentForm()) {
      showToast("Please check the highlighted payment fields");
      return;
    }

    const payBtn = document.getElementById("payNowBtn");
    const payLabel = document.getElementById("payNowLabel");
    const spinner = document.getElementById("paySpinner");
    payBtn.disabled = true;
    payLabel.textContent = "Authorizing card...";
    spinner.classList.remove("hidden");

    const totals = getTotals(state.shippingSpeed);
    const digits = document.getElementById("cardNumber").value.replace(/\D/g, "");
    const brand = detectCardBrand(digits);
    const ids = generateOrderIds();

    const order = {
      orderId: ids.orderId,
      trackingNumber: ids.trackingNumber,
      placedAt: new Date().toISOString(),
      eta: computeEtaDate(state.shippingSpeed),
      stageIndex: 0,
      carrier: state.shippingSpeed === "express" ? "Janani Express Courier MY" : "Standard Cozy Post MY",
      shippingMethod: state.shippingSpeed === "express" ? "Express Priority" : "Standard Tracked",
      customer: {
        name: document.getElementById("shipName").value.trim(),
        email: document.getElementById("shipEmail").value.trim(),
        phone: document.getElementById("shipPhone").value.trim(),
        address: document.getElementById("shipAddress").value.trim(),
        city: document.getElementById("shipCity").value.trim(),
        postal: document.getElementById("shipPostal").value.trim()
      },
      payment: {
        brand,
        last4: digits.slice(-4),
        holder: document.getElementById("cardHolder").value.trim().toUpperCase(),
        authCode: ids.authCode
      },
      items: state.cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        image: item.image,
        sizeLabel: item.sizeLabel,
        price: item.price,
        qty: item.qty,
        giftWrap: item.giftWrap,
        giftNote: item.giftNote
      })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      promoCode: state.promoCode,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      stageTimestamps: [formatNowReadable(), "", "", "", ""]
    };

    setTimeout(() => {
      state.orders.unshift(order);
      saveJSON(STORAGE_KEYS.orders, state.orders);
      state.activeOrderId = order.orderId;
      state.lastCreatedOrder = order;

      // Clear cart & promo after payment
      state.cart = [];
      state.promoCode = "";
      saveJSON(STORAGE_KEYS.cart, state.cart);
      saveJSON(STORAGE_KEYS.promo, "");
      updateCartBadge();

      payBtn.disabled = false;
      spinner.classList.add("hidden");
      showOrderConfirmation(order);
    }, 1150);
  }

  function showOrderConfirmation(order) {
    document.getElementById("checkoutFormWrap").classList.add("hidden");
    document.getElementById("checkoutEmptyState").classList.add("hidden");
    const confirmWrap = document.getElementById("orderConfirmation");
    confirmWrap.classList.remove("hidden");

    document.getElementById("receiptSubtitle").textContent =
      `A receipt has been prepared for ${order.customer.email}. Your parcel is queued for gentle packing.`;

    document.getElementById("receiptMetaGrid").innerHTML = `
      <div class="receipt-meta-cell">
        <span>Order ID</span>
        <strong>${escHtml(order.orderId)}</strong>
      </div>
      <div class="receipt-meta-cell">
        <span>Tracking Number</span>
        <strong>${escHtml(order.trackingNumber)}</strong>
      </div>
      <div class="receipt-meta-cell">
        <span>Card Charged</span>
        <strong>${escHtml(order.payment.brand)} •••• ${escHtml(order.payment.last4)} (${fmtMoney(order.total)})</strong>
      </div>
      <div class="receipt-meta-cell">
        <span>Estimated Delivery</span>
        <strong>${escHtml(order.eta)}</strong>
      </div>
    `;

    document.getElementById("receiptItems").innerHTML = order.items
      .map(
        (item) => `
      <div class="summary-item">
        <img src="${item.image}" alt="${escHtml(item.name)}" />
        <div class="summary-item-info">
          <span class="summary-item-title">${escHtml(item.name)} × ${item.qty}</span>
          <span class="summary-item-meta">${escHtml(item.sizeLabel)}${item.giftWrap ? " • Gift Wrapped" : ""}</span>
        </div>
        <span class="summary-item-price">${fmtMoney(item.price * item.qty)}</span>
      </div>
    `
      )
      .join("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* -------------------- Delivery Tracking -------------------- */
  function renderRecentChips() {
    const chips = document.getElementById("recentOrderChips");
    chips.innerHTML = state.orders
      .map((order) => {
        const isDelivered = order.stageIndex >= DATA.DELIVERY_STAGES.length - 1;
        const isActive = order.orderId === state.activeOrderId;
        return `
          <button
            type="button"
            class="order-chip ${isActive ? "active" : ""}"
            data-select-order="${escHtml(order.orderId)}"
          >
            <span class="chip-status-dot ${isDelivered ? "delivered" : ""}"></span>
            <span>${escHtml(order.orderId)}</span>
          </button>
        `;
      })
      .join("");

    chips.querySelectorAll("[data-select-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeOrderId = btn.dataset.selectOrder;
        document.getElementById("trackError").classList.add("hidden");
        renderTrackingView();
      });
    });
  }

  function renderRouteSvg(stageIndex) {
    // 5 node X positions across an 800-wide viewBox
    const nodes = [
      { x: 75, y: 78, label: "KL Studio" },
      { x: 238, y: 50, label: "Packed" },
      { x: 400, y: 82, label: "Shah Alam" },
      { x: 562, y: 48, label: "Local Van" },
      { x: 725, y: 76, label: "Doorstep" }
    ];

    const activeNode = nodes[Math.min(stageIndex, nodes.length - 1)];

    // Build path segments
    const fullPath =
      "M75,78 C135,78 175,50 238,50 C305,50 335,82 400,82 C465,82 498,48 562,48 C625,48 665,76 725,76";

    const progressMap = [0, 0.25, 0.5, 0.75, 1];
    const progress = progressMap[Math.min(stageIndex, 4)];
    const dashOffset = 100 * (1 - progress);

    return `
      <svg class="route-map-svg" viewBox="0 0 800 132" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Parcel delivery route map">
        <!-- Subtle decorative hills -->
        <path d="M0 116 Q160 88 320 112 T640 108 T800 114 L800 132 L0 132 Z" fill="#F5D6E2" opacity="0.7" />

        <!-- Dashed full path -->
        <path d="${fullPath}" stroke="#E3BCCB" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 10" />

        <!-- Completed progress path -->
        <path
          d="${fullPath}"
          pathLength="100"
          stroke="${stageIndex === 4 ? "#4E8A72" : "#D95C86"}"
          stroke-width="5"
          stroke-linecap="round"
          stroke-dasharray="100"
          stroke-dashoffset="${dashOffset}"
          style="transition: stroke-dashoffset 0.7s ease, stroke 0.4s ease;"
        />

        <!-- Stop Nodes -->
        ${nodes
          .map((n, i) => {
            const done = i < stageIndex;
            const current = i === stageIndex;
            const fill = done ? "#4E8A72" : current ? "#D95C86" : "#FFFFFF";
            const stroke = done ? "#4E8A72" : current ? "#D95C86" : "#D9B1C1";
            return `
              <g>
                ${
                  current
                    ? `<circle cx="${n.x}" cy="${n.y}" r="18" fill="${stageIndex === 4 ? "#E3F2EC" : "#FDE1EA"}" />`
                    : ""
                }
                <circle cx="${n.x}" cy="${n.y}" r="${current ? 10 : 7}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />
                <text
                  x="${n.x}"
                  y="120"
                  text-anchor="middle"
                  font-family="Plus Jakarta Sans, sans-serif"
                  font-size="12"
                  font-weight="${current ? 700 : 600}"
                  fill="${current ? "#3D1F2B" : "#8A5E70"}"
                >${n.label}</text>
              </g>
            `;
          })
          .join("")}

        <!-- Active Parcel Pin Icon -->
        <g transform="translate(${activeNode.x - 10}, ${activeNode.y - 31})">
          <rect x="0" y="0" width="20" height="17" rx="4" fill="#3D1F2B" />
          <path d="M0 6 H20 M10 0 V17" stroke="#FFB7CE" stroke-width="1.8" />
        </g>
      </svg>
    `;
  }

  function renderTrackingView() {
    renderRecentChips();
    const dash = document.getElementById("trackingDashboard");
    const order = state.orders.find((o) => o.orderId === state.activeOrderId) || state.orders[0];

    if (!order) {
      dash.innerHTML = `<div class="empty-state"><p class="empty-title">No orders yet</p><p class="empty-sub">Adopt a plushie to get your first tracking number.</p></div>`;
      return;
    }

    state.activeOrderId = order.orderId;
    const stage = DATA.DELIVERY_STAGES[order.stageIndex];
    const isDelivered = order.stageIndex >= DATA.DELIVERY_STAGES.length - 1;

    dash.innerHTML = `
      <div class="tracking-hero">
        <div class="tracking-top-row">
          <div>
            <span class="status-badge ${isDelivered ? "delivered" : ""}">
              <span class="pulse-dot"></span>
              ${escHtml(stage.label)}
            </span>
            <h2 class="tracking-title">
              ${isDelivered ? "Your plushie parcel has arrived!" : `${escHtml(stage.short)} — On its way to ${escHtml(order.customer.city)}`}
            </h2>
            <div class="tracking-id-row">
              <span>Order <strong>${escHtml(order.orderId)}</strong></span>
              <span>•</span>
              <span>Tracking <strong>${escHtml(order.trackingNumber)}</strong></span>
              <button type="button" class="copy-btn" id="copyTrackingBtn">Copy ID</button>
            </div>
          </div>

          <div class="tracking-eta-box">
            <span>${isDelivered ? "Delivered On" : "Estimated Arrival"}</span>
            <strong>${escHtml(isDelivered ? order.stageTimestamps[4].split("•")[0] || order.eta : order.eta)}</strong>
            <small>${escHtml(order.carrier)}</small>
          </div>
        </div>

        <div class="route-map-card">
          ${renderRouteSvg(order.stageIndex)}
        </div>

        <div class="route-actions-row">
          <span class="route-caption">
            Current checkpoint: <strong>${escHtml(stage.location)}</strong>
          </span>
          ${
            !isDelivered
              ? `<button type="button" class="btn btn-secondary btn-sm" id="advanceStageBtn">
                   Simulate Next Delivery Update →
                 </button>`
              : `<button type="button" class="btn btn-secondary btn-sm" id="resetStageBtn">
                   Replay Demo Journey
                 </button>`
          }
        </div>
      </div>

      <div class="tracking-detail-grid">
        <div class="panel-card">
          <h3>Delivery Timeline</h3>
          <div class="timeline">
            ${DATA.DELIVERY_STAGES.map((st, idx) => {
              const cls = idx < order.stageIndex ? "done" : idx === order.stageIndex ? "current" : "pending";
              const ts = order.stageTimestamps[idx] || (idx > order.stageIndex ? "Upcoming" : "");
              return `
                <div class="timeline-item ${cls}">
                  <div class="timeline-rail">
                    <span class="timeline-dot">
                      ${
                        cls === "done"
                          ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
                          : ""
                      }
                    </span>
                  </div>
                  <div>
                    <div class="timeline-content-head">
                      <span class="timeline-title">${escHtml(st.label)}</span>
                      <span class="timeline-time">${escHtml(ts)}</span>
                    </div>
                    <p class="timeline-desc">${escHtml(st.desc)}</p>
                    ${idx <= order.stageIndex ? `<span class="timeline-loc">${escHtml(st.location)}</span>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="panel-card">
          <h3>Parcel &amp; Payment Details</h3>
          <div class="order-meta-list">
            <div>
              <span>Recipient</span>
              <strong>${escHtml(order.customer.name)}</strong>
            </div>
            <div>
              <span>Address</span>
              <strong>${escHtml(order.customer.address)}, ${escHtml(order.customer.city)} ${escHtml(order.customer.postal)}</strong>
            </div>
            <div>
              <span>Method</span>
              <strong>${escHtml(order.shippingMethod)}</strong>
            </div>
            <div>
              <span>Payment</span>
              <strong>${escHtml(order.payment.brand)} •••• ${escHtml(order.payment.last4)}</strong>
            </div>
            <div>
              <span>Auth Ref</span>
              <strong>${escHtml(order.payment.authCode)}</strong>
            </div>
          </div>

          <div class="tracked-items">
            ${order.items
              .map(
                (item) => `
              <div class="summary-item">
                <img src="${item.image}" alt="${escHtml(item.name)}" />
                <div class="summary-item-info">
                  <span class="summary-item-title">${escHtml(item.name)} × ${item.qty}</span>
                  <span class="summary-item-meta">${escHtml(item.sizeLabel)}${item.giftWrap ? " • Gift Note Included" : ""}</span>
                </div>
                <span class="summary-item-price">${fmtMoney(item.price * item.qty)}</span>
              </div>
            `
              )
              .join("")}
          </div>

          <div class="total-row grand" style="margin-bottom: 16px;">
            <span>Total Paid</span>
            <span>${fmtMoney(order.total)}</span>
          </div>

          <button type="button" class="btn btn-primary btn-full" id="reorderBtn">Reorder These Plushies</button>
        </div>
      </div>
    `;

    document.getElementById("copyTrackingBtn").addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(order.trackingNumber).catch(() => {});
      }
      showToast(`Copied ${order.trackingNumber}`);
    });

    const advBtn = document.getElementById("advanceStageBtn");
    if (advBtn) {
      advBtn.addEventListener("click", () => {
        if (order.stageIndex < DATA.DELIVERY_STAGES.length - 1) {
          order.stageIndex += 1;
          order.stageTimestamps[order.stageIndex] = formatNowReadable();
          saveJSON(STORAGE_KEYS.orders, state.orders);
          renderTrackingView();
          showToast(`Updated: ${DATA.DELIVERY_STAGES[order.stageIndex].label}`);
        }
      });
    }

    const resetBtn = document.getElementById("resetStageBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        order.stageIndex = 0;
        order.stageTimestamps = [order.stageTimestamps[0] || formatNowReadable(), "", "", "", ""];
        saveJSON(STORAGE_KEYS.orders, state.orders);
        renderTrackingView();
        showToast("Demo journey reset to Order Placed");
      });
    }

    document.getElementById("reorderBtn").addEventListener("click", () => {
      order.items.forEach((item) => {
        const sizeObj = DATA.SIZES.find((s) => s.label === item.sizeLabel) || DATA.SIZES[1];
        for (let i = 0; i < item.qty; i++) {
          addToCart(item.productId, sizeObj.id, item.giftWrap, item.giftNote || "");
        }
      });
      openCartDrawer();
    });
  }

  function handleTrackSearch(e) {
    e.preventDefault();
    const raw = document.getElementById("trackSearchInput").value.trim().toLowerCase();
    const errEl = document.getElementById("trackError");

    if (!raw) {
      errEl.textContent = "Please enter an Order ID or Tracking Number.";
      errEl.classList.remove("hidden");
      return;
    }

    const match = state.orders.find(
      (o) =>
        o.orderId.toLowerCase() === raw ||
        o.trackingNumber.toLowerCase() === raw
    );

    if (!match) {
      errEl.textContent = `No parcel found for "${raw}". Select one of your recent orders below.`;
      errEl.classList.remove("hidden");
      return;
    }

    errEl.classList.add("hidden");
    state.activeOrderId = match.orderId;
    renderTrackingView();
    showToast(`Showing parcel ${match.orderId}`);
  }

  /* -------------------- Wire Global Events -------------------- */
  function bindEvents() {
    // Navigation buttons
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
    });

    // Hero & step scroll to catalog
    const scrollToCatalog = () => {
      document.getElementById("catalogSection").scrollIntoView({ behavior: "smooth" });
    };
    document.getElementById("heroShopBtn").addEventListener("click", scrollToCatalog);
    document.getElementById("stepPickBtn").addEventListener("click", scrollToCatalog);

    // Category filter delegation
    document.getElementById("categoryFilters").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-category]");
      if (!chip) return;
      state.category = chip.dataset.category;
      renderCategoryFilters();
      renderProducts();
    });

    // Search & sort
    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderProducts();
    });
    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      state.category = "all";
      state.search = "";
      state.sort = "featured";
      document.getElementById("searchInput").value = "";
      document.getElementById("sortSelect").value = "featured";
      renderCategoryFilters();
      renderProducts();
    });

    // Product grid delegation
    document.getElementById("productGrid").addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-quick-add]");
      if (addBtn) {
        e.stopPropagation();
        addToCart(addBtn.dataset.quickAdd, "classic", false, "");
        return;
      }
      const qv = e.target.closest("[data-quick-view]");
      if (qv) {
        openProductModal(qv.dataset.quickView);
      }
    });

    // Cart drawer
    document.getElementById("openCartBtn").addEventListener("click", openCartDrawer);
    document.getElementById("closeCartBtn").addEventListener("click", closeCartDrawer);
    document.getElementById("cartOverlay").addEventListener("click", closeCartDrawer);
    document.getElementById("proceedToCheckoutBtn").addEventListener("click", () => {
      closeCartDrawer();
      navigateTo("checkout");
    });

    // Promo codes
    document.getElementById("drawerApplyPromoBtn").addEventListener("click", () => {
      applyPromoCode(document.getElementById("drawerPromoInput").value, "drawerPromoFeedback");
    });
    document.getElementById("checkoutApplyPromoBtn").addEventListener("click", () => {
      applyPromoCode(document.getElementById("checkoutPromoInput").value, "checkoutPromoFeedback");
    });

    // Product modal close
    document.getElementById("closeProductModalBtn").addEventListener("click", closeProductModal);
    document.getElementById("productModalOverlay").addEventListener("click", (e) => {
      if (e.target.id === "productModalOverlay") closeProductModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeProductModal();
        closeCartDrawer();
      }
    });

    // Shipping options
    document.querySelectorAll('input[name="shipSpeed"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.shippingSpeed = e.target.value;
        document.querySelectorAll(".shipping-option").forEach((lbl) => {
          lbl.classList.toggle("selected", lbl.querySelector("input").checked);
        });
        renderCheckout();
      });
    });

    // Card formatting & live 3D flip
    const cardNumber = document.getElementById("cardNumber");
    const cardExpiry = document.getElementById("cardExpiry");
    const cardCvv = document.getElementById("cardCvv");
    const cardHolder = document.getElementById("cardHolder");
    const cardPreview = document.getElementById("creditCardPreview");

    cardNumber.addEventListener("input", () => {
      cardNumber.value = formatCardNumber(cardNumber.value);
      updateCardPreview();
    });
    cardHolder.addEventListener("input", updateCardPreview);
    cardExpiry.addEventListener("input", () => {
      let digits = cardExpiry.value.replace(/\D/g, "").slice(0, 4);
      if (digits.length >= 3) digits = digits.slice(0, 2) + "/" + digits.slice(2);
      cardExpiry.value = digits;
      updateCardPreview();
    });
    cardCvv.addEventListener("input", () => {
      cardCvv.value = cardCvv.value.replace(/\D/g, "").slice(0, 4);
      updateCardPreview();
    });
    cardCvv.addEventListener("focus", () => cardPreview.classList.add("flipped"));
    cardCvv.addEventListener("blur", () => cardPreview.classList.remove("flipped"));

    // Fill demo test card helper
    document.getElementById("fillTestCardBtn").addEventListener("click", () => {
      if (!document.getElementById("shipName").value) {
        document.getElementById("shipName").value = "Janani Nair";
        document.getElementById("shipEmail").value = "janani@example.com.my";
        document.getElementById("shipPhone").value = "+60 12-345 6789";
        document.getElementById("shipAddress").value = "No. 18, Jalan Telawi 3, Bangsar";
        document.getElementById("shipCity").value = "Kuala Lumpur";
        document.getElementById("shipPostal").value = "59100";
      }
      cardHolder.value = "JANANI NAIR";
      cardNumber.value = "4242 4242 4242 4242";
      cardExpiry.value = "08/29";
      cardCvv.value = "424";
      updateCardPreview();
      clearFieldErrors();
      showToast("Demo test card filled");
    });

    // Payment submit
    document.getElementById("paymentForm").addEventListener("submit", handlePaymentSubmit);

    // Receipt actions
    document.getElementById("trackNewOrderBtn").addEventListener("click", () => {
      document.getElementById("orderConfirmation").classList.add("hidden");
      navigateTo("track", state.lastCreatedOrder ? state.lastCreatedOrder.orderId : state.activeOrderId);
    });
    document.getElementById("printReceiptBtn").addEventListener("click", () => window.print());

    // Tracking search
    document.getElementById("trackSearchForm").addEventListener("submit", handleTrackSearch);
  }

  /* -------------------- Initial Boot -------------------- */
  function init() {
    renderCategoryFilters();
    renderProducts();
    updateCartBadge();
    updateCardPreview();
    bindEvents();

    // Respect initial hash
    const hash = window.location.hash.replace(/^#/, "");
    if (hash.startsWith("track/")) {
      const id = hash.split("/")[1];
      navigateTo("track", id);
    } else if (hash === "checkout" || hash === "track") {
      navigateTo(hash);
    }
  }

  init();
})();
