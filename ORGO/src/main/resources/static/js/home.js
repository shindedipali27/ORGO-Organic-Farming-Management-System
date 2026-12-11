
/* =========================================================

           ORGO - HOME PAGE JAVASCRIPT

           File: src/main/resources/static/js/home.js

           Features:

           1. Automatic hero slider support

           2. Product rendering with matching images and names

           3. Product search and filters

           4. Shopping cart using localStorage

           5. Wishlist using localStorage

           6. Spring Boot /api/products integration

           7. Cart and wishlist modals

           8. Navbar product search

           9. Footer year and back-to-top

           10. Responsive navigation helpers

           \\========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", initOrgoHome);

function initOrgoHome() {

            /* =====================================================

               GENERAL HELPERS

               \\===================================================== */

            const $ = (selector, root = document) =>

                root.querySelector(selector);

            const $$ = (selector, root = document) =>

                Array.from(root.querySelectorAll(selector));

            const STORAGE_KEYS = {

                cart: "orgo_cart",

                wishlist: "orgo_wishlist"

            };

            const FALLBACK_IMAGE = "/Images/product1.jpg";

            let products = [];

            let cart = readStorage(STORAGE_KEYS.cart, []);

            let wishlist = readStorage(STORAGE_KEYS.wishlist, []);

            let wishlistModal = null;

            let noticeTimer = null;

            /* Product elements */

            const productList = $("#product-list");

            const productSearch = $("#product-search");

            const categoryFilter = $("#category-filter");

            const farmerFilter = $("#farmer-filter");

            const priceFilter = $("#price-filter");

            const organicFilter = $("#organic-filter");

            const ratingFilter = $("#rating-filter");

            const productStatus = $("#product-status");

            const apiNote = $("#api-note");

            /* Cart elements */

            const cartButton = $("#cart-button");

            const cartModal = $("#modal-container");

            const closeCartButton = $("#closebtn");

            const cartItems = $("#cart-items");

            const cartCount = $("#cart-count");

            const totalPrice = $("#total-price");

            /* Wishlist elements */

            const wishlistButton = $("#open-wishlist");

            const wishlistCount = $("#wishlist-count");

            /* Search elements */

            const searchToggle = $("#search-toggle");

            const searchContainer = $("#search-container");

            /* =====================================================

               SAFE LOCAL STORAGE

               \\===================================================== */

            function readStorage(key, fallback) {

                try {

                    const stored = localStorage.getItem(key);

                    if (!stored) {

                        return fallback;

                    }

                    const parsed = JSON.parse(stored);

                    return Array.isArray(parsed) ? parsed : fallback;

                } catch (error) {

                    console.warn("ORGO: Could not read browser storage.", error);

                    return fallback;

                }

            }

            function saveStorage(key, value) {

                try {

                    localStorage.setItem(key, JSON.stringify(value));

                    return true;

                } catch (error) {

                    console.warn("ORGO: Could not save browser storage.", error);

                    showNotice("Browser storage is unavailable.");

                    return false;

                }

            }

            /* =====================================================

               NOTIFICATION

               \\===================================================== */

            function showNotice(message) {

                let notice = $("#orgo-notice");

                if (!notice) {

                    notice = document.createElement("div");

                    notice.id = "orgo-notice";

                    notice.setAttribute("role", "status");

                    notice.setAttribute("aria-live", "polite");

                    Object.assign(notice.style, {

                        position: "fixed",

                        right: "18px",

                        bottom: "18px",

                        zIndex: "3000",

                        maxWidth: "min(380px, calc(100vw - 36px))",

                        padding: "13px 17px",

                        borderRadius: "8px",

                        color: "#ffffff",

                        background: "#24272c",

                        boxShadow: "0 8px 24px rgba(0,0,0,.2)",

                        fontSize: "14px",

                        lineHeight: "1.5",

                        opacity: "0",

                        transition: "opacity .2s ease"

                    });

                    document.body.appendChild(notice);

                }

                notice.textContent = message;

                notice.style.opacity = "1";

                if (noticeTimer) {

                    clearTimeout(noticeTimer);

                }

                noticeTimer = setTimeout(() => {

                    notice.style.opacity = "0";

                }, 3000);

            }

            /* =====================================================

               GENERAL UTILITIES

               \\===================================================== */

            function toNumber(value, fallback = 0) {

                const number = Number(value);

                return Number.isFinite(number) ? number : fallback;

            }

            function money(value) {

                return new Intl.NumberFormat("en-IN", {

                    style: "currency",

                    currency: "INR",

                    minimumFractionDigits: 2,

                    maximumFractionDigits: 2

                }).format(toNumber(value));

            }

            function normalizeText(value) {

                return String(value ?? "").trim().toLowerCase();

            }

            function getProductId(product) {

                return String(product.id);

            }

            function safeImagePath(path) {

                const value = String(path || "").trim();

                if (/^https?:\/\//i.test(value)) {

                    try {

                        const url = new URL(value);

                        if (

                            url.protocol === "http:" ||

                            url.protocol === "https:"

                        ) {

                            return url.href;

                        }

                    } catch (error) {

                        console.warn("ORGO: Invalid image URL.", error);

                    }

                }

                if (

                    value.startsWith("/") ||

                    value.startsWith("./") ||

                    value.startsWith("../")

                ) {

                    return value;

                }

                return FALLBACK_IMAGE;

            }

            function findProduct(id) {

                return products.find(

                    product => getProductId(product) === String(id)

                );

            }

            function normalizeCategory(category) {

                const value = normalizeText(category);

                if (value.includes("fruit")) return "fruit";

                if (value.includes("vegetable")) return "vegetable";

                if (value.includes("seed")) return "seed";

                if (value.includes("organic")) return "organic";

                if (

                    value.includes("agricultural") ||

                    value.includes("agriculture") ||

                    value.includes("farm")

                ) {

                    return "agricultural";

                }

                return value || "agricultural";

            }

            function formatCategory(category) {

                const labels = {

                    fruit: "Fruits",

                    vegetable: "Vegetables",

                    seed: "Seeds",

                    agricultural: "Agricultural Products",

                    organic: "Organic Products"

                };

                const normalized = normalizeCategory(category);

                return labels[normalized] ||

                    String(category || "Farm Produce");

            }

            function isOrganicValue(value) {

                if (value === true || value === 1) return true;

                const status = normalizeText(value);

                if (!status) return false;

                // Accept the common values used by ORGO's organic-status fields.
                // Explicit negative/unverified values must never be treated as organic.
                if (["false", "0", "no", "non-organic", "nonorganic", "not organic",
                     "pending", "rejected", "unverified", "none", "n/a", "na"].includes(status)) {
                    return false;
                }

                return status === "true" || status === "yes" || status === "organic" ||
                    status.includes("certified") || status.includes("verified organic") ||
                    status === "verified";

            }

            function makeElement(tag, className, text) {

                const element = document.createElement(tag);

                if (className) {

                    element.className = className;

                }

                if (text !== undefined && text !== null) {

                    element.textContent = String(text);

                }

                return element;

            }

            function makeIcon(className) {

                const icon = document.createElement("i");

                icon.className = className;

                icon.setAttribute("aria-hidden", "true");

                return icon;

            }

            /* =====================================================

               SHOPPING CART

               \\===================================================== */

            function getCartQuantity() {

                return cart.reduce((sum, item) => {

                    return sum + Math.max(0, toNumber(item.quantity));

                }, 0);

            }

            function getCartTotal() {

                return cart.reduce((sum, item) => {

                    return sum +

                        Math.max(0, toNumber(item.price)) *

                        Math.max(0, toNumber(item.quantity));

                }, 0);

            }


            const ORGO_API_BASE = window.location.origin;
            let resolvedCustomerId = null;

            function getLoggedInCustomerUserId() {
                try {
                    const customer = JSON.parse(localStorage.getItem("orgo_customer") || "null");
                    if (customer && String(customer.role || "").toUpperCase() === "CUSTOMER" && customer.id) return Number(customer.id);
                } catch (_) {}
                return null;
            }

            async function getBackendCustomerId() {
                if (resolvedCustomerId) return resolvedCustomerId;
                // Prefer the backend's authenticated session response, which returns the
                // actual customers-table ID (different from the users-table ID).
                try {
                    const meResponse = await fetch(`${ORGO_API_BASE}/api/users/me`, {
                        headers: { Accept: "application/json" }, credentials: "same-origin"
                    });
                    if (meResponse.ok) {
                        const me = await meResponse.json();
                        if (me && me.authenticated === true &&
                            String(me.role || "").toUpperCase() === "CUSTOMER" && me.customerId) {
                            const id = Number(me.customerId);
                            if (Number.isSafeInteger(id) && id > 0) {
                                resolvedCustomerId = id;
                                localStorage.setItem("orgo_customer_id", String(id));
                                return id;
                            }
                        }
                    }
                } catch (_) {}

                // Compatibility fallback for customer accounts whose session endpoint
                // does not expose customerId.
                const userId = getLoggedInCustomerUserId();
                if (!userId || !Number.isFinite(userId)) {
                    throw new Error("Please log in with your customer account before adding products to cart.");
                }
                const response = await fetch(`${ORGO_API_BASE}/api/customers/user/${encodeURIComponent(userId)}`, {
                    headers: { Accept: "application/json" }, credentials: "same-origin"
                });
                if (response.status === 404) throw new Error("Customer profile was not found. Please complete your customer profile first.");
                if (!response.ok) throw new Error(`Could not load customer profile (HTTP ${response.status}).`);
                const customer = await response.json();
                const customerId = Number(customer && customer.id);
                if (!Number.isFinite(customerId) || customerId <= 0) throw new Error("The customer profile returned an invalid customer ID.");
                resolvedCustomerId = customerId;
                localStorage.setItem("orgo_customer_id", String(customerId));
                return customerId;
            }

            async function backendRequest(url, options = {}) {
                const response = await fetch(url, {
                    credentials: "same-origin", ...options,
                    headers: { Accept: "application/json", "Content-Type": "application/json", ...(options.headers || {}) }
                });
                const text = await response.text();
                let body = null;
                try { body = text ? JSON.parse(text) : null; } catch (_) { body = text; }
                if (!response.ok) {
                    const message = body && typeof body === "object" ? (body.message || body.error || body.detail) : body;
                    throw new Error(message || `Request failed (HTTP ${response.status}).`);
                }
                return body;
            }

            function toCartDisplayItem(serverItem) {
                const p = serverItem && serverItem.product ? serverItem.product : {};
                const id = String(p.id ?? "");
                const listed = products.find(item => String(item.id) === id) || {};
                return {
                    id, backendCartId: serverItem.id,
                    name: p.productName || listed.name || "ORGO Product",
                    price: Number(p.price ?? listed.price ?? 0),
                    image: safeImagePath(p.image || listed.image || ""),
                    quantity: Number(serverItem.quantity || 1),
                    category: p.category || listed.category || "Products",
                    unit: p.unit || listed.unit || "kg"
                };
            }

            async function refreshCartFromBackend(showErrors = false) {
                try {
                    const customerId = await getBackendCustomerId();
                    const serverItems = await backendRequest(`${ORGO_API_BASE}/api/cart/customer/${customerId}`, { method: "GET" });
                    if (!Array.isArray(serverItems)) return;
                    cart = serverItems.map(toCartDisplayItem);
                    saveStorage(STORAGE_KEYS.cart, cart);
                    renderCart();
                } catch (error) {
                    if (showErrors) showNotice(error.message || "Could not load your saved cart.");
                }
            }

            function persistCart() {

                saveStorage(STORAGE_KEYS.cart, cart);

                renderCart();

            }

            async function addToCart(product, quantity = 1, options = {}) {
                if (!product) { showNotice("Product not found."); return false; }
                const productId = Number(getProductId(product));
                const amount = Math.max(1, Math.floor(toNumber(quantity, 1)));
                if (!Number.isFinite(productId) || productId <= 0) {
                    showNotice("This product does not have a valid backend product ID."); return false;
                }
                try {
                    const customerId = await getBackendCustomerId();
                    if (options.buyNow) {
                        // Buy Now is a separate single-product checkout; do not mix it with saved cart items.
                        localStorage.setItem("orgo_buy_now_item", JSON.stringify({
                            id: String(productId), productId: String(productId), name: product.name || product.productName || "ORGO Product",
                            category: product.category || "Products", price: Number(product.price || 0),
                            image: safeImagePath(product.image || ""), unit: product.unit || "kg", quantity: amount, qty: amount
                        }));
                        window.location.href = "/html/checkout.html?mode=buy-now";
                        return true;
                    }
                    const saved = await backendRequest(`${ORGO_API_BASE}/api/cart`, {
                        method: "POST",
                        body: JSON.stringify({ customerId, product: { id: productId }, quantity: amount })
                    });
                    const savedItem = toCartDisplayItem(saved);
                    const existing = cart.find(item => String(item.id) === String(productId));
                    if (existing) Object.assign(existing, savedItem);
                    else cart.push(savedItem);
                    persistCart();
                    showNotice(product.name + " added to your cart.");
                    if (options.openCart) openCart();
                    return true;
                } catch (error) {
                    console.error("ORGO backend add-to-cart failed:", error);
                    showNotice(error.message || "Could not save this product to your account cart.");
                    return false;
                }
            }

            async function removeFromCart(id) {
                const item = cart.find(entry => String(entry.id) === String(id));
                if (!item) return;
                try {
                    if (item.backendCartId) await backendRequest(`${ORGO_API_BASE}/api/cart/${item.backendCartId}`, { method: "DELETE" });
                    cart = cart.filter(entry => String(entry.id) !== String(id));
                    persistCart();
                    showNotice("Product removed from cart.");
                } catch (error) { showNotice(error.message || "Could not remove product from your saved cart."); }
            }

            async function updateCartQuantity(id, quantity) {
                const item = cart.find(entry => String(entry.id) === String(id));
                if (!item) return;
                const newQuantity = Math.floor(toNumber(quantity, 1));
                if (newQuantity <= 0) { await removeFromCart(id); return; }
                try {
                    if (!item.backendCartId) throw new Error("This cart item is not linked to your saved account cart. Please add it again.");
                    const customerId = await getBackendCustomerId();
                    const saved = await backendRequest(`${ORGO_API_BASE}/api/cart/${item.backendCartId}`, {
                        method: "PUT",
                        body: JSON.stringify({ customerId, product: { id: Number(item.id) }, quantity: newQuantity })
                    });
                    item.quantity = Number(saved.quantity || newQuantity);
                    item.backendCartId = saved.id;
                    persistCart();
                } catch (error) {
                    showNotice(error.message || "Could not update cart quantity.");
                    await refreshCartFromBackend(false);
                }
            }

            function renderCart() {

                if (cartCount) {

                    cartCount.textContent = String(getCartQuantity());

                }

                if (totalPrice) {

                    totalPrice.textContent = money(getCartTotal());

                }

                if (!cartItems) return;

                cartItems.replaceChildren();

                if (cart.length === 0) {

                    cartItems.appendChild(

                        makeElement(

                            "li",

                            "list-group-item text-center py-4",

                            "Your cart is empty."

                        )

                    );

                    return;

                }

                cart.forEach(item => {

                    const row = makeElement(

                        "li",

                        "list-group-item d-flex align-items-center gap-3 flex-wrap"

                    );

                    const image = makeElement("img");

                    image.src = safeImagePath(item.image);

                    image.alt = item.name || "Product";

                    image.width = 55;

                    image.height = 55;

                    image.style.objectFit = "contain";

                    image.addEventListener("error", () => {

                        image.src = FALLBACK_IMAGE;

                    }, { once: true });

                    const details = makeElement("div", "flex-grow-1");

                    details.append(

                        makeElement("strong", "", item.name),

                        makeElement("div", "", money(item.price) + " each")

                    );

                    const controls = makeElement(

                        "div",

                        "d-flex align-items-center gap-2 flex-wrap"

                    );

                    const decrease = makeElement(

                        "button",

                        "btn btn-sm btn-outline-secondary",

                        "−"

                    );

                    decrease.type = "button";

                    decrease.setAttribute(

                        "aria-label",

                        "Decrease quantity of " + item.name

                    );

                    decrease.addEventListener("click", () => {

                        updateCartQuantity(

                            item.id,

                            toNumber(item.quantity) - 1

                        );

                    });

                    const quantity = makeElement(

                        "span",

                        "",

                        item.quantity

                    );

                    quantity.style.minWidth = "20px";

                    quantity.style.textAlign = "center";

                    const increase = makeElement(

                        "button",

                        "btn btn-sm btn-outline-secondary",

                        "+"

                    );

                    increase.type = "button";

                    increase.setAttribute(

                        "aria-label",

                        "Increase quantity of " + item.name

                    );

                    increase.addEventListener("click", () => {

                        updateCartQuantity(

                            item.id,

                            toNumber(item.quantity) + 1

                        );

                    });

                    const remove = makeElement(

                        "button",

                        "btn btn-sm btn-outline-danger",

                        "Remove"

                    );

                    remove.type = "button";

                    remove.addEventListener("click", async () => {
                        try {
                            wishlist = await window.OrgoWishlistBridge.remove(item);
                            persistWishlist(); renderWishlist();
                            showNotice("Product removed from wishlist.");
                        } catch (error) { showNotice(error.message || "Could not remove product from Wishlist."); }
                    });

                    controls.append(decrease, quantity, increase, remove);

                    row.append(image, details, controls);

                    cartItems.appendChild(row);

                });

            }

            function openCart() {

                if (!cartModal) {

                    showNotice("Cart dialog is not available.");

                    return;

                }

                renderCart();
                refreshCartFromBackend(false);

                cartModal.classList.add("show");

                cartModal.setAttribute("aria-hidden", "false");

                document.body.style.overflow = "hidden";

                if (closeCartButton) {

                    closeCartButton.focus();

                }

            }

            function closeCart() {

                if (!cartModal) return;

                cartModal.classList.remove("show");

                cartModal.classList.remove("active");

                cartModal.setAttribute("aria-hidden", "true");

                if (

                    !wishlistModal ||

                    !wishlistModal.classList.contains("show")

                ) {

                    document.body.style.overflow = "";

                }

            }

            if (cartButton) {

                cartButton.addEventListener("click", openCart);

            }

            if (closeCartButton) {

                closeCartButton.addEventListener("click", closeCart);

            }

            if (cartModal) {

                cartModal.addEventListener("click", event => {

                    if (event.target === cartModal) {

                        closeCart();

                    }

                });

            }

            /* =====================================================

               WISHLIST

               \\===================================================== */

            function isWishlisted(id) {

                return wishlist.some(

                    item => String(item.id) === String(id)

                );

            }

            function persistWishlist() {

                saveStorage(STORAGE_KEYS.wishlist, wishlist);

                renderWishlistCount();

                updateWishlistButtons();

            }

            function renderWishlistCount() {

                if (wishlistCount) {

                    wishlistCount.textContent = String(wishlist.length);

                }

            }

            async function toggleWishlist(product) {
                if (!product) return;
                try {
                    const wasSaved = isWishlisted(getProductId(product));
                    wishlist = await window.OrgoWishlistBridge.toggle({
                        id: getProductId(product), productId: getProductId(product),
                        name: product.name, productName: product.name,
                        price: toNumber(product.price), image: safeImagePath(product.image),
                        category: product.category, unit: product.unit
                    });
                    persistWishlist(); renderWishlist();
                    showNotice((product.name || "Product") + (wasSaved ? " removed from wishlist." : " saved to wishlist."));
                } catch (error) { showNotice(error.message || "Could not update Wishlist. Please log in as a customer."); }
            }

            function updateWishlistButtons() {

                // Home cards use .fruit-wishlist-button (not .wishlist-product-button).
                $$(".wishlist-product-button, .fruit-wishlist-button").forEach(button => {

                    const productId = button.dataset.productId || button.dataset.id || "";
                    const saved = isWishlisted(productId);
                    const icon = $("i", button);

                    button.setAttribute("aria-pressed", String(saved));
                    button.classList.toggle("active", saved);
                    button.classList.toggle("saved", saved);

                    if (icon) {
                        icon.classList.toggle("fa-solid", saved);
                        icon.classList.toggle("fa-regular", !saved);
                    } else {
                        button.textContent = saved ? "♥ Saved" : "♡ Wishlist";
                    }

                    button.setAttribute("aria-label", saved ? "Remove from wishlist" : "Add to wishlist");

                });

            }

            function ensureWishlistModal() {

                if (wishlistModal) return wishlistModal;

                wishlistModal = makeElement("div", "cart-modal");

                wishlistModal.id = "orgo-wishlist-modal";

                wishlistModal.setAttribute("aria-hidden", "true");

                const dialog = makeElement("div", "cart-dialog");

                dialog.setAttribute("role", "dialog");

                dialog.setAttribute("aria-modal", "true");

                dialog.setAttribute("aria-labelledby", "orgo-wishlist-title");

                const heading = makeElement("div", "cart-heading");

                const title = makeElement("h3", "", "♥ Your Wishlist");

                title.id = "orgo-wishlist-title";

                const close = makeElement("button", "", "×");

                close.type = "button";

                close.id = "orgo-wishlist-close";

                close.setAttribute("aria-label", "Close wishlist");

                close.addEventListener("click", closeWishlist);

                heading.append(title, close);

                const list = makeElement(

                    "ul",

                    "list-group list-group-flush"

                );

                list.id = "orgo-wishlist-items";

                list.style.overflowY = "auto";

                dialog.append(heading, list);

                wishlistModal.appendChild(dialog);

                document.body.appendChild(wishlistModal);

                wishlistModal.addEventListener("click", event => {

                    if (event.target === wishlistModal) {

                        closeWishlist();

                    }

                });

                return wishlistModal;

            }

            function renderWishlist() {

                const modal = ensureWishlistModal();

                const list = $("#orgo-wishlist-items", modal);

                if (!list) return;

                list.replaceChildren();

                if (wishlist.length === 0) {

                    list.appendChild(

                        makeElement(

                            "li",

                            "list-group-item text-center py-4",

                            "Your wishlist is empty."

                        )

                    );

                    return;

                }

                wishlist.forEach(item => {

                    const row = makeElement(

                        "li",

                        "list-group-item d-flex align-items-center gap-3 flex-wrap"

                    );

                    const image = makeElement("img");

                    image.src = safeImagePath(item.image);

                    image.alt = item.name || "Product";

                    image.width = 55;

                    image.height = 55;

                    image.style.objectFit = "contain";

                    image.addEventListener("error", () => {

                        image.src = FALLBACK_IMAGE;

                    }, { once: true });

                    const details = makeElement("div", "flex-grow-1");

                    details.append(

                        makeElement("strong", "", item.name),

                        makeElement("div", "", money(item.price))

                    );

                    const actions = makeElement(

                        "div",

                        "d-flex gap-2 flex-wrap"

                    );

                    const add = makeElement(

                        "button",

                        "btn btn-sm btn-success",

                        "Add to Cart"

                    );

                    add.type = "button";

                    add.addEventListener("click", () => {

                        const product = findProduct(item.id) || item;

                        addToCart(product);

                        closeWishlist();

                        openCart();

                    });

                    const remove = makeElement(

                        "button",

                        "btn btn-sm btn-outline-danger",

                        "Remove"

                    );

                    remove.type = "button";

                    remove.addEventListener("click", () => {

                        wishlist = wishlist.filter(

                            entry => String(entry.id) !== String(item.id)

                        );

                        persistWishlist();

                        renderWishlist();

                        showNotice("Product removed from wishlist.");

                    });

                    actions.append(add, remove);

                    row.append(image, details, actions);

                    list.appendChild(row);

                });

            }

            function openWishlist() {

                const modal = ensureWishlistModal();

                renderWishlist();

                modal.classList.add("show");

                modal.setAttribute("aria-hidden", "false");

                document.body.style.overflow = "hidden";

                const close = $("#orgo-wishlist-close", modal);

                if (close) {

                    close.focus();

                }

            }

            function closeWishlist() {

                if (!wishlistModal) return;

                wishlistModal.classList.remove("show");

                wishlistModal.classList.remove("active");

                wishlistModal.setAttribute("aria-hidden", "true");

                if (!cartModal || !cartModal.classList.contains("show")) {

                    document.body.style.overflow = "";

                }

            }

            if (wishlistButton) {

                wishlistButton.addEventListener("click", function (event) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    window.location.href = "/html/wishlist.html";
                }, true);

            }

            /* =====================================================

               PRODUCT CARD CREATION

               \\===================================================== */

            function getProductImageSource(product) {

           const candidates = [

               product?.imageUrl,

               product?.imageURL,

               product?.imagePath,

               product?.image,

               product?.photoUrl,

               product?.photo,

               product?.productImage,

               product?.image?.url,

               product?.image?.path,

               product?.image?.imageUrl,

               product?.image?.filePath

           ];

           for (const candidate of candidates) {

               if (typeof candidate === "string" && candidate.trim()) {

                   return safeImagePath(candidate);

               }

               if (candidate && typeof candidate === "object") {

                   const nested = candidate.url || candidate.path || candidate.imageUrl ||

                       candidate.imageURL || candidate.filePath || candidate.filename;

                   if (typeof nested === "string" && nested.trim()) {

                       return safeImagePath(nested);

                   }

               }

           }

           return FALLBACK_IMAGE;

       }

function createProductCard(product) {

                const card = makeElement("article", "product-card");

                card.dataset.productName = product.name || "";

                card.dataset.category = normalizeCategory(product.category);

                card.dataset.price = String(toNumber(product.price));

                card.dataset.organic = String(isOrganicValue(product.organic));

                card.dataset.rating = String(toNumber(product.rating));

                card.dataset.farmer = typeof product.farmer === "string" ? product.farmer : "";

                card.dataset.location = typeof product.location === "string" ? product.location : "";

                const imageWrapper = makeElement("div", "product-image-wrapper");

                const image = makeElement("img");

                image.src = getProductImageSource(product);

                image.alt = product.name || "Farm product";

                image.loading = "lazy";

                image.onerror = function () { this.onerror = null; this.src = FALLBACK_IMAGE; };

                imageWrapper.appendChild(image);

                const badge = makeElement("span", "product-badge",

                    isOrganicValue(product.organic) ? "Organic" : "Farm Fresh");

                imageWrapper.appendChild(badge);

                const wishlist = makeElement("button", "fruit-wishlist-button");

                wishlist.type = "button";

                wishlist.dataset.productId = getProductId(product);

                wishlist.setAttribute("aria-label", "Add " + (product.name || "product") + " to wishlist");

                wishlist.setAttribute("aria-pressed", "false");

                wishlist.appendChild(makeIcon("far fa-heart"));

                wishlist.addEventListener("click", () => toggleWishlist(product));

                imageWrapper.appendChild(wishlist);

                const content = makeElement("div", "product-card-content");

                content.appendChild(makeElement("span", "fruit-product-category", formatCategory(product.category).toUpperCase()));

                content.appendChild(makeElement("h3", "fruitsname", product.name || "Farm Product"));

                const ratingRow = makeElement("div", "fruit-rating");

                const rating = toNumber(product.rating);

                ratingRow.appendChild(makeElement("span", "rating-stars", rating > 0
                    ? "★".repeat(Math.max(0, Math.min(5, Math.round(rating)))) +
                      "☆".repeat(5 - Math.max(0, Math.min(5, Math.round(rating))))
                    : ""));

                ratingRow.appendChild(makeElement("span", "rating-value", rating > 0 ? rating.toFixed(1) : "No reviews yet"));

                content.appendChild(ratingRow);

                const farmerRow = makeElement("p", "fruit-farmer");

                farmerRow.appendChild(makeIcon("fas fa-map-marker-alt"));

                const farmerLabel = typeof product.farmer === "string"
                    ? product.farmer
                    : (product.farmer?.fullName || product.farmer?.name || "");

                const locationLabel = typeof product.location === "string"
                    ? product.location
                    : (product.location?.name || product.location?.address || "");

                farmerRow.appendChild(makeElement(
                    "span",
                    "fruit-farmer-name",
                    [farmerLabel, locationLabel].filter(Boolean).join(" · ") || "Participating Farmer"
                ));

                content.appendChild(farmerRow);

                const labels = makeElement("div", "fruit-product-labels");

                if (isOrganicValue(product.organic)) labels.appendChild(makeElement("span", "organic-label", "Organic"));

                content.appendChild(labels);

                const priceRow = makeElement("div", "fruit-price-row");

                priceRow.appendChild(makeElement("span", "current-price", money(product.price)));

                priceRow.appendChild(makeElement("span", "fruit-unit", "/ " + (product.unit || "kg")));

                const quantity = makeElement("div", "fruit-quantity-control");

                const minus = makeElement("button", "quantity-btn quantity-minus", "−");

                minus.type = "button";

                const input = makeElement("input", "fruit-quantity");

                input.type = "number"; input.min = "1"; input.max = "99"; input.value = "1";

                const plus = makeElement("button", "quantity-btn quantity-plus", "+");

                plus.type = "button";

                minus.addEventListener("click", () => input.value = String(Math.max(1, toNumber(input.value, 1) - 1)));

                plus.addEventListener("click", () => input.value = String(Math.min(99, toNumber(input.value, 1) + 1)));

                quantity.append(minus, input, plus);

                priceRow.appendChild(quantity);

                content.appendChild(priceRow);

                content.appendChild(makeElement(

                    "div",

                    "product-stock",

                    "Available Stock: " + toNumber(product.quantity, 0) + " " + (product.unit || "kg")

                ));

                const actions = makeElement("div", "fruit-product-actions");

                const buy = makeElement("button", "fruit-buy-now", "Buy Now");

                buy.type = "button";

                buy.addEventListener("click", () => { addToCart(product, toNumber(input.value, 1), { buyNow: true }); });

                const add = makeElement("button", "fruit-add-cart");

                add.type = "button";

                add.appendChild(makeIcon("fas fa-cart-plus"));

                add.appendChild(document.createTextNode(" Add to Cart"));

                add.addEventListener("click", () => addToCart(product, toNumber(input.value, 1)));

                actions.append(buy, add);

                content.appendChild(actions);

                const details = makeElement("a", "fruit-details-link", "View Product Details ");

                details.href = "/html/product.html?id=" + encodeURIComponent(getProductId(product));

                details.appendChild(makeIcon("fas fa-arrow-right"));

                content.appendChild(details);

                card.append(imageWrapper, content);

                return card;

            }

            /* =====================================================

               RENDER PRODUCTS

               \\===================================================== */

            function renderProducts() {

                if (!productList) {

                    console.warn(

                        "ORGO: #product-list was not found. Check index.html."

                    );

                    return;

                }

                productList.replaceChildren();

                if (products.length === 0) {

                    productList.appendChild(

                        makeElement(

                            "div",

                            "product-empty",

                            "No products are available right now."

                        )

                    );

                    updateProductFilters(0);

                    return;

                }

                products.forEach(product => {

                    productList.appendChild(createProductCard(product));

                });

                applyProductFilters();

                updateWishlistButtons();

            }

            /* =====================================================

               PRODUCT SEARCH AND FILTERS

               \\===================================================== */

            function applyProductFilters() {

                if (!productList) return;

                const search = normalizeText(productSearch?.value);

                const category = normalizeText(categoryFilter?.value);

                const farmer = normalizeText(farmerFilter?.value);

                const maxPrice = priceFilter?.value

                    ? toNumber(priceFilter.value, Infinity)

                    : Infinity;

                const organic = normalizeText(organicFilter?.value);

                const minRating = ratingFilter?.value

                    ? toNumber(ratingFilter.value, 0)

                    : 0;

                let visibleCount = 0;

                $$(".product-card", productList).forEach(card => {

                    const name = normalizeText(card.dataset.productName);

                    const cardCategory = normalizeCategory(card.dataset.category);

                    const cardFarmer = normalizeText(card.dataset.farmer);

                    const price = toNumber(card.dataset.price);

                    const isOrganic = card.dataset.organic === "true";

                    const rating = toNumber(card.dataset.rating);

                    const matchesSearch =

                        !search || name.includes(search);

                    const matchesCategory =

                        !category ||

                        category === "all" ||

                        cardCategory === category ||

                        (category === "organic" && isOrganic);

                    const matchesFarmer =

                        !farmer ||

                        farmer === "all" ||

                        cardFarmer.includes(farmer);

                    const matchesPrice = price <= maxPrice;

                    const matchesOrganic =

                        !organic ||

                        organic === "all" ||

                        (organic === "organic" && isOrganic) ||

                        (

                            (

                                organic === "non-organic" ||

                                organic === "nonorganic"

                            ) && !isOrganic

                        );

                    const matchesRating =

                        !minRating || rating >= minRating;

                    const visible =

                        matchesSearch &&

                        matchesCategory &&

                        matchesFarmer &&

                        matchesPrice &&

                        matchesOrganic &&

                        matchesRating;

                    card.hidden = !visible;

                    if (visible) {

                        visibleCount++;

                    }

                });

                const oldEmpty = $(".product-empty", productList);

                if (visibleCount === 0) {

                    if (!oldEmpty) {

                        productList.appendChild(

                            makeElement(

                                "div",

                                "product-empty",

                                "No products match your filters. Try changing your search."

                            )

                        );

                    }

                } else if (oldEmpty) {

                    oldEmpty.remove();

                }

                updateProductFilters(visibleCount);

            }

            function updateProductFilters(visibleCount) {

                if (!productStatus) return;

                const visible = visibleCount ??

                    $$(".product-card", productList || document)

                        .filter(card => !card.hidden).length;

                productStatus.textContent =

                    "Showing " + visible + " product" +

                    (visible === 1 ? "" : "s");

            }

            [

                productSearch,

                categoryFilter,

                farmerFilter,

                priceFilter,

                organicFilter,

                ratingFilter

            ].forEach(control => {

                if (!control) return;

                control.addEventListener("input", applyProductFilters);

                control.addEventListener("change", applyProductFilters);

            });

            /* =====================================================

               NAVBAR SEARCH

               \\===================================================== */

            function closeSearch() {

                // Navbar search no longer creates a floating/expanding input.

                if (searchContainer) {

                    searchContainer.replaceChildren();

                    searchContainer.hidden = true;

                }

            }

            function openSearch() {

                // Keep the navbar unchanged. Use the existing product-search field

                // so search never opens a white box beside or below the navbar.

                if (productSearch) {

                    productSearch.scrollIntoView({

                        behavior: "smooth",

                        block: "center"

                    });

                    window.setTimeout(() => {

                        productSearch.focus({ preventScroll: true });

                    }, 350);

                    return;

                }

                showNotice("Product search is available in the Products section.");

            }

            if (searchContainer) {

                searchContainer.replaceChildren();

                searchContainer.hidden = true;

            }

            if (searchToggle) {

                searchToggle.addEventListener("click", openSearch);

            }

            /* =====================================================

               HERO SLIDER

               The slide animation is handled by home.css.

               \\===================================================== */

            function initializeSlider() {

                const slides = $$(".slider-container .slide");

                if (slides.length === 0) {

                    console.info("ORGO: No hero slider images were found.");

                    return;

                }

                slides.forEach((slide, index) => {

                    slide.style.animationDelay = (index * 5) + "s";

                    slide.addEventListener("error", () => {

                        console.warn(

                            "ORGO: Slider image could not be loaded:",

                            slide.getAttribute("src")

                        );

                    }, { once: true });

                });

            }

            /* =====================================================

               FOOTER YEAR AND BACK TO TOP

               \\===================================================== */

            const year = $("#current-year");

            if (year) {

                year.textContent = String(new Date().getFullYear());

            }

            const backToTop = $("#back-to-top");

            if (backToTop) {

                backToTop.addEventListener("click", () => {

                    window.scrollTo({

                        top: 0,

                        behavior: "smooth"

                    });

                });

            }

            /* =====================================================

               OPTIONAL BACKEND PRODUCT INTEGRATION

               \\===================================================== */

            function getFirstValue(object, keys, fallback = undefined) {

                for (const key of keys) {

                    if (

                        object &&

                        object[key] !== undefined &&

                        object[key] !== null

                    ) {

                        return object[key];

                    }

                }

                return fallback;

            }

            function normalizeApiProduct(raw, index) {

                if (!raw || typeof raw !== "object") return null;

                const id = getFirstValue(
                    raw,
                    ["id", "productId", "product_id"],
                    "api-product-" + index
                );

                const name = getFirstValue(
                    raw,
                    ["name", "productName", "product_name", "title"],
                    ""
                );

                const rawPrice = getFirstValue(
                    raw,
                    ["price", "productPrice", "product_price", "sellingPrice"],
                    null
                );

                const image = getFirstValue(
                    raw,
                    ["imageUrl", "imageURL", "image", "imagePath", "productImage", "product_image"],
                    FALLBACK_IMAGE
                );

                const category = getFirstValue(
                    raw,
                    ["category", "productCategory", "categoryName"],
                    "agricultural"
                );

                // Backend product.farmer is often a Farmer object, not a name string.
                const farmerObject = raw.farmer && typeof raw.farmer === "object"
                    ? raw.farmer : {};
                const farmObject = raw.farm && typeof raw.farm === "object"
                    ? raw.farm : {};

                function readableValue(value, keys = []) {
                    if (typeof value === "string" || typeof value === "number") {
                        return String(value).trim();
                    }
                    if (!value || typeof value !== "object") return "";
                    for (const key of keys) {
                        const candidate = value[key];
                        if (typeof candidate === "string" || typeof candidate === "number") {
                            const text = String(candidate).trim();
                            if (text) return text;
                        }
                    }
                    return "";
                }

                const rawFarmerName = getFirstValue(
                    raw,
                    ["farmerName", "farmer_name", "sellerName", "seller_name"],
                    getFirstValue(
                        farmerObject,
                        ["fullName", "name", "farmerName", "sellerName", "username"],
                        getFirstValue(farmObject, ["farmerName", "ownerName", "fullName"], "")
                    )
                );

                const rawLocation = getFirstValue(
                    raw,
                    ["farmLocation", "farmerLocation", "locationName", "farm_location", "farmer_location"],
                    getFirstValue(
                        farmerObject,
                        ["location", "address", "village", "city", "district"],
                        getFirstValue(farmObject, ["location", "address", "village", "city"], "")
                    )
                );

                const farmerName = readableValue(rawFarmerName, [
                    "fullName", "name", "farmerName", "sellerName", "username"
                ]);
                const location = readableValue(rawLocation, [
                    "name", "location", "address", "village", "city", "district"
                ]);

                const ratingValue = getFirstValue(
                    raw,
                    ["averageRating", "rating", "productRating"],
                    null
                );

                const organicValue = getFirstValue(
                    raw,
                    ["organic", "isOrganic", "organicStatus"],
                    false
                );

                const stockValue = getFirstValue(
                    raw,
                    ["quantity", "stock", "quantityAvailable", "quantity_available", "availableQuantity"],
                    0
                );

                const unitValue = getFirstValue(
                    raw,
                    ["unit", "quantityUnit", "quantity_unit", "measurementUnit", "measurement_unit"],
                    "kg"
                );

                const numericPrice = toNumber(
                    String(rawPrice ?? "").replace(/[₹,\s]/g, ""),
                    NaN
                );

                if (!String(name).trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
                    return null;
                }

                const categoryText = readableValue(category, ["name", "categoryName", "title"])
                    || (typeof category === "string" ? category : "agricultural");
                const unitText = readableValue(unitValue) || "kg";
                const imageText = typeof image === "string" ? image : FALLBACK_IMAGE;

                return {
                    id: String(id),
                    name: String(name).trim(),
                    price: numericPrice,
                    quantity: Math.max(0, toNumber(stockValue, 0)),
                    unit: unitText,
                    image: safeImagePath(imageText),
                    category: normalizeCategory(categoryText),
                    farmer: [farmerName, location].filter(Boolean).join(" · ") || "Participating Farmer",
                    location: location,
                    organic: isOrganicValue(organicValue),
                    rating: ratingValue === null
                        ? 0
                        : Math.max(0, Math.min(5, toNumber(ratingValue)))
                };
            }

            /* =====================================================
               BACKEND PRODUCT RATINGS
               Reviews are loaded from the existing Review API. If a
               product API response does not contain averageRating, calculate
               its average from saved reviews instead of showing fake ratings.
               ===================================================== */

            async function loadProductRatings() {

                if (!Array.isArray(products) || products.length === 0) return;

                try {

                    const response = await fetch("/api/reviews", {
                        method: "GET",
                        headers: { Accept: "application/json" }
                    });

                    if (!response.ok) {
                        throw new Error("Reviews API returned HTTP " + response.status);
                    }

                    const reviews = await response.json();
                    if (!Array.isArray(reviews)) {
                        throw new Error("Unexpected reviews API response format.");
                    }

                    const totals = new Map();

                    reviews.forEach(review => {
                        const productId = review?.product?.id ?? review?.productId ?? review?.product_id;
                        const rating = Number(review?.rating ?? review?.stars);
                        if (productId === null || productId === undefined || !Number.isFinite(rating) || rating < 1 || rating > 5) {
                            return;
                        }
                        const key = String(productId);
                        const current = totals.get(key) || { total: 0, count: 0 };
                        current.total += rating;
                        current.count += 1;
                        totals.set(key, current);
                    });

                    let changed = false;
                    products = products.map(product => {
                        const summary = totals.get(String(product.id));
                        if (!summary) {
                            // Preserve a real average already supplied by /api/products.
                            return product;
                        }
                        changed = true;
                        return { ...product, rating: summary.total / summary.count };
                    });

                    if (changed) {
                        renderProducts();
                    }

                } catch (error) {
                    // Ratings are an optional enhancement; product browsing must keep working.
                    console.info("ORGO: Product ratings could not be refreshed from reviews.", error.message);
                }
            }

            async function loadApiProducts() {

                if (!productList) return;

                try {

                    const response = await fetch("/api/products", {

                        method: "GET",

                        headers: {

                            Accept: "application/json"

                        }

                    });

                    if (!response.ok) {

                        throw new Error(

                            "Products API returned HTTP " + response.status

                        );

                    }

                    const payload = await response.json();

                    const data = Array.isArray(payload)

                        ? payload

                        : (

                            Array.isArray(payload.content)

                                ? payload.content

                                : (

                                    Array.isArray(payload.products)

                                        ? payload.products

                                        : (

                                            Array.isArray(payload.data)

                                                ? payload.data

                                                : null

                                        )

                                )

                        );

                    if (!data) {

                        throw new Error(

                            "Unexpected product API response format."

                        );

                    }

                    const normalized = data

                        .map((item, index) => normalizeApiProduct(item, index))

                        .filter(Boolean);

                    if (normalized.length === 0) {

                        if (apiNote) {

                            apiNote.textContent =

                                "Showing featured products. No valid live products were returned.";

                        }

                        return;

                    }

                    products = normalized;

                    renderProducts();
                    // Refresh average ratings from persisted backend reviews.
                    loadProductRatings();
                    // Keep the mini-cart aligned with the signed-in customer's database cart.
                    refreshCartFromBackend(false);

                    if (apiNote) {

                        apiNote.textContent =

                            "Products are loaded from the ORGO backend.";

                    }

                } catch (error) {

                    console.info(

                        "ORGO: Using featured products because the API could not be loaded.",

                        error

                    );

                    if (apiNote) {

                        apiNote.textContent =

                            "Showing featured products. Live product data is currently unavailable.";

                    }

                }

            }

            /* =====================================================

               KEYBOARD SUPPORT

               \\===================================================== */

            document.addEventListener("keydown", event => {

                if (event.key === "Escape") {

                    closeCart();

                    closeWishlist();

                    closeSearch();

                }

            });

            /* =====================================================

               INITIALIZE PAGE

               \\===================================================== */

            initializeSlider();

            // Render featured products immediately.

            // Live API products replace them only when valid data arrives.

            renderProducts();

            renderCart();

            renderWishlistCount();
            updateWishlistButtons();
            window.OrgoWishlistBridge.load().then(items => {
                wishlist = items; persistWishlist(); renderWishlist();
            }).catch(error => console.warn("ORGO Wishlist was not loaded from backend:", error.message));
            // Load backend products without blocking initial rendering.

            loadApiProducts();

            console.info("ORGO homepage JavaScript initialized.");

}
