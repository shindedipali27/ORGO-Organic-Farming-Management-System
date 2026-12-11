/* =========================================================
   ORGO PRODUCT DETAILS PAGE
   Loads product details and stock directly from the Spring Boot API.
   Cart/wishlist retain the existing ORGO localStorage keys.
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", initProductDetails);

async function initProductDetails() {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const productId = (params.get("id") || "").trim();
  const loading = $("productLoading");
  const notFound = $("productNotFound");
  const details = $("productDetails");
  const quantityInput = $("productQuantity");
  const message = $("productMessage");
  const cartKeys = ["orgoCart", "orgo_cart"];
  const wishlistKeys = ["orgoWishlist", "orgo_wishlist"];
  const maxQuantity = 99;
  let product = null;
  let toastTimer;

  function readArray(keys) {
    let firstValidArray = null;
    for (const key of keys) {
      try {
        const value = localStorage.getItem(key);
        if (value === null) continue;
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) continue;

        // Prefer a populated compatible key if an older key is empty.
        if (parsed.length > 0) return parsed;
        if (firstValidArray === null) firstValidArray = parsed;
      } catch (error) {
        console.warn("ORGO storage read failed:", key, error);
      }
    }
    return firstValidArray || [];
  }

  function writeArray(keys, value) {
    const serialized = JSON.stringify(value);
    keys.forEach((key) => {
      try { localStorage.setItem(key, serialized); }
      catch (error) { console.warn("ORGO storage write failed:", key, error); }
    });
  }

  function itemId(item) {
    return String(item && (item.id ?? item.productId ?? item.product_id ?? item._id) || "").trim();
  }

  function updateCounters() {
    const cartCount = readArray(cartKeys).reduce((sum, item) => sum + Math.max(0, Number(item.quantity ?? item.qty ?? 1) || 1), 0);
    const wishlistCount = readArray(wishlistKeys).length;
    const cartNode = $("cartCount");
    const wishlistNode = $("wishlistCount");
    if (cartNode) cartNode.textContent = String(cartCount);
    if (wishlistNode) wishlistNode.textContent = String(wishlistCount);
  }

  function showToast(text, isError = false) {
    const toast = $("orgoProductToast");
    toast.textContent = text;
    toast.classList.toggle("error", isError);
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function showInlineMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle("error", isError);
    message.hidden = false;
  }

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value == null || value === "" ? "Not listed" : String(value);
  }

  function getText(card, selectors) {
    for (const selector of selectors) {
      const node = card.querySelector(selector);
      if (node && node.textContent.trim()) return node.textContent.trim();
    }
    return "";
  }

  function parsePrice(card) {
    const raw = card.dataset.price || getText(card, [".current-price", ".fruit-price", ".product-price", ".price"]);
    const match = String(raw).replace(/,/g, "").match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  }

  function getCategoryConfig(category) {
    const value = String(category || "").trim().toLowerCase();

    if (value.includes("fruit")) {
      return { file: "/html/fruits.html", category: "Fruits" };
    }
    if (value.includes("vegetable")) {
      return { file: "/html/vegitables.html", category: "Vegetables" };
    }
    if (value.includes("seed")) {
      return { file: "/html/seeds.html", category: "Seeds" };
    }
    if (value.includes("agricultural") || value.includes("agriculture")) {
      return { file: "/html/aggricultural.html", category: "Agricultural Products" };
    }

    return { file: "/html/index.html", category: category || "Product" };
  }

  async function loadProduct() {
    if (!productId) {
      throw new Error("Product ID is missing from the URL.");
    }

    // Load the product from Spring Boot, not from a category HTML card.
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("jwtToken") ||
      localStorage.getItem("jwt");

    const headers = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(
      `/api/products/${encodeURIComponent(productId)}`,
      { method: "GET", headers, cache: "no-store" }
    );

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("This product was not found in the database.");
      }
      throw new Error(`Unable to load product from backend. HTTP ${response.status}`);
    }

    const result = await response.json();
    const data = result && (result.product || result.data || result);

    if (!data || data.id == null) {
      throw new Error("The backend returned invalid product data.");
    }

    const config = getCategoryConfig(data.category);
    const farmerData = data.farmer || {};
    const farmer =
      typeof farmerData === "string"
        ? farmerData
        : farmerData.name ||
          farmerData.fullName ||
          farmerData.farmerName ||
          farmerData.username ||
          farmerData.email ||
          "Not listed";

    let imagePath =
      data.image ||
      data.imageUrl ||
      data.imageURL ||
      data.productImage ||
      "";

    if (imagePath) {
      imagePath = String(imagePath).replace(/\\/g, "/");
      if (!/^https?:\/\//i.test(imagePath) && !imagePath.startsWith("/")) {
        imagePath = `/uploads/${imagePath}`;
      }
    }

    const organicValue = String(data.organicStatus ?? data.organic ?? "").toLowerCase();
    const organic = ["true", "yes", "1", "organic", "verified"].includes(organicValue);
    const price = Number(data.price) || 0;
    const unit = String(data.unit || "").trim() || "kg";
    const stock = Number(data.quantity ?? data.stockQuantity ?? 0);

    return {
      id: String(data.id),
      productId: String(data.id),
      name: data.productName || data.name || "Unnamed Product",
      price,
      image: imagePath || "/Images/logo.png",
      farmer,
      rating: Number(data.rating) || 0,
      organic,
      category: config.category,
      unit,
      description:
        data.description ||
        `${data.productName || data.name || "This product"} is listed on the ORGO marketplace.`,
      stock: Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0,
      location:
        farmerData && typeof farmerData === "object"
          ? (farmerData.location || farmerData.address || farmerData.village || farmerData.city || "")
          : "",
      approvalStatus: data.approvalStatus || "",
      quantity: 1,
      qty: 1,
      categoryFile: config.file
    };
  }

  function renderProduct() {
    loading.hidden = true;
    notFound.hidden = true;
    details.hidden = false;
    document.title = `${product.name} | ORGO Product Details`;
    setText("breadcrumbProduct", product.name);
    setText("productCategoryLabel", product.category.toUpperCase());
    setText("productName", product.name);
    setText("productCategory", product.category);
    setText("productFarmer", product.farmer);
    setText("productLocation", product.location || "Not listed");
    setText("productOrganicStatus", product.organic ? "Marked organic" : "Not marked organic");
    setText("productDescription", product.description);
    setText(
      "longProductDescription",
      `${product.name} is listed under ${product.category} on ORGO. Price: ${formatMoney(product.price)} per ${product.unit}. Available stock: ${product.stock} ${product.unit}.`
    );
    setText("productPrice", formatMoney(product.price));
    setText("productUnit", product.unit ? `/ ${product.unit}` : "/ unit");
    setText("productRating", product.rating > 0 ? `${product.rating.toFixed(1)} / 5` : "Not rated");
    setText("productSubtotal", formatMoney(product.price));

    const image = $("productImage");
    image.src = product.image;
    image.alt = product.name;
    image.onerror = () => { image.onerror = null; image.src = "/Images/logo.png"; };
    $("organicBadge").hidden = !product.organic;
    $("categoryBreadcrumb").href = product.categoryFile;
    $("backToCategory").href = product.categoryFile;
    $("productStars").textContent = product.rating > 0 ? "★".repeat(Math.round(product.rating)) + "☆".repeat(5 - Math.round(product.rating)) : "☆☆☆☆☆";
    renderStockInformation();
    updateWishlistButton();
  }

  function renderStockInformation() {
    let stockNode = $("productStockInfo");

    if (!stockNode) {
      stockNode = document.createElement("p");
      stockNode.id = "productStockInfo";
      stockNode.setAttribute("aria-live", "polite");
      stockNode.style.margin = "10px 0";
      stockNode.style.fontSize = "0.95rem";
      stockNode.style.fontWeight = "600";

      const quantityControl = $("productQuantity");
      const anchor = quantityControl && (quantityControl.closest(".quantity-selector") || quantityControl.parentElement);
      if (anchor) {
        anchor.insertAdjacentElement("afterend", stockNode);
      } else {
        $("productDetails").appendChild(stockNode);
      }
    }

    if (product.stock > 0) {
      stockNode.textContent = `Available stock: ${product.stock} ${product.unit}`;
      stockNode.style.color = "#287a3e";
    } else {
      stockNode.textContent = "Currently out of stock";
      stockNode.style.color = "#b42318";
    }

    const addButton = $("addToCartButton");
    if (addButton) {
      addButton.disabled = product.stock <= 0;
      addButton.title = product.stock <= 0 ? "This product is out of stock" : "";
    }

    const plusButton = $("quantityPlus");
    if (plusButton) plusButton.disabled = product.stock <= 0 || getQuantity() >= product.stock;
    if (quantityInput) {
      quantityInput.max = String(Math.max(1, product.stock));
      quantityInput.disabled = product.stock <= 0;
    }
  }

  function formatMoney(value) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value) || 0);
  }

  function getQuantity() {
    const number = Math.floor(Number(quantityInput.value));
    const safe = Number.isFinite(number) && number > 0 ? number : 1;
    const stockLimit = product && product.stock > 0 ? product.stock : 1;
    return Math.max(1, Math.min(maxQuantity, stockLimit, safe));
  }

  function updateSubtotal() {
    if (!product) return;
    quantityInput.value = String(getQuantity());
    setText("productSubtotal", formatMoney(product.price * getQuantity()));
    const plusButton = $("quantityPlus");
    if (plusButton) {
      plusButton.disabled = product.stock <= 0 || getQuantity() >= product.stock;
    }
  }

  function updateWishlistButton() {
    if (!product) return;
    const active = readArray(wishlistKeys).some((item) => itemId(item) === product.id);
    const button = $("detailWishlistButton");
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", active ? "Remove product from wishlist" : "Add product to wishlist");
    button.innerHTML = `<i class="${active ? "fa-solid" : "fa-regular"} fa-heart"></i>`;
  }

  async function getBackendCustomerId() {
    const token = localStorage.getItem("token") || localStorage.getItem("jwtToken") || localStorage.getItem("jwt");
    const headers = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch("/api/users/me", { headers, credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("Please log in with your customer account before adding products to cart.");
    const me = await response.json();
    if (!me || me.authenticated !== true || String(me.role || "").toUpperCase() !== "CUSTOMER" || !me.customerId) {
      throw new Error("Please log in with a customer account before adding products to cart.");
    }
    const id = Number(me.customerId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Your customer profile is invalid. Please sign in again.");
    localStorage.setItem("orgo_customer_id", String(id));
    return id;
  }

  async function backendRequest(url, options = {}) {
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

  function mapBackendCartItem(row) {
    const p = row && row.product ? row.product : {};
    let image = String(p.image || p.imageUrl || "");
    if (image && !/^https?:\/\//i.test(image) && !image.startsWith("/")) image = `/uploads/${image}`;
    return {
      id: String(p.id ?? ""), productId: String(p.id ?? ""), backendCartId: row.id,
      name: p.productName || "ORGO Product", category: p.category || "Products",
      price: Number(p.price || 0), image: image || "/Images/logo.png",
      quantity: Number(row.quantity || 1), qty: Number(row.quantity || 1),
      unit: p.unit || "kg", farmer: p.farmer?.name || p.farmer?.fullName || "ORGO Marketplace",
      organic: ["true", "yes", "1", "organic", "verified"].includes(String(p.organicStatus || "").toLowerCase())
    };
  }

  function showReviewMessage(text, isError = false) {
    const node = $("productReviewMessage");
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("error", isError);
    node.hidden = false;
  }

  async function loadProductReviews() {
    const list = $("productReviewsList");
    const summary = $("productReviewsSummary");
    if (!list || !summary || !product) return;
    try {
      const response = await fetch(`/api/reviews/product/${encodeURIComponent(product.id)}`, {
        headers: { Accept: "application/json" }, cache: "no-store"
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reviews = await response.json();
      const rows = Array.isArray(reviews) ? reviews : [];
      const rated = rows.filter(row => Number.isFinite(Number(row.rating)) && Number(row.rating) >= 1 && Number(row.rating) <= 5);
      const average = rated.length ? rated.reduce((sum, row) => sum + Number(row.rating), 0) / rated.length : 0;
      summary.textContent = rated.length ? `${average.toFixed(1)} / 5 · ${rated.length} review${rated.length === 1 ? "" : "s"}` : "No reviews yet";
      setText("productRating", rated.length ? `${average.toFixed(1)} / 5` : "Not rated");
      $("productStars").textContent = rated.length ? "★".repeat(Math.round(average)) + "☆".repeat(5 - Math.round(average)) : "☆☆☆☆☆";
      if (!rows.length) {
        list.innerHTML = '<p class="product-reviews-empty">No reviews yet. Be the first to review this product.</p>';
        return;
      }
      list.replaceChildren(...rows.map(row => {
        const article = document.createElement("article");
        article.className = "product-review-card";
        const top = document.createElement("div"); top.className = "product-review-card-top";
        const stars = document.createElement("span"); stars.className = "product-review-stars";
        const rating = Math.max(0, Math.min(5, Number(row.rating) || 0));
        stars.textContent = "★".repeat(rating) + "☆".repeat(5 - rating);
        const customer = document.createElement("span"); customer.className = "product-review-customer";
        customer.textContent = row.customerName || (row.customerId ? `Customer #${row.customerId}` : "Customer");
        top.append(stars, customer);
        const comment = document.createElement("p"); comment.textContent = row.comment || "No comment provided.";
        article.append(top, comment);
        return article;
      }));
    } catch (error) {
      console.error("Could not load product reviews:", error);
      summary.textContent = "Reviews unavailable";
      list.innerHTML = '<p class="product-reviews-empty">Reviews could not be loaded right now. Please try again later.</p>';
    }
  }

  async function prepareReviewForm() {
    const form = $("productReviewForm");
    const hint = $("productReviewLoginHint");
    if (!form) return;
    try {
      const customerId = await getBackendCustomerId();
      if (customerId) {
        form.hidden = false;
        hint.textContent = "Your review will be saved to your ORGO customer account.";
      }
    } catch (_) {
      form.hidden = false;
      const rating = $("reviewRating");
      const comment = $("reviewComment");
      const submit = $("submitProductReview");
      rating.disabled = true; comment.disabled = true; submit.disabled = true;
      hint.textContent = "Please log in with your Customer account to submit a review.";
      const login = document.createElement("a");
      login.href = "/html/customer-login.html"; login.textContent = "Customer Login";
      login.className = "product-review-login-link";
      hint.append(" ", login);
    }
  }

  async function submitProductReview(event) {
    event.preventDefault();
    const submit = $("submitProductReview");
    const rating = Number($("reviewRating").value);
    const comment = $("reviewComment").value.trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      showReviewMessage("Please select a rating from 1 to 5 stars.", true); return;
    }
    if (!comment) { showReviewMessage("Please write a short comment before submitting.", true); return; }
    submit.disabled = true;
    try {
      await getBackendCustomerId();
      await backendRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ product: { id: Number(product.id) }, rating, comment })
      });
      $("productReviewForm").reset();
      showReviewMessage("Thank you! Your review has been saved.");
      await loadProductReviews();
    } catch (error) {
      showReviewMessage(error.message || "Could not save your review. Please sign in and try again.", true);
    } finally {
      submit.disabled = false;
    }
  }

  async function addToCart() {
    if (!product || product.stock <= 0) {
      showInlineMessage("This product is currently out of stock.", true);
      showToast("Product is out of stock.", true);
      return;
    }
    const quantity = getQuantity();
    const button = $("addToCartButton");
    if (button) button.disabled = true;
    try {
      const customerId = await getBackendCustomerId();
      const saved = await backendRequest("/api/cart", {
        method: "POST",
        body: JSON.stringify({ customerId, product: { id: Number(product.id) }, quantity })
      });
      const serverItems = await backendRequest(`/api/cart/customer/${customerId}`, { method: "GET" });
      const cart = Array.isArray(serverItems) ? serverItems.map(mapBackendCartItem) : [mapBackendCartItem(saved)];
      writeArray(cartKeys, cart);
      updateCounters();
      showInlineMessage(`${product.name} (${quantity} ${product.unit}) added to your cart.`);
      showToast(`${product.name} added to cart.`);
    } catch (error) {
      console.error("ORGO product details cart error:", error);
      showInlineMessage(error.message || "Could not save this product to your account cart.", true);
      showToast(error.message || "Could not add product to cart.", true);
    } finally {
      if (button) button.disabled = product.stock <= 0;
    }
  }

  function toggleWishlist() {
    let wishlist = readArray(wishlistKeys);
    const index = wishlist.findIndex((item) => itemId(item) === product.id);
    if (index >= 0) {
      wishlist.splice(index, 1);
      showToast(`${product.name} removed from wishlist.`);
    } else {
      wishlist.push({ ...product, quantity: 1, qty: 1 });
      showToast(`${product.name} added to wishlist.`);
    }
    writeArray(wishlistKeys, wishlist);
    updateCounters();
    updateWishlistButton();
  }

  $("quantityMinus").addEventListener("click", () => {
    quantityInput.value = String(Math.max(1, getQuantity() - 1));
    updateSubtotal();
  });

  $("quantityPlus").addEventListener("click", () => {
    const stockLimit = product && product.stock > 0 ? product.stock : 1;
    quantityInput.value = String(Math.min(maxQuantity, stockLimit, getQuantity() + 1));
    updateSubtotal();
  });

  quantityInput.addEventListener("input", updateSubtotal);
  quantityInput.addEventListener("change", updateSubtotal);
  $("addToCartButton").addEventListener("click", addToCart);
  $("detailWishlistButton").addEventListener("click", toggleWishlist);
  $("productReviewForm").addEventListener("submit", submitProductReview);

  updateCounters();
  try {
    product = await loadProduct();
    renderProduct();
    updateSubtotal();
    await Promise.all([loadProductReviews(), prepareReviewForm()]);
  } catch (error) {
    console.warn("ORGO product page:", error);
    loading.hidden = true;
    details.hidden = true;
    notFound.hidden = false;
    const heading = notFound.querySelector("h1");
    if (heading) heading.textContent = productId ? "Product not found" : "Choose a product to view details";
    const text = notFound.querySelector("p");
    if (text) text.textContent = error.message || "We could not load this product.";
  }
}
