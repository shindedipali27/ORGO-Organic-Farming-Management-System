/* ORGO Seeds Marketplace - backend-driven product cards */
"use strict";

document.addEventListener("DOMContentLoaded", initSeedsPage);

function initSeedsPage() {
  const grid = document.getElementById("seedsGrid");
  if (!grid) return;

  const $ = (id) => document.getElementById(id);
  const search = $("seedSearch");
  const priceFilter = $("seedPriceFilter");
  const farmerFilter = $("seedFarmerFilter");
  const ratingFilter = $("seedRatingFilter");
  const organicFilter = $("seedOrganicFilter");
  const sortSelect = $("seedSort");
  const resultCount = $("seedsResultCount");
  const emptyState = $("seedsEmptyState");
  const CART_KEYS = ["orgoCart", "orgo_cart"];
  const WISH_KEYS = ["orgoWishlist", "orgo_wishlist"];
  let products = [];
  let filteredProducts = [];

  function readArray(keys) {
    for (const key of keys) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(value)) return value;
      } catch (_) {}
    }
    return [];
  }
  function writeArray(keys, value) {
    keys.forEach((key) => {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
    });
  }
  function idOf(p) { return String(p?.id ?? p?.productId ?? p?.product_id ?? p?._id ?? ""); }
  // Convert API values to human-readable text; never stringify a Java object/JSON object.
  function displayText(value, fields = ["fullName", "name", "displayName", "city", "village", "district", "state", "address", "location", "place"]) {
    if (value === undefined || value === null) return "";
    if (typeof value === "string" || typeof value === "number") return String(value).trim();
    if (Array.isArray(value)) return value.map(item => displayText(item, fields)).filter(Boolean).join(", ");
    if (typeof value === "object") {
      for (const field of fields) {
        const text = displayText(value[field], fields);
        if (text) return text;
      }
    }
    return "";
  }
  function textOf(...values) {
    for (const value of values) {
      const text = displayText(value);
      if (text) return text;
    }
    return "";
  }
  function locationOf(raw) {
    const location = raw.location ?? raw.farmLocation ?? raw.farmerLocation ?? raw.farmer?.location ?? raw.farmer?.address ?? "";
    if (typeof location === "object" && location !== null) {
      return [location.village, location.city, location.district, location.state, location.address]
        .map(value => displayText(value)).filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(", ");
    }
    return displayText(location);
  }
  function farmerOf(raw) {
    const farmer = raw.farmerName ?? raw.farmer_name ?? raw.farmer ?? raw.sellerName ?? raw.seller ?? raw.vendor ?? "";
    const name = displayText(farmer, ["fullName", "name", "displayName", "username"]);
    const location = locationOf(raw);
    return [name, location].filter(Boolean).join(" · ") || "Participating Farmer";
  }
  function numberOf(...values) {
    const value = values.find(v => v !== undefined && v !== null && v !== "");
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  function normalizeProduct(raw) {
    const category = textOf(raw.category, raw.productCategory, raw.product_category, raw.type);
    const image = textOf(raw.imageUrl, raw.imageURL, raw.image, raw.image_url, raw.photo, raw.productImage, "/Images/logo.png");
    return {
      id: idOf(raw),
      name: textOf(raw.name, raw.productName, raw.product_name, raw.title, "Vegetable"),
      price: numberOf(raw.price, raw.sellingPrice, raw.selling_price, raw.amount),
      image,
      farmer: farmerOf(raw),
      rating: numberOf(raw.rating, raw.averageRating, raw.average_rating),
      organic: raw.organic === true || raw.isOrganic === true || raw.is_organic === true ||
        ["true", "yes", "1", "organic"].includes(String(raw.organic ?? raw.isOrganic ?? raw.is_organic ?? "").toLowerCase()),
      category: category || "Seeds",
      unit: textOf(raw.unit, raw.measurementUnit, raw.measurement_unit, "kg"),
      description: textOf(raw.description, raw.details, ""),
      stock: Math.max(0, numberOf(raw.quantity, raw.stock, raw.quantityAvailable, raw.quantity_available, raw.availableQuantity)),
      quantity: Math.max(0, numberOf(raw.quantity, raw.stock, raw.quantityAvailable, raw.quantity_available, raw.availableQuantity))
    };
  }
  function categoryIsSeed(p) {
    const c = String(p.category || "").toLowerCase().replace(/[^a-z]/g, "");
    return ["seed", "seeds", "seedproduct", "seedproducts", "organicseeds", "seedvariety", "seedvarieties"].includes(c);
  }
  function safe(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[c]));
  }
  function stars(rating) {
    const full = Math.max(0, Math.min(5, Math.round(rating)));
    return "★".repeat(full) + "☆".repeat(5-full);
  }
  function isWishlisted(id) {
    return readArray(WISH_KEYS).some(item => String(item.id ?? item.productId ?? item.product_id ?? "") === id);
  }
  function updateCounts() {
    const cartCount = readArray(CART_KEYS).reduce((sum, item) => sum + Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1), 0);
    const wishlistCount = readArray(WISH_KEYS).length;
    ["cartCount", "cart-count", "cartBadge"].forEach(id => { if ($(id)) $(id).textContent = cartCount; });
    ["wishlistCount", "wishlist-count", "wishlistBadge"].forEach(id => { if ($(id)) $(id).textContent = wishlistCount; });
  }
  function toast(message, error = false) {
    let box = $("orgoVegetableToast");
    if (!box) {
      box = document.createElement("div");
      box.id = "orgoVegetableToast";
      Object.assign(box.style, {position:"fixed", top:"90px", right:"20px", zIndex:"99999", padding:"12px 18px", borderRadius:"9px", color:"#fff", boxShadow:"0 5px 18px #0002", maxWidth:"min(360px, calc(100vw - 40px))"});
      document.body.appendChild(box);
    }
    box.style.background = error ? "#b42318" : "#218838";
    box.textContent = message;
    box.hidden = false;
    clearTimeout(box._timer);
    box._timer = setTimeout(() => { if (box.isConnected) box.remove(); }, 2600);
  }
  function renderCard(p) {
    const id = safe(p.id);
    const wish = isWishlisted(p.id);
    return `<article class="product-card" data-id="${id}" data-name="${safe(p.name)}" data-price="${p.price}" data-rating="${p.rating}" data-farmer="${safe(p.farmer)}" data-organic="${p.organic}">
      <div class="product-image-wrapper">
        <img src="${safe(p.image)}" alt="${safe(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='/Images/logo.png'">
        <span class="product-badge">Farm Fresh</span>
        <button type="button" class="seed-wishlist-button ${wish ? "active" : ""}" data-action="wishlist" data-id="${id}" aria-label="Add ${safe(p.name)} to wishlist" aria-pressed="${wish}">
          <i class="${wish ? "fa-solid" : "fa-regular"} fa-heart"></i>
        </button>
      </div>
      <div class="product-card-content">
        	  <span class="seed-product-category">SEEDS</span>
        <h3 class="seedsname">${safe(p.name)}</h3>
        <div class="seed-rating"><span class="rating-stars">${p.rating > 0 ? stars(p.rating) : ""}</span><span class="rating-value">${p.rating > 0 ? p.rating.toFixed(1) : "No reviews yet"}</span></div>
        <p class="seed-farmer"><i class="fa-solid fa-location-dot"></i><span class="seed-farmer-name">${safe(p.farmer)}</span></p>
        ${p.organic ? '<div class="seed-product-labels"><span class="organic-label">Organic</span></div>' : ""}
        <div class="seed-price-row">
          <span class="current-price">₹${p.price.toLocaleString("en-IN")}</span><span class="seed-unit">/ ${safe(p.unit)}</span>
          <div class="seed-quantity-control">
            <button type="button" class="quantity-btn quantity-minus" data-action="minus" aria-label="Decrease quantity">−</button>
            <input type="number" class="seed-quantity" min="1" max="99" value="1" aria-label="Quantity for ${safe(p.name)}">
            <button type="button" class="quantity-btn quantity-plus" data-action="plus" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="product-stock">Available Stock: ${p.quantity} ${safe(p.unit)}</div>
        <div class="seed-product-actions">
          <button type="button" class="seed-buy-now" data-action="buy" data-id="${id}">Buy Now</button>
          <button type="button" class="seed-add-cart" data-action="cart" data-id="${id}"><i class="fa-solid fa-cart-plus"></i> Add to Cart</button>
        </div>
        <a href="/html/product.html?id=${encodeURIComponent(p.id)}" class="seed-details-link">View Product Details <i class="fa-solid fa-arrow-right"></i></a>
      </div>
    </article>`;
  }
  function populateFarmerFilter(list) {
    if (!farmerFilter) return;
    const selected = farmerFilter.value;
    const farmers = [...new Set(list.map(p => p.farmer).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    farmerFilter.innerHTML = '<option value="">All Farmers</option>' + farmers.map(f => `<option value="${safe(f)}">${safe(f)}</option>`).join("");
    if (farmers.includes(selected)) farmerFilter.value = selected;
  }
  function applyFilters() {
    const query = (search?.value || "").trim().toLowerCase();
    const maxPrice = Number(priceFilter?.value || 0);
    const minRating = Number(ratingFilter?.value || 0);
    const farmer = farmerFilter?.value || "";
    const organic = organicFilter?.value || "";
    filteredProducts = products.filter(p =>
      (!query || p.name.toLowerCase().includes(query) || p.farmer.toLowerCase().includes(query)) &&
      (!maxPrice || p.price <= maxPrice) &&
      (!farmer || p.farmer === farmer) &&
      (!minRating || p.rating >= minRating) &&
      (!organic || (organic === "organic" ? p.organic : !p.organic))
    );
    const sort = sortSelect?.value || "featured";
    if (sort === "price-low") filteredProducts.sort((a,b) => a.price-b.price);
    else if (sort === "price-high") filteredProducts.sort((a,b) => b.price-a.price);
    else if (sort === "name") filteredProducts.sort((a,b) => a.name.localeCompare(b.name));
    else if (sort === "rating") filteredProducts.sort((a,b) => b.rating-a.rating);
    grid.innerHTML = filteredProducts.map(renderCard).join("");
    if (resultCount) resultCount.textContent = `${filteredProducts.length} seed${filteredProducts.length === 1 ? "" : "s"}`;
    if (emptyState) emptyState.hidden = filteredProducts.length > 0;
    updateCounts();
  }
  function getCardProduct(card) {
    const p = products.find(item => item.id === card.dataset.id);
    if (!p) return null;
    const qtyInput = card.querySelector(".seed-quantity");
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(qtyInput?.value || 1) || 1)));
    return {...p, id:p.id, productId:p.id, quantity, qty:quantity};
  }
  async function addToCart(card, goCart = false) {
    const p = getCardProduct(card);
    if (!p) return;
    try {
      if (!window.OrgoCartBridge) throw new Error("Cart service is not ready. Please refresh the page.");
      await window.OrgoCartBridge.add(p, p.quantity, { buyNow: goCart });
      if (!goCart) toast(`${p.name} added to your cart!`);
    } catch (error) { toast(error.message || "Could not save this product to your account cart."); }
  }
  async function toggleWishlist(card) {
    const p = getCardProduct(card);
    if (!p) return;
    try {
      const existed = readArray(WISH_KEYS).some(item => String(item.id ?? item.productId ?? item.product_id ?? "") === p.id);
      const items = await window.OrgoWishlistBridge.toggle(p);
      writeArray(WISH_KEYS, items); updateCounts(); applyFilters();
      toast(`${p.name}${existed ? " removed from wishlist." : " added to wishlist!"}`);
    } catch (error) { toast(error.message || "Could not update Wishlist. Please log in as a customer.", true); }
  }
  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const card = button.closest(".product-card");
    if (!card) return;
    const action = button.dataset.action;
    if (action === "plus" || action === "minus") {
      const input = card.querySelector(".seed-quantity");
      const current = Math.max(1, Math.min(99, Math.floor(Number(input.value || 1) || 1)));
      input.value = String(Math.max(1, Math.min(99, current + (action === "plus" ? 1 : -1))));
    } else if (action === "cart") addToCart(card);
    else if (action === "buy") addToCart(card, true);
    else if (action === "wishlist") toggleWishlist(card);
  });
  grid.addEventListener("change", event => {
    if (event.target.matches(".seed-quantity")) {
      event.target.value = String(Math.max(1, Math.min(99, Math.floor(Number(event.target.value || 1) || 1))));
    }
  });
  [search, priceFilter, farmerFilter, ratingFilter, organicFilter, sortSelect].filter(Boolean)
    .forEach(control => control.addEventListener(control === search ? "input" : "change", applyFilters));

  function resetFilters() {
    if (search) search.value = "";
    if (priceFilter) priceFilter.value = "";
    if (farmerFilter) farmerFilter.value = "";
    if (ratingFilter) ratingFilter.value = "";
    if (organicFilter) organicFilter.value = "";
    if (sortSelect) sortSelect.value = "featured";
    applyFilters();
  }
  $("resetSeedFilters")?.addEventListener("click", resetFilters);
  $("emptyResetFilters")?.addEventListener("click", resetFilters);
  $("focusSeedSearch")?.addEventListener("click", () => {
    $("seedsMarketplace")?.scrollIntoView({behavior:"smooth", block:"start"});
    setTimeout(() => search?.focus({preventScroll:true}), 400);
  });

  // Logout: remove authentication state only; preserve cart and wishlist.
  $("orgoLogoutButton")?.addEventListener("click", () => {
    ["token", "jwtToken", "authToken", "accessToken", "user", "currentUser", "loggedInUser", "userData", "role"].forEach(key => localStorage.removeItem(key));
    sessionStorage.clear();
    window.location.href = "/html/loginpage.html";
  });

  if (resultCount) resultCount.textContent = "Loading seeds...";
  grid.innerHTML = '<p class="seeds-loading-message">Loading seeds from the server...</p>';

  window.OrgoWishlistBridge.load().then(items => { writeArray(WISH_KEYS, items); updateCounts(); applyFilters(); }).catch(error => console.warn("ORGO Wishlist was not loaded from backend:", error.message));

  fetch("/api/products", {headers: {"Accept":"application/json"}})
    .then(response => {
      if (!response.ok) throw new Error(`Products API returned ${response.status}`);
      return response.json();
    })
    .then(payload => {
      const rows = Array.isArray(payload) ? payload :
        (payload?.content || payload?.products || payload?.data || payload?.items || []);
      products = rows.map(normalizeProduct).filter(p => p.id && p.name && categoryIsSeed(p));
      populateFarmerFilter(products);
      if (!products.length) {
        grid.innerHTML = "";
        if (resultCount) resultCount.textContent = "0 seeds";
        if (emptyState) {
          emptyState.hidden = false;
          const heading = emptyState.querySelector("h3");
          const message = emptyState.querySelector("p");
          if (heading) heading.textContent = "No Seeds Available";
          if (message) message.textContent = "No seed products were returned by the backend. Add seed products in the database and check their category.";
        }
        return;
      }
      applyFilters();
    })
    .catch(error => {
      console.error("ORGO Seeds API error:", error);
      grid.innerHTML = "";
      if (resultCount) resultCount.textContent = "Unable to load";
      if (emptyState) {
        emptyState.hidden = false;
        const heading = emptyState.querySelector("h3");
        const message = emptyState.querySelector("p");
        if (heading) heading.textContent = "Couldn't Load Seeds";
        if (message) message.textContent = "Check that the Spring Boot backend is running and GET /api/products is available.";
      }
      toast("Could not load seeds from backend.", true);
    });
}
