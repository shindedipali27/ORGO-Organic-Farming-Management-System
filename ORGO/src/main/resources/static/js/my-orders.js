/* ORGO My Orders
 * Reads confirmed orders from GET /api/orders/customer/{customerId}.
 * Order line items are read from GET /api/order-items/order/{orderId}.
 * This page does not convert a local checkout preview into a confirmed order.
 */
(() => {
  "use strict";

  const API_BASE = `${window.location.origin}/api`;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const state = { orders: [], itemsByOrder: new Map(), filtered: [], loading: false };
  const els = {
    message: $("#orders-message"),
    list: $("#orders-list"),
    empty: $("#orders-empty"),
    emptyTitle: $("#empty-title"),
    emptyDescription: $("#empty-description"),
    search: $("#order-search"),
    status: $("#status-filter"),
    refresh: $("#refresh-orders"),
    modal: $("#order-details-modal"),
    modalContent: $("#order-modal-content"),
    cartCount: $("#cart-count"),
    wishlistCount: $("#wishlist-count")
  };

  function safeParse(value, fallback = null) {
    try { return value ? JSON.parse(value) : fallback; } catch (_) { return fallback; }
  }

  function getCustomerId() {
    const keys = ["orgo_customer_id", "customerId", "customer_id", "customerID", "userId", "user_id"];
    for (const key of keys) {
      const value = localStorage.getItem(key);
      if (value && /^\d+$/.test(value.trim())) return value.trim();
    }
    const objects = ["orgoCustomer", "customer", "currentUser", "loggedInUser", "user", "orgo_user"];
    for (const key of objects) {
      const item = safeParse(localStorage.getItem(key));
      if (!item || typeof item !== "object") continue;
      const id = item.customerId ?? item.customer_id ?? item.customerID ?? item.userId ?? item.user_id ?? item.id;
      if (id !== undefined && id !== null && /^\d+$/.test(String(id))) return String(id);
    }
    return null;
  }

  function readCount(keys) {
    for (const key of keys) {
      const parsed = safeParse(localStorage.getItem(key));
      if (Array.isArray(parsed)) return parsed.reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0);
    }
    return 0;
  }

  function updateNavCounts() {
    const cart = readCount(["orgoCart", "orgo_cart", "cart", "cartItems"]);
    const wishlist = readCount(["orgo_wishlist", "orgoWishlist", "wishlist", "wishlistItems"]);
    if (els.cartCount) els.cartCount.textContent = String(cart);
    if (els.wishlistCount) els.wishlistCount.textContent = String(wishlist);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function money(value) {
    const number = Number(value);
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number.isFinite(number) ? number : 0);
  }

  function normalizeStatus(value) {
    const raw = String(value || "PLACED").trim().toUpperCase().replace(/[_-]+/g, " ");
    if (raw === "OUT FOR DELIVERY" || raw === "OUT_FOR_DELIVERY") return "OUT FOR DELIVERY";
    if (raw === "SHIPPING") return "SHIPPED";
    return raw;
  }

  function statusClass(status) {
    return `status-${status.toLowerCase().replace(/\s+/g, "-")}`;
  }

  function statusLabel(status) {
    return status.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
  }

  function dateLabel(value) {
    if (!value) return "Date not available";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
  }

  async function fetchJson(url) {
    const response = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!response.ok) {
      const error = new Error(`Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function fetchOrderItems(orderId) {
    if (state.itemsByOrder.has(String(orderId))) return state.itemsByOrder.get(String(orderId));
    try {
      const data = await fetchJson(`${API_BASE}/order-items/order/${encodeURIComponent(orderId)}`);
      const items = Array.isArray(data) ? data : [];
      state.itemsByOrder.set(String(orderId), items);
      return items;
    } catch (_) {
      state.itemsByOrder.set(String(orderId), []);
      return [];
    }
  }

  function getProductName(item) {
    const product = item?.product || {};
    return product.productName || product.name || item?.productName || "ORGO product";
  }

  function getProductImage(item) {
    const product = item?.product || {};
    const image = product.image || product.imageUrl || product.imageURL || item?.image || "";
    if (!image) return "";
    if (/^(https?:|data:|blob:)/i.test(image)) return image;
    return image.startsWith("/") ? image : `/${image.replace(/^\.?\//, "")}`;
  }

  function renderProductChip(item) {
    const name = getProductName(item);
    const quantity = Math.max(1, Number(item?.quantity) || 1);
    const image = getProductImage(item);
    return `<div class="order-product-chip">
      <span class="order-product-image">${image
        ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.remove();this.parentElement.innerHTML='<i class=&quot;fas fa-leaf&quot;></i>'">`
        : `<i class="fas fa-leaf" aria-hidden="true"></i>`}</span>
      <span><span class="order-product-name">${escapeHtml(name)}</span><span class="order-product-meta">Qty ${quantity}</span></span>
    </div>`;
  }

  function orderMatches(order, items, query, selectedStatus) {
    const status = normalizeStatus(order.orderStatus);
    if (selectedStatus !== "all" && status !== selectedStatus) return false;
    if (!query) return true;
    const haystack = [
      order.id, order.orderStatus, order.paymentMethod, order.deliveryAddress,
      ...items.map(item => getProductName(item))
    ].join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase());
  }

  function renderStats(orders) {
    const delivered = orders.filter(order => normalizeStatus(order.orderStatus) === "DELIVERED").length;
    const inProgress = orders.filter(order => !["DELIVERED", "CANCELLED"].includes(normalizeStatus(order.orderStatus))).length;
    const total = orders.reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);
    $("#stat-total").textContent = String(orders.length);
    $("#stat-progress").textContent = String(inProgress);
    $("#stat-delivered").textContent = String(delivered);
    $("#stat-value").textContent = money(total);
  }

  async function renderOrders() {
    const query = els.search.value.trim();
    const status = els.status.value;
    const matching = [];
    for (const order of state.orders) {
      const items = await fetchOrderItems(order.id);
      if (orderMatches(order, items, query, status)) matching.push({ order, items });
    }
    state.filtered = matching;
    els.list.innerHTML = matching.map(({ order, items }) => {
      const orderStatus = normalizeStatus(order.orderStatus);
      const previewItems = items.slice(0, 3).map(renderProductChip).join("");
      const remaining = Math.max(0, items.length - 3);
      const payment = String(order.paymentMethod || "Not specified").replace(/[_-]+/g, " ");
      return `<article class="order-card" data-order-id="${escapeHtml(order.id)}">
        <div class="order-card-top">
          <div><span class="order-id-label">ORDER ID</span><strong class="order-id">#ORGO-${escapeHtml(order.id)}</strong>
            <div class="order-date">Placed on ${escapeHtml(dateLabel(order.orderDate))}</div></div>
          <span class="order-status ${statusClass(orderStatus)}">${escapeHtml(statusLabel(orderStatus))}</span>
        </div>
        <div class="order-card-body">
          <div class="order-product-preview">
            ${previewItems || '<span class="order-more-items">Order item details are not available.</span>'}
            ${remaining ? `<span class="order-more-items">+${remaining} more item${remaining > 1 ? "s" : ""}</span>` : ""}
          </div>
          <div class="order-total"><span>Order total</span><strong>${money(order.totalAmount)}</strong></div>
        </div>
        <div class="order-card-bottom">
          <div class="order-payment"><strong>Payment:</strong> ${escapeHtml(payment)}</div>
          <div class="order-actions">
            <button class="order-action-button" type="button" data-view-order="${escapeHtml(order.id)}"><i class="fas fa-eye"></i> View details</button>
            <button class="order-action-button primary" type="button" data-track-order="${escapeHtml(order.id)}"><i class="fas fa-truck-fast"></i> Track order</button>
          </div>
        </div>
      </article>`;
    }).join("");

    const noResults = matching.length === 0;
    els.empty.hidden = !noResults;
    if (noResults) {
      els.emptyTitle.textContent = state.orders.length ? "No matching orders" : "No orders yet";
      els.emptyDescription.textContent = state.orders.length
        ? "Try changing the search text or status filter."
        : "Confirmed orders linked to your customer account will appear here. A checkout preview alone is not a confirmed server order.";
    }
  }

  function setMessage(text, visible = true, isError = false) {
    els.message.hidden = !visible;
    els.message.innerHTML = visible
      ? `${isError ? '<i class="fas fa-circle-exclamation" aria-hidden="true"></i>' : '<span class="orders-spinner" aria-hidden="true"></span>'}<span>${escapeHtml(text)}</span>`
      : "";
    if (isError) els.message.style.color = "#a4483c";
    else els.message.style.color = "";
  }

  async function loadOrders(silent = false) {
    if (state.loading) return;
    state.loading = true;
    if (!silent) {
      els.refresh.disabled = true;
      setMessage("Loading your orders...");
      els.list.innerHTML = "";
      els.empty.hidden = true;
    }

    const customerId = getCustomerId();
    if (!customerId) {
      if (!silent) {
        state.orders = [];
        renderStats([]);
        setMessage("Customer ID was not found in browser storage. Please sign in with your customer account to load your order history.", true, true);
        await renderOrders();
      }
      state.loading = false;
      if (!silent) els.refresh.disabled = false;
      return;
    }

    try {
      const result = await fetchJson(`${API_BASE}/orders/customer/${encodeURIComponent(customerId)}`);
      state.orders = (Array.isArray(result) ? result : []).sort((a, b) => {
        const dateA = new Date(a.orderDate || 0).getTime();
        const dateB = new Date(b.orderDate || 0).getTime();
        return dateB - dateA;
      });
      state.itemsByOrder.clear();
      renderStats(state.orders);
      setMessage("", false);
      await renderOrders();
      if (state.orders.length === 0) setMessage("No confirmed orders were returned for this customer account.", false);
    } catch (error) {
      if (!silent) {
        state.orders = [];
        renderStats([]);
        setMessage(
          error.status === 404
            ? "The order-history API was not found. Check that the Spring Boot backend is running and /api/orders/customer/{customerId} is available."
            : "Could not load orders from the server. Check the backend connection and customer ID, then refresh.",
          true,
          true
        );
        await renderOrders();
      } else {
        console.warn("Silent order refresh failed; keeping the last displayed order data.", error);
      }
    } finally {
      state.loading = false;
      if (!silent) els.refresh.disabled = false;
    }
  }

  function trackingIndex(status) {
    const sequence = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "OUT FOR DELIVERY", "DELIVERED"];
    return sequence.indexOf(status);
  }

  async function openOrderDetails(orderId, trackingOnly = false) {
    let order = state.orders.find(item => String(item.id) === String(orderId));
    if (!order) return;

    // Track Order must always use the latest status persisted by the backend,
    // not the potentially stale copy loaded when My Orders first opened.
    if (trackingOnly) {
      try {
        const latestOrder = await fetchJson(`${API_BASE}/orders/${encodeURIComponent(orderId)}`);
        if (!latestOrder || String(latestOrder.id) !== String(orderId)) {
          throw new Error('The server response did not match this order.');
        }
        order = { ...order, ...latestOrder };
        const index = state.orders.findIndex(item => String(item.id) === String(orderId));
        if (index !== -1) state.orders[index] = order;
        await renderOrders();
      } catch (error) {
        window.alert(error.status === 404
          ? 'This order was not found on the ORGO server. Please refresh My Orders.'
          : 'Could not refresh tracking status from the ORGO server. Check the backend connection and try again.');
        return;
      }
    }

    const items = await fetchOrderItems(order.id);
    const status = normalizeStatus(order.orderStatus);
    const steps = ["Placed", "Confirmed", "Packed", "Shipped", "Out for Delivery", "Delivered"];
    const currentIndex = trackingIndex(status);
    const itemsHtml = items.length
      ? items.map(item => {
          const quantity = Math.max(1, Number(item.quantity) || 1);
          const price = Number(item.price) || 0;
          return `<div class="modal-order-item"><div><strong>${escapeHtml(getProductName(item))}</strong><span>Quantity: ${quantity} × ${money(price)}</span></div><b>${money(quantity * price)}</b></div>`;
        }).join("")
      : '<p class="text-muted small">No order-item details were returned by the API.</p>';

    els.modalContent.innerHTML = `
      <div class="modal-order-heading"><p class="eyebrow">${trackingOnly ? "ORDER TRACKING" : "ORDER DETAILS"}</p>
        <h2 id="modal-order-title">Order #ORGO-${escapeHtml(order.id)}</h2>
        <p>Placed on ${escapeHtml(dateLabel(order.orderDate))}</p></div>
      <div class="modal-order-meta">
        <div class="modal-meta-box"><span>Current status</span><strong><span class="order-status ${statusClass(status)}">${escapeHtml(statusLabel(status))}</span></strong></div>
        <div class="modal-meta-box"><span>Order total</span><strong>${money(order.totalAmount)}</strong></div>
        <div class="modal-meta-box"><span>Payment method</span><strong>${escapeHtml(String(order.paymentMethod || "Not specified").replace(/[_-]+/g, " "))}</strong></div>
        <div class="modal-meta-box"><span>Delivery address</span><strong>${escapeHtml(order.deliveryAddress || "Not provided")}</strong></div>
      </div>
      ${trackingOnly ? `<h3 class="tracking-title">Delivery progress</h3><div class="order-tracking-steps">${steps.map((step, index) =>
        `<div class="tracking-step ${currentIndex >= index && currentIndex !== -1 ? "done" : ""}">${step}</div>`).join("")}</div>` : ""}
      <h3 class="modal-items-title">Items in this order</h3>${itemsHtml}
      <div class="modal-demo-note"><i class="fas fa-circle-info"></i> Tracking reflects the latest status saved by ORGO. Estimated delivery dates are not shown because the current order API does not provide them.</div>`;
    els.modal.classList.add("show");
    els.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("orders-modal-open");
    const close = $(".orders-modal-close", els.modal);
    if (close) close.focus();
  }

  function closeModal() {
    els.modal.classList.remove("show");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("orders-modal-open");
  }

  els.search.addEventListener("input", () => { renderOrders(); });
  els.status.addEventListener("change", () => { renderOrders(); });
  els.refresh.addEventListener("click", loadOrders);
  els.list.addEventListener("click", event => {
    const details = event.target.closest("[data-view-order]");
    const track = event.target.closest("[data-track-order]");
    if (details) openOrderDetails(details.dataset.viewOrder, false);
    if (track) openOrderDetails(track.dataset.trackOrder, true);
  });
  els.modal.addEventListener("click", event => {
    if (event.target.matches("[data-close-order-modal]")) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });
  const wishlistButton = $("#open-wishlist");
  if (wishlistButton) wishlistButton.addEventListener("click", () => {
    const wishlist = safeParse(localStorage.getItem("orgo_wishlist"), []);
    if (Array.isArray(wishlist) && wishlist.length) {
      window.alert(`Your wishlist has ${wishlist.length} saved item(s). Open a product page or Home to manage your wishlist.`);
    } else {
      window.alert("Your wishlist is empty. Browse ORGO products and save items you like.");
    }
  });

  updateNavCounts();
  loadOrders();

  // Keep customer tracking in sync with Admin/Farmer updates without clearing
  // the page every time. Pause polling while the tab is hidden or tracking modal is open.
  window.setInterval(() => {
    if (document.visibilityState === "visible" && !els.modal.classList.contains("show")) {
      loadOrders(true);
    }
  }, 30000);
  window.addEventListener("focus", () => loadOrders(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") loadOrders(true);
  });
})();
