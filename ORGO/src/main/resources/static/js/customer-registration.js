(() => {

    "use strict";



    const form = document.getElementById("customerRegistrationForm");

    if (!form) return;



    const messageBox = document.getElementById("registrationMessage");



    const fields = {

        fullName: document.getElementById("fullName"),
        gender: document.getElementById("gender"),

        email: document.getElementById("email"),

        phone: document.getElementById("phone"),

        address: document.getElementById("address"),

        password: document.getElementById("password"),

        confirmPassword: document.getElementById("confirmPassword"),

        acceptTerms: document.getElementById("acceptTerms")

    };



    const errorIds = {

        fullName: "fullNameError",
        gender: "genderError",

        email: "emailError",

        phone: "phoneError",

        address: "addressError",

        password: "passwordError",

        confirmPassword: "confirmPasswordError",

        acceptTerms: "termsError"

    };



    // Keep the header counters consistent with the existing ORGO localStorage keys.

    function updateHeaderCounts() {

        try {

            const cart = JSON.parse(localStorage.getItem("orgo_cart") || "[]");

            const wishlist = JSON.parse(localStorage.getItem("orgo_wishlist") || "[]");



            const cartCount = document.getElementById("headerCartCount");

            const wishlistCount = document.getElementById("headerWishlistCount");



            if (cartCount) {

                cartCount.textContent = Array.isArray(cart)

                    ? cart.reduce(

                        (sum, item) =>

                            sum + Math.max(0, Number(item.quantity) || 1),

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



    // Automatically update footer year.

    const year = document.getElementById("footerYear");

    if (year) {

        year.textContent = new Date().getFullYear();

    }

// Display a message to the user.

    function showMessage(text, type) {

        if (!messageBox) return;



        messageBox.textContent = text;

        messageBox.className = `registration-message ${type}`;

        messageBox.hidden = false;

    }



    // Clear the current message.

    function clearMessage() {

        if (!messageBox) return;



        messageBox.textContent = "";

        messageBox.className = "registration-message";

        messageBox.hidden = true;

    }



    // Display or clear a field-specific validation error.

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



    // Clear all validation errors.

    function clearErrors() {

        Object.keys(errorIds).forEach(name => {

            setFieldError(name, "");

        });



        clearMessage();

    }



    // Validate the complete registration form.

    function validateForm() {

        clearErrors();



        let valid = true;



        const fullName = fields.fullName.value.trim();
        const gender = fields.gender ? fields.gender.value : "";

        const email = fields.email.value.trim();

        const phone = fields.phone.value.trim();

        const address = fields.address.value.trim();

        const password = fields.password.value;

        const confirmPassword = fields.confirmPassword.value;



        if (fullName.length < 2) {

            setFieldError(

                "fullName",

                "Please enter your full name (at least 2 characters)."

            );

            valid = false;

        }



        if (!gender) {
            setFieldError("gender", "Please select your gender.");
            valid = false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            setFieldError(

                "email",

                "Please enter a valid email address."

            );

            valid = false;

        }



        if (!/^[6-9]\d{9}$/.test(phone)) {

            setFieldError(

                "phone",

                "Enter a valid 10-digit Indian mobile number."

            );

            valid = false;

        }



        if (address.length < 5) {

            setFieldError(

                "address",

                "Please enter your delivery address."

            );

            valid = false;

        }



        if (password.length < 8) {

            setFieldError(

                "password",

                "Password must contain at least 8 characters."

            );

            valid = false;

        } else if (password.length > 72) {

            setFieldError(

                "password",

                "Password must be 72 characters or fewer."

            );

            valid = false;

        }



        if (confirmPassword !== password) {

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



    // Show or hide passwords.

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



    // Clear validation messages when the user edits a field.

    Object.entries(fields).forEach(([name, field]) => {

        if (!field) return;



        field.addEventListener(

            (name === "acceptTerms" || field.tagName === "SELECT") ? "change" : "input",

            () => {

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

            }

        );

    });



    // CUSTOMER REGISTRATION API

    form.addEventListener("submit", async event => {

        event.preventDefault();



        if (!validateForm()) return;



        const submitButton = form.querySelector('[type="submit"]');



        const requestData = {

            fullName: fields.fullName.value.trim(),
            gender: fields.gender.value,

            email: fields.email.value.trim().toLowerCase(),

            phone: fields.phone.value.trim(),

            address: fields.address.value.trim(),

            password: fields.password.value

        };



        if (submitButton) {

            submitButton.disabled = true;

        }



        showMessage("Creating your ORGO account...", "info");



        try {

            const response = await fetch(

                "http://localhost:8080/api/users/register",

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json"

                    },

                    body: JSON.stringify(requestData)

                }

            );



            const responseText = await response.text();



            if (!response.ok) {

                let errorMessage =

                    "Registration failed. Please try again.";



                if (responseText) {

                    errorMessage = responseText;



                    try {

                        const errorData = JSON.parse(responseText);



                        if (errorData.message) {

                            errorMessage = errorData.message;

                        } else if (errorData.detail) {

                            errorMessage = errorData.detail;

                        } else if (errorData.errors) {

                            errorMessage = Object.values(

                                errorData.errors

                            ).join(" ");

                        }

                    } catch (parseError) {

                        // Keep the original response text.

                    }

                }



                showMessage(errorMessage, "error");

                return;

            }



            // Clear the form only after successful registration.

            form.reset();

            clearErrors();



            showMessage(

                "Registration successful! You can now log in to your ORGO account.",

                "success"

            );



        } catch (error) {

            console.error(

                "Customer registration failed:",

                error

            );



            showMessage(

                "Unable to connect to the server. Please check that the ORGO backend is running and try again.",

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

/* Preserve the page that requested authentication when a new customer registers. */
(function preserveRequestedReturnUrl() {
    const requested = new URLSearchParams(window.location.search).get("returnUrl");
    if (!requested || !requested.startsWith("/html/") || requested.startsWith("//")) return;
    const loginUrl = `/html/customer-login.html?returnUrl=${encodeURIComponent(requested)}`;
    document.querySelectorAll('a[href="/html/customer-login.html"]').forEach(link => {
        link.href = loginUrl;
    });
})();
