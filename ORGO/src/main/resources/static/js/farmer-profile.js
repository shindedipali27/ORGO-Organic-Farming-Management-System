/* ORGO Farmer Profile — session-authenticated API integration. */

(() => {

    "use strict";

    const PROFILE_API = "/api/users/me/farmer-profile";

    const LOGIN_URL = "/html/farmer-login.html";

    let currentProfile = null;

    const $ = (selector, root = document) => root.querySelector(selector);

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {

            ...options,

            credentials: "include",

            cache: "no-store",

            headers: {

                Accept: "application/json",

                ...(options.body ? { "Content-Type": "application/json" } : {}),

                ...(options.headers || {})

            }

        });

        if (response.status === 204) return null;

        const contentType = response.headers.get("content-type") || "";

        let payload = null;

        if (contentType.includes("application/json")) {

            payload = await response.json().catch(() => null);

        } else {

            const text = await response.text().catch(() => "");

            payload = text ? { message: text } : null;

        }

        if (!response.ok) {

            if (response.status === 401) {

                const error = new Error("Your session has expired. Please log in again.");

                error.status = 401;

                throw error;

            }

            const message = payload?.message || payload?.detail || payload?.error ||

                `Request failed (HTTP ${response.status}).`;

            const error = new Error(message);

            error.status = response.status;

            throw error;

        }

        return payload;

    }

    function showNotice(message, type = "success") {

        const notice = $("#profileNotice");

        notice.textContent = message;

        notice.className = `profile-notice ${type === "error" ? "is-error" : "is-success"}`;

        notice.hidden = false;

        notice.scrollIntoView({ behavior: "smooth", block: "nearest" });

    }

    function hideNotice() {

        const notice = $("#profileNotice");

        notice.hidden = true;

        notice.textContent = "";

        notice.className = "profile-notice";

    }

    function safeText(value, fallback = "Not provided") {

        if (value === null || value === undefined || String(value).trim() === "") {

            return fallback;

        }

        return String(value).trim();

    }

    function titleCase(value) {

        const text = safeText(value, "Not provided").replace(/_/g, " ").toLowerCase();

        return text.replace(/\b\w/g, character => character.toUpperCase());

    }

    function avatarForGender(gender) {

        const value = String(gender || "").trim().toUpperCase();

        if (value === "FEMALE" || value === "F") return "/Images/profile2.png";

        return "/Images/profile1.png";

    }

    function updateStatusPill(element, label, value, isOrganic = false) {

        element.textContent = `${label}: ${value}`;

        element.classList.toggle("is-approved", /approved/i.test(value) || /^verified$/i.test(value));

        element.classList.toggle("is-pending", /pending/i.test(value));

        element.classList.toggle("is-rejected", /rejected|blocked|not verified/i.test(value));

        if (isOrganic && /^verified$/i.test(value)) element.textContent = `${label}: Verified`;

    }

    function renderProfile(profile) {

        currentProfile = profile;

        const name = safeText(profile.fullName, "Farmer");

        const email = safeText(profile.email, "Email not available");

        const gender = safeText(profile.gender, "Not provided");

        const area = profile.area !== null && profile.area !== undefined && profile.area !== ""

            ? `${profile.area} ${safeText(profile.landUnit, "Acres")}`

            : "Not provided";

        $("#heroProfileName").textContent = name;

        $("#heroProfileEmail").textContent = email;

        $("#profileAvatar").src = avatarForGender(profile.gender);

        $("#profileAvatar").alt = `${name} profile avatar`;

        $("#profileAvatar").onerror = function () {

            this.onerror = null;

            this.src = "/Images/profile1.png";

        };

        $("#detailFullName").textContent = name;

        $("#detailEmail").textContent = email;

        $("#detailPhone").textContent = safeText(profile.phone);

        $("#detailGender").textContent = gender === "Not provided" ? gender : titleCase(gender);

        $("#detailAddress").textContent = safeText(profile.address);

        $("#detailFarmName").textContent = safeText(profile.farmName);

        $("#detailLocation").textContent = safeText(profile.location);

        $("#detailArea").textContent = area;

        $("#detailFarmingMethod").textContent = safeText(profile.farmingMethod);

        $("#detailMainCrops").textContent = safeText(profile.mainCrops);

        const accountStatus = titleCase(profile.status || "Pending");

        const organicStatus = profile.organicVerified === true ? "Verified" : "Not verified";

        updateStatusPill($("#farmerStatusPill"), "Account status", accountStatus);

        updateStatusPill($("#organicStatusPill"), "Organic verification", organicStatus, true);

        $("#profileLoading").hidden = true;

        $("#profileContent").hidden = false;

        const footerYear = $("#footerYear");

        if (footerYear) {

            footerYear.textContent = String(new Date().getFullYear());

        }

    }

    function fillForm(profile) {

        const form = $("#profileForm");

        form.elements.fullName.value = profile.fullName || "";

        form.elements.phone.value = profile.phone || "";

        form.elements.gender.value = String(profile.gender || "").toUpperCase();

        form.elements.emailReadOnly.value = profile.email || "";

        form.elements.address.value = profile.address || "";

        form.elements.farmName.value = profile.farmName || "";

        form.elements.location.value = profile.location || "";

        form.elements.area.value = profile.area ?? "";

        form.elements.landUnit.value = profile.landUnit || "Acres";

        form.elements.farmingMethod.value = profile.farmingMethod || "Organic";

        form.elements.mainCrops.value = profile.mainCrops || "";

    }

    function openEditForm() {

        if (!currentProfile) return;

        hideNotice();

        fillForm(currentProfile);

        $("#profileDetails").hidden = true;

        $("#profileEditPanel").hidden = false;

        $("#editProfileButton").hidden = true;

        $("#profileEditPanel").scrollIntoView({ behavior: "smooth", block: "start" });

        $("#profileForm").elements.fullName.focus();

    }

    function cancelEdit() {

        $("#profileEditPanel").hidden = true;

        $("#profileDetails").hidden = false;

        $("#editProfileButton").hidden = false;

        if (currentProfile) fillForm(currentProfile);

        hideNotice();

    }

    async function saveProfile(event) {

        event.preventDefault();

        hideNotice();

        const form = event.currentTarget;

        if (!form.reportValidity()) return;

        const submitButton = $("#saveProfileButton");

        submitButton.disabled = true;

        submitButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';

        const formData = new FormData(form);

        const payload = {

            fullName: String(formData.get("fullName") || "").trim(),

            phone: String(formData.get("phone") || "").trim(),

            gender: String(formData.get("gender") || "").trim(),

            address: String(formData.get("address") || "").trim(),

            farmName: String(formData.get("farmName") || "").trim(),

            location: String(formData.get("location") || "").trim(),

            area: Number(formData.get("area")),

            landUnit: String(formData.get("landUnit") || "").trim(),

            farmingMethod: String(formData.get("farmingMethod") || "").trim(),

            mainCrops: String(formData.get("mainCrops") || "").trim()

        };

        if (!Number.isFinite(payload.area) || payload.area <= 0) {

            showNotice("Land area must be greater than zero.", "error");

            submitButton.disabled = false;

            submitButton.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';

            return;

        }

        try {

            const updated = await apiRequest(PROFILE_API, {

                method: "PUT",

                body: JSON.stringify(payload)

            });

            if (!updated || updated.authenticated !== true || updated.role !== "FARMER") {

                throw new Error("The backend did not confirm the farmer profile update.");

            }

            renderProfile(updated);

            $("#profileEditPanel").hidden = true;

            $("#profileDetails").hidden = false;

            $("#editProfileButton").hidden = false;

            window.dispatchEvent(new Event("orgo:user-updated"));

            showNotice("Your profile was updated and saved to the ORGO database.", "success");

        } catch (error) {

            console.error("Farmer profile update failed:", error);

            if (error.status === 401) {

                window.location.replace(LOGIN_URL);

                return;

            }

            showNotice(`Profile was not saved. ${error.message}`, "error");

        } finally {

            submitButton.disabled = false;

            submitButton.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';

        }

    }

    async function loadProfile() {

        try {

            const profile = await apiRequest(PROFILE_API, { method: "GET" });

            if (!profile || profile.authenticated !== true || profile.role !== "FARMER") {

                window.location.replace(LOGIN_URL);

                return;

            }

            renderProfile(profile);

        } catch (error) {

            console.error("Farmer profile load failed:", error);

            if (error.status === 401 || error.status === 403) {

                window.location.replace(LOGIN_URL);

                return;

            }

            $("#profileLoading").hidden = true;

            $("#profileContent").hidden = true;

            showNotice(`Your profile could not be loaded. ${error.message} Check that the updated ORGO backend is running.`, "error");

        }

    }

    function clearFarmerBrowserCache() {

        const keys = [

            "orgo_farmer_profile",

            "orgo_farmer_dashboard_farm",

            "orgo_farmer_dashboard_crops",

            "orgo_farmer_dashboard_products",

            "orgo_farmer_dashboard_checklist",

            "orgo_farmer_dashboard_recommendation",

            "orgo_farmer_dashboard_recommendation_result",

            "orgo_farmer_dashboard_verification"

        ];

        keys.forEach(key => {

            try { localStorage.removeItem(key); } catch (error) {

                console.warn("Could not remove cached farmer data:", key, error);

            }

        });

    }

    async function logout() {

        const button = $("#logoutButton");

        if (!confirm("Are you sure you want to logout?")) return;

        button.disabled = true;

        button.setAttribute("aria-busy", "true");

        try {

            const response = await fetch("/api/users/logout", {

                method: "POST",

                credentials: "include",

                cache: "no-store",

                headers: { Accept: "application/json" }

            });

            if (!response.ok) throw new Error(`Logout failed (HTTP ${response.status}).`);

            clearFarmerBrowserCache();

            window.location.replace(LOGIN_URL);

        } catch (error) {

            console.error("ORGO logout failed:", error);

            showNotice("Logout could not be confirmed. Please try again.", "error");

            button.disabled = false;

            button.removeAttribute("aria-busy");

        }

    }

    function init() {

        $("#editProfileButton").addEventListener("click", openEditForm);

        $("#cancelEditButton").addEventListener("click", cancelEdit);

        $("#profileForm").addEventListener("submit", saveProfile);

        $("#logoutButton").addEventListener("click", logout);

        loadProfile();

    }

    document.addEventListener("DOMContentLoaded", init, { once: true });

    window.addEventListener("pageshow", event => {

        if (event.persisted) loadProfile();

    });

})();
