/* Shared backend cart bridge for ORGO category pages.
 * Uses the same /api/cart backend flow as home.js; localStorage is only a display cache.
 */
(function () {
  "use strict";
  const API = window.location.origin;
  let cachedCustomerId = null;

  function parseJson(value) { try { return JSON.parse(value || "null"); } catch (_) { return null; } }
  async function getCustomerId() {
    if (cachedCustomerId) return cachedCustomerId;
    try {
      const response = await fetch(`${API}/api/users/me`, { headers: { Accept: "application/json" }, credentials: "same-origin" });
      if (response.ok) {
        const me = await response.json();
        if (me && me.authenticated === true && String(me.role || "").toUpperCase() === "CUSTOMER" && me.customerId) {
          cachedCustomerId = Number(me.customerId);
          if (Number.isSafeInteger(cachedCustomerId) && cachedCustomerId > 0) {
            localStorage.setItem("orgo_customer_id", String(cachedCustomerId));
            return cachedCustomerId;
          }
        }
      }
    } catch (_) {}
    const customer = parseJson(localStorage.getItem("orgo_customer"));
    if (customer && String(customer.role || "").toUpperCase() === "CUSTOMER" && customer.id) {
      const userId = Number(customer.id);
      const response = await fetch(`${API}/api/customers/user/${encodeURIComponent(userId)}`, { headers: { Accept: "application/json" }, credentials: "same-origin" });
      if (!response.ok) throw new Error(response.status === 404 ? "Customer profile was not found. Please complete your customer profile first." : `Could not load customer profile (HTTP ${response.status}).`);
      const profile = await response.json();
      cachedCustomerId = Number(profile && profile.id);
      if (Number.isSafeInteger(cachedCustomerId) && cachedCustomerId > 0) {
        localStorage.setItem("orgo_customer_id", String(cachedCustomerId));
        return cachedCustomerId;
      }
    }
    throw new Error("Please log in with your customer account before adding products to cart.");
  }
  async function request(url, options) {
    const response = await fetch(url, { credentials: "same-origin", ...options, headers: { Accept: "application/json", "Content-Type": "application/json", ...(options && options.headers || {}) } });
    const raw = await response.text(); let body = null;
    try { body = raw ? JSON.parse(raw) : null; } catch (_) { body = raw; }
    if (!response.ok) throw new Error(body && typeof body === "object" ? (body.message || body.error || body.detail || `Request failed (HTTP ${response.status}).`) : (body || `Request failed (HTTP ${response.status}).`));
    return body;
  }
  function setCount(count) {
    ["cartCount", "cart-count", "cartBadge"].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = String(count); });
    document.querySelectorAll("[data-cart-count]").forEach(el => { el.textContent = String(count); });
  }
  async function refreshCount() {
    try {
      const customerId = await getCustomerId();
      const items = await request(`${API}/api/cart/customer/${customerId}`, { method: "GET" });
      if (!Array.isArray(items)) return;
      const count = items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
      setCount(count);
      const normalized = items.map(item => {
        const p = item.product || {};
        return { id: String(p.id ?? ""), productId: String(p.id ?? ""), backendCartId: item.id, name: p.productName || "ORGO Product", price: Number(p.price || 0), image: p.image || "", category: p.category || "Products", unit: p.unit || "", quantity: Number(item.quantity || 1), qty: Number(item.quantity || 1) };
      });
      localStorage.setItem("orgo_cart", JSON.stringify(normalized));
      localStorage.setItem("orgoCart", JSON.stringify(normalized));
    } catch (error) {
      // Do not clear local data on a logged-out or temporarily unavailable session.
      console.debug("ORGO cart count could not be refreshed:", error.message);
    }
  }
  async function add(product, quantity, options) {
    options = options || {};
    if (!product) throw new Error("Product not found.");
    const id = Number(product.id ?? product.productId ?? product.product_id);
    const amount = Math.max(1, Math.floor(Number(quantity || product.quantity || product.qty || 1)));
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("This product does not have a valid backend product ID.");
    const customerId = await getCustomerId();
    if (options.buyNow) {
      localStorage.setItem("orgo_buy_now_item", JSON.stringify({ id: String(id), productId: String(id), name: product.name || product.productName || "ORGO Product", category: product.category || "Products", price: Number(product.price || 0), image: product.image || "", unit: product.unit || "", quantity: amount, qty: amount }));
      window.location.href = "/html/checkout.html?mode=buy-now";
      return;
    }
    const saved = await request(`${API}/api/cart`, { method: "POST", body: JSON.stringify({ customerId, product: { id }, quantity: amount }) });
    const items = await request(`${API}/api/cart/customer/${customerId}`, { method: "GET" });
    if (Array.isArray(items)) {
      const count = items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
      setCount(count);
      const normalized = items.map(item => { const p = item.product || {}; return { id: String(p.id ?? ""), productId: String(p.id ?? ""), backendCartId: item.id, name: p.productName || "ORGO Product", price: Number(p.price || 0), image: p.image || "", category: p.category || "Products", unit: p.unit || "", quantity: Number(item.quantity || 1), qty: Number(item.quantity || 1) }; });
      localStorage.setItem("orgo_cart", JSON.stringify(normalized)); localStorage.setItem("orgoCart", JSON.stringify(normalized));
    }
    return saved;
  }
  window.OrgoCartBridge = { add, refreshCount };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refreshCount); else refreshCount();
})();
