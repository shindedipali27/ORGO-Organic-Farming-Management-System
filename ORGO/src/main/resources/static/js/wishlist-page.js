(() => {
    "use strict";

    const API = window.location.origin;

    const CART_KEYS = [
        "orgoCart",
        "orgo_cart",
        "cart",
        "shoppingCart",
        "shopping_cart",
        "orgo_cart_items",
        "cartItems",
        "cart_items",
        "orgo-cart"
    ];

    let wishlistItems = [];
    let isLoading = false;

    // ==========================================
    // TOAST MESSAGE
    // ==========================================
    function toast(message) {
        if (typeof window.showToast === "function") {
            window.showToast(message);
            return;
        }

        let element = document.getElementById("orgoWishlistToast");

        if (!element) {
            element = document.createElement("div");
            element.id = "orgoWishlistToast";

            Object.assign(element.style, {
                position: "fixed",
                bottom: "25px",
                right: "25px",
                zIndex: "99999",
                padding: "13px 20px",
                borderRadius: "8px",
                background: "#198754",
                color: "#fff",
                fontSize: "14px",
                fontWeight: "600",
                boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
                display: "none",
                maxWidth: "350px"
            });

            document.body.appendChild(element);
        }

        element.textContent = message;
        element.style.display = "block";

        clearTimeout(element._timer);

        element._timer = setTimeout(() => {
            element.style.display = "none";
        }, 3000);
    }

    // ==========================================
    // API REQUEST
    // ==========================================
    async function apiRequest(url, options = {}) {
        const token =
            localStorage.getItem("token") ||
            localStorage.getItem("jwtToken") ||
            localStorage.getItem("jwt");

        const headers = {
            Accept: "application/json",
            ...(options.headers || {})
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(url, {
            ...options,
            headers,
            credentials: "same-origin"
        });

        const responseText = await response.text();

        let data = null;

        try {
            data = responseText
                ? JSON.parse(responseText)
                : null;
        } catch (_) {
            data = responseText;
        }

        if (!response.ok) {
            let message = "";

            if (data && typeof data === "object") {
                message =
                    data.message ||
                    data.error ||
                    data.detail ||
                    data.title ||
                    "";
            } else if (typeof data === "string") {
                message = data;
            }

            throw new Error(
                message || `Request failed (HTTP ${response.status}).`
            );
        }

        return data;
    }

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================
    async function getCustomerDetails() {
        const me = await apiRequest(`${API}/api/users/me`, {
            method: "GET"
        });

        if (
            !me ||
            me.authenticated !== true ||
            String(me.role || "").toUpperCase() !== "CUSTOMER"
        ) {
            throw new Error(
                "Please login with your customer account."
            );
        }

        let customerId = Number(me.customerId);

        if (
            !Number.isSafeInteger(customerId) ||
            customerId <= 0
        ) {
            const userId = Number(me.id);

            if (
                !Number.isSafeInteger(userId) ||
                userId <= 0
            ) {
                throw new Error(
                    "Customer ID could not be identified."
                );
            }

            const customer = await apiRequest(
                `${API}/api/customers/user/${encodeURIComponent(userId)}`,
                { method: "GET" }
            );

            customerId = Number(customer && customer.id);
        }

        if (
            !Number.isSafeInteger(customerId) ||
            customerId <= 0
        ) {
            throw new Error(
                "Invalid customer profile. Please login again."
            );
        }

        localStorage.setItem(
            "orgo_customer_id",
            String(customerId)
        );

        return {
            customerId,
            me
        };
    }

    // ==========================================
    // NORMALIZE WISHLIST PRODUCT
    // ==========================================
    function normalize(item) {
        if (!item) return null;

        const product = item.product || item;

        const id = Number(
            product.id ??
            product.productId ??
            item.productId
        );

        if (!Number.isSafeInteger(id) || id <= 0) {
            return null;
        }

        let image =
            product.image ||
            product.imageUrl ||
            product.productImage ||
            "";

        if (
            image &&
            !/^https?:\/\//i.test(image) &&
            !image.startsWith("/") &&
            !image.startsWith("data:")
        ) {
            image = `/uploads/${image}`;
        }

        return {
            id,
            productId: id,

            wishlistId:
                item.wishlistId ??
                item.id ??
                null,

            name:
                product.productName ||
                product.name ||
                "ORGO Product",

            productName:
                product.productName ||
                product.name ||
                "ORGO Product",

            price: Number(product.price) || 0,

            image: image || "../Images/logo.png",

            category: product.category || "Products",

            description: product.description || "",

            unit: product.unit || "",

            organicStatus: product.organicStatus || "",

            quantity: Number(product.quantity) || 0,

            farmer: product.farmer || null
        };
    }

    // ==========================================
    // FIND WISHLIST CONTAINER
    // ==========================================
    function getWishlistGrid() {
        return (
            document.getElementById("wishlistGrid") ||
            document.getElementById("wishlistContainer") ||
            document.getElementById("wishlistProducts") ||
            document.querySelector(".wishlist-grid") ||
            document.querySelector(".wishlist-container")
        );
    }

    // ==========================================
    // ESCAPE HTML
    // ==========================================
    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => {
            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return replacements[char];
        });
    }

    // ==========================================
    // LOAD WISHLIST
    // ==========================================
    async function loadWishlist(force = true) {
        if (isLoading) return;

        isLoading = true;

        try {
            const bridge = window.OrgoWishlistBridge;

            if (!bridge || typeof bridge.load !== "function") {
                throw new Error(
                    "Wishlist service is unavailable. Check orgo-wishlist-bridge.js."
                );
            }

            const result = await bridge.load(force);

            const rows = Array.isArray(result)
                ? result
                : Array.isArray(result?.items)
                    ? result.items
                    : [];

            wishlistItems = rows
                .map(normalize)
                .filter(Boolean);

            renderWishlist();

        } catch (error) {
            console.error("Wishlist loading error:", error);

            const grid = getWishlistGrid();

            if (grid) {
                grid.innerHTML = `
                    <div class="col-12">
                        <div class="alert alert-danger">
                            Could not load wishlist.
                            ${escapeHtml(error.message || "")}
                        </div>
                    </div>
                `;
            }

        } finally {
            isLoading = false;
        }
    }

    // ==========================================
    // WISHLIST STYLES
    // ==========================================
    function addWishlistStyles() {
        if (document.getElementById("orgoWishlistLayoutStyles")) {
            return;
        }

        const style = document.createElement("style");

        style.id = "orgoWishlistLayoutStyles";

        style.textContent = `
            /* MAIN WISHLIST GRID */

            .orgo-wishlist-grid {
                display: grid !important;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 24px;
                width: 100%;
                max-width: 1320px;
                margin: 0 auto;
                padding: 24px;
                align-items: stretch;
                box-sizing: border-box;
            }

            /* EACH PRODUCT COLUMN */

            .orgo-wishlist-grid > .orgo-wishlist-column {
                display: block;
                width: 100% !important;
                max-width: none !important;
                min-width: 0;
                padding: 0 !important;
                margin: 0 !important;
                box-sizing: border-box;
            }

            /* PRODUCT CARD */

            .orgo-wishlist-card {
                display: flex;
                flex-direction: column;
                width: 100% !important;
                min-width: 0;
                height: 100%;
                overflow: hidden;
                border: 1px solid #e2e8e3;
                border-radius: 12px;
                background: #ffffff;
                box-shadow: 0 3px 12px rgba(0, 0, 0, 0.07);
                box-sizing: border-box;
                transition:
                    transform 0.2s ease,
                    box-shadow 0.2s ease;
            }

            .orgo-wishlist-card:hover {
                transform: translateY(-4px);
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12);
            }

            /*
             * SAME IMAGE CONTAINER FOR ALL PRODUCTS.
             * Contain keeps the complete image visible.
             * The background is identical for all cards.
             */

            .orgo-wishlist-image {
                display: block;
                width: 100% !important;
                height: 190px !important;
                min-height: 190px;
                max-height: 190px;
                object-fit: contain !important;
                object-position: center center;
                background: #f5f7f3 !important;
                padding: 8px;
                border: none;
                box-sizing: border-box;
                flex-shrink: 0;
            }

            /* PRODUCT INFORMATION */

            .orgo-wishlist-body {
                display: flex;
                flex: 1;
                flex-direction: column;
                align-items: stretch;
                min-width: 0;
                padding: 16px !important;
                box-sizing: border-box;
                background: #ffffff;
            }

            .orgo-wishlist-title {
                display: block;
                width: 100%;
                margin: 0 0 7px;
                color: #202820;
                font-size: 18px;
                line-height: 1.4;
                font-weight: 600;
                overflow-wrap: anywhere;
                word-break: normal;
            }

            .orgo-wishlist-category {
                margin: 0 0 10px;
                color: #6c757d;
                font-size: 13px;
                overflow-wrap: anywhere;
            }

            .orgo-wishlist-price {
                margin: 0 0 8px;
                color: #198754;
                font-size: 21px;
                line-height: 1.35;
                font-weight: 700;
                overflow-wrap: anywhere;
            }

            .orgo-wishlist-unit {
                min-height: 20px;
                margin: 0 0 14px;
                color: #6c757d;
                font-size: 13px;
            }

            /* ACTION BUTTONS */

            .orgo-wishlist-actions {
                display: flex;
                align-items: stretch;
                gap: 8px;
                width: 100%;
                margin-top: auto;
            }

            .orgo-wishlist-actions .orgo-add-cart {
                flex: 1 1 auto;
                min-width: 0;
                white-space: nowrap;
            }

            .orgo-wishlist-actions .orgo-remove {
                flex: 0 0 42px;
                width: 42px;
                min-width: 42px;
            }

            /* EMPTY WISHLIST */

            .orgo-wishlist-empty {
                grid-column: 1 / -1;
                padding: 55px 20px;
                text-align: center;
            }

            /* TABLET */

            @media (max-width: 991px) {
                .orgo-wishlist-grid {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 20px;
                    padding: 20px;
                }
            }

            /* MOBILE */

            @media (max-width: 767px) {
                .orgo-wishlist-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                    padding: 16px;
                }

                .orgo-wishlist-image {
                    height: 165px !important;
                    min-height: 165px;
                    max-height: 165px;
                }

                .orgo-wishlist-body {
                    padding: 12px !important;
                }

                .orgo-wishlist-title {
                    font-size: 16px;
                }

                .orgo-wishlist-price {
                    font-size: 19px;
                }
            }

            @media (max-width: 420px) {
                .orgo-wishlist-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 10px;
                    padding: 10px;
                }

                .orgo-wishlist-image {
                    height: 135px !important;
                    min-height: 135px;
                    max-height: 135px;
                }

                .orgo-wishlist-body {
                    padding: 10px !important;
                }

                .orgo-wishlist-title {
                    font-size: 15px;
                }

                .orgo-wishlist-price {
                    font-size: 17px;
                }

                .orgo-wishlist-actions {
                    gap: 5px;
                }

                .orgo-wishlist-actions .orgo-add-cart {
                    padding: 7px 5px;
                    font-size: 12px;
                }

                .orgo-wishlist-actions .orgo-remove {
                    flex-basis: 36px;
                    width: 36px;
                    min-width: 36px;
                    padding: 6px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // ==========================================
    // RENDER WISHLIST
    // ==========================================
    function renderWishlist() {
        const grid = getWishlistGrid();

        if (!grid) {
            console.error(
                "Wishlist grid not found. Check wishlist.html container."
            );
            return;
        }

        addWishlistStyles();

        grid.classList.add("orgo-wishlist-grid");

        grid.innerHTML = "";

        const countElement =
            document.getElementById("wishlistCount") ||
            document.getElementById("wishlist-count");

        if (countElement) {
            countElement.textContent = String(wishlistItems.length);
        }

        if (wishlistItems.length === 0) {
            const empty = document.createElement("div");

            empty.className = "orgo-wishlist-empty";

            empty.innerHTML = `
                <i class="fa-regular fa-heart"
                   style="font-size:50px;color:#198754;"></i>

                <h4 class="mt-3">Your Wishlist is Empty</h4>

                <p class="text-muted">
                    Add your favourite organic products to your wishlist.
                </p>

                <a href="fruits.html" class="btn btn-success mt-2">
                    Explore Products
                </a>
            `;

            grid.appendChild(empty);

            return;
        }

        wishlistItems.forEach(item => {
            grid.appendChild(createProductCard(item));
        });
    }

    // ==========================================
    // CREATE PRODUCT CARD
    // ==========================================
    function createProductCard(item) {
        const column = document.createElement("div");

        column.className = "orgo-wishlist-column";

        const card = document.createElement("div");

        card.className = "orgo-wishlist-card";

        const image = document.createElement("img");

        image.className = "orgo-wishlist-image";
        image.src = item.image;
        image.alt = item.name;
        image.loading = "lazy";

        image.onerror = () => {
            image.onerror = null;
            image.src = "../Images/logo.png";
        };

        const body = document.createElement("div");

        body.className = "orgo-wishlist-body";

        const title = document.createElement("h5");

        title.className = "orgo-wishlist-title";
        title.textContent = item.name;

        const category = document.createElement("p");

        category.className = "orgo-wishlist-category";
        category.textContent = item.category;

        const price = document.createElement("h5");

        price.className = "orgo-wishlist-price";
        price.textContent = `₹${item.price.toFixed(2)}`;

        const unit = document.createElement("p");

        unit.className = "orgo-wishlist-unit";

        unit.textContent = item.unit
            ? `Unit: ${item.unit}`
            : "";

        const actions = document.createElement("div");

        actions.className = "orgo-wishlist-actions";

        // ADD TO CART BUTTON

        const addButton = document.createElement("button");

        addButton.type = "button";

        addButton.className =
            "btn btn-success btn-sm orgo-add-cart";

        addButton.innerHTML =
            '<i class="fa-solid fa-cart-plus"></i> Add to Cart';

        addButton.addEventListener("click", async () => {
            await addToCart(item, addButton);
        });

        // REMOVE FROM WISHLIST BUTTON

        const removeButton = document.createElement("button");

        removeButton.type = "button";

        removeButton.className =
            "btn btn-outline-danger btn-sm orgo-remove";

        removeButton.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        removeButton.title = "Remove from Wishlist";

        removeButton.setAttribute(
            "aria-label",
            `Remove ${item.name} from wishlist`
        );

        removeButton.addEventListener("click", async () => {
            await removeFromWishlist(item, removeButton);
        });

        actions.appendChild(addButton);
        actions.appendChild(removeButton);

        body.appendChild(title);
        body.appendChild(category);
        body.appendChild(price);
        body.appendChild(unit);
        body.appendChild(actions);

        card.appendChild(image);
        card.appendChild(body);

        column.appendChild(card);

        return column;
    }

    // ==========================================
    // ADD TO CART - BACKEND
    // ==========================================
    async function addToCart(item, button) {
        if (!item || !item.id) {
            toast("Invalid product. Please refresh the wishlist.");
            return;
        }

        if (button.disabled) return;

        const originalHTML = button.innerHTML;

        button.disabled = true;

        button.innerHTML =
            '<span class="spinner-border spinner-border-sm"></span> Adding...';

        try {
            // Get logged-in customer.
            const { customerId } = await getCustomerDetails();

            // Save product to backend cart.
            const savedCart = await apiRequest(`${API}/api/cart`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    customerId: customerId,
                    product: {
                        id: Number(item.id)
                    },
                    quantity: 1
                })
            });

            console.log("Cart save response:", savedCart);

            // Refresh cart from backend.
            const backendRows = await apiRequest(
                `${API}/api/cart/customer/${customerId}`,
                { method: "GET" }
            );

            if (!Array.isArray(backendRows)) {
                throw new Error(
                    "Cart response is invalid. Please verify your cart."
                );
            }

            // Convert backend response into cart-page format.
            const cartItems = backendRows.map(row => {
                const product = row.product || {};

                let image =
                    product.image ||
                    product.imageUrl ||
                    product.productImage ||
                    "";

                if (
                    image &&
                    !/^https?:\/\//i.test(image) &&
                    !image.startsWith("/") &&
                    !image.startsWith("data:")
                ) {
                    image = `/uploads/${image}`;
                }

                const quantity = Number(row.quantity) || 1;

                return {
                    id: product.id,
                    productId: product.id,
                    backendCartId: row.id,

                    name:
                        product.productName ||
                        product.name ||
                        "ORGO Product",

                    productName:
                        product.productName ||
                        product.name ||
                        "ORGO Product",

                    price: Number(product.price) || 0,

                    image: image || "../Images/logo.png",

                    category: product.category || "Products",

                    unit: product.unit || "",

                    quantity: quantity,
                    qty: quantity,

                    farmer:
                        product.farmer?.name ||
                        product.farmer?.farmName ||
                        "ORGO Marketplace",

                    organicStatus: product.organicStatus || "",

                    backend: true
                };
            });

            // Update existing local cart caches.
            const serialized = JSON.stringify(cartItems);

            CART_KEYS.forEach(key => {
                try {
                    localStorage.setItem(key, serialized);
                } catch (error) {
                    console.warn(
                        "Could not update cart cache:",
                        key,
                        error
                    );
                }
            });

            // Confirm the selected product exists in the server cart.
            const productExists = backendRows.some(row => {
                const product = row.product || {};

                return Number(
                    product.id ?? product.productId
                ) === Number(item.id);
            });

            if (!productExists) {
                throw new Error(
                    "Product was not found in the refreshed cart. Please verify the backend."
                );
            }

            toast(`${item.name} added to cart successfully!`);

            button.innerHTML =
                '<i class="fa-solid fa-check"></i> Added';

            setTimeout(() => {
                if (button.isConnected) {
                    button.innerHTML = originalHTML;
                }
            }, 1800);

        } catch (error) {
            console.error("Wishlist Add to Cart error:", error);

            toast(
                error.message ||
                "Could not add product to cart. Please try again."
            );

            button.innerHTML = originalHTML;

        } finally {
            button.disabled = false;
        }
    }

    // ==========================================
    // REMOVE FROM WISHLIST - BACKEND
    // ==========================================
    async function removeFromWishlist(item, button) {
        if (!item || button.disabled) return;

        button.disabled = true;

        try {
            const bridge = window.OrgoWishlistBridge;

            if (!bridge || typeof bridge.remove !== "function") {
                throw new Error(
                    "Wishlist remove service is unavailable."
                );
            }

            await bridge.remove(item);

            toast(`${item.name} removed from wishlist.`);

            await loadWishlist(true);

        } catch (error) {
            console.error(
                "Remove wishlist product error:",
                error
            );

            toast(
                error.message ||
                "Could not remove product from wishlist."
            );

        } finally {
            button.disabled = false;
        }
    }

    // ==========================================
    // INITIALIZE
    // ==========================================
    function initializeWishlist() {
        addWishlistStyles();
        loadWishlist(true);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeWishlist
        );
    } else {
        initializeWishlist();
    }

    // Allow other scripts to refresh the wishlist.
    window.refreshOrgoWishlist = () => loadWishlist(true);

})();