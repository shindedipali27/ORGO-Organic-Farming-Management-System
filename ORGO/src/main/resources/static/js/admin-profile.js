/* ORGO Admin Profile — session-backed profile and existing admin logout flow. */
(() => {
  "use strict";

  const API = "/api/users/me/admin-profile";
  const LOGIN_URL = "/html/admin-login.html";
  const $ = id => document.getElementById(id);
  let currentProfile = null;

  async function request(url, options = {}) {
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

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : null;

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        const error = new Error(
          response.status === 401
            ? "Your session has expired. Please log in again."
            : "This page is available to administrator accounts only."
        );
        error.status = response.status;
        throw error;
      }

      if (response.status === 404 && url === API) {
        const error = new Error(
          "Admin Profile API was not found (HTTP 404). The updated UserController.java and SecurityConfig.java may not be running yet. Save the backend files, run Project > Clean in Eclipse, then restart the ORGO Spring Boot application."
        );
        error.status = 404;
        throw error;
      }

      throw new Error(data?.message || `Request failed (HTTP ${response.status}).`);
    }

    return data;
  }

  function notice(message, type = "error") {
    const node = $("profileNotice");
    node.textContent = message;
    node.className = `profile-notice${type === "error" ? " is-error" : type === "success" ? " is-success" : ""}`;
    node.hidden = false;
  }

  function valueOr(value, fallback = "Not provided") {
    return value === null || value === undefined || String(value).trim() === ""
      ? fallback
      : String(value).trim();
  }

  function render(profile) {
    currentProfile = profile;
    const name = valueOr(profile.fullName, profile.username || "Administrator");
    const email = valueOr(profile.email, "Email not available");

    $("heroProfileName").textContent = name;
    $("heroProfileEmail").textContent = email;
    $("profileAvatar").src = "/Images/profile1.png";
    $("profileAvatar").alt = `${name} profile avatar`;
    $("profileNavName").textContent = name;
    $("profileNavAvatar").src = "/Images/profile1.png";
    $("profileNavAvatar").alt = `${name} profile avatar`;

    $("detailFullName").textContent = name;
    $("detailEmail").textContent = email;
    $("detailPhone").textContent = valueOr(profile.phone);
    $("detailUsername").textContent = valueOr(profile.username);

    $("profileLoading").hidden = true;
    $("profileContent").hidden = false;
    $("footerYear").textContent = String(new Date().getFullYear());
  }

  function fillForm(profile) {
    $("fullName").value = profile.fullName || "";
    $("phone").value = profile.phone || "";
    $("adminEmail").value = profile.email || "";
  }

  function openEdit() {
    if (!currentProfile) return;
    $("profileNotice").hidden = true;
    fillForm(currentProfile);
    $("profileDetails").hidden = true;
    $("profileEditPanel").hidden = false;
    $("editProfileButton").hidden = true;
    $("profileEditPanel").scrollIntoView({ behavior: "smooth", block: "start" });
    $("fullName").focus();
  }

  function cancelEdit() {
    $("profileEditPanel").hidden = true;
    $("profileDetails").hidden = false;
    $("editProfileButton").hidden = false;
  }

  async function loadProfile() {
    try {
      render(await request(API));
    } catch (error) {
      $("profileLoading").hidden = true;
      notice(error.message, "error");
      if (error.status === 401 || error.status === 403) {
        const link = document.createElement("a");
        link.href = LOGIN_URL;
        link.textContent = " Go to Admin Login";
        link.className = "dashboard-link";
        $("profileNotice").appendChild(link);
      }
    }
  }

  async function logout() {
    const button = $("adminLogout");
    if (!window.confirm("Are you sure you want to logout?")) return;

    button.disabled = true;
    try {
      await request("/api/users/logout", { method: "POST" });
    } catch (error) {
      console.warn("ORGO admin logout request failed:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("orgo_admin_user");
      window.location.replace(LOGIN_URL);
    }
  }

  $("editProfileButton").addEventListener("click", openEdit);
  $("cancelEditButton").addEventListener("click", cancelEdit);
  $("adminLogout").addEventListener("click", logout);

  $("profileForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const button = $("saveProfileButton");
    button.disabled = true;
    try {
      const updated = await request(API, {
        method: "PUT",
        body: JSON.stringify({
          fullName: $("fullName").value.trim(),
          phone: $("phone").value.trim(),
          email: $("adminEmail").value.trim()
        })
      });
      render(updated);
      cancelEdit();
      notice("Admin profile updated successfully.", "success");
    } catch (error) {
      notice(error.message, "error");
    } finally {
      button.disabled = false;
    }
  });

  loadProfile();
})();
