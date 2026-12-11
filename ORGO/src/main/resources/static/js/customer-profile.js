"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const PROFILE_URL = "/api/users/me";

    const LOGOUT_URL = "/api/users/logout";

    const $ = id => document.getElementById(id);

    const message = $("profileMessage");

    function showMessage(text) {

        if (!message) return;

        message.textContent = text;

        message.hidden = false;

    }

    function authHeaders() {

        const headers = { Accept: "application/json" };

        for (const key of ["token", "authToken", "jwtToken", "accessToken"]) {

            const value = localStorage.getItem(key);

            if (value && value.trim()) {

                headers.Authorization = value.startsWith("Bearer ") ? value : `Bearer ${value}`;

                break;

            }

        }

        return headers;

    }

    async function responseData(response) {

        const type = response.headers.get("content-type") || "";

        if (type.includes("application/json")) return response.json();

        const raw = await response.text();

        try { return JSON.parse(raw); } catch { return { message: raw }; }

    }

    function findUser(payload) {

        if (!payload || typeof payload !== "object" || payload.authenticated === false) return null;

        const candidates = [payload.user, payload.data?.user, payload.data, payload.customer, payload.profile, payload];

        return candidates.find(item => item && typeof item === "object" &&

            (item.email || item.emailAddress || item.fullName || item.name || item.firstName || item.username)) || null;

    }

    function firstValue(user, keys) {

        for (const key of keys) {

            const value = user?.[key];

            if (value !== undefined && value !== null && String(value).trim()) return String(value).trim();

        }

        return "";

    }

    function friendlyName(user, email) {

        let name = firstValue(user, ["fullName", "name", "customerName", "displayName"]);

        if (name) return name;

        const first = firstValue(user, ["firstName", "firstname", "first_name"]);

        const last = firstValue(user, ["lastName", "lastname", "last_name"]);

        name = `${first} ${last}`.trim();

        if (name) return name;

        const username = firstValue(user, ["username"]);

        if (username && !username.includes("@")) return username;

        const prefix = (email || username).split("@")[0] || "";

        const words = prefix.replace(/[.\\_-]+/g, " ").replace(/\d+/g, " ").trim();

        return words ? words.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : "Customer";

    }

    function setText(id, value, fallback = "Not provided") {

        const node = $(id);

        if (node) node.textContent = value || fallback;

    }

    function getInitials(name) {

        return String(name || "Customer").trim().split(/\s+/).filter(Boolean).slice(0, 2)

            .map(part => part.charAt(0).toUpperCase()).join("") || "C";

    }

    function renderUser(user) {

        const email = firstValue(user, ["email", "emailAddress", "username"]);

        const name = friendlyName(user, email);

        const phone = firstValue(user, ["mobileNumber", "mobile", "phoneNumber", "phone", "contactNumber"]);

        const role = (firstValue(user, ["role", "userRole", "accountRole"]) || "CUSTOMER").replace(/^ROLE\\_/i, "").toUpperCase();

        const mark = getInitials(name);

        const photo = firstValue(user, ["profileImageUrl", "profileImage", "profilePictureUrl", "profilePicture", "avatarUrl", "imageUrl", "photoUrl"]);

        ["sidebarAvatar", "welcomeAvatar", "headerInitial"].forEach(id => {

            const node = $(id);

            if (!node) return;

            node.replaceChildren();

            if (photo || id === "headerInitial") {

                const image = document.createElement("img");

                image.src = photo || "/Images/profile1.png";

                image.alt = id === "headerInitial" ? `${name} profile photo` : `${name} profile photo`;

                image.loading = "lazy";

                image.onerror = () => {
                    if (id === "headerInitial") {
                        node.replaceChildren(document.createTextNode(mark));
                    } else {
                        node.replaceChildren(document.createTextNode(mark));
                    }
                };

                node.appendChild(image);

            } else {

                node.textContent = mark;

            }

        });

        setText("headerName", name.split(/\s+/)[0], "Customer");

        setText("sidebarName", name, "Customer");

        setText("sidebarEmail", email, "Email not provided");

        setText("sidebarRole", role, "CUSTOMER");

        setText("welcomeName", name.split(/\s+/)[0], "Customer");

        setText("accountTypeStat", role.charAt(0) + role.slice(1).toLowerCase(), "Customer");

        ["overviewName", "personalName"].forEach(id => setText(id, name));

        ["overviewEmail", "personalEmail"].forEach(id => setText(id, email));

        ["overviewMobile", "personalMobile"].forEach(id => setText(id, phone));

        ["overviewRole", "personalRole"].forEach(id => setText(id, role, "CUSTOMER"));

        setText("settingsEmail", email, "Email not provided");

    }

    async function loadProfile() {

        try {

            const response = await fetch(PROFILE_URL, { method: "GET", headers: authHeaders(), credentials: "include", cache: "no-store" });

            const data = await responseData(response);

            if (response.status === 401 || response.status === 403 || data?.authenticated === false) {

                setText("sidebarName", "Guest");

                setText("sidebarEmail", "Not signed in");

                setText("welcomeName", "Guest");

                showMessage("Your session is not signed in. Please log in to view your account details.");

                return;

            }

            if (!response.ok) throw new Error(data?.message || `Profile request failed (${response.status}).`);

            const user = findUser(data);

            if (!user) throw new Error("The /api/users/me response did not contain a user object.");

            renderUser(user);

        } catch (error) {

            console.error("ORGO customer profile:", error);

            showMessage("Could not load your profile from the server. Check the backend and /api/users/me response.");

        }

    }

    function openView(name) {

        const target = $( `view-${name}` );

        if (!target) return;

        document.querySelectorAll(".account-view").forEach(view => view.classList.toggle("active", view === target));

        document.querySelectorAll(".menu-item[data-view]").forEach(button => {

            const active = button.dataset.view === name;

            button.classList.toggle("active", active);

            if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");

        });

        if (message) message.hidden = true;

        if (window.innerWidth <= 760) target.scrollIntoView({ behavior: "smooth", block: "start" });

    }

    document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => openView(button.dataset.view)));

    document.querySelectorAll("[data-open-view]").forEach(button => button.addEventListener("click", () => openView(button.dataset.openView)));

    const searchWrap = $("profileSearchForm"), searchForm = $("profileSearchField"), searchInput = $("profileSearchInput"), clearSearch = $("clearProfileSearch");
    const searchToggle = $("profileSearchToggle");
    if (searchToggle && searchForm && searchInput) {
        searchToggle.addEventListener("click", () => {
            const isOpen = searchWrap.classList.toggle("search-open");
            searchToggle.setAttribute("aria-expanded", String(isOpen));
            if (isOpen) searchInput.focus();
        });
    }
    if (searchInput && clearSearch) {
        searchInput.addEventListener("input", () => { clearSearch.hidden = !searchInput.value; });
        clearSearch.addEventListener("click", () => { searchInput.value = ""; clearSearch.hidden = true; searchInput.focus(); });
    }
    if (searchForm) searchForm.addEventListener("submit", event => {
        event.preventDefault();
        const query = searchInput?.value.trim();
        if (!query) { searchInput?.focus(); return; }
        try { sessionStorage.setItem("orgoProductSearch", query); } catch (_) { /* Search still works without session storage. */ }
        window.location.href = `/html/Products.html?search=${encodeURIComponent(query)}`;
    });

    function wireDropdown(toggleId, menuId) {
        const toggle = $(toggleId), menu = $(menuId);
        if (!toggle || !menu) return;
        toggle.addEventListener("click", event => {
            event.stopPropagation();
            const opening = !menu.classList.contains("open");
            document.querySelectorAll(".nav-dropdown-menu.open").forEach(openMenu => openMenu.classList.remove("open"));
            document.querySelectorAll(".nav-dropdown-toggle[aria-expanded='true']").forEach(openToggle => openToggle.setAttribute("aria-expanded", "false"));
            menu.classList.toggle("open", opening);
            toggle.setAttribute("aria-expanded", String(opening));
        });
        menu.addEventListener("click", event => event.stopPropagation());
    }
    wireDropdown("shopDropdownToggle", "shopDropdownMenu");
    document.addEventListener("click", () => {
        document.querySelectorAll(".nav-dropdown-menu.open").forEach(menu => menu.classList.remove("open"));
        document.querySelectorAll(".nav-dropdown-toggle[aria-expanded='true']").forEach(toggle => toggle.setAttribute("aria-expanded", "false"));
    });

    const mobileToggle = $("mobileMenuToggle"), mobileNav = $("mobileNav"), mobileShopToggle = $("mobileShopToggle"), mobileShopMenu = $("mobileShopMenu");
    if (mobileToggle && mobileNav) mobileToggle.addEventListener("click", () => {
        const opened = mobileNav.classList.toggle("open");
        mobileToggle.setAttribute("aria-expanded", String(opened));
        mobileToggle.innerHTML = opened ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
    if (mobileShopToggle && mobileShopMenu) mobileShopToggle.addEventListener("click", () => {
        const opened = mobileShopMenu.classList.toggle("open");
        mobileShopToggle.setAttribute("aria-expanded", String(opened));
    });

    function clearAuthStorage() {

        ["token", "authToken", "jwtToken", "accessToken", "user", "currentUser", "loggedInUser", "userInfo", "userRole", "role"].forEach(key => {

            localStorage.removeItem(key); sessionStorage.removeItem(key);

        });

    }

    let loggingOut = false;

    async function logout() {

        if (loggingOut) return;

        loggingOut = true;

        const buttons = [$("logoutSidebar"), $("logoutSettings")].filter(Boolean);

        buttons.forEach(button => { button.disabled = true; button.textContent = "Logging out..."; });

        try {

            const response = await fetch(LOGOUT_URL, { method: "POST", headers: authHeaders(), credentials: "include" });

            if (!response.ok && response.status !== 401) {

                const data = await responseData(response);

                throw new Error(data?.message || `Logout failed (${response.status}).`);

            }

            clearAuthStorage();

            window.location.replace("index.html");

        } catch (error) {

            console.error("ORGO logout:", error);

            showMessage("Logout could not be confirmed by the server. Please try again.");

            loggingOut = false;

            buttons.forEach(button => { button.disabled = false; button.textContent = "Logout"; });

        }

    }

    ["logoutSidebar", "logoutSettings"].forEach(id => { const button = $(id); if (button) button.addEventListener("click", logout); });

    function updateShopBadges() {
       try {
           const cart = JSON.parse(localStorage.getItem("orgo_cart") || "[]");
           const wishlist = JSON.parse(localStorage.getItem("orgo_wishlist") || "[]");
           const cartCount = $("cartCount");
           const wishlistCount = $("wishlistCount");
           if (cartCount) cartCount.textContent = String(Array.isArray(cart) ? cart.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0) : 0);
           if (wishlistCount) wishlistCount.textContent = String(Array.isArray(wishlist) ? wishlist.length : 0);
       } catch (error) {
           console.warn("ORGO: Could not read cart/wishlist counts.", error);
       }
   }
   updateShopBadges();
   window.addEventListener("storage", updateShopBadges);
   loadProfile();

});