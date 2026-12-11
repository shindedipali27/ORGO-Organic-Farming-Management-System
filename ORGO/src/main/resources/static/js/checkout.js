/*
 * ORGO Checkout — backend-connected checkout.
 * Keeps the existing checkout UI and local cart display.
 * A real order is created only through the backend checkout API.
 */
"use strict";

document.addEventListener("DOMContentLoaded", initOrgoCheckout);

function initOrgoCheckout() {
  const CART_KEYS = [
    "orgoCart", "orgo_cart", "cart", "shoppingCart", "shopping_cart",
    "orgo_cart_items", "cartItems", "cart_items", "orgo-cart"
  ];
  const WISHLIST_KEYS = ["orgoWishlist", "orgo_wishlist", "wishlist", "wishList"];
  const ORDER_PREVIEW_KEY = "orgoOrderPreviews";
  const API_BASE = "http://localhost:8080";

  const form = document.getElementById("checkoutForm");
  const itemsHost = document.getElementById("checkoutItems");
  const subtotalHost = document.getElementById("checkoutSubtotal");
  const totalHost = document.getElementById("checkoutTotal");
  const cartCountHost = document.getElementById("cartCount");
  const wishlistCountHost = document.getElementById("wishlistCount");
  const emptyState = document.getElementById("emptyCheckout");
  const notice = document.getElementById("checkoutNotice");
  const result = document.getElementById("orderPreviewResult");
  const placeButton = document.getElementById("placeOrderBtn");
  const paymentRadios = form.querySelectorAll('input[name="paymentMethod"]');
  const footerYear = document.getElementById("footerYear");

  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

  function readStorageArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === "object") {
        for (const field of ["items", "cartItems", "products", "cart", "data"]) {
          if (Array.isArray(parsed[field])) return parsed[field];
        }
      }
    } catch (error) {
      console.warn("ORGO could not read localStorage key:", key, error);
    }
    return [];
  }

  function firstNonEmptyStorage(keys) {
    for (const key of keys) {
      const items = readStorageArray(key);
      if (items.length) return items;
    }
    return [];
  }

  function normalizeProduct(raw) {
    const id = String(raw.id ?? raw.productId ?? raw.product_id ?? raw._id ?? "").trim();
    const name = String(raw.name ?? raw.productName ?? raw.product_name ?? raw.title ?? raw.product ?? "ORGO Product");
    const category = String(raw.category ?? raw.productCategory ?? raw.product_category ?? raw.type ?? "Products");
    const rawPrice = String(raw.price ?? raw.unitPrice ?? raw.unit_price ?? raw.productPrice ?? raw.amount ?? 0).replace(/[₹,\s]/g, "");
    const priceValue = Number(rawPrice);
    const quantityValue = Number(raw.cartQuantity ?? raw.qty ?? raw.count ?? raw.quantity ?? 1);
    // Use the image URL saved with the product/cart item. Do not map legacy IDs
    // to deleted hardcoded category images.
    let image = String(
      raw.image ?? raw.imageUrl ?? raw.imageURL ?? raw.image_url ?? raw.img ??
      raw.productImage ?? raw.product_image ?? raw.imagePath ?? raw.photo ?? ""
    ).trim();
    if (!image) image = "/Images/logo.png";

    return {
      id: id || (category + "-" + name).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name, category,
      price: Number.isFinite(priceValue) && priceValue >= 0 ? priceValue : 0,
      quantity: Number.isFinite(quantityValue) ? Math.min(99, Math.max(1, Math.floor(quantityValue))) : 1,
      image,
      farmer: String(raw.farmerName ?? raw.farmer ?? raw.seller ?? "ORGO Marketplace")
    };
  }

  function getBuyNowItem() {
    if (new URLSearchParams(window.location.search).get("mode") !== "buy-now") return null;
    try {
      const raw = JSON.parse(localStorage.getItem("orgo_buy_now_item") || "null");
      return raw && typeof raw === "object" ? normalizeProduct(raw) : null;
    } catch (_) { return null; }
  }

  function getCart() {
    const buyNowItem = getBuyNowItem();
    if (buyNowItem) return [buyNowItem];
    const merged = new Map();
    CART_KEYS.forEach(key => {
      readStorageArray(key).forEach(raw => {
        if (!raw || typeof raw !== "object") return;
        const item = normalizeProduct(raw);
        const existing = merged.get(item.id);
        if (!existing) merged.set(item.id, item);
        else {
          const chosen = item.quantity > existing.quantity ? item : existing;
          merged.set(item.id, {
            ...existing, ...chosen,
            quantity: Math.max(existing.quantity, item.quantity),
            image: chosen.image || existing.image
          });
        }
      });
    });
    return Array.from(merged.values());
  }

  function getWishlistCount() {
    const items = firstNonEmptyStorage(WISHLIST_KEYS);
    const ids = new Set(items.map(item => {
      if (item && typeof item === "object") {
        return String(item.id ?? item.productId ?? item.product_id ?? item.name ?? item.productName ?? "");
      }
      return String(item ?? "");
    }).filter(Boolean));
    return ids.size;
  }

  function money(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2
    }).format(amount);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[character]));
  }

  function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle("error", isError);
    notice.hidden = false;
  }

  function updateHeaderCounts(cart) {
    cartCountHost.textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0));
    wishlistCountHost.textContent = String(getWishlistCount());
  }

  function render() {
    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    updateHeaderCounts(cart);
    emptyState.hidden = cart.length > 0;
    form.hidden = cart.length === 0;
    placeButton.disabled = cart.length === 0;

    if (!cart.length) {
      itemsHost.innerHTML = "";
      subtotalHost.textContent = money(0);
      totalHost.textContent = money(0);
      return;
    }

    itemsHost.innerHTML = cart.map(item => `
      <article class="checkout-item">
        <div class="checkout-item-image">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"
               onerror="this.onerror=null;this.src='/Images/logo.png'">
        </div>
        <div>
          <p class="checkout-item-name">${escapeHtml(item.name)}</p>
          <p class="checkout-item-meta">${escapeHtml(item.category)} · Qty ${item.quantity} · ${money(item.price)} each</p>
        </div>
        <strong class="checkout-item-total">${money(item.price * item.quantity)}</strong>
      </article>`).join("");

    subtotalHost.textContent = money(subtotal);
    totalHost.textContent = money(subtotal);
  }

  function fieldValue(data, key) {
    return String(data.get(key) ?? "").trim();
  }

  function findStoredValue(keys) {
    for (const key of keys) {
      try {
        const value = localStorage.getItem(key);
        if (value && value !== "null" && value !== "undefined") return value;
      } catch (_) {}
    }
    return null;
  }

  function getCustomerId() {
    const direct = findStoredValue(["customerId", "customer_id", "orgoCustomerId"]);
    if (direct && Number.isFinite(Number(direct))) return Number(direct);

    const objectKeys = ["customer", "orgoCustomer", "user", "currentUser", "loggedInUser", "orgoUser", "userData"];
    for (const key of objectKeys) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        if (!value || typeof value !== "object") continue;
        const candidates = [
          value.customerId, value.customer_id, value.id,
          value.customer?.id, value.customer?.customerId,
          value.data?.customerId, value.data?.id,
          value.user?.customerId, value.user?.id
        ];
        const found = candidates.find(v => v !== null && v !== undefined && String(v).trim() !== "" && Number.isFinite(Number(v)));
        if (found !== undefined) return Number(found);
      } catch (_) {}
    }
    return null;
  }

  function getToken() {
    const raw = findStoredValue(["token", "jwtToken", "authToken", "accessToken", "orgoToken"]);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "string") return parsed;
      if (parsed && typeof parsed === "object") return parsed.token || parsed.accessToken || parsed.jwt || null;
    } catch (_) {}
    return raw;
  }

  async function apiRequest(url, options = {}) {
    const token = getToken();
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, { credentials: "same-origin", ...options, headers });
    const bodyText = await response.text();
    let body = null;
    try { body = bodyText ? JSON.parse(bodyText) : null; } catch (_) { body = bodyText; }
    if (!response.ok) {
      const serverMessage = body && typeof body === "object"
        ? (body.message || body.error || body.detail) : body;
      throw new Error(serverMessage || `Server request failed (${response.status}).`);
    }
    return body;
  }

  paymentRadios.forEach(radio => {
    radio.addEventListener("change", () => {
      if (radio.checked && radio.value === "DEMO_ONLINE") {
        showNotice("Online payment is a demo option only. No payment details are requested and no money will be charged.");
      }
    });
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    result.hidden = true;

    const cart = getCart();
    if (!cart.length) {
      showNotice("Your cart is empty. Add products before checkout.", true);
      render();
      return;
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const phone = fieldValue(data, "phone");
    const pin = fieldValue(data, "pincode");

    if (!/^[6-9]\d{9}$/.test(phone)) {
      showNotice("Enter a valid 10-digit Indian mobile number beginning with 6, 7, 8 or 9.", true);
      form.elements.phone.focus();
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      showNotice("Enter a valid 6-digit PIN code.", true);
      form.elements.pincode.focus();
      return;
    }

    const paymentMethod = fieldValue(data, "paymentMethod");
    const deliveryAddress = [
      fieldValue(data, "fullName"),
      fieldValue(data, "phone"),
      fieldValue(data, "address"),
      fieldValue(data, "landmark"),
      fieldValue(data, "city"),
      fieldValue(data, "state"),
      "PIN: " + pin,
      fieldValue(data, "instructions") ? "Instructions: " + fieldValue(data, "instructions") : ""
    ].filter(Boolean).join(", ");

    placeButton.disabled = true;
    const originalButtonText = placeButton.textContent;
    placeButton.textContent = "Placing order...";
    showNotice("Checking your saved cart and stock...");

    try {
      // Resolve the signed-in account and its actual CUSTOMER table ID from the backend.
      const currentUser = await apiRequest(`${API_BASE}/api/users/me`, { method: "GET" });

      if (!currentUser || currentUser.authenticated !== true) {
        throw new Error("Your session could not be verified. Please sign in again before placing the order.");
      }

      if (String(currentUser.role || "").toUpperCase() !== "CUSTOMER" || !currentUser.customerId) {
        throw new Error("A valid customer profile was not found for this account. Please sign in with your customer account.");
      }

      const customerId = Number(currentUser.customerId);
      if (!Number.isSafeInteger(customerId) || customerId <= 0) {
        throw new Error("The customer profile returned an invalid customer ID. Please contact support.");
      }

      const buyNowItem = getBuyNowItem();
      const checkoutPayload = {
        customerId,
        deliveryAddress,
        paymentMethod,
        paymentStatus: "PENDING",
        orderStatus: "PLACED"
      };

      if (buyNowItem) {
        // The backend creates an order for only this product and preserves the saved cart.
        const productId = Number(buyNowItem.id);
        if (!Number.isSafeInteger(productId) || productId <= 0) throw new Error("The selected product has an invalid ID.");
        checkoutPayload.buyNowProductId = productId;
        checkoutPayload.buyNowQuantity = buyNowItem.quantity;
      } else {
        const serverCart = await apiRequest(`${API_BASE}/api/cart/customer/${customerId}`, { method: "GET" });
        if (!Array.isArray(serverCart) || serverCart.length === 0) {
          throw new Error("Your saved ORGO cart is empty. Add products to your account cart first; no order was placed and stock was not changed.");
        }
      }

      const savedCheckout = await apiRequest(`${API_BASE}/api/checkouts`, {
        method: "POST",
        body: JSON.stringify(checkoutPayload)
      });

      // A successful checkout must include the actual database Order ID.
      const orderId = Number(savedCheckout?.orderId);
      if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        throw new Error("Checkout returned without a valid Order ID. Please check My Orders before retrying, so a duplicate order is not created.");
      }

      // Clear only the cart that was checked out. Buy Now must preserve the saved cart.
      if (buyNowItem) {
        localStorage.removeItem("orgo_buy_now_item");
      } else {
        CART_KEYS.forEach(key => localStorage.removeItem(key));
      }

      const preview = {
        previewId: savedCheckout.id ? `ORGO-${savedCheckout.id}` : `ORGO-${Date.now()}`,
        checkoutId: savedCheckout.id ?? null,
        orderId: savedCheckout.orderId ?? null,
        createdAt: savedCheckout.checkoutDate || new Date().toISOString(),
        customer: {
          fullName: fieldValue(data, "fullName"),
          phone,
          address: fieldValue(data, "address"),
          city: fieldValue(data, "city"),
          state: fieldValue(data, "state"),
          pincode: pin,
          landmark: fieldValue(data, "landmark"),
          instructions: fieldValue(data, "instructions")
        },
        paymentMethod,
        items: cart.map(item => ({
          productId: item.id,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          unitPrice: item.price,
          lineTotal: item.price * item.quantity
        })),
        subtotal: Number(savedCheckout.totalAmount ?? cart.reduce((sum, item) => sum + item.price * item.quantity, 0)),
        estimatedTotal: Number(savedCheckout.totalAmount ?? 0),
        status: "BACKEND_ORDER_CREATED",
        note: paymentMethod === "DEMO_ONLINE" ? "Order submitted to ORGO backend. Online payment is demo-only; payment remains pending." : "Order submitted to ORGO backend. Payment is pending until collected."
      };

      try {
        const stored = readStorageArray(ORDER_PREVIEW_KEY);
        stored.unshift(preview);
        localStorage.setItem(ORDER_PREVIEW_KEY, JSON.stringify(stored.slice(0, 20)));
      } catch (storageError) {
        console.warn("Order was created but local confirmation details could not be saved.", storageError);
      }

      // Pass the real database Order ID to the confirmation page.
      window.location.href = `/html/order-success.html?orderId=${encodeURIComponent(orderId)}&checkoutId=${encodeURIComponent(savedCheckout.id ?? "")}`;
    } catch (error) {
      console.error("ORGO checkout failed:", error);
      showNotice(error.message || "Checkout failed. Please try again.", true);
    } finally {
      placeButton.disabled = false;
      placeButton.textContent = originalButtonText || "Place Order";
      render();
    }
  });

  window.addEventListener("storage", event => {
    if (!event.key || CART_KEYS.includes(event.key) || WISHLIST_KEYS.includes(event.key)) render();
  });

  render();
}
