/* ORGO Fruits Marketplace - backend-driven product cards */
"use strict";

document.addEventListener("DOMContentLoaded", initializeFruitsPage);

function initializeFruitsPage() {
    const grid = document.getElementById("fruitsGrid");
    const template = document.getElementById("fruitProductTemplate");
    if (!grid || !template) return;

    const searchInput = document.getElementById("fruitSearch");
    const priceFilter = document.getElementById("fruitPriceFilter");
    const farmerFilter = document.getElementById("fruitFarmerFilter");
    const ratingFilter = document.getElementById("fruitRatingFilter");
    const organicFilter = document.getElementById("fruitOrganicFilter");
    const sortSelect = document.getElementById("fruitSort");
    const resetButton = document.getElementById("resetFruitFilters");
    const emptyResetButton = document.getElementById("emptyResetFilters");
    const resultCount = document.getElementById("fruitsResultCount");
    const emptyState = document.getElementById("fruitsEmptyState");
    const CART_KEYS = ["orgoCart", "orgo_cart"];
    const WISHLIST_KEYS = ["orgoWishlist", "orgo_wishlist"];
    const MAX_QUANTITY = 99;
    let products = [];
    let productCards = [];

    function readArray(keys) {
        for (const key of keys) {
            try {
                const value = localStorage.getItem(key);
                if (value === null) continue;
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed)) return parsed;
            } catch (error) {
                console.warn("ORGO: Unable to read local storage", key, error);
            }
        }
        return [];
    }

    function writeArray(keys, value) {
        const serialized = JSON.stringify(value);
        keys.forEach(key => {
            try { localStorage.setItem(key, serialized); }
            catch (error) { console.warn("ORGO: Unable to save local storage", key, error); }
        });
    }

    // Logout: clear authentication/session data but preserve cart and wishlist.
    const logoutButton = document.getElementById("orgoLogoutButton");
    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            const authKeys = [
                "token", "jwt", "jwtToken", "authToken", "accessToken", "refreshToken",
                "orgoToken", "orgo_token", "auth_token", "access_token", "refresh_token",
                "Authorization", "currentUser", "loggedInUser", "user", "orgoUser",
                "userData", "userRole", "role", "orgoRole", "isLoggedIn", "authUser"
            ];

            authKeys.forEach(function (key) {
                try { localStorage.removeItem(key); } catch (error) { /* storage may be blocked */ }
                try { sessionStorage.removeItem(key); } catch (error) { /* storage may be blocked */ }
            });

            // Also remove app-specific auth keys without touching cart/wishlist data.
            try {
                [localStorage, sessionStorage].forEach(function (storage) {
                    const keysToRemove = [];
                    for (let index = 0; index < storage.length; index += 1) {
                        const key = storage.key(index);
                        if (key && /^(orgo[-_])?(auth|token|jwt|session|loggedin|currentuser|userrole)([-_]|$)/i.test(key)) {
                            keysToRemove.push(key);
                        }
                    }
                    keysToRemove.forEach(function (key) { storage.removeItem(key); });
                });
            } catch (error) {
                console.warn("ORGO: Could not clear every authentication key.", error);
            }

            window.location.replace("/html/loginpage.html?loggedOut=true");
        });
    }

    const getCart = () => readArray(CART_KEYS);
    const getWishlist = () => readArray(WISHLIST_KEYS);
    const idOf = item => String(item && typeof item === "object"
        ? (item.id ?? item.productId ?? item.product_id ?? item._id ?? "")
        : (item ?? "")).trim();

    function toast(message, type = "success") {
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
        const item = document.createElement("div");
        item.className = "orgo-toast";
        Object.assign(item.style, {
            background: type === "error" ? "#b42318" : type === "warning" ? "#9a6700" : "#218838",
            color: "#fff", padding: "13px 18px", borderRadius: "10px",
            boxShadow: "0 5px 18px rgba(0,0,0,.18)", fontSize: "14px",
            pointerEvents: "auto"
        });
        item.textContent = message;
        container.appendChild(item);
        window.setTimeout(() => item.remove(), 2600);
    }

    function updateCounters() {
        const cartTotal = getCart().reduce((sum, item) => {
            const qty = Number(item.quantity ?? item.qty ?? 1);
            return sum + (Number.isFinite(qty) && qty > 0 ? qty : 1);
        }, 0);
        ["cartCount", "cart-count", "cartBadge"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = cartTotal;
        });
        const wishlistTotal = getWishlist().length;
        ["wishlistCount", "wishlist-count", "wishlistBadge"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = wishlistTotal;
        });
    }

    function normalizeProduct(raw) {
        const id = raw.id ?? raw.productId ?? raw.product_id ?? raw._id;
        const name = raw.name ?? raw.productName ?? raw.product_name ?? raw.title;
        const category = raw.category?.name ?? raw.categoryName ?? raw.category ?? raw.type ?? "";
        const price = Number(raw.price ?? raw.sellingPrice ?? raw.selling_price ?? raw.amount ?? 0);
        const image = raw.imageUrl ?? raw.imageURL ?? raw.image_url ?? raw.image ?? raw.photoUrl ?? raw.photo ?? "";
        const farmerObject = raw.farmer && typeof raw.farmer === "object" ? raw.farmer : {};
        const farmerNameValue = raw.farmerName ?? raw.farmer_name ?? raw.sellerName ?? raw.seller ??
            farmerObject.fullName ?? farmerObject.name ?? farmerObject.farmerName ?? farmerObject.username ?? "";
        const farmerLocationValue = raw.farmerLocation ?? raw.farmLocation ?? raw.location ??
            farmerObject.location ?? farmerObject.address ?? "";
        const farmerName = typeof farmerNameValue === "object" ?
            (farmerNameValue.fullName ?? farmerNameValue.name ?? farmerNameValue.username ?? "") : farmerNameValue;
        const farmerLocation = typeof farmerLocationValue === "object" ?
            [farmerLocationValue.village, farmerLocationValue.city, farmerLocationValue.district,
             farmerLocationValue.state, farmerLocationValue.address].filter(Boolean).join(", ") : farmerLocationValue;
        const farmer = [farmerName, farmerLocation].map(value => String(value ?? "").trim()).filter(Boolean).join(" · ");
        const rating = Number(raw.rating ?? raw.averageRating ?? raw.average_rating ?? 0);
        const organicValue = raw.organic ?? raw.isOrganic ?? raw.is_organic ?? raw.organicStatus ?? false;
        const organic = organicValue === true || ["true", "yes", "1", "organic"].includes(String(organicValue).toLowerCase());
        const unit = raw.unit ?? raw.quantityUnit ?? raw.quantity_unit ?? raw.measurementUnit ?? "kg";
        const stock = Number(raw.quantity ?? raw.stock ?? raw.quantityAvailable ?? raw.quantity_available ?? raw.availableQuantity ?? 0);
        return {
            id: id == null ? "" : String(id),
            name: String(name ?? "").trim(),
            category: String(category ?? "").trim(),
            price: Number.isFinite(price) ? price : 0,
            image: typeof image === "string" ? image : (image?.url ?? ""),
            farmer: String(farmer ?? "").trim(),
            rating: Number.isFinite(rating) ? rating : 0,
            organic, unit: String(unit || "kg"),
            quantity: Number.isFinite(stock) ? Math.max(0, stock) : 0,
            description: raw.description ?? ""
        };
    }

    function isFruitCategory(product) {
        const category = product.category.toLowerCase().replace(/[^a-z]/g, "");
        return !category || category === "fruit" || category === "fruits";
    }

    function setText(card, selector, value, fallback = "") {
        const el = card.querySelector(selector);
        if (el) el.textContent = value == null || value === "" ? fallback : String(value);
    }

    function renderProduct(product) {
        const fragment = template.content.cloneNode(true);
        const card = fragment.querySelector(".product-card");
        card.dataset.id = product.id;
        card.dataset.name = product.name;
        card.dataset.price = String(product.price);
        card.dataset.rating = String(product.rating);
        card.dataset.farmer = product.farmer;
        card.dataset.organic = String(product.organic);

        const image = card.querySelector(".product-image-wrapper img");
        if (image) {
            image.src = product.image || "/Images/logo.png";
            image.alt = product.name;
            image.loading = "lazy";
            image.onerror = function () {
                this.onerror = null;
                this.src = "/Images/logo.png";
            };
        }
        const badge = card.querySelector(".product-badge");
        if (badge) badge.textContent = product.organic ? "Organic" : "Farm Fresh";
        const wishlist = card.querySelector(".fruit-wishlist-button");
        if (wishlist) {
            wishlist.dataset.productId = product.id;
            wishlist.setAttribute("aria-label", "Add " + product.name + " to wishlist");
        }
        setText(card, ".fruit-product-category", product.category || "FRUITS");
        setText(card, ".fruitsname", product.name, "Fruit");
        setText(card, ".rating-value", product.rating > 0 ? product.rating.toFixed(1) : "No reviews yet");
        const stars = card.querySelector(".rating-stars");
        if (stars) {
            const rounded = Math.max(0, Math.min(5, Math.round(product.rating)));
            stars.textContent = product.rating > 0 ? "★".repeat(rounded) + "☆".repeat(5 - rounded) : "";
        }
        setText(card, ".fruit-farmer-name", product.farmer, "Participating Farmer");
        const labels = card.querySelector(".fruit-product-labels");
        if (labels) {
            labels.replaceChildren();
            if (product.organic) {
                const organicLabel = document.createElement("span");
                organicLabel.className = "organic-label";
                organicLabel.textContent = "Organic";
                labels.appendChild(organicLabel);
            }
        }
        setText(card, ".current-price", "₹" + product.price.toLocaleString("en-IN"));
        setText(card, ".fruit-unit", "/ " + product.unit);
        const stockInfo = document.createElement("div");
        stockInfo.className = "product-stock";
        stockInfo.textContent = "Available Stock: " + product.quantity + " " + product.unit;
        const priceRow = card.querySelector(".fruit-price-row");
        if (priceRow) priceRow.insertAdjacentElement("afterend", stockInfo);
        const qty = card.querySelector(".fruit-quantity");
        if (qty) {
            qty.id = "quantity-" + product.id;
            qty.value = "1";
        }
        card.querySelectorAll("[data-target]").forEach(button => {
            button.dataset.target = "quantity-" + product.id;
            button.setAttribute("aria-label", button.classList.contains("quantity-minus")
                ? "Decrease quantity" : "Increase quantity");
        });
        card.querySelectorAll("[data-product-id]").forEach(button => {
            button.dataset.productId = product.id;
        });
        const details = card.querySelector(".fruit-details-link");
        if (details) details.href = "/html/product.html?id=" + encodeURIComponent(product.id);
        return card;
    }

    function refreshCards() {
        productCards = Array.from(grid.querySelectorAll(".product-card[data-id]"));
        updateWishlistButtons();
    }

    function renderProducts(list) {
        grid.replaceChildren();
        list.forEach(product => grid.appendChild(renderProduct(product)));
        refreshCards();
        populateFarmerFilter();
        applyFilters();
    }

    function cardData(card) {
        const product = products.find(item => item.id === card.dataset.id);
        if (product) return { ...product, productId: product.id, quantity: getQuantity(card), qty: getQuantity(card) };
        return {
            id: card.dataset.id, productId: card.dataset.id,
            name: card.dataset.name || "Fruit", price: Number(card.dataset.price || 0),
            image: card.querySelector("img")?.getAttribute("src") || "",
            farmer: card.dataset.farmer || "", rating: Number(card.dataset.rating || 0),
            organic: card.dataset.organic === "true", category: "Fruits",
            quantity: getQuantity(card), qty: getQuantity(card)
        };
    }

    function getQuantity(card) {
        const input = card.querySelector(".fruit-quantity, input[type='number']");
        const value = Math.floor(Number(input?.value || 1));
        return Math.max(1, Math.min(MAX_QUANTITY, Number.isFinite(value) ? value : 1));
    }

    function updateWishlistButtons() {
        const ids = new Set(getWishlist().map(idOf));
        productCards.forEach(card => {
            const button = card.querySelector(".fruit-wishlist-button");
            if (!button) return;
            const active = ids.has(card.dataset.id);
            button.classList.toggle("active", active);
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", String(active));
            const icon = button.querySelector("i");
            if (icon) {
                icon.classList.toggle("fa-solid", active);
                icon.classList.toggle("fa-regular", !active);
            }
        });
    }

    async function addToCart(card, buyNow = false) {
        const product = cardData(card);
        if (!product.id) return toast("Product ID is missing.", "error");
        try {
            if (!window.OrgoCartBridge) throw new Error("Cart service is not ready. Please refresh the page.");
            await window.OrgoCartBridge.add(product, product.quantity, { buyNow });
            if (!buyNow) toast(product.name + " added to your cart!");
        } catch (error) { toast(error.message || "Could not save this product to your account cart.", "error"); }
    }

    async function toggleWishlist(card) {
        const product = cardData(card);
        if (!product) return;
        try {
            const existed = getWishlist().some(item => idOf(item) === product.id);
            const items = await window.OrgoWishlistBridge.toggle(product);
            writeArray(WISHLIST_KEYS, items); updateCounters(); updateWishlistButtons();
            toast(product.name + (existed ? " removed from wishlist." : " added to wishlist!"), existed ? "warning" : "success");
        } catch (error) { toast(error.message || "Could not update Wishlist. Please log in as a customer.", "error"); }
    }

    function populateFarmerFilter() {
        if (!farmerFilter) return;
        const previous = farmerFilter.value;
        farmerFilter.replaceChildren(new Option("All Farmers", ""));
        [...new Set(products.map(product => product.farmer).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b))
            .forEach(name => farmerFilter.add(new Option(name, name)));
        if ([...farmerFilter.options].some(option => option.value === previous)) farmerFilter.value = previous;
    }

    function matchesFilters(card) {
        const product = cardData(card);
        const query = (searchInput?.value || "").trim().toLowerCase();
        if (query && ![product.name, product.farmer, product.category, product.id].join(" ").toLowerCase().includes(query)) return false;
        if (priceFilter?.value && product.price > Number(priceFilter.value)) return false;
        if (farmerFilter?.value && product.farmer !== farmerFilter.value) return false;
        if (ratingFilter?.value && product.rating < Number(ratingFilter.value)) return false;
        if (organicFilter?.value === "organic" && !product.organic) return false;
        if (organicFilter?.value === "non-organic" && product.organic) return false;
        return true;
    }

    function applyFilters() {
        const matching = productCards.filter(card => matchesFilters(card));
        const sort = sortSelect?.value || "featured";
        matching.sort((a, b) => {
            const pa = cardData(a), pb = cardData(b);
            if (sort === "price-low") return pa.price - pb.price;
            if (sort === "price-high") return pb.price - pa.price;
            if (sort === "name") return pa.name.localeCompare(pb.name);
            if (sort === "rating") return pb.rating - pa.rating;
            return 0;
        });
        productCards.forEach(card => { card.hidden = !matching.includes(card); });
        matching.forEach(card => grid.appendChild(card));
        if (resultCount) resultCount.textContent = matching.length + (matching.length === 1 ? " fruit" : " fruits");
        if (emptyState) emptyState.hidden = matching.length !== 0;
        grid.classList.toggle("is-empty", matching.length === 0);
    }

    function resetFilters() {
        if (searchInput) searchInput.value = "";
        [priceFilter, farmerFilter, ratingFilter, organicFilter, sortSelect].filter(Boolean).forEach(el => { el.selectedIndex = 0; });
        applyFilters();
    }

    grid.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        const card = button.closest(".product-card");
        if (!card) return;
        if (button.matches(".fruit-add-cart")) {
            event.preventDefault();
            addToCart(card);
        } else if (button.matches(".fruit-buy-now, .buy-now, [data-action='buy-now']")) {
            event.preventDefault();
            addToCart(card, true);
        } else if (button.matches(".fruit-wishlist-button")) {
            event.preventDefault();
            toggleWishlist(card);
        } else if (button.matches(".quantity-plus, .qty-plus, .increase-quantity, [data-quantity-action='increase']")) {
            event.preventDefault();
            const input = card.querySelector(".fruit-quantity");
            if (input) input.value = String(Math.min(MAX_QUANTITY, getQuantity(card) + 1));
        } else if (button.matches(".quantity-minus, .qty-minus, .decrease-quantity, [data-quantity-action='decrease']")) {
            event.preventDefault();
            const input = card.querySelector(".fruit-quantity");
            if (input) input.value = String(Math.max(1, getQuantity(card) - 1));
        }
    });

    grid.addEventListener("change", event => {
        if (event.target.matches(".fruit-quantity, input[type='number']")) {
            event.target.value = String(getQuantity(event.target.closest(".product-card")));
        }
    });

    if (searchInput) searchInput.addEventListener("input", applyFilters);
    [priceFilter, farmerFilter, ratingFilter, organicFilter, sortSelect].filter(Boolean)
        .forEach(control => control.addEventListener("change", applyFilters));
    [resetButton, emptyResetButton].filter(Boolean).forEach(button => button.addEventListener("click", event => {
        event.preventDefault();
        resetFilters();
    }));
    window.addEventListener("storage", event => {
        if (CART_KEYS.includes(event.key) || WISHLIST_KEYS.includes(event.key)) {
            updateCounters();
            updateWishlistButtons();
        }
    });

    const year = document.getElementById("currentYear");
    if (year) year.textContent = new Date().getFullYear();
    updateCounters();
    window.OrgoWishlistBridge.load().then(items => {
        writeArray(WISHLIST_KEYS, items); updateCounters(); updateWishlistButtons();
    }).catch(error => console.warn("ORGO Wishlist was not loaded from backend:", error.message));

    fetch("/api/products", { headers: { "Accept": "application/json" } })
        .then(response => {
            if (!response.ok) throw new Error("Products API returned HTTP " + response.status);
            return response.json();
        })
        .then(payload => {
            const rows = Array.isArray(payload) ? payload
                : Array.isArray(payload.products) ? payload.products
                : Array.isArray(payload.content) ? payload.content
                : Array.isArray(payload.data) ? payload.data : [];
            products = rows.map(normalizeProduct).filter(product =>
                product.id && product.name && product.price >= 0 && isFruitCategory(product)
            );
            renderProducts(products);
            if (!products.length) toast("Backend madhye Fruits category che products available nahit.", "warning");
        })
        .catch(error => {
            console.error("ORGO Fruits: Unable to load products from backend.", error);
            products = [];
            renderProducts([]);
            toast("Products load zale nahit. Backend/API connection तपासा.", "error");
        });

    const searchButton = document.getElementById("focusFruitSearch");
    const marketplace = document.getElementById("fruitsMarketplace");
    if (searchButton && marketplace && searchInput) {
        searchButton.addEventListener("click", () => {
            marketplace.scrollIntoView({ behavior: "smooth", block: "start" });
            window.setTimeout(() => searchInput.focus({ preventScroll: true }), 450);
        });
    }
}
