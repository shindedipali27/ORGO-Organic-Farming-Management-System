
(() => {
    "use strict";

    const form = document.getElementById("adminLoginForm");

    if (!form) return;

    const username = document.getElementById("adminUsername");
    const password = document.getElementById("adminPassword");
    const message = document.getElementById("adminLoginMessage");
    const usernameError = document.getElementById("adminUsernameError");
    const passwordError = document.getElementById("adminPasswordError");
    const loginButton = document.getElementById("adminLoginButton");
    const rememberMe = document.getElementById("adminRememberMe");

    const LOGIN_API = "/api/users/login";
    const DASHBOARD_URL = "/html/admin-dashboard.html";

    function showMessage(text, type) {
        message.textContent = text;
        message.className = `login-message ${type}`;
        message.hidden = false;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "login-message";
        message.hidden = true;
    }

    function clearFieldError(field, errorElement) {
        errorElement.textContent = "";
        field.removeAttribute("aria-invalid");
    }

    function setFieldError(field, errorElement, text) {
        errorElement.textContent = text;

        if (text) {
            field.setAttribute("aria-invalid", "true");
        } else {
            field.removeAttribute("aria-invalid");
        }
    }

    // Remember username only. Never save the password.
    try {
        const savedUsername = localStorage.getItem(
            "orgo_admin_username"
        );

        if (savedUsername) {
            username.value = savedUsername;
            rememberMe.checked = true;
        }
    } catch (error) {
        console.warn("Browser storage is unavailable.");
    }

    const footerYear = document.getElementById("footerYear");

    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
    }

    // Show / hide password
    document.querySelectorAll(".password-toggle").forEach(button => {
        button.addEventListener("click", () => {
            const target = document.getElementById(
                button.dataset.passwordTarget
            );

            if (!target) return;

            const shouldShow = target.type === "password";

            target.type = shouldShow ? "text" : "password";

            button.setAttribute(
                "aria-pressed",
                String(shouldShow)
            );

            button.setAttribute(
                "aria-label",
                shouldShow ? "Hide password" : "Show password"
            );

            const icon = button.querySelector("i");

            if (icon) {
                icon.classList.toggle("fa-eye", !shouldShow);
                icon.classList.toggle("fa-eye-slash", shouldShow);
            }
        });
    });

    // Clear validation errors while typing
    username.addEventListener("input", () => {
        clearFieldError(username, usernameError);
        clearMessage();
    });

    password.addEventListener("input", () => {
        clearFieldError(password, passwordError);
        clearMessage();
    });

    // Admin login
    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();

        clearFieldError(username, usernameError);
        clearFieldError(password, passwordError);

        const usernameValue = username.value.trim();
        const passwordValue = password.value;

        let valid = true;

        if (!usernameValue) {
            setFieldError(
                username,
                usernameError,
                "Please enter your admin username or email."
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

        loginButton.disabled = true;

        const buttonText = loginButton.querySelector("span");
        const buttonIcon = loginButton.querySelector("i");

        if (buttonText) {
            buttonText.textContent = "Signing in...";
        }

        if (buttonIcon) {
            buttonIcon.className = "fa-solid fa-spinner fa-spin";
        }

        try {
            const response = await fetch(LOGIN_API, {
                method: "POST",

                // Important for session-based authentication.
                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                body: JSON.stringify({
                    username: usernameValue,
                    password: passwordValue
                })
            });

            const responseText = await response.text();

            let user = null;

            try {
                user = responseText
                    ? JSON.parse(responseText)
                    : null;
            } catch (parseError) {
                user = null;
            }

            if (!response.ok) {
                if (response.status === 401) {
                    showMessage(
                        "Invalid username or password. Please try again.",
                        "error"
                    );
                } else if (response.status === 403) {
                    showMessage(
                        "Access denied. Check your admin account and backend security configuration.",
                        "error"
                    );
                } else {
                    showMessage(
                        `Login failed (${response.status}). Check the backend logs.`,
                        "error"
                    );
                }

                return;
            }

            // Only an account with ADMIN role may proceed.
            const role = String(user?.role || "")
                .trim()
                .toUpperCase()
                .replace(/^ROLE_/, "");

            if (!user || role !== "ADMIN") {
                showMessage(
                    "This account does not have the ADMIN role. Admin access was not granted.",
                    "error"
                );

                return;
            }

            // Store non-secret profile information only.
            try {
                if (rememberMe.checked) {
                    localStorage.setItem(
                        "orgo_admin_username",
                        usernameValue
                    );
                } else {
                    localStorage.removeItem("orgo_admin_username");
                }

                localStorage.setItem(
                    "orgo_admin_user",
                    JSON.stringify({
                        id: user.id ?? null,
                        username: user.username || usernameValue,
                        email: user.email || "",
                        role: role
                    })
                );
            } catch (storageError) {
                console.warn(
                    "Could not save optional admin profile information."
                );
            }

            showMessage(
                "Admin login successful! Opening dashboard...",
                "success"
            );

            // Allow the success message to appear before navigation.
            window.setTimeout(() => {
                window.location.replace(DASHBOARD_URL);
            }, 400);

        } catch (error) {
            console.error("Admin login request failed:", error);

            showMessage(
                "Could not reach the ORGO backend. Check that Spring Boot is running.",
                "error"
            );

        } finally {
            loginButton.disabled = false;

            if (buttonText) {
                buttonText.textContent = "Login to ORGO";
            }

            if (buttonIcon) {
                buttonIcon.className = "fa-solid fa-arrow-right";
            }
        }
    });

    // Forgot password information
    const forgotPasswordLink = document.getElementById(
        "adminForgotPasswordLink"
    );

    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener("click", event => {
            event.preventDefault();

            showMessage(
                "Admin password recovery is not included in the current project scope. Contact the system owner to reset the authorized admin account.",
                "info"
            );
        });
    }

})();
