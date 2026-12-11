
(() => {
    "use strict";

    const form = document.getElementById("farmerRegistrationForm");
    if (!form) return;

    const messageBox = document.getElementById("registrationMessage");

    const fields = {
        fullName: document.getElementById("fullName"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        address: document.getElementById("address"),
        farmName: document.getElementById("farmName"),
        farmLocation: document.getElementById("farmLocation"),
        landArea: document.getElementById("landArea"),
        landUnit: document.getElementById("landUnit"),
        farmingType: document.getElementById("farmingType"),
        mainCrops: document.getElementById("mainCrops"),
        password: document.getElementById("password"),
        confirmPassword: document.getElementById("confirmPassword"),
        gender: document.getElementById("gender"),
        acceptTerms: document.getElementById("acceptTerms")
    };

    const errorIds = {
        fullName: "fullNameError",
        email: "emailError",
        phone: "phoneError",
        address: "addressError",
        farmName: "farmNameError",
        farmLocation: "farmLocationError",
        landArea: "landAreaError",
        landUnit: "landUnitError",
        farmingType: "farmingTypeError",
        mainCrops: "mainCropsError",
        password: "passwordError",
        confirmPassword: "confirmPasswordError",
        gender: "genderError",
        acceptTerms: "termsError"
    };

    // Update cart and wishlist counts.
    function updateHeaderCounts() {
        try {
            const cart = JSON.parse(
                localStorage.getItem("orgo_cart") || "[]"
            );

            const wishlist = JSON.parse(
                localStorage.getItem("orgo_wishlist") || "[]"
            );

            const cartCount = document.getElementById("headerCartCount");
            const wishlistCount = document.getElementById("headerWishlistCount");

            if (cartCount) {
                cartCount.textContent = Array.isArray(cart)
                    ? cart.reduce(
                        (sum, item) =>
                            sum + Math.max(
                                0,
                                Number(item.quantity) || 1
                            ),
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
            console.warn(
                "Unable to read ORGO cart/wishlist counts.",
                error
            );
        }
    }

    updateHeaderCounts();

    // Footer year.
    const year = document.getElementById("footerYear");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // Show registration messages.
    function showMessage(text, type) {
        if (!messageBox) return;

        messageBox.textContent = text;
        messageBox.className = `registration-message ${type}`;
        messageBox.hidden = false;
    }

    function clearMessage() {
        if (!messageBox) return;

        messageBox.textContent = "";
        messageBox.className = "registration-message";
        messageBox.hidden = true;
    }

    // Display field-level errors.
    function setFieldError(name, text) {
        const errorElement = document.getElementById(errorIds[name]);

        if (errorElement) {
            errorElement.textContent = text;
        }

        const field = fields[name];

        if (field && field.type !== "checkbox") {
            if (text) {
                field.setAttribute("aria-invalid", "true");
            } else {
                field.removeAttribute("aria-invalid");
            }
        }
    }

    function clearErrors() {
        Object.keys(errorIds).forEach(name => {
            setFieldError(name, "");
        });

        clearMessage();
    }

    // Validate the registration form.
    function validateForm() {
        clearErrors();

        let valid = true;

        const values = {
            fullName: fields.fullName.value.trim(),
            email: fields.email.value.trim(),
            phone: fields.phone.value.trim(),
            address: fields.address.value.trim(),
            farmName: fields.farmName.value.trim(),
            farmLocation: fields.farmLocation.value.trim(),
            landArea: fields.landArea.value,
            mainCrops: fields.mainCrops.value.trim(),
            gender: fields.gender.value,
            password: fields.password.value,
            confirmPassword: fields.confirmPassword.value
        };

        const checks = [
            [
                "fullName",
                values.fullName.length >= 2,
                "Please enter your full name (at least 2 characters)."
            ],
            [
                "email",
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email),
                "Please enter a valid email address."
            ],
            [
                "phone",
                /^[6-9]\d{9}$/.test(values.phone),
                "Enter a valid 10-digit Indian mobile number."
            ],
            [
                "address",
                values.address.length >= 5,
                "Please enter your residential address."
            ],
            [
                "farmName",
                values.farmName.length >= 2,
                "Please enter your farm name."
            ],
            [
                "farmLocation",
                values.farmLocation.length >= 3,
                "Please enter your farm location."
            ],
            [
                "landArea",
                Number(values.landArea) > 0 &&
                    Number.isFinite(Number(values.landArea)),
                "Enter a land area greater than zero."
            ],
            [
                "landUnit",
                Boolean(fields.landUnit.value),
                "Please select a land unit."
            ],
            [
                "farmingType",
                Boolean(fields.farmingType.value),
                "Please select your farming method."
            ],
            [
                "mainCrops",
                values.mainCrops.length >= 2,
                "Please enter the main crops grown on your farm."
            ],
            [
                "gender",
                Boolean(values.gender),
                "Please select your gender."
            ]
        ];

        checks.forEach(([name, passed, message]) => {
            if (!passed) {
                setFieldError(name, message);
                valid = false;
            }
        });

        if (values.password.length < 8) {
            setFieldError(
                "password",
                "Password must contain at least 8 characters."
            );

            valid = false;
        } else if (values.password.length > 72) {
            setFieldError(
                "password",
                "Password must be 72 characters or fewer."
            );

            valid = false;
        }

        if (values.confirmPassword !== values.password) {
            setFieldError(
                "confirmPassword",
                "Passwords do not match."
            );

            valid = false;
        }

        if (!fields.acceptTerms.checked) {
            setFieldError(
                "acceptTerms",
                "Please accept the Terms & Conditions and Privacy Policy."
            );

            valid = false;
        }

        if (!valid) {
            showMessage(
                "Please correct the highlighted fields and try again.",
                "error"
            );

            const firstInvalid =
                form.querySelector('[aria-invalid="true"]') ||
                (!fields.acceptTerms.checked
                    ? fields.acceptTerms
                    : null);

            if (firstInvalid) {
                firstInvalid.focus();
            }
        }

        return valid;
    }

    // Password visibility toggle.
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
                show
                    ? "Hide password"
                    : (
                        target.id === "confirmPassword"
                            ? "Show confirm password"
                            : "Show password"
                    )
            );

            const icon = button.querySelector("i");

            if (icon) {
                icon.classList.toggle("fa-eye", !show);
                icon.classList.toggle("fa-eye-slash", show);
            }
        });
    });

    // Clear validation errors when fields change.
    Object.entries(fields).forEach(([name, field]) => {
        if (!field) return;

        const eventName =
            name === "acceptTerms" || field.tagName === "SELECT"
                ? "change"
                : "input";

        field.addEventListener(eventName, () => {
            setFieldError(name, "");
            clearMessage();

            if (name === "password" && fields.confirmPassword.value) {
                setFieldError(
                    "confirmPassword",
                    fields.confirmPassword.value === field.value
                        ? ""
                        : "Passwords do not match."
                );
            }

            if (name === "confirmPassword") {
                setFieldError(
                    name,
                    field.value === fields.password.value
                        ? ""
                        : "Passwords do not match."
                );
            }
        });
    });

    // Submit farmer registration to Spring Boot.
    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!validateForm()) return;

        const submitButton = form.querySelector('[type="submit"]');

        if (submitButton && submitButton.disabled) {
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        showMessage("Creating your farmer account...", "info");

        const requestData = {
            fullName: fields.fullName.value.trim(),
            email: fields.email.value.trim(),
            phone: fields.phone.value.trim(),
            address: fields.address.value.trim(),
            farmName: fields.farmName.value.trim(),
            farmLocation: fields.farmLocation.value.trim(),
            landArea: Number(fields.landArea.value),
            landUnit: fields.landUnit.value,
            farmingType: fields.farmingType.value,
            mainCrops: fields.mainCrops.value.trim(),
            gender: fields.gender.value,
            password: fields.password.value
        };

        try {
            const response = await fetch(
                "http://localhost:8080/api/users/register/farmer",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(requestData)
                }
            );

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    `Registration failed (HTTP ${response.status}).`
                );
            }

            showMessage(
                result.message ||
                "Farmer registration successful. Your account is pending approval.",
                "success"
            );

            form.reset();

            // Redirect after showing the success message.
            setTimeout(() => {
                window.location.href = "/html/farmer-login.html";
            }, 1800);

        } catch (error) {
            console.error("Farmer registration error:", error);

            showMessage(
                error.message ||
                "Unable to connect to the server. Please try again.",
                "error"
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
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
