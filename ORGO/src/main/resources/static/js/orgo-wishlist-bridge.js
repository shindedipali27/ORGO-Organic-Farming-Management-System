/* ORGO shared backend Wishlist bridge. Requires the Spring Boot session login. */
(function () {
  "use strict";
  const API = window.location.origin;
  const KEYS = ["orgoWishlist", "orgo_wishlist"];
  let customerIdPromise = null;
  let listPromise = null;
  const pendingToggles = new Map();

  function safeArray(value) { return Array.isArray(value) ? value : []; }

  function ensureHeartStyles() {
    if (document.getElementById("orgoWishlistHeartStyles")) return;
    const style = document.createElement("style");
    style.id = "orgoWishlistHeartStyles";
    style.textContent = `
      .fruit-wishlist-button, .wishlist-product-button,
      .seed-wishlist-button, .vegetable-wishlist-button,
      .agri-wishlist-button {
        transition: color .18s ease, background-color .18s ease,
                    border-color .18s ease, transform .18s ease;
      }
      .fruit-wishlist-button.active, .fruit-wishlist-button.saved,
      .wishlist-product-button.active, .wishlist-product-button.saved,
      .seed-wishlist-button.active, .seed-wishlist-button.is-active,
      .vegetable-wishlist-button.active, .vegetable-wishlist-button.is-active,
      .agri-wishlist-button.active {
        color: #e11d48 !important;
        border-color: #e11d48 !important;
        background-color: #fff0f3 !important;
      }
      .fruit-wishlist-button.active i, .fruit-wishlist-button.saved i,
      .seed-wishlist-button.active i, .seed-wishlist-button.is-active i,
      .vegetable-wishlist-button.active i, .vegetable-wishlist-button.is-active i,
      .agri-wishlist-button.active i {
        color: #e11d48 !important;
      }
      .seed-wishlist-button.active i, .seed-wishlist-button.is-active i,
      .vegetable-wishlist-button.active i, .vegetable-wishlist-button.is-active i,
      .agri-wishlist-button.active i { font-weight: 900 !important; }
      .fruit-wishlist-button.active, .seed-wishlist-button.active,
      .vegetable-wishlist-button.active, .agri-wishlist-button.active {
        transform: scale(1.03);
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function syncHeartButtons(items) {
    const savedIds = new Set(safeArray(items).map(item => String(
      item && typeof item === "object"
        ? (item.id ?? item.productId ?? item.product_id ?? "")
        : item
    )));
    const selector = [
      ".fruit-wishlist-button", ".wishlist-product-button",
      ".seed-wishlist-button", ".vegetable-wishlist-button",
      ".agri-wishlist-button"
    ].join(",");
    document.querySelectorAll(selector).forEach(button => {
      const id = String(button.dataset.productId ?? button.dataset.id ?? "");
      if (!id) return;
      const active = savedIds.has(id);
      button.classList.toggle("active", active);
      button.classList.toggle("saved", active);
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      const icon = button.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-solid", active);
        icon.classList.toggle("fa-regular", !active);
      }
      if (button.classList.contains("fruit-wishlist-button")) {
        button.setAttribute("aria-label", active ? "Remove from wishlist" : "Add to wishlist");
      }
    });
  }
  ensureHeartStyles();
  window.addEventListener("orgo:wishlist-changed", event => syncHeartButtons(event.detail && event.detail.items));
  window.addEventListener("storage", event => {
    if (KEYS.includes(event.key)) {
      try { syncHeartButtons(JSON.parse(event.newValue || "[]")); } catch (_) {}
    }
  });
  function writeLocal(items) {
    const value = JSON.stringify(items);
    KEYS.forEach(key => { try { localStorage.setItem(key, value); } catch (_) {} });
    syncHeartButtons(items);
    try { window.dispatchEvent(new CustomEvent("orgo:wishlist-changed", { detail: { items } })); } catch (_) {}
  }
  async function request(url, options) {
    const response = await fetch(url, {
      credentials: "same-origin", headers: { Accept: "application/json", "Content-Type": "application/json" },
      ...(options || {})
    });
    const raw = await response.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = raw; }
    if (!response.ok) {
      const message = data && typeof data === "object" ? (data.message || data.error || data.detail) : data;
      throw new Error(message || (response.status === 401 ? "Please log in with your customer account to use Wishlist." : `Wishlist request failed (HTTP ${response.status}).`));
    }
    return data;
  }
  async function getCustomerId() {
    if (!customerIdPromise) customerIdPromise = (async () => {
      const me = await request(`${API}/api/users/me`, { method: "GET" });
      if (!me || me.authenticated !== true || String(me.role || "").toUpperCase() !== "CUSTOMER") {
        throw new Error("Please log in with your customer account to use Wishlist.");
      }
      let id = Number(me.customerId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        const userId = Number(me.id);
        if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error("Could not identify your customer profile. Please complete your profile first.");
        const customer = await request(`${API}/api/customers/user/${encodeURIComponent(userId)}`, { method: "GET" });
        id = Number(customer && customer.id);
      }
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Your customer profile ID is invalid.");
      try { localStorage.setItem("orgo_customer_id", String(id)); } catch (_) {}
      return id;
    })().catch(error => { customerIdPromise = null; throw error; });
    return customerIdPromise;
  }
  function normalize(row) {
    const p = row && row.product ? row.product : {};
    const id = String(p.id ?? row.productId ?? row.product_id ?? row.id ?? "");
    return {
      id, productId: id, wishlistId: row && row.id,
      name: p.productName || p.name || row.name || "ORGO Product",
      productName: p.productName || p.name || row.name || "ORGO Product",
      price: Number(p.price ?? row.price ?? 0),
      image: p.image || row.image || "",
      category: p.category || row.category || "Products",
      unit: p.unit || row.unit || "kg",
      quantity: 1, qty: 1, backend: true
    };
  }
  async function load(force) {
    if (listPromise && !force) return listPromise;
    listPromise = (async () => {
      const customerId = await getCustomerId();
      const rows = await request(`${API}/api/wishlist/customer/${customerId}`, { method: "GET" });
      const items = safeArray(rows).map(normalize).filter(item => item.id && item.id !== "undefined");
      writeLocal(items);
      return items;
    })().catch(error => { listPromise = null; throw error; });
    return listPromise;
  }
  async function toggle(product) {
    if (!product) throw new Error("Product not found.");
    const productId = Number(product.id ?? product.productId ?? product.product_id);
    if (!Number.isSafeInteger(productId) || productId <= 0) throw new Error("This product does not have a valid backend product ID.");
    const key = String(productId);
    if (pendingToggles.has(key)) return pendingToggles.get(key);
    const operation = (async () => {
      const customerId = await getCustomerId();
      const items = await load(true);
      const existing = items.find(item => String(item.id) === key);
      if (existing) {
        if (!existing.wishlistId) throw new Error("Could not identify the saved Wishlist entry. Refresh and try again.");
        await request(`${API}/api/wishlist/${encodeURIComponent(existing.wishlistId)}`, { method: "DELETE" });
      } else {
        await request(`${API}/api/wishlist`, { method: "POST", body: JSON.stringify({ customerId, product: { id: productId } }) });
      }
      listPromise = null;
      return await load(true);
    })();
    pendingToggles.set(key, operation);
    try { return await operation; }
    finally { pendingToggles.delete(key); }
  }
  async function remove(item) {
    if (!item || !item.wishlistId) throw new Error("Could not identify the saved Wishlist entry. Refresh and try again.");
    await request(`${API}/api/wishlist/${encodeURIComponent(item.wishlistId)}`, { method: "DELETE" });
    listPromise = null;
    return await load(true);
  }
  window.OrgoWishlistBridge = { load, toggle, remove, normalize, writeLocal };
})();
