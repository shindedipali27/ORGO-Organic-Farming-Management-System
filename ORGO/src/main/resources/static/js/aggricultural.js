/* ORGO Agricultural Products Marketplace
 * Backend-driven product cards; no demo/static product records are mixed in.
 * File: src/main/resources/static/js/aggricultural.js
 */
"use strict";

document.addEventListener("DOMContentLoaded", initializeAgriculturalPage);

function initializeAgriculturalPage() {
    const grid = document.getElementById("agriculturalGrid");
    if (!grid) return;

    const searchInput = document.getElementById("agriSearch");
    const priceFilter = document.getElementById("agriPriceFilter");
    const farmerFilter = document.getElementById("agriFarmerFilter");
    const ratingFilter = document.getElementById("agriRatingFilter");
    const organicFilter = document.getElementById("agriOrganicFilter");
    const sortSelect = document.getElementById("agriSort");
    const resetButton = document.getElementById("resetAgriFilters");
    const emptyResetButton = document.getElementById("emptyResetFilters");
    const resultCount = document.getElementById("agriculturalResultCount");
    const emptyState = document.getElementById("agriculturalEmptyState");
    const searchButton = document.getElementById("focusAgriSearch");
    const marketplace = document.getElementById("agriculturalMarketplace");
    const CART_KEYS = ["orgoCart", "orgo_cart"];
    const WISHLIST_KEYS = ["orgoWishlist", "orgo_wishlist"];
    const API_URL = "/api/products";
    let allProducts = [];
    let visibleProducts = [];

    function firstValue(obj, keys, fallback = "") {
        for (const key of keys) {
            const value = obj && obj[key];
            if (value !== undefined && value !== null && String(value).trim() !== "") return value;
        }
        return fallback;
    }
    function safeNumber(value, fallback = 0) {
        const n = Number(String(value ?? "").replace(/[₹,\s]/g, ""));
        return Number.isFinite(n) ? n : fallback;
    }
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, ch => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[ch]);
    }
    function normalizeCategory(value) {
        return String(value ?? "").toLowerCase().replace(/[^a-z]/g, "");
    }
    function isAgriculturalCategory(category) {
        const c = normalizeCategory(category);
        return [
            "agricultural", "agriculturalproducts", "agriculture",
            "farmproducts", "crop", "crops", "farmproduce"
        ].includes(c) || c.includes("agriculturalproduct");
    }
    function normalizeProduct(raw, index) {
        const id = String(firstValue(raw, ["id", "productId", "product_id", "_id"], `agri-${index + 1}`));
        const name = String(firstValue(raw, ["name", "productName", "product_name", "title"], "Agricultural Product"));
        const category = String(firstValue(raw, ["category", "productCategory", "product_category", "type"], ""));
        const rawPrice = firstValue(raw, ["price", "productPrice", "product_price", "sellingPrice", "amount"], 0);
        const image = String(firstValue(raw, ["imageUrl", "imageURL", "image", "imagePath", "productImage", "photo", "picture"], "/Images/logo.png"));
        const farmerObject = raw.farmer && typeof raw.farmer === "object" ? raw.farmer : {};
        const farmerNameValue = firstValue(raw, ["farmerName", "farmer_name", "sellerName", "seller", "vendorName", "createdBy"],
            firstValue(farmerObject, ["fullName", "name", "farmerName", "username"], ""));
        const farmerLocationValue = firstValue(raw, ["farmerLocation", "farmLocation", "location", "farmer_location"],
            firstValue(farmerObject, ["location", "address"], ""));
        const farmerName = typeof farmerNameValue === "object"
            ? firstValue(farmerNameValue, ["fullName", "name", "username"], "") : farmerNameValue;
        const farmerLocation = typeof farmerLocationValue === "object"
            ? [farmerLocationValue.village, farmerLocationValue.city, farmerLocationValue.district,
               farmerLocationValue.state, farmerLocationValue.address].filter(Boolean).join(", ")
            : farmerLocationValue;
        const farmer = [farmerName, farmerLocation].map(value => String(value ?? "").trim()).filter(Boolean).join(" · ");
        const rating = safeNumber(firstValue(raw, ["rating", "averageRating", "avgRating", "productRating"], 0));
        const organicRaw = firstValue(raw, ["organic", "isOrganic", "organicStatus"], false);
        const organic = organicRaw === true || ["true", "yes", "1", "organic"].includes(String(organicRaw).toLowerCase());
        const unit = String(firstValue(raw, ["unit", "priceUnit", "quantityUnit"], "kg"));
        const description = String(firstValue(raw, ["description", "details", "productDescription"], ""));
        return { id, name, category, price: safeNumber(rawPrice), image, farmer, rating, organic, unit, description, raw };
    }
    function readArray(keys) {
        for (const key of keys) {
            try {
                const value = JSON.parse(localStorage.getItem(key) || "null");
                if (Array.isArray(value)) return value;
            } catch (e) { console.warn("Could not read", key, e); }
        }
        return [];
    }
    function writeArray(keys, value) {
        keys.forEach(key => {
            try { localStorage.setItem(key, JSON.stringify(value)); }
            catch (e) { console.warn("Could not save", key, e); }
        });
    }
    function itemId(item) {
        return String(item && typeof item === "object"
            ? (item.id ?? item.productId ?? item.product_id ?? item._id ?? "") : item ?? "");
    }
    function updateCartCount() {
        const count = readArray(CART_KEYS).reduce((sum, item) => {
            const qty = safeNumber(item && (item.quantity ?? item.qty), 1);
            return sum + (qty > 0 ? qty : 1);
        }, 0);
        ["cartCount", "cart-count", "cartBadge"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = String(count);
        });
    }
    function updateWishlistCount() {
        const count = readArray(WISHLIST_KEYS).length;
        ["wishlistCount", "wishlist-count", "wishlistBadge"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = String(count);
        });
    }
    function showToast(message, type = "success") {
        let container = document.getElementById("orgoToastContainer");
        if (!container) {
            container = document.createElement("div");
            container.id = "orgoToastContainer";
            Object.assign(container.style, {
                position: "fixed", top: "90px", right: "20px", zIndex: "99999",
                display: "flex", flexDirection: "column", gap: "10px",
                width: "min(360px, calc(100vw - 40px))", pointerEvents: "none"
            });
            document.body.appendChild(container);
        }
        const toast = document.createElement("div");
        toast.textContent = message;
        Object.assign(toast.style, {
            background: type === "error" ? "#b42318" : type === "warning" ? "#9a6700" : "#218838",
            color: "#fff", padding: "12px 16px", borderRadius: "9px",
            boxShadow: "0 5px 18px rgba(0,0,0,.18)", fontSize: "14px",
            pointerEvents: "auto"
        });
        container.appendChild(toast);
        window.setTimeout(() => { toast.remove(); if (!container.children.length) container.remove(); }, 2800);
    }
    function isInWishlist(id) {
        return readArray(WISHLIST_KEYS).some(item => itemId(item) === String(id));
    }
    function cardTemplate(p) {
        const stars = "★".repeat(Math.max(0, Math.min(5, Math.round(p.rating)))) +
            "☆".repeat(5 - Math.max(0, Math.min(5, Math.round(p.rating))));
        const badge = p.organic ? "Organic" : "Farm Fresh";
        const detailsUrl = `/html/product.html?id=${encodeURIComponent(p.id)}`;
        return `
        <article class="product-card agri-card"
          data-id="${escapeHTML(p.id)}" data-name="${escapeHTML(p.name)}"
          data-price="${p.price}" data-rating="${p.rating}" data-farmer="${escapeHTML(p.farmer)}"
          data-organic="${p.organic}">
          <div class="product-image-wrapper">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy"
              onerror="this.onerror=null;this.src='/Images/logo.png';">
            <span class="product-badge">${escapeHTML(badge)}</span>
            <button type="button" class="agri-wishlist-button" data-product-id="${escapeHTML(p.id)}"
              aria-label="Add ${escapeHTML(p.name)} to wishlist" aria-pressed="${isInWishlist(p.id)}">
              <i class="${isInWishlist(p.id) ? "fa-solid" : "fa-regular"} fa-heart"></i>
            </button>
          </div>
          <div class="product-card-content">
            <span class="agri-product-category">AGRICULTURAL PRODUCTS</span>
            <h3 class="agriculturalname">${escapeHTML(p.name)}</h3>
            <div class="agri-rating"><span class="rating-stars">${p.rating > 0 ? stars : ""}</span><span class="rating-value">${p.rating > 0 ? p.rating.toFixed(1) : "No reviews yet"}</span></div>
            <p class="agri-farmer"><i class="fa-solid fa-location-dot"></i> <span class="agri-farmer-name">${escapeHTML(p.farmer)}</span></p>
            <div class="agri-price-row">
              <span class="current-price">₹${p.price.toLocaleString("en-IN")}</span>
              <span class="agri-unit">/ ${escapeHTML(p.unit)}</span>
              <div class="agri-quantity-control">
                <button type="button" class="quantity-btn quantity-minus" data-target="quantity-${escapeHTML(p.id)}" aria-label="Decrease quantity">−</button>
                <input type="number" id="quantity-${escapeHTML(p.id)}" class="agri-quantity" min="1" max="99" value="1" aria-label="Quantity for ${escapeHTML(p.name)}">
                <button type="button" class="quantity-btn quantity-plus" data-target="quantity-${escapeHTML(p.id)}" aria-label="Increase quantity">+</button>
              </div>
            </div>
            <div class="agri-product-actions">
              <button type="button" class="agri-buy-now" data-product-id="${escapeHTML(p.id)}">Buy Now</button>
              <button type="button" class="agri-add-cart" data-product-id="${escapeHTML(p.id)}"><i class="fa-solid fa-cart-plus"></i> Add to Cart</button>
            </div>
            <a href="${detailsUrl}" class="agri-details-link">View Product Details <i class="fa-solid fa-arrow-right"></i></a>
          </div>
        </article>`;
    }
    function populateFarmerFilter() {
        if (!farmerFilter) return;
        const selected = farmerFilter.value;
        farmerFilter.innerHTML = '<option value="">All Farmers</option>';
        [...new Set(allProducts.map(p => p.farmer).filter(Boolean))].sort((a,b) => a.localeCompare(b))
            .forEach(farmer => {
                const option = document.createElement("option");
                option.value = farmer; option.textContent = farmer;
                farmerFilter.appendChild(option);
            });
        farmerFilter.value = selected;
    }
    function renderProducts(products) {
        grid.innerHTML = products.map(cardTemplate).join("");
        if (emptyState) emptyState.hidden = products.length !== 0;
        if (resultCount) resultCount.textContent = `${products.length} agricultural product${products.length === 1 ? "" : "s"}`;
    }
    function applyFilters() {
        const query = (searchInput?.value || "").trim().toLowerCase();
        const maxPrice = priceFilter?.value ? Number(priceFilter.value) : Infinity;
        const farmer = farmerFilter?.value || "";
        const minRating = ratingFilter?.value ? Number(ratingFilter.value) : 0;
        const organic = organicFilter?.value || "";
        visibleProducts = allProducts.filter(p =>
            (!query || `${p.name} ${p.farmer} ${p.category} ${p.description}`.toLowerCase().includes(query)) &&
            p.price <= maxPrice && (!farmer || p.farmer === farmer) &&
            p.rating >= minRating &&
            (!organic || (organic === "organic" ? p.organic : !p.organic))
        );
        const sort = sortSelect?.value || "featured";
        if (sort === "price-low") visibleProducts.sort((a,b) => a.price - b.price);
        else if (sort === "price-high") visibleProducts.sort((a,b) => b.price - a.price);
        else if (sort === "name") visibleProducts.sort((a,b) => a.name.localeCompare(b.name));
        else if (sort === "rating") visibleProducts.sort((a,b) => b.rating - a.rating);
        renderProducts(visibleProducts);
    }
    async function addToCart(productId, buyNow = false) {
        const p = allProducts.find(item => String(item.id) === String(productId));
        if (!p) return;
        const card = grid.querySelector(`[data-id="${CSS.escape(String(productId))}"]`);
        const quantityInput = card?.querySelector(".agri-quantity");
        const quantity = Math.max(1, Math.min(99, Math.floor(safeNumber(quantityInput?.value, 1))));
        try {
            if (!window.OrgoCartBridge) throw new Error("Cart service is not ready. Please refresh the page.");
            await window.OrgoCartBridge.add({ ...p, id: p.id, productId: p.id, category: "Agricultural Products" }, quantity, { buyNow });
            if (!buyNow) showToast(`${p.name} added to your cart.`);
        } catch (error) { showToast(error.message || "Could not save this product to your account cart."); }
    }

    async function loadProducts() {
        grid.innerHTML = '<div class="agri-loading-state">Loading agricultural products...</div>';
        try {
            const response = await fetch(API_URL, { headers: { "Accept": "application/json" } });
            if (!response.ok) throw new Error(`Products API returned HTTP ${response.status}`);
            const body = await response.json();
            const records = Array.isArray(body) ? body :
                (Array.isArray(body.content) ? body.content :
                (Array.isArray(body.products) ? body.products :
                (Array.isArray(body.data) ? body.data : [])));
            allProducts = records.map(normalizeProduct)
                .filter(p => isAgriculturalCategory(p.category));
            if (!allProducts.length) {
                grid.innerHTML = '<div class="agri-loading-state">No agricultural products were returned by the API. Check the product category values in your database.</div>';
                if (resultCount) resultCount.textContent = "0 agricultural products";
                if (emptyState) emptyState.hidden = true;
                return;
            }
            populateFarmerFilter();
            applyFilters();
        } catch (error) {
            console.error("ORGO agricultural products could not load:", error);
            grid.innerHTML = '<div class="agri-loading-state">Could not load products from the backend. Check that Spring Boot is running and GET /api/products is available.</div>';
            if (resultCount) resultCount.textContent = "Products unavailable";
        }
    }

    [searchInput, priceFilter, farmerFilter, ratingFilter, organicFilter, sortSelect]
        .filter(Boolean).forEach(el => el.addEventListener(el === searchInput ? "input" : "change", applyFilters));

    function resetFilters() {
        if (searchInput) searchInput.value = "";
        if (priceFilter) priceFilter.value = "";
        if (farmerFilter) farmerFilter.value = "";
        if (ratingFilter) ratingFilter.value = "";
        if (organicFilter) organicFilter.value = "";
        if (sortSelect) sortSelect.value = "featured";
        applyFilters();
    }
    resetButton?.addEventListener("click", resetFilters);
    emptyResetButton?.addEventListener("click", resetFilters);
    searchButton?.addEventListener("click", () => {
        marketplace?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => searchInput?.focus({ preventScroll: true }), 350);
    });

    grid.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.classList.contains("quantity-minus") || button.classList.contains("quantity-plus")) {
            const input = document.getElementById(button.dataset.target);
            if (input) {
                const current = Math.max(1, Math.min(99, Math.floor(safeNumber(input.value, 1))));
                input.value = String(Math.max(1, Math.min(99, current + (button.classList.contains("quantity-plus") ? 1 : -1))));
            }
            return;
        }
        const productId = button.dataset.productId;
        if (button.classList.contains("agri-add-cart")) { addToCart(productId, false); return; }
        if (button.classList.contains("agri-buy-now")) { addToCart(productId, true); return; }
        if (button.classList.contains("agri-wishlist-button")) {
            const product = allProducts.find(p => String(p.id) === String(productId));
            if (!product) return;
            (async () => {
                try {
                    const existed = isInWishlist(product.id);
                    const items = await window.OrgoWishlistBridge.toggle({ ...product, category: "Agricultural Products" });
                    writeArray(WISHLIST_KEYS, items); updateWishlistCount();
                    button.classList.toggle("active", isInWishlist(product.id));
                    const icon = button.querySelector("i");
                    if (icon) icon.className = `${isInWishlist(product.id) ? "fa-solid" : "fa-regular"} fa-heart`;
                    button.setAttribute("aria-pressed", String(isInWishlist(product.id)));
                    showToast(`${product.name}${existed ? " removed from wishlist." : " added to wishlist."}`);
                } catch (error) { showToast(error.message || "Could not update Wishlist. Please log in as a customer.", "error"); }
            })();
        }
    });
    grid.addEventListener("change", event => {
        if (event.target.matches(".agri-quantity")) {
            event.target.value = String(Math.max(1, Math.min(99, Math.floor(safeNumber(event.target.value, 1)))));
        }
    });
    window.addEventListener("storage", event => {
        if (!event.key || CART_KEYS.includes(event.key)) updateCartCount();
        if (!event.key || WISHLIST_KEYS.includes(event.key)) updateWishlistCount();
    });
    document.getElementById("agriLogoutButton")?.addEventListener("click", event => {
        event.preventDefault();
        ["token", "jwtToken", "authToken", "accessToken", "user", "currentUser", "userInfo", "role"].forEach(key => localStorage.removeItem(key));
        sessionStorage.clear();
        window.location.href = "/html/loginpage.html";
    });

    updateCartCount();
    updateWishlistCount();
    window.OrgoWishlistBridge.load().then(items => { writeArray(WISHLIST_KEYS, items); updateWishlistCount(); }).catch(error => console.warn("ORGO Wishlist was not loaded from backend:", error.message));
    loadProducts();
}
