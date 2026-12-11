/* ORGO Order Confirmation — loads the saved order and its items from Spring Boot. */
"use strict";

document.addEventListener("DOMContentLoaded", initOrderSuccess);

async function initOrderSuccess() {
  const API_BASE = "http://localhost:8080";
  const PREVIEW_KEY = "orgoOrderPreviews";
  const CART_KEYS = ["orgoCart", "orgo_cart", "cart", "shoppingCart", "shopping_cart", "orgo_cart_items", "cartItems", "cart_items", "orgo-cart"];
  const WISHLIST_KEYS = ["orgoWishlist", "orgo_wishlist", "wishlist", "wishList"];
  const $ = id => document.getElementById(id);
  if ($("footerYear")) $("footerYear").textContent = String(new Date().getFullYear());

  function readArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === "object") {
        for (const field of ["items", "cartItems", "products", "cart", "data"]) if (Array.isArray(parsed[field])) return parsed[field];
      }
    } catch (error) { console.warn("Could not read ORGO storage key:", key, error); }
    return [];
  }
  function firstNonEmpty(keys) { for (const key of keys) { const v = readArray(key); if (v.length) return v; } return []; }
  function money(value) {
    const n = Number(value);
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0);
  }
  function safeText(value, fallback = "—") { const t = String(value ?? "").trim(); return t || fallback; }
  function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c])); }
  function formatDate(value) {
    if (!value) return "Not available";
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "Not available" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(d);
  }
  function getToken() {
    for (const key of ["token", "jwtToken", "authToken", "accessToken", "orgoToken"]) {
      try {
        const raw = localStorage.getItem(key); if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (typeof parsed === "string") return parsed;
        if (parsed && typeof parsed === "object") { const t = parsed.token || parsed.accessToken || parsed.jwt; if (t) return t; }
      } catch (_) { const raw = localStorage.getItem(key); if (raw) return raw; }
    }
    return null;
  }
  async function apiRequest(url) {
    const token = getToken();
    const headers = {}; if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, { method: "GET", credentials: "same-origin", headers });
    const raw = await response.text(); let body = null;
    try { body = raw ? JSON.parse(raw) : null; } catch (_) { body = raw; }
    if (!response.ok) {
      const message = body && typeof body === "object" ? body.message || body.error || body.detail : body;
      throw new Error(message || `Server request failed (${response.status}).`);
    }
    return body;
  }
  function updateHeaderCounts() {
    const cart = firstNonEmpty(CART_KEYS);
    const count = cart.reduce((sum, item) => { const q = Number(item?.cartQuantity ?? item?.qty ?? item?.count ?? item?.quantity ?? 1); return sum + (Number.isFinite(q) ? Math.max(1, Math.floor(q)) : 1); }, 0);
    const wishlist = firstNonEmpty(WISHLIST_KEYS);
    const ids = new Set(wishlist.map(item => String(item?.id ?? item?.productId ?? item?.product_id ?? item?.name ?? item?.productName ?? item ?? "")).filter(Boolean));
    if ($("cartCount")) $("cartCount").textContent = String(count);
    if ($("wishlistCount")) $("wishlistCount").textContent = String(ids.size);
  }
  function showError(message) {
    $("previewContent").hidden = true;
    $("noPreview").hidden = false;
    $("noPreviewTitle").textContent = "Order could not be verified";
    $("noPreviewMessage").textContent = message;
    $("previewBadge").textContent = "Verification needed";
    $("successTitle").textContent = "We couldn't verify your order";
    $("successIntro").textContent = "The server did not return confirmed order details.";
    $("orderWarning").hidden = false;
    $("orderWarningText").textContent = message;
    $("confirmationCard").classList.add("confirmation-empty");
  }
  function renderItems(items) {
    const list = Array.isArray(items) ? items : [];
    $("itemCount").textContent = `${list.length} ${list.length === 1 ? "item" : "items"}`;
    $("successItems").innerHTML = list.length ? list.map(item => {
      const product = item.product || item.productDetails || {};
      const name = safeText(item.productName ?? item.name ?? product.productName ?? product.name, "ORGO Product");
      const category = safeText(item.category ?? product.category, "Products");
      const quantity = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
      const price = Number(item.price ?? item.unitPrice ?? item.unit_price ?? 0) || 0;
      const total = Number(item.lineTotal ?? item.subtotal ?? price * quantity) || 0;
      return `<article class="success-item"><div class="success-item-icon"><i class="fa-solid fa-leaf"></i></div><div class="success-item-copy"><h3>${escapeHtml(name)}</h3><p>${escapeHtml(category)} · Qty ${quantity} · ${money(price)} each</p></div><strong>${money(total)}</strong></article>`;
    }).join("") : `<p class="no-items">The order was found, but its item list was not returned by the server.</p>`;
    return list.reduce((sum, item) => sum + (Number(item.lineTotal ?? item.subtotal ?? (Number(item.price ?? item.unitPrice ?? 0) * Number(item.quantity ?? item.qty ?? 1))) || 0), 0);
  }
  function renderConfirmedOrder(order, items, preview, orderId) {
    const customer = preview?.customer || {};
    $("previewContent").hidden = false; $("noPreview").hidden = true; $("orderWarning").hidden = true;
    $("successTitle").textContent = "Your order has been placed!";
    $("successIntro").textContent = "Thank you for shopping with ORGO. Your order has been saved successfully.";
    $("previewBadge").textContent = "Order confirmed by ORGO server";
    $("previewId").textContent = `ORGO-${orderId}`;
    $("customerName").textContent = safeText(customer.fullName, "Customer");
    $("customerPhone").textContent = safeText(customer.phone);
    const backendAddress = order.deliveryAddress ?? order.address;
    const address = backendAddress || [customer.address, customer.city, customer.state, customer.pincode].filter(Boolean).join(", ");
    $("customerAddress").textContent = safeText(address, "Address not available");
    if (String(customer.landmark || "").trim()) { $("landmarkRow").hidden = false; $("customerLandmark").textContent = customer.landmark; }
    if (String(customer.instructions || "").trim()) { $("instructionsRow").hidden = false; $("customerInstructions").textContent = customer.instructions; }
    $("previewDate").textContent = formatDate(order.orderDate ?? order.createdAt ?? order.createdDate ?? preview?.createdAt);
    const method = order.paymentMethod ?? order.paymentType ?? preview?.paymentMethod;
    $("paymentChoice").textContent = method === "COD" ? "Cash on Delivery" : method === "DEMO_ONLINE" ? "Online payment (demo; payment pending)" : safeText(method, "Not available");
    $("orderStatus").textContent = safeText(order.orderStatus ?? order.status, "PLACED");
    const subtotal = Number(order.totalAmount ?? order.total ?? preview?.subtotal ?? 0) || 0;
    const calculatedItems = renderItems(items);
    $("successSubtotal").textContent = money(calculatedItems || subtotal);
    $("successTotal").textContent = money(subtotal || calculatedItems);
    $("copyPreviewId").onclick = async () => {
      try { await navigator.clipboard.writeText(`ORGO-${orderId}`); $("copyPreviewId").innerHTML = '<i class="fa-solid fa-check"></i>'; }
      catch (_) { const range = document.createRange(); range.selectNodeContents($("previewId")); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); }
    };
  }

  updateHeaderCounts();
  const params = new URLSearchParams(window.location.search);
  const orderId = Number(params.get("orderId"));
  const previews = readArray(PREVIEW_KEY);
  const preview = previews.find(p => Number(p?.orderId) === orderId) || previews[0] || null;
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    showError("A valid Order ID was not supplied. Please open this page from checkout or check My Orders. Do not place the order again until you verify whether it was saved.");
    return;
  }
  try {
    const order = await apiRequest(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}`);
    if (!order || Number(order.id ?? order.orderId) !== orderId) throw new Error("The server did not return the requested order.");
    let items = [];
    try {
      const response = await apiRequest(`${API_BASE}/api/order-items/order/${encodeURIComponent(orderId)}`);
      if (Array.isArray(response)) items = response;
      else if (Array.isArray(response?.items)) items = response.items;
    } catch (itemError) { console.warn("Order was loaded but order items could not be loaded:", itemError); }
    renderConfirmedOrder(order, items.length ? items : (preview?.items || []), preview, orderId);
  } catch (error) {
    console.error("Could not verify ORGO order:", error);
    showError("We could not load this order from the server. Check My Orders before retrying checkout, so you do not accidentally create a duplicate order. " + (error.message || ""));
  }
}
