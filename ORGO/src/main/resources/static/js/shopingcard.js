/*
 * ORGO Shopping Cart
 * Preserves the ORGO cart design and supports legacy localStorage cart keys.
 * Checkout continues on the separate /html/checkout.html page.
 */
"use strict";

document.addEventListener("DOMContentLoaded", initShoppingCart);

function initShoppingCart() {
  const CART_KEYS = [
    "orgoCart", "orgo_cart", "cart", "shoppingCart", "shopping_cart",
    "orgo_cart_items", "cartItems", "cart_items", "orgo-cart"
  ];
  const WISHLIST_KEYS = ["orgoWishlist", "orgo_wishlist", "wishlist", "wishList"];
  const MAX_QTY = 99;

  const cartItems = document.getElementById("cartItems");
  const emptyCart = document.getElementById("emptyCart");
  const itemCount = document.getElementById("cartItemCount");
  const subtotalEl = document.getElementById("cartSubtotal");
  const totalEl = document.getElementById("cartTotal");
  const checkoutBtn = document.getElementById("checkoutBtn");
  const clearBtn = document.getElementById("clearCartBtn");
  const notice = document.getElementById("cartNotice");

  const API_BASE = window.location.origin;
  let backendCustomerId = null;
  let backendReady = false;

  async function apiRequest(url, options = {}) {
    const token = localStorage.getItem("token") || localStorage.getItem("jwtToken") || localStorage.getItem("jwt");
    const headers = { Accept: "application/json", "Content-Type": "application/json", ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, { credentials: "same-origin", ...options, headers });
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (_) { body = text; }
    if (!response.ok) {
      const message = body && typeof body === "object" ? (body.message || body.error || body.detail) : body;
      throw new Error(message || `Cart request failed (HTTP ${response.status}).`);
    }
    return body;
  }

  async function resolveCustomerId() {
    const me = await apiRequest(`${API_BASE}/api/users/me`, { method: "GET" });
    if (!me || me.authenticated !== true || String(me.role || "").toUpperCase() !== "CUSTOMER" || !me.customerId) {
      throw new Error("Please log in with your customer account to view your saved cart.");
    }
    const id = Number(me.customerId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Your customer profile is invalid. Please sign in again.");
    localStorage.setItem("orgo_customer_id", String(id));
    return id;
  }

  function fromBackend(row) {
    const p = row && row.product ? row.product : {};
    let image = String(p.image || p.imageUrl || "");
    if (image && !/^https?:\/\//i.test(image) && !image.startsWith("/")) image = `/uploads/${image}`;
    const farmer = p.farmer;
    return normalizeItem({
      id: p.id, productId: p.id, backendCartId: row.id,
      name: p.productName || "ORGO Product", category: p.category || "Products",
      image: image || "/Images/logo.png", price: p.price, quantity: row.quantity,
      unit: p.unit || "kg", farmer: typeof farmer === "string" ? farmer : (farmer?.name || farmer?.fullName || "ORGO Marketplace"),
      organicStatus: p.organicStatus
    });
  }

  function saveBackendCartToStorage(items) {
    const serialized = JSON.stringify(items);
    CART_KEYS.forEach(key => { try { localStorage.setItem(key, serialized); } catch (_) {} });
  }

  async function loadBackendCart(showErrors = true) {
    try {
      backendCustomerId = await resolveCustomerId();
      const rows = await apiRequest(`${API_BASE}/api/cart/customer/${backendCustomerId}`, { method: "GET" });
      const items = Array.isArray(rows) ? rows.map(fromBackend) : [];
      backendReady = true;
      saveBackendCartToStorage(items);
      render();
      return items;
    } catch (error) {
      backendReady = false;
      if (showErrors) showNotice(error.message || "Could not load your saved ORGO cart.", "error");
      return null;
    }
  }

  function readArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(value)) return value;
      if (value && typeof value === "object") {
        for (const property of ["items", "cartItems", "products", "cart", "data"]) {
          if (Array.isArray(value[property])) return value[property];
        }
      }
    } catch (error) {
      console.warn("ORGO could not read storage key:", key, error);
    }
    return [];
  }

  function getId(item) {
    return String(item?.id ?? item?.productId ?? item?.product_id ?? item?._id ?? "").trim();
  }

  function normalizeItem(raw) {
    const name = String(raw?.name ?? raw?.productName ?? raw?.product_name ?? raw?.title ?? raw?.product ?? "ORGO Product");
    const category = String(raw?.category ?? raw?.productCategory ?? raw?.product_category ?? raw?.type ?? "Products");
    const slug = (category + "-" + name).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = getId(raw) || ("orgo-" + (slug || "product"));

    // Preserve the actual image URL saved with the product/cart item.
    // Legacy hardcoded category image mappings were removed because those files
    // are no longer stored in static/Images.
    let image = String(
      raw?.image ?? raw?.imageUrl ?? raw?.imageURL ?? raw?.image_url ?? raw?.img ??
      raw?.productImage ?? raw?.product_image ?? raw?.imagePath ?? raw?.photo ?? ""
    ).trim();

    const rawQuantity = Number(raw?.quantity ?? raw?.qty ?? raw?.count ?? 1);
    const quantity = Math.max(1, Math.min(MAX_QTY, Number.isFinite(rawQuantity) ? Math.floor(rawQuantity) : 1));
    const rawPrice = Number(String(raw?.price ?? raw?.unitPrice ?? raw?.productPrice ?? raw?.product_price ?? 0).replace(/[₹,\s]/g, ""));
    const price = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
    const farmer = String(raw?.farmer ?? raw?.farmerName ?? raw?.farmer_name ?? "ORGO Marketplace");
    const organicValue = String(raw?.organicStatus ?? raw?.organic_status ?? raw?.organic ?? "").toLowerCase();
    const organic = raw?.organic === true || ["true", "yes", "organic", "1"].includes(organicValue);

    return { ...raw, id, productId: id, name, category, image, price, quantity, qty: quantity, farmer, organic };
  }

  function getCart() {
    const merged = new Map();
    CART_KEYS.forEach(key => {
      readArray(key).forEach(raw => {
        if (!raw || typeof raw !== "object") return;
        const item = normalizeItem(raw);
        const current = merged.get(item.id);
        if (!current) {
          merged.set(item.id, item);
        } else {
          // Legacy keys can contain duplicate copies of the same cart.
          // Use the highest quantity rather than adding duplicates together.
          merged.set(item.id, {
            ...current,
            ...item,
            quantity: Math.max(current.quantity, item.quantity),
            qty: Math.max(current.quantity, item.quantity),
            image: item.image || current.image,
            name: item.name !== "ORGO Product" ? item.name : current.name
          });
        }
      });
    });
    return Array.from(merged.values());
  }

  function saveCart(cart) {
    const normalized = cart.map(normalizeItem).filter(item => item.id);
    const serialized = JSON.stringify(normalized);
    let saved = true;
    CART_KEYS.forEach(key => {
      try {
        localStorage.setItem(key, serialized);
      } catch (error) {
        saved = false;
        console.warn("ORGO could not save cart key:", key, error);
      }
    });
    return saved;
  }

  function money(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(amount) || 0);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function categoryIcon(category) {
    const value = String(category).toLowerCase();
    if (value.includes("fruit")) return "fa-apple-whole";
    if (value.includes("veget")) return "fa-carrot";
    if (value.includes("seed")) return "fa-seedling";
    if (value.includes("agri")) return "fa-tractor";
    return "fa-leaf";
  }

  function resolveImage(item) {
    // Product images must come from the backend/product record, not old
    // category-specific static files that have been removed.
    return item.image || "/Images/logo.png";
  }

  function showNotice(message, type = "success") {
    if (!notice) return;
    notice.textContent = message;
    notice.classList.toggle("error", type === "error");
    notice.hidden = false;
  }

  function toast(message, type = "success") {
    const container = document.getElementById("orgoToastContainer");
    if (!container) {
      console.info(message);
      return;
    }
    const element = document.createElement("div");
    element.className = "orgo-toast" + (type === "error" ? " error" : "");
    element.textContent = message;
    container.appendChild(element);
    requestAnimationFrame(() => element.classList.add("show"));
    window.setTimeout(() => {
      element.classList.remove("show");
      window.setTimeout(() => element.remove(), 250);
    }, 2800);
  }

  function updateHeaderCounts(cart = getCart()) {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartBadge = document.getElementById("cartCount");
    if (cartBadge) cartBadge.textContent = String(count);

    const wishlistCount = WISHLIST_KEYS.reduce(
      (largest, key) => Math.max(largest, readArray(key).length), 0
    );
    const wishlistBadge = document.getElementById("wishlistCount");
    if (wishlistBadge) wishlistBadge.textContent = String(wishlistCount);
  }

  function render() {
    const cart = getCart();
    const units = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    itemCount.textContent = `(${units} ${units === 1 ? "item" : "items"})`;
    subtotalEl.textContent = money(subtotal);
    totalEl.textContent = money(subtotal); // Delivery is calculated/displayed at checkout.
    emptyCart.hidden = cart.length !== 0;
    cartItems.hidden = cart.length === 0;
    clearBtn.hidden = cart.length === 0;
    checkoutBtn.disabled = cart.length === 0;

    cartItems.innerHTML = cart.map(item => {
      const image = escapeHtml(resolveImage(item));
      const name = escapeHtml(item.name);
      const category = escapeHtml(item.category);
      const farmer = escapeHtml(item.farmer);
      const id = escapeHtml(item.id);
      const organic = item.organic
        ? '<span class="organic-badge"><i class="fa-solid fa-leaf"></i> Organic listing</span>'
        : "";

      return `
        <article class="cart-item" data-cart-id="${id}">
          <div class="cart-item-image">
            <img src="${image}" alt="${name}" loading="lazy"
              onerror="this.onerror=null;this.src='/Images/logo.png';">
          </div>
          <div class="cart-item-info">
            <div class="cart-item-category"><i class="fa-solid ${categoryIcon(item.category)}"></i> ${category}</div>
            <h3 class="cart-item-title">${name}</h3>
            <p class="cart-item-meta">${farmer}<span class="dot">•</span>${money(item.price)} each</p>
            ${organic}
            <div class="quantity-row">
              <div class="quantity-control" aria-label="Quantity for ${name}">
                <button type="button" data-action="decrease" data-id="${id}" aria-label="Decrease quantity" ${item.quantity <= 1 ? "disabled" : ""}>
                  <i class="fa-solid fa-minus"></i>
                </button>
                <input type="number" min="1" max="${MAX_QTY}" step="1" value="${item.quantity}"
                  data-action="quantity" data-id="${id}" aria-label="Quantity for ${name}">
                <button type="button" data-action="increase" data-id="${id}" aria-label="Increase quantity" ${item.quantity >= MAX_QTY ? "disabled" : ""}>
                  <i class="fa-solid fa-plus"></i>
                </button>
              </div>
              <button type="button" class="remove-item-btn" data-action="remove" data-id="${id}">
                <i class="fa-regular fa-trash-can"></i> Remove
              </button>
            </div>
          </div>
          <div class="cart-item-total">
            <strong>${money(item.price * item.quantity)}</strong>
            <small>Item total</small>
          </div>
        </article>`;
    }).join("");

    updateHeaderCounts(cart);
  }

  async function changeQuantity(id, delta) {
    const cart = getCart();
    const item = cart.find(entry => entry.id === id);
    if (!item) return;
    const next = Math.max(1, Math.min(MAX_QTY, item.quantity + delta));
    if (!backendReady || !item.backendCartId || !backendCustomerId) {
      showNotice("This item is not linked to your saved ORGO cart. Please add it again from the marketplace.", "error");
      return;
    }
    try {
      await apiRequest(`${API_BASE}/api/cart/${item.backendCartId}`, {
        method: "PUT",
        body: JSON.stringify({ customerId: backendCustomerId, product: { id: Number(item.id) }, quantity: next })
      });
      await loadBackendCart(false);
    } catch (error) {
      showNotice(error.message || "Could not update cart quantity.", "error");
      await loadBackendCart(false);
    }
  }

  cartItems.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { id, action } = button.dataset;
    if (action === "increase") { await changeQuantity(id, 1); return; }
    if (action === "decrease") { await changeQuantity(id, -1); return; }

    if (action === "remove") {
      const removed = getCart().find(item => item.id === id);
      if (!backendReady || !removed?.backendCartId) {
        showNotice("This item is not linked to your saved ORGO cart. Please add it again from the marketplace.", "error");
        return;
      }
      try {
        await apiRequest(`${API_BASE}/api/cart/${removed.backendCartId}`, { method: "DELETE" });
        await loadBackendCart(false);
        toast((removed?.name || "Product") + " removed from your cart.");
      } catch (error) {
        showNotice(error.message || "Could not remove this product.", "error");
      }
    }
  });

  cartItems.addEventListener("change", async event => {
    const input = event.target.closest('input[data-action="quantity"]');
    if (!input) return;
    const value = Number(input.value);
    const quantity = Math.max(1, Math.min(MAX_QTY, Number.isFinite(value) ? Math.floor(value) : 1));
    const item = getCart().find(entry => entry.id === input.dataset.id);
    if (!item || !backendReady || !item.backendCartId || !backendCustomerId) {
      showNotice("This item is not linked to your saved ORGO cart. Please add it again.", "error");
      return;
    }
    try {
      await apiRequest(`${API_BASE}/api/cart/${item.backendCartId}`, {
        method: "PUT",
        body: JSON.stringify({ customerId: backendCustomerId, product: { id: Number(item.id) }, quantity })
      });
      await loadBackendCart(false);
    } catch (error) {
      showNotice(error.message || "Could not update cart quantity.", "error");
      await loadBackendCart(false);
    }
  });

  clearBtn.addEventListener("click", async () => {
    const cart = getCart();
    if (!cart.length) { toast("Your cart is already empty."); return; }
    if (!window.confirm("Clear all products from your cart?")) return;
    if (!backendReady) {
      showNotice("Please sign in and load your saved ORGO cart before clearing it.", "error");
      return;
    }
    try {
      await Promise.all(cart.filter(item => item.backendCartId).map(item =>
        apiRequest(`${API_BASE}/api/cart/${item.backendCartId}`, { method: "DELETE" })
      ));
      await loadBackendCart(false);
      showNotice("Your cart has been cleared.");
    } catch (error) {
      showNotice(error.message || "Could not clear your saved cart.", "error");
      await loadBackendCart(false);
    }
  });

  checkoutBtn.addEventListener("click", async () => {
    const cart = getCart();
    if (!cart.length) {
      showNotice("Your cart is empty. Add a product before checkout.", "error");
      return;
    }

    const serverCart = await loadBackendCart(true);
    if (!serverCart || !serverCart.length) {
      showNotice("Your saved ORGO cart is empty. Add products from the marketplace before checkout.", "error");
      return;
    }
    window.location.href = "/html/checkout.html";
  });

  window.addEventListener("storage", event => {
    if (!event.key || CART_KEYS.includes(event.key) || WISHLIST_KEYS.includes(event.key)) {
      render();
    }
  });

  // The database cart is the source of truth for signed-in customers.
  render();
  loadBackendCart(true);
}
