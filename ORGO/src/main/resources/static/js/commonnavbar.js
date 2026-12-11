/* =========================================================

   ORGO COMMON NAVBAR PROFILE

   Gender-based avatar + consistent name/avatar alignment

   \\========================================================= */

(() => {

    "use strict";

    let currentUserSnapshot = null;
    let currentUserLoaded = false;
    let currentUserRequest = null;

    const MALE_AVATAR = "/Images/profile1.png";

    const FEMALE_AVATAR = "/Images/profile2.png";

    const DEFAULT_AVATAR = "/Images/profile1.png";

    /*

     * Profile buttons may be outside the <nav> element

     * on some pages. Therefore, do not restrict selectors

     * to "nav".

     */

    const PROFILE_SELECTORS = [

        "#orgo-profile-toggle",

        "#profileDropdown",

        "#profileDropdownButton",

        "#myOrdersProfileDropdown",

        ".orgo-profile-toggle",

        ".orgo-profile-button",

        ".orgo-profile-trigger",

        ".nav-profile-btn",

        ".profile-toggle",

        ".profile-action",

        ".my-orders-profile-trigger",

        ".guide-profile-toggle"

    ];

    function getButtons() {

        return Array.from(

            document.querySelectorAll(PROFILE_SELECTORS.join(", "))

        );

    }

    /* ---------------------------------------------

       GET DISPLAY NAME

       \--------------------------------------------- */

    function displayName(user) {

        const raw = user && (

            user.fullName ||

            user.name ||

            user.displayName ||

            user.username ||

            user.email

        );

        if (typeof raw !== "string" || !raw.trim()) {

            return "Profile";

        }

        let name = raw.trim();

        if (name.includes("@")) {

            name = name.split("@")[0];

        }

        return name

            .replace(/[._]+/g, " ")

            .replace(/\b\w/g, character => character.toUpperCase());

    }

    /* ---------------------------------------------

       SELECT AVATAR ACCORDING TO GENDER

       \--------------------------------------------- */

    function avatarForGender(gender) {

        const value = String(gender || "")

            .trim()

            .toUpperCase();

        if (value === "MALE" || value === "M") {

            return MALE_AVATAR;

        }

        if (value === "FEMALE" || value === "F") {

            return FEMALE_AVATAR;

        }

        return DEFAULT_AVATAR;

    }

    /* ---------------------------------------------

       RENDER PROFILE

       \--------------------------------------------- */

    function renderProfile(user) {

        const authenticated = Boolean(

            user &&

            user.authenticated === true &&

            user.id &&

            user.role

        );

        const buttons = getButtons();

        console.log("ORGO profile buttons found:", buttons.length);

        buttons.forEach(button => {

            let label = button.querySelector(

                "#orgo-profile-label, .profile-label, .profile-name, " +

                ".nav-profile-name, .orgo-profile-label"

            );

            if (!label) {

                label = button.querySelector("span");

            }

            let image = button.querySelector(

                "#orgo-profile-avatar, img.orgo-profile-avatar, " +

                "img[data-orgo-avatar='true'], img.profile-avatar, " +

                "img.profile-image, img.nav-profile-avatar, img.user-avatar"

            );

            const oldIcons = button.querySelectorAll(

                "i.fa-user, i.fa-solid.fa-user, i.fas.fa-user, " +

                "i[class*='fa-user'], #orgo-profile-fallback"

            );

            /* -------------------------------------

               GUEST / LOGGED-OUT STATE

               \\------------------------------------- */

            if (!authenticated) {

                if (label) {

                    label.textContent = "Profile";

                }

                if (image) {

                    image.classList.add("d-none");

                    image.style.setProperty(

                        "display",

                        "none",

                        "important"

                    );

                }

                oldIcons.forEach(oldIcon => {

                    oldIcon.style.removeProperty("display");

                });

                button.style.removeProperty("flex-direction");

                button.setAttribute("aria-label", "Profile");

                button.removeAttribute("title");

                return;

            }

            /* -------------------------------------

               LOGGED-IN STATE

               \\------------------------------------- */

            const name = displayName(user);

            /* Create name element if missing */

            if (!label) {

                label = document.createElement("span");

                label.className = "orgo-profile-label";

            }

            label.textContent = name;

            /* Create avatar if missing */

            if (!image) {

                image = document.createElement("img");

                image.id = "orgo-profile-avatar";

                image.className = "orgo-profile-avatar";

                image.dataset.orgoAvatar = "true";

            }

            /* Set gender-based avatar */

            image.src = avatarForGender(user.gender);

            image.alt = name + " profile avatar";

            image.style.cssText = `

                width: 28px;

                height: 28px;

                min-width: 28px;

                object-fit: cover;

                border-radius: 50%;

                display: inline-block;

                vertical-align: middle;

                flex: 0 0 28px;

                margin-left: 8px;

                order: 2 !important;

            `;

            image.onerror = () => {

                image.onerror = null;

                image.src = DEFAULT_AVATAR;

            };

            image.classList.remove("d-none");

            /* -------------------------------------

               NAME FIRST, AVATAR SECOND

               \\------------------------------------- */

            if (label.parentNode !== button) {

                button.insertBefore(label, button.firstChild);

            }

            if (

                image.parentNode !== button ||

                label.nextElementSibling !== image

            ) {

                label.insertAdjacentElement("afterend", image);

            }

            /* Hide old user icons */

            oldIcons.forEach(oldIcon => {

                oldIcon.style.setProperty(

                    "display",

                    "none",

                    "important"

                );

            });

            /* Force consistent alignment */

            button.style.setProperty(

                "display",

                "inline-flex",

                "important"

            );

            button.style.setProperty(

                "flex-direction",

                "row",

                "important"

            );

            button.style.setProperty(

                "align-items",

                "center",

                "important"

            );

            button.style.setProperty(

                "justify-content",

                "center",

                "important"

            );

            button.style.setProperty(

                "white-space",

                "nowrap",

                "important"

            );

            label.style.setProperty(

                "order",

                "1",

                "important"

            );

            label.style.setProperty(

                "direction",

                "ltr",

                "important"

            );

            image.style.setProperty(

                "order",

                "2",

                "important"

            );

            button.setAttribute("aria-label", name);

            button.setAttribute("title", name);

        });

    }

    /* ---------------------------------------------

       ROLE-AWARE NAVIGATION

       Use /api/users/me as the source of truth; do not trust browser storage.

       \--------------------------------------------- */

    function normalizeRole(user) {

        let role = user && (user.role || user.userRole || (Array.isArray(user.roles) ? user.roles[0] : ""));

        role = String(role || "").replace(/^ROLE_/, "").trim().toUpperCase();

        if (role === "USER") role = "CUSTOMER";

        return role;

    }

    function setRoleElementVisible(element, visible) {

        if (!element) return;

        element.classList.toggle("d-none", !visible);

        if (visible) element.style.removeProperty("display");

        else element.style.setProperty("display", "none", "important");

        element.setAttribute("aria-hidden", visible ? "false" : "true");

    }

    function roleActionWrapper(anchor) {

        // IMPORTANT: a customer-only link inside the profile dropdown must never
        // hide its outer .nav-actions > div, because that outer div is the whole
        // profile dropdown itself. Hide only the individual menu row instead.
        const profileMenu = anchor.closest(".dropdown-menu, .profile, .orgo-profile-menu");
        if (profileMenu) {
            return anchor.closest("li") || anchor;
        }

        return anchor.closest(".nav-action-btn, .nav-action, .header-pill, .nav-actions > a, .orgo-nav-actions > a, .nav-right > a, .nav-actions > div") || anchor;

    }

    function isCustomerOnlyHref(href) {

        return /(?:shoppingcart|shopingcard|wishlist|checkout|my-orders|myorders|customer-profile|order-success)\.html(?:$|[?#])/i.test(String(href || ""));

    }

    function isProfileMenuLink(anchor) {

        return Boolean(anchor.closest(".dropdown-menu, .profile, .orgo-profile-menu"));

    }

    function applyRoleNavigation(user) {

        const authenticated = Boolean(user && user.authenticated === true && user.id && normalizeRole(user));

        const role = authenticated ? normalizeRole(user) : "GUEST";

        const customer = role === "CUSTOMER";

        const farmer = role === "FARMER";

        const admin = role === "ADMIN";

        const staff = farmer || admin;

        // Customer-only pages must not remain open for Farmer/Admin sessions.

        // This is a UI safeguard; backend authorization is still required.

        const currentPath = window.location.pathname.toLowerCase();

        const customerOnlyPage = /\/(?:my-orders|myorders|shoppingcart|shopingcard|checkout|order-success|wishlist|customer-profile)\.html$/.test(currentPath);

        if (authenticated && staff && customerOnlyPage) {

            const destination = farmer

                ? "/html/farmer-dashboard.html#overview"

                : "/html/admin.html";

            window.location.replace(destination);

            return;

        }

        // Customer shopping actions: hide the navbar action wrappers, not product cards.

        document.querySelectorAll("a[href], button[data-customer-only='true'], [data-customer-only='true']").forEach(element => {

            const href = element.getAttribute("href") || "";

            const customerOnly = element.hasAttribute("data-customer-only") || isCustomerOnlyHref(href);

            if (!customerOnly) return;

            // Do not hide a page's breadcrumb/back links based on URL alone; only hide

            // customer-action controls or links inside navigation/profile areas.

            const inNavigation = Boolean(element.closest("nav, .navbar, .nav-actions, .orgo-nav-actions, .nav-right, .dropdown-menu, .profile, .orgo-profile-menu, header"));

            const actionLink = /(?:shoppingcart|shopingcard|wishlist|checkout|my-orders|myorders|customer-profile|order-success)\.html/i.test(href) &&

                (inNavigation || element.hasAttribute("data-customer-only"));

            if (staff && (element.hasAttribute("data-customer-only") || actionLink)) {

                setRoleElementVisible(element.hasAttribute("data-customer-only") ? element : roleActionWrapper(element), false);

            } else if (customer || role === "GUEST") {

                if (element.hasAttribute("data-customer-only")) setRoleElementVisible(element, true);

                if (actionLink) setRoleElementVisible(roleActionWrapper(element), true);

            }

        });

        // Legacy navbar markup on Contact Us and Farming Guide pages uses buttons

        // and class-based links instead of customer-only data attributes.

        const customerActionSelectors = [

            "#cart-button",

            "#open-wishlist",

            ".guide-cart",

            ".guide-wishlist",

            ".wishlist-nav-button",

            ".cart-nav-button",

            "[data-customer-action='cart']",

            "[data-customer-action='wishlist']"

        ].join(", ");

        document.querySelectorAll(customerActionSelectors).forEach(element => {

            if (staff) {

                setRoleElementVisible(roleActionWrapper(element), false);

            } else if (customer || role === "GUEST") {

                setRoleElementVisible(roleActionWrapper(element), true);

            }

        });

        // Product purchase buttons are customer actions; keep the product cards visible.

        if (staff && !/^\/html\/(?:farmer|admin)-/i.test(window.location.pathname)) {

            document.querySelectorAll("button, a").forEach(element => {

                const label = (element.innerText || element.getAttribute("aria-label") || "").trim();

                if (/^add\s+to\s+cart$/i.test(label) || /^buy\s+now$/i.test(label) || /^add\s+to\s+wishlist$/i.test(label)) {

                    if (!element.closest(".dropdown-menu, .profile, .orgo-profile-menu")) {

                        setRoleElementVisible(element, false);

                    }

                }

            });

        }

        // Profile dropdowns from older pages use different markup; normalize their

        // existing links without replacing the page's design or menu structure.

        document.querySelectorAll(".dropdown-menu a[href], .profile a[href], .orgo-profile-menu a[href], .guide-profile-dropdown a[href]").forEach(anchor => {

            const href = anchor.getAttribute("href") || "";

            const text = (anchor.innerText || "").trim().toLowerCase();

            let visible = true;

            if (authenticated) {

                if (/customer-login|farmer-login|admin-login|loginpage|registration|customer-registration|farmer-registration/.test(href.toLowerCase()) || /^(login|register|customer sign up|farmer sign up|sign up)$/.test(text)) {

                    visible = false;

                }

                if (/my-orders|myorders|customer-profile|wishlist|shopingcard|checkout/.test(href.toLowerCase()) || /^(my orders|my account|cart|wishlist|checkout)$/.test(text)) {

                    visible = customer;

                }

                // A generic "My Profile" label normally belongs to customers,

                // except when its href explicitly targets the farmer profile page.

                if (/customer-profile\.html/i.test(href.toLowerCase()) ||

                    (/^my profile$/.test(text) && !/farmer-profile\.html/i.test(href.toLowerCase()))) {

                    visible = customer;

                }

                if (/farmer-profile\.html/i.test(href.toLowerCase())) {

                    visible = farmer;

                }

                if (/farmer-dashboard/.test(href.toLowerCase()) || /farmer dashboard|farmer panel/.test(text)) {

                    visible = farmer;

                }

                if (/admin-dashboard/.test(href.toLowerCase()) || /admin dashboard|admin panel/.test(text)) {

                    visible = admin;

                }

            }

            // Correct two legacy links that do not match the current filenames.

            if (/myorders\.html/i.test(href)) anchor.setAttribute("href", "/html/my-orders.html");

            if (/\/html\/loginpage\.html/i.test(href)) anchor.setAttribute("href", "/html/customer-login.html");

            if (/\/html\/registration\.html/i.test(href)) anchor.setAttribute("href", "/html/customer-registration.html");

            if (!visible) setRoleElementVisible(anchor.closest("li") || anchor, false);

            else if (authenticated) setRoleElementVisible(anchor.closest("li") || anchor, true);

        });

        // A dashboard shortcut already present in the current shared profile menu

        // must point to the authenticated user's own dashboard.

        document.querySelectorAll("#orgo-dashboard-anchor, a[href*='farmer-dashboard.html'], a[href*='admin-dashboard.html']").forEach(anchor => {

            if (anchor.id === "orgo-dashboard-anchor") {

                if (admin) anchor.setAttribute("href", "/html/admin-dashboard.html");

                else if (farmer) anchor.setAttribute("href", "/html/farmer-dashboard.html");

                setRoleElementVisible(anchor.closest("li") || anchor, farmer || admin);

            } else if (isProfileMenuLink(anchor)) {

                const href = anchor.getAttribute("href") || "";

                const allowed = href.includes("admin-dashboard.html") ? admin : farmer;

                setRoleElementVisible(anchor.closest("li") || anchor, allowed || role === "GUEST");

            }

        });

        // Keep a role marker available to page scripts for consistent UX.

        document.documentElement.dataset.orgoRole = role;

        document.dispatchEvent(new CustomEvent("orgo:role-ready", { detail: { role, user: authenticated ? user : null } }));

    }

    /* ---------------------------------------------
       CUSTOMER SHOPPING ACCESS + NAVBAR COUNTS
       The backend session is the only source of login state.
       --------------------------------------------- */

    function isAuthenticatedCustomer(user) {
        return Boolean(user && user.authenticated === true && user.id
            && normalizeRole(user) === "CUSTOMER");
    }

    function syncShoppingBadges(user) {
        const showCounts = isAuthenticatedCustomer(user);
        const selectors = [
            "#cart-count", "#cartCount", "#cartBadge", "#headerCartCount",
            "#wishlist-count", "#wishlistCount", "#wishlistBadge", "#headerWishlistCount",
            "#guide-cart-count", "#guide-wishlist-count", "[data-cart-count]",
            "[data-wishlist-count]"
        ];
        document.querySelectorAll(selectors.join(",")).forEach(element => {
            if (showCounts) {
                element.style.removeProperty("display");
                element.classList.remove("d-none");
                element.setAttribute("aria-hidden", "false");
            } else {
                element.style.setProperty("display", "none", "important");
                element.setAttribute("aria-hidden", "true");
            }
        });
    }

    async function refreshCustomerShoppingCounts(user) {
        if (!isAuthenticatedCustomer(user)) return;

        try {
            let customerId = Number(user.customerId);
            if (!Number.isSafeInteger(customerId) || customerId <= 0) {
                const profileResponse = await fetch(`/api/customers/user/${encodeURIComponent(user.id)}`, {
                    credentials: "same-origin", headers: { "Accept": "application/json" }, cache: "no-store"
                });
                if (!profileResponse.ok) throw new Error("Customer profile could not be loaded.");
                const profile = await profileResponse.json();
                customerId = Number(profile && profile.id);
            }
            if (!Number.isSafeInteger(customerId) || customerId <= 0) {
                throw new Error("Customer profile ID is unavailable.");
            }

            const [cartResponse, wishlistResponse] = await Promise.all([
                fetch(`/api/cart/customer/${customerId}`, {
                    credentials: "same-origin", headers: { "Accept": "application/json" }, cache: "no-store"
                }),
                fetch(`/api/wishlist/customer/${customerId}`, {
                    credentials: "same-origin", headers: { "Accept": "application/json" }, cache: "no-store"
                })
            ]);

            if (!cartResponse.ok || !wishlistResponse.ok) {
                throw new Error("Shopping counts could not be refreshed from the server.");
            }

            const [cartItems, wishlistItems] = await Promise.all([
                cartResponse.json(), wishlistResponse.json()
            ]);
            const cartCount = Array.isArray(cartItems)
                ? cartItems.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0)
                : 0;
            const wishlistCount = Array.isArray(wishlistItems) ? wishlistItems.length : 0;

            const update = (selector, value) => {
                document.querySelectorAll(selector).forEach(element => {
                    element.textContent = String(value);
                    element.style.removeProperty("display");
                    element.classList.remove("d-none");
                    element.setAttribute("aria-hidden", "false");
                });
            };
            update("#cart-count, #cartCount, #cartBadge, #headerCartCount, #guide-cart-count, [data-cart-count]", cartCount);
            update("#wishlist-count, #wishlistCount, #wishlistBadge, #headerWishlistCount, #guide-wishlist-count, [data-wishlist-count]", wishlistCount);
        } catch (error) {
            console.warn("ORGO navbar counts were not refreshed:", error.message);
        }
    }

    function getCurrentUserFromBackend(forceRefresh) {
        if (currentUserLoaded && !forceRefresh) return Promise.resolve(currentUserSnapshot);
        if (currentUserRequest && !forceRefresh) return currentUserRequest;

        currentUserRequest = fetch("/api/users/me", {
            method: "GET", credentials: "same-origin",
            headers: { "Accept": "application/json" }, cache: "no-store"
        }).then(async response => {
            if (!response.ok) return null;
            const user = await response.json();
            return user && user.authenticated === true ? user : null;
        }).catch(() => null).then(user => {
            currentUserSnapshot = user;
            currentUserLoaded = true;
            currentUserRequest = null;
            syncShoppingBadges(user);
            return user;
        });
        return currentUserRequest;
    }

    function showLoginRequiredPopup(message) {
        let overlay = document.getElementById("orgo-login-required-overlay");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.id = "orgo-login-required-overlay";
            overlay.innerHTML = `
                <div class="orgo-login-required-dialog" role="dialog" aria-modal="true" aria-labelledby="orgo-login-required-title">
                    <button type="button" class="orgo-login-required-close" aria-label="Close">&times;</button>
                    <div class="orgo-login-required-icon"><i class="fa-solid fa-lock"></i></div>
                    <h3 id="orgo-login-required-title">Login Required</h3>
                    <p class="orgo-login-required-message">Please login to your ORGO customer account to continue.</p>
                    <div class="orgo-login-required-actions">
                        <button type="button" class="orgo-login-required-login">Login</button>
                        <button type="button" class="orgo-login-required-signup">Sign Up</button>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            const close = () => overlay.classList.remove("is-visible");
            overlay.querySelector(".orgo-login-required-close").addEventListener("click", close);
            overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
            const returnUrl = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
            overlay.querySelector(".orgo-login-required-login").addEventListener("click", () => {
                window.location.href = `/html/customer-login.html?returnUrl=${returnUrl}`;
            });
            overlay.querySelector(".orgo-login-required-signup").addEventListener("click", () => {
                window.location.href = `/html/customer-registration.html?returnUrl=${returnUrl}`;
            });
        }
        const paragraph = overlay.querySelector(".orgo-login-required-message");
        if (paragraph && message) paragraph.textContent = message;
        overlay.classList.add("is-visible");
    }

    function installLoginRequiredStyles() {
        if (document.getElementById("orgo-login-required-styles")) return;
        const style = document.createElement("style");
        style.id = "orgo-login-required-styles";
        style.textContent = `
            #orgo-login-required-overlay { position:fixed; inset:0; z-index:20000; display:none; align-items:center; justify-content:center; padding:20px; background:rgba(15,20,16,.62); backdrop-filter:blur(3px); }
            #orgo-login-required-overlay.is-visible { display:flex; }
            .orgo-login-required-dialog { position:relative; width:min(420px,100%); padding:30px 26px 26px; border-radius:16px; background:#fff; color:#26342b; text-align:center; box-shadow:0 20px 60px rgba(0,0,0,.28); font-family:inherit; }
            .orgo-login-required-close { position:absolute; top:8px; right:13px; border:0; background:transparent; color:#6b7280; font-size:27px; line-height:1; cursor:pointer; }
            .orgo-login-required-icon { width:54px; height:54px; margin:0 auto 14px; border-radius:50%; display:grid; place-items:center; background:#eef6df; color:#287344; font-size:22px; }
            .orgo-login-required-dialog h3 { margin:0 0 8px; font-size:22px; font-weight:700; }
            .orgo-login-required-message { margin:0 0 22px; color:#68736b; font-size:14px; }
            .orgo-login-required-actions { display:flex; justify-content:center; gap:10px; }
            .orgo-login-required-actions button { min-width:112px; padding:10px 18px; border:1px solid #287344; border-radius:7px; background:#287344; color:#fff; font-weight:600; cursor:pointer; }
            .orgo-login-required-actions .orgo-login-required-signup { background:#fff; color:#287344; }
        `;
        document.head.appendChild(style);
    }

    function findCustomerAction(target) {
        if (!target || !target.closest) return null;
        const control = target.closest("a, button, [role='button']");
        if (!control || control.closest("#orgo-login-required-overlay")) return null;
        if (control.dataset.orgoAuthBypass === "true") {
            delete control.dataset.orgoAuthBypass;
            return null;
        }
        const href = control.getAttribute("href") || "";
        const label = [
            control.innerText || "", control.getAttribute("aria-label") || "",
            control.getAttribute("title") || "", control.dataset.action || ""
        ].join(" ").trim().toLowerCase();
        const protectedHref = /\/(?:shopingcard|shoppingcart|wishlist|checkout|my-orders|myorders|order-success|customer-profile)\.html(?:$|[?#])/i.test(href);
        const shoppingAction = /\b(add\s*to\s*cart|buy\s*now|add\s*to\s*wishlist|remove\s*from\s*wishlist)\b/i.test(label)
            || control.matches("#cart-button, #open-wishlist, .guide-cart, .guide-wishlist, .wishlist-nav-button, .cart-nav-button, .fruit-wishlist-button, .detail-wishlist-button, .wishlist-product-button, .seed-wishlist-button, .vegetable-wishlist-button, .agri-wishlist-button, [data-orgo-customer-action='cart'], [data-orgo-customer-action='wishlist'], [data-orgo-customer-action]");
        return protectedHref || shoppingAction ? control : null;
    }

    function installCustomerActionGuard() {
        installLoginRequiredStyles();
        // Hide cached badges immediately; reveal them only after the backend confirms a customer session.
        syncShoppingBadges(null);
        document.addEventListener("click", async event => {
            const control = findCustomerAction(event.target);
            if (!control) return;
            event.preventDefault();
            event.stopPropagation();
            if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();

            const user = await getCurrentUserFromBackend(false);
            if (isAuthenticatedCustomer(user)) {
                control.dataset.orgoAuthBypass = "true";
                control.click();
                return;
            }
            const message = user && user.authenticated === true
                ? "Cart, Wishlist and checkout are available only to customer accounts. Please login with a customer account."
                : "Please login to your ORGO customer account to add products to Cart or Wishlist.";
            showLoginRequiredPopup(message);
        }, true);

        const path = window.location.pathname.toLowerCase();
        if (/\/(?:shopingcard|shoppingcart|wishlist|checkout|my-orders|myorders|order-success|customer-profile)\.html$/.test(path)) {
            getCurrentUserFromBackend(false).then(user => {
                if (!isAuthenticatedCustomer(user)) {
                    showLoginRequiredPopup("Please login with your ORGO customer account to access this page.");
                }
            });
        }
    }

    /* ---------------------------------------------

       LOAD AUTHENTICATED USER FROM BACKEND

       \--------------------------------------------- */


    /* Keep the Home page profile menu specific to the signed-in role. */
    function updateHomeProfileMenu(user) {
        const role = normalizeRole(user);
        const authenticated = Boolean(
            user && user.authenticated === true && user.id && role
        );
        const farmer = authenticated && role === "FARMER";
        const customer = authenticated && role === "CUSTOMER";
        const admin = authenticated && role === "ADMIN";

        const setVisible = (id, visible) => {
            const element = document.getElementById(id);
            if (!element) return;
            element.classList.toggle("d-none", !visible);
            element.style.removeProperty("display");
            element.setAttribute("aria-hidden", visible ? "false" : "true");
        };

        setVisible("orgo-guest-login", !authenticated);
        setVisible("orgo-guest-customer-signup", !authenticated);
        setVisible("orgo-guest-farmer-signup", !authenticated);
        setVisible("orgo-profile-divider", authenticated);
        setVisible("orgo-account-link", customer);
        setVisible("orgo-farmer-profile-link", farmer);
        setVisible("orgo-orders-link", customer);
        setVisible("orgo-dashboard-link", farmer || admin);
        setVisible("orgo-logout-row", authenticated);

        const dashboard = document.getElementById("orgo-dashboard-anchor");
        const dashboardLabel = document.getElementById("orgo-dashboard-label");
        if (dashboard) {
            if (farmer) dashboard.href = "/html/farmer-dashboard.html";
            else if (admin) dashboard.href = "/html/admin-dashboard.html";
        }
        if (dashboardLabel) {
            dashboardLabel.textContent = farmer
                ? "Farmer Dashboard"
                : "Admin Dashboard";
        }

        const profileButton = document.getElementById("orgo-profile-toggle");
        if (profileButton) {
            profileButton.style.setProperty("display", "inline-flex", "important");
            profileButton.style.setProperty("align-items", "center", "important");
            profileButton.style.setProperty("flex-direction", "row", "important");
            profileButton.style.setProperty("gap", "8px", "important");
        }
    }

    async function loadCurrentUser() {
        const user = await getCurrentUserFromBackend(true);

        if (!user) {
            renderProfile(null);
            applyRoleNavigation(null);
            updateHomeProfileMenu(null);
            syncShoppingBadges(null);
            return;
        }

        renderProfile(user);
        applyRoleNavigation(user);
        updateHomeProfileMenu(user);
        syncShoppingBadges(user);
        refreshCustomerShoppingCounts(user);
    }


    /* ---------------------------------------------
       SHARED LOGOUT HANDLER
       Keep logout in the common navbar so Home and About
       use exactly one handler.
       --------------------------------------------- */

    document.addEventListener("click", async function (event) {
        const target = event.target;
        const logoutButton = target && target.closest
            ? target.closest("#orgo-logout-button")
            : null;
        if (!logoutButton) return;

        event.preventDefault();

        if (logoutButton.dataset.orgoLogoutRunning === "true") return;

        if (!window.confirm("Are you sure you want to logout?")) return;

        logoutButton.dataset.orgoLogoutRunning = "true";
        logoutButton.disabled = true;

        try {
            const response = await fetch("/api/users/logout", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Accept": "application/json" }
            });

            if (!response.ok) {
                console.warn("ORGO logout endpoint returned", response.status);
            }
        } catch (error) {
            console.warn("ORGO server logout request failed:", error);
        } finally {
            const authKeys = [
                "token", "jwtToken", "authToken", "accessToken", "refreshToken",
                "orgo_token", "orgoToken", "orgo_user", "orgo_customer", "orgo_user_id",
                "orgo_user_role", "orgo_farmer_id", "orgo_farmer_status", "orgo_username",
                "currentUser", "user", "loggedInUser", "userInfo", "role", "userRole",
                "auth", "isLoggedIn"
            ];

            authKeys.forEach(key => {
                localStorage.removeItem(key);
                sessionStorage.removeItem(key);
            });

            // Keep the existing cart and wishlist data.
            window.location.replace("/html/index.html");
        }
    });

    installCustomerActionGuard();

    /* ---------------------------------------------

       REFRESH AFTER LOGIN OR PROFILE UPDATE

       \--------------------------------------------- */

    window.addEventListener("orgo:user-updated", loadCurrentUser);

    window.addEventListener("pageshow", loadCurrentUser);

    /* ---------------------------------------------

       INITIALIZE WHEN DOM IS READY

       \--------------------------------------------- */

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            loadCurrentUser,

            { once: true }

        );

    } else {

        loadCurrentUser();

    }

})();
