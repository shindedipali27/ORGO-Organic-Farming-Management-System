
(() => {
    "use strict";

    const form = document.getElementById("farmerLoginForm");
    if (!form) return;

    const email = document.getElementById("farmerLoginEmail");
    const password = document.getElementById("farmerLoginPassword");
    const message = document.getElementById("farmerLoginMessage");
    const emailError = document.getElementById("farmerLoginEmailError");
    const passwordError = document.getElementById("farmerLoginPasswordError");
    const submitButton = form.querySelector('[type="submit"]');

    const API_BASE_URL = window.location.origin;
    const LOGIN_URL = `${API_BASE_URL}/api/users/login`;

    function showMessage(text, type) {
        if (!message) return;

        message.textContent = text;
        message.className = `registration-message ${type}`;
        message.hidden = false;
    }

    function clearMessage() {
        if (!message) return;

        message.textContent = "";
        message.className = "registration-message";
        message.hidden = true;
    }

    function clearFieldError(field, errorElement) {
        if (errorElement) errorElement.textContent = "";
        if (field) field.removeAttribute("aria-invalid");
    }

    function setFieldError(field, errorElement, text) {
        if (errorElement) errorElement.textContent = text;

        if (field) {
            if (text) {
                field.setAttribute("aria-invalid", "true");
            } else {
                field.removeAttribute("aria-invalid");
            }
        }
    }

    // Update existing cart and wishlist badges.
    try {
        const cart = JSON.parse(localStorage.getItem("orgo_cart") || "[]");
        const wishlist = JSON.parse(localStorage.getItem("orgo_wishlist") || "[]");

        const cartCount = document.getElementById("headerCartCount");
        const wishlistCount = document.getElementById("headerWishlistCount");

        if (cartCount) {
            cartCount.textContent = Array.isArray(cart)
                ? cart.reduce(
                    (sum, item) => sum + Math.max(0, Number(item.quantity) || 1),
                    0
                )
                : 0;
        }

        if (wishlistCount) {
            wishlistCount.textContent = Array.isArray(wishlist)
                ? wishlist.length
                : 0;
        }
    } catch (error) {
        console.warn("Unable to read ORGO cart/wishlist counts.", error);
    }

    // Header search.
    const searchButton = document.getElementById("headerSearchButton");

    if (searchButton) {
        searchButton.addEventListener("click", () => {
            window.location.href = "/html/Products.html";
        });
    }

    // Show/hide password.
    document.querySelectorAll(".password-toggle").forEach(button => {
        button.addEventListener("click", () => {
            const target = document.getElementById(
                button.dataset.passwordTarget
            );

            if (!target) return;

            const show = target.type === "password";
            target.type = show ? "text" : "password";

            button.setAttribute("aria-pressed", String(show));
            button.setAttribute(
                "aria-label",
                show ? "Hide password" : "Show password"
            );

            const icon = button.querySelector("i");

            if (icon) {
                icon.classList.toggle("fa-eye", !show);
                icon.classList.toggle("fa-eye-slash", show);
            }
        });
    });

    // Clear validation messages while typing.
    if (email) {
        email.addEventListener("input", () => {
            clearFieldError(email, emailError);
            clearMessage();
        });
    }

    if (password) {
        password.addEventListener("input", () => {
            clearFieldError(password, passwordError);
            clearMessage();
        });
    }

    // Farmer login.
    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();
        clearFieldError(email, emailError);
        clearFieldError(password, passwordError);

        const emailValue = email.value.trim().toLowerCase();
        const passwordValue = password.value;

        let valid = true;

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
            setFieldError(
                email,
                emailError,
                "Please enter a valid registered farmer email address."
            );
            valid = false;
        }

        if (!passwordValue) {
            setFieldError(
                password,
                passwordError,
                "Please enter your password."
            );
            valid = false;
        }

        if (!valid) {
            showMessage(
                "Please correct the highlighted fields and try again.",
                "error"
            );

            form.querySelector('[aria-invalid="true"]')?.focus();
            return;
        }

        const originalButtonText = submitButton
            ? submitButton.innerHTML
            : "";

        try {
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Signing in...";
            }

            // Login request: include session credentials.
            const response = await fetch(LOGIN_URL, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    email: emailValue,
                    password: passwordValue
                })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                if (response.status === 401) {
                    showMessage(
                        "Invalid email or password. Please try again.",
                        "error"
                    );
                } else if (response.status === 403) {
                    showMessage(
                        "Login request was blocked by backend security. Please check SecurityConfig.java.",
                        "error"
                    );
                } else {
                    showMessage(
                        result.message ||
                        `Login failed (HTTP ${response.status}).`,
                        "error"
                    );
                }

                return;
            }

            // Confirm farmer account.
            const role = String(result.role || "").toUpperCase();

            if (role !== "FARMER") {
                showMessage(
                    "This account is not registered as a farmer. Please use the correct login page.",
                    "error"
                );
                return;
            }

            // Store basic account details only.
            localStorage.setItem("orgo_user", JSON.stringify({
                id: result.id,
                username: result.username,
                email: result.email,
                role: role
            }));

            localStorage.setItem("orgo_user_id", String(result.id));
            localStorage.setItem("orgo_user_role", role);

            // Load farmer profile using the same session.
            const farmerResponse = await fetch(
                `${API_BASE_URL}/api/farmers/user/${encodeURIComponent(result.id)}`,
                {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            if (
                farmerResponse.status === 401 ||
                farmerResponse.status === 403
            ) {
                showMessage(
                    "Login credentials are valid, but backend security blocked the farmer profile request (HTTP " +
                    farmerResponse.status +
                    "). Please check the backend session and SecurityConfig.",
                    "error"
                );
                return;
            }

            if (farmerResponse.status === 404) {
                showMessage(
                    "Your login is valid, but your farmer profile was not found. Please contact ORGO support.",
                    "error"
                );
                return;
            }

            if (!farmerResponse.ok) {
                showMessage(
                    `Login succeeded, but farmer profile check failed (HTTP ${farmerResponse.status}).`,
                    "error"
                );
                return;
            }

            const farmer = await farmerResponse.json();
            const status = String(farmer.status || "PENDING").toUpperCase();

            // Store farmer ID and approval status.
            localStorage.setItem("orgo_farmer_id", String(farmer.id));
            localStorage.setItem("orgo_farmer_status", status);

            if (status === "PENDING") {
                showMessage(
                    "Login successful! Your farmer account is awaiting admin approval.",
                    "success"
                );
                return;
            }

            if (status === "REJECTED") {
                showMessage(
                    "Your farmer registration was rejected. Please contact ORGO support.",
                    "error"
                );
                return;
            }

            if (status === "BLOCKED") {
                showMessage(
                    "Your farmer account is blocked. Please contact ORGO support.",
                    "error"
                );
                return;
            }

            if (status !== "APPROVED") {
                showMessage(
                    "Your account status is not recognized. Please contact ORGO support.",
                    "error"
                );
                return;
            }

            showMessage(
                "Login successful! Redirecting to your farmer dashboard...",
                "success"
            );

            window.setTimeout(() => {
                window.location.href = "/html/farmer-dashboard.html";
            }, 1000);

        } catch (error) {
            console.error("Farmer login error:", error);

            showMessage(
                "Cannot connect to the ORGO backend. Please make sure Spring Boot is running.",
                "error"
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = originalButtonText;
            }
        }
    });

    // Forgot password.
    const forgotLink = document.getElementById("forgotPasswordLink");

    if (forgotLink) {
        forgotLink.addEventListener("click", event => {
            event.preventDefault();

            showMessage(
                "Farmer password recovery will be available after the backend and email verification flow are connected.",
                "info"
            );
        });
    }
})();


/* Guest/login and registration screens must not expose browser-cached shopping counts. */
(function hideGuestShoppingCounts() {
    const hide = () => {
        ["headerCartCount", "headerWishlistCount"].forEach(id => {
            const badge = document.getElementById(id);
            if (badge) {
                badge.style.setProperty("display", "none", "important");
                badge.setAttribute("aria-hidden", "true");
            }
        });
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", hide, { once: true });
    } else {
        hide();
    }
})();
