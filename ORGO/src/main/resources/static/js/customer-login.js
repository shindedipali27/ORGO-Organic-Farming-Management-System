(() => {

    "use strict";



    const form = document.getElementById("customerLoginForm");

    if (!form) return;



    const email = document.getElementById("loginEmail");

    const password = document.getElementById("loginPassword");

    const message = document.getElementById("loginMessage");

    const emailError = document.getElementById("loginEmailError");

    const passwordError = document.getElementById("loginPasswordError");



    const API_URL = "/api/users/login";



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



    // Update cart and wishlist counters.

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

        console.warn("Unable to read ORGO cart/wishlist data.", error);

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



    // Clear errors while typing.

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



    // Customer login API.

    form.addEventListener("submit", async event => {

        event.preventDefault();



        clearMessage();

        clearFieldError(email, emailError);

        clearFieldError(password, passwordError);



        if (!email || !password) {

            showMessage("Login form fields were not found.", "error");

            return;

        }



        let valid = true;



        const emailValue = email.value.trim().toLowerCase();

        const passwordValue = password.value;



        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {

            setFieldError(

                email,

                emailError,

                "Please enter a valid email address."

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



        const submitButton = form.querySelector(

            'button[type="submit"], input[type="submit"]'

        );



        const originalButtonText = submitButton

            ? (submitButton.tagName === "INPUT"

                ? submitButton.value

                : submitButton.textContent)

            : "";



        if (submitButton) {

            submitButton.disabled = true;



            if (submitButton.tagName === "INPUT") {

                submitButton.value = "Signing in...";

            } else {

                submitButton.textContent = "Signing in...";

            }

        }



        try {

            const response = await fetch(API_URL, {

                method: "POST",

                headers: {

                    "Content-Type": "application/json",

                    "Accept": "application/json"

                },

                // UserController currently reads loginUser.getUsername().

                // Therefore send the entered email as "username".

                body: JSON.stringify({

                    username: emailValue,

                    password: passwordValue

                })

            });



            const responseText = await response.text();

            let result = {};



            if (responseText) {

                try {

                    result = JSON.parse(responseText);

                } catch {

                    result = { message: responseText };

                }

            }



            if (!response.ok) {

                if (response.status === 401 || response.status === 403) {

                    showMessage(

                        "Invalid email or password. Please try again.",

                        "error"

                    );

                } else if (response.status === 400) {

                    showMessage(

                        result.message || result.error ||

                        "The login request was rejected. Check the request and backend logs.",

                        "error"

                    );

                } else {

                    showMessage(

                        result.message || result.error ||

                        `Login failed (HTTP ${response.status}). Please try again.`,

                        "error"

                    );

                }



                console.error("Login failed:", response.status, result);

                return;

            }



            // Current controller returns a User object, not a JWT.

            const loggedInUser = result;



            if (!loggedInUser || !loggedInUser.id) {

                showMessage(

                    "The server response was incomplete. Please check the login API.",

                    "error"

                );

                console.error("Unexpected login response:", result);

                return;

            }



            // Customer login only.

            if (

                !loggedInUser.role ||

                loggedInUser.role.toUpperCase() !== "CUSTOMER"

            ) {

                showMessage(

                    "This account is not a customer account. Please use the correct login page.",

                    "error"

                );

                return;

            }



            // Store non-sensitive user information only.

            // Never store the password.

            const customerData = {

                id: loggedInUser.id,

                username: loggedInUser.username,

                email: loggedInUser.email || loggedInUser.username,

                role: loggedInUser.role

            };



            localStorage.setItem(

                "orgo_customer",

                JSON.stringify(customerData)

            );



            showMessage(

                "Login successful! Welcome back to ORGO.",

                "success"

            );



            // Keep this path if index.html is your intended landing page.

            window.setTimeout(() => {

                window.location.href = "/html/index.html";

            }, 1000);



        } catch (error) {

            console.error("Customer login request failed:", error);



            showMessage(

                "Cannot connect to the ORGO server. Make sure Spring Boot is running and try again.",

                "error"

            );



        } finally {

            if (submitButton) {

                submitButton.disabled = false;



                if (submitButton.tagName === "INPUT") {

                    submitButton.value = originalButtonText;

                } else {

                    submitButton.textContent = originalButtonText;

                }

            }

        }

    });



    // Forgot password.

    const forgotLink = document.getElementById("forgotPasswordLink");



    if (forgotLink) {

        forgotLink.addEventListener("click", event => {

            event.preventDefault();



            showMessage(

                "Forgot-password recovery will be available after the backend and email verification flow are connected.",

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
