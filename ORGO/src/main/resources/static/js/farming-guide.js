
document.addEventListener("DOMContentLoaded", function () {
    // Mobile navbar toggle
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", function () {
            const isOpen = navLinks.classList.toggle("open");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
            const icon = menuToggle.querySelector("i");
            if (icon) {
                icon.classList.toggle("fa-bars", !isOpen);
                icon.classList.toggle("fa-xmark", isOpen);
            }
        });
        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                // Allow the Shop menu to remain open when its toggle is clicked.
                if (link.id === "guideShopToggle") return;
                navLinks.classList.remove("open");
                menuToggle.setAttribute("aria-expanded", "false");
                const icon = menuToggle.querySelector("i");
                if (icon) {
                    icon.classList.remove("fa-xmark");
                    icon.classList.add("fa-bars");
                }
            });
        });
    }

    // Shop dropdown: click-only on desktop and mobile, like the Home navbar.
    const shopDropdown = document.getElementById("guideShopDropdown");
    const shopToggle = document.getElementById("guideShopToggle");
    if (shopDropdown && shopToggle) {
        shopToggle.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            const isOpen = shopDropdown.classList.toggle("open");
            shopToggle.setAttribute("aria-expanded", String(isOpen));
        });

        shopDropdown.querySelectorAll(".guide-dropdown-menu a").forEach(function (item) {
            item.addEventListener("click", function () {
                shopDropdown.classList.remove("open");
                shopToggle.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", function (event) {
            if (!shopDropdown.contains(event.target)) {
                shopDropdown.classList.remove("open");
                shopToggle.setAttribute("aria-expanded", "false");
            }
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                shopDropdown.classList.remove("open");
                shopToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    // Profile menu
    const profileDropdown = document.getElementById("guideProfileDropdown");
    const profileToggle = document.getElementById("orgo-profile-toggle");
    if (profileDropdown && profileToggle) {
        profileToggle.addEventListener("click", function (event) {
            event.stopPropagation();
            const isOpen = profileDropdown.classList.toggle("open");
            profileToggle.setAttribute("aria-expanded", String(isOpen));
        });
        document.addEventListener("click", function (event) {
            if (!profileDropdown.contains(event.target)) {
                profileDropdown.classList.remove("open");
                profileToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    // Match the counts shown by the Home navbar using the same localStorage keys.
    function updateNavCounts() {
        try {
            const cart = JSON.parse(localStorage.getItem("orgo_cart") || "[]");
            const wishlist = JSON.parse(localStorage.getItem("orgo_wishlist") || "[]");
            const cartCount = document.getElementById("guide-cart-count");
            const wishlistCount = document.getElementById("guide-wishlist-count");
            if (cartCount) cartCount.textContent = Array.isArray(cart) ? cart.reduce(function (sum, item) { return sum + Math.max(1, Number(item.quantity) || 1); }, 0) : 0;
            if (wishlistCount) wishlistCount.textContent = Array.isArray(wishlist) ? wishlist.length : 0;
        } catch (error) {
            console.warn("Unable to read ORGO cart/wishlist counts.", error);
        }
    }
    updateNavCounts();
    window.addEventListener("storage", updateNavCounts);

    // Search in the Home page's existing product-search control.
    // The hash target scrolls directly to the same field used by the Home navbar.
    document.querySelectorAll(".guide-search").forEach(function (link) {
        link.addEventListener("click", function () {
            // Normal navigation to /html/index.html#product-search is intentional.
        });
    });

    // Search and filter farming topics. Admin-authored guides are appended from the existing backend API.
    const topicSearch = document.getElementById("topicSearch");
    const topicGrid = document.getElementById("topicGrid");
    const topicCount = document.getElementById("topicCount");
    const noResults = document.getElementById("noResults");
    let topicCards = Array.from(document.querySelectorAll(".topic-card"));

    function escapeGuideHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
        })[character]);
    }

    async function loadPublishedGuides() {
        if (!topicGrid) return;
        try {
            const response = await fetch("/api/guides", { headers: { Accept: "application/json" } });
            if (!response.ok) throw new Error("Guide API returned " + response.status);
            const result = await response.json();
            const guides = Array.isArray(result) ? result : (result?.data || result?.items || result?.content || []);
            if (!Array.isArray(guides) || !guides.length) return;
            const existingTitles = new Set(topicCards.map(card => (card.querySelector("h3")?.textContent || "").trim().toLowerCase()));
            guides.forEach((guide, index) => {
                const title = String(guide.title || "").trim();
                const content = String(guide.content || "").trim();
                const category = String(guide.category || "Organic Farming").trim();
                if (!title || !content || existingTitles.has(title.toLowerCase())) return;
                const card = document.createElement("article");
                card.className = "topic-card admin-guide-card";
                card.dataset.keywords = (title + " " + category + " " + content).toLowerCase();
                card.innerHTML = `<div class="topic-image admin-guide-image"><i class="fa-solid fa-book-open" aria-hidden="true"></i><span>${String(index + 1).padStart(2, "0")}</span></div><div class="topic-body"><small>${escapeGuideHtml(category)}</small><h3>${escapeGuideHtml(title)}</h3><p class="admin-guide-content">${escapeGuideHtml(content)}</p></div>`;
                topicGrid.appendChild(card);
                existingTitles.add(title.toLowerCase());
            });
            topicCards = Array.from(document.querySelectorAll(".topic-card"));
            filterTopics();
        } catch (error) {
            // Static guides remain available if the API is temporarily unavailable.
            console.warn("Unable to load admin-published farming guides.", error);
        }
    }
    loadPublishedGuides();
    function filterTopics() {
        const query = topicSearch ? topicSearch.value.trim().toLowerCase() : "";
        let visibleCount = 0;
        topicCards.forEach(function (card) {
            const title = card.querySelector("h3")?.textContent || "";
            const description = card.querySelector("p")?.textContent || "";
            const keywords = card.dataset.keywords || "";
            const matches = (title + " " + description + " " + keywords).toLowerCase().includes(query);
            card.hidden = !matches;
            if (matches) visibleCount++;
        });
        if (topicCount) topicCount.textContent = visibleCount + (visibleCount === 1 ? " topic" : " topics");
        if (noResults) noResults.hidden = visibleCount !== 0;
    }
    if (topicSearch) topicSearch.addEventListener("input", filterTopics);

    // Read Guide buttons
    document.querySelectorAll(".read-btn").forEach(function (button) {
        button.addEventListener("click", function () {
            const target = document.getElementById(button.dataset.target);
            if (!target) {
                console.error("Guide section not found:", button.dataset.target);
                return;
            }
            target.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                block: "start"
            });
            target.classList.remove("guide-highlight");
            void target.offsetWidth;
            target.classList.add("guide-highlight");
            window.setTimeout(function () { target.classList.remove("guide-highlight"); }, 1500);
        });
    });

    // Back to top
    const backToTop = document.getElementById("backToTop");
    function updateBackToTop() {
        if (backToTop) backToTop.classList.toggle("visible", window.scrollY > 400);
    }
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    updateBackToTop();
    if (backToTop) {
        backToTop.addEventListener("click", function () {
            window.scrollTo({
                top: 0,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
            });
        });
    }

    // Current copyright year
    const currentYear = document.getElementById("currentYear");
    if (currentYear) currentYear.textContent = new Date().getFullYear();

    // Scroll to an internal section when the URL contains a hash
    function scrollToHashTarget() {
        if (!window.location.hash) return;
        let targetId;
        try { targetId = decodeURIComponent(window.location.hash.substring(1)); }
        catch (error) { targetId = window.location.hash.substring(1); }
        const target = document.getElementById(targetId);
        if (target) window.setTimeout(function () {
            target.scrollIntoView({ behavior: "auto", block: "start" });
        }, 100);
    }
    scrollToHashTarget();
});
