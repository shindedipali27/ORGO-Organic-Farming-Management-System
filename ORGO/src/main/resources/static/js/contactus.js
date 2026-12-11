/* =========================================================
   ORGO CONTACT PAGE - ROLE-AWARE VALIDATION + BACKEND SUBMISSION
   Authenticated CUSTOMER / FARMER / ADMIN accounts only.
   ========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("orgo-contact-form");
    if (!form) return;

    const feedback = document.getElementById("contact-form-feedback");
    const message = document.getElementById("contact-message");
    const messageCount = document.getElementById("message-count");
    const subject = document.getElementById("contact-subject");
    const submitButton = form.querySelector('button[type="submit"]');
    const submitButtonOriginal = submitButton ? submitButton.innerHTML : "";

    const fields = [
        document.getElementById("contact-name"),
        document.getElementById("contact-email"),
        document.getElementById("contact-mobile"),
        subject,
        message
    ].filter(Boolean);

    const enquiryOptions = {
        CUSTOMER: [
            "Customer Support",
            "Product Enquiry",
            "Order & Delivery",
            "Payment / Checkout Issue",
            "Technical Issue",
            "Other"
        ],
        FARMER: [
            "Farmer Support",
            "Farm Profile Issue",
            "Crop Management",
            "Crop Recommendation",
            "Product Listing / Approval",
            "Orders & Earnings",
            "Organic Verification",
            "Technical Issue",
            "Other"
        ],
        ADMIN: [
            "Admin Support",
            "User / Farmer Management",
            "Platform Management",
            "Technical Issue",
            "Other"
        ]
    };

    let currentRole = null;

    const setError = (field, text) => {
        const error = document.querySelector(`[data-error-for="${field.id}"]`);
        field.classList.toggle("input-invalid", Boolean(text));
        field.setAttribute("aria-invalid", text ? "true" : "false");
        if (error) error.textContent = text || "";
    };

    const showFeedback = (text, type) => {
        if (!feedback) return;
        feedback.hidden = false;
        feedback.textContent = text;
        feedback.classList.remove("is-success", "is-error");
        feedback.classList.add(type === "success" ? "is-success" : "is-error");
        feedback.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    const normalizeRole = (user) => {
        let role = String(user && (user.role || user.userRole) || "")
            .replace(/^ROLE_/i, "")
            .trim()
            .toUpperCase();
        if (role === "USER") role = "CUSTOMER";
        return role;
    };

    const setRoleOptions = (role) => {
        subject.replaceChildren();
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = role
            ? "Select your enquiry type"
            : "Login to view enquiry types";
        subject.appendChild(placeholder);

        (enquiryOptions[role] || []).forEach((label) => {
            const option = document.createElement("option");
            option.value = label;
            option.textContent = label;
            subject.appendChild(option);
        });

        subject.disabled = !enquiryOptions[role];
        if (submitButton) submitButton.disabled = !enquiryOptions[role];
    };

    const loadAuthenticatedRole = async (preserveSelection = false) => {
        const previousSelection = preserveSelection ? subject.value : "";
        setRoleOptions(null);
        try {
            const response = await fetch("/api/users/me", {
                method: "GET",
                headers: { "Accept": "application/json" },
                credentials: "same-origin",
                cache: "no-store"
            });
            if (!response.ok) throw new Error("Please log in to contact ORGO support.");

            const user = await response.json();
            if (user.authenticated !== true) {
                throw new Error("Please log in to contact ORGO support.");
            }

            currentRole = normalizeRole(user);
            if (!enquiryOptions[currentRole]) {
                currentRole = null;
                throw new Error("Your account role cannot submit a contact enquiry.");
            }

            setRoleOptions(currentRole);
            if (previousSelection && enquiryOptions[currentRole].includes(previousSelection)) {
                subject.value = previousSelection;
            }
            return true;
        } catch (error) {
            currentRole = null;
            setRoleOptions(null);
            showFeedback(error.message || "Please log in to contact ORGO support.", "error");
            return false;
        }
    };

    const validateField = (field) => {
        const value = field.value.trim();
        let error = "";

        if (field.required && !value) {
            error = "This field is required.";
        } else if (field.id === "contact-name" && (value.length < 2 || value.length > 120)) {
            error = "Please enter a name between 2 and 120 characters.";
        } else if (field.id === "contact-email"
            && (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
            error = "Please enter a valid email address.";
        } else if (field.id === "contact-mobile" && !/^[6-9]\d{9}$/.test(value)) {
            error = "Enter a valid 10-digit Indian mobile number.";
        } else if (field.id === "contact-message" && (value.length < 10 || value.length > 1500)) {
            error = "Message must be between 10 and 1500 characters.";
        } else if (field.id === "contact-subject"
            && (!currentRole || !enquiryOptions[currentRole].includes(value))) {
            error = "Please select a valid enquiry type for your account.";
        }

        setError(field, error);
        return !error;
    };

    fields.forEach((field) => {
        field.addEventListener("blur", () => validateField(field));
        field.addEventListener("input", () => {
            if (field.classList.contains("input-invalid")) validateField(field);
            if (field === message && messageCount) {
                messageCount.textContent = String(message.value.length);
            }
            if (feedback && !feedback.hidden) feedback.hidden = true;
        });
        field.addEventListener("change", () => {
            if (field.classList.contains("input-invalid")) validateField(field);
        });
    });

    if (message && messageCount) {
        messageCount.textContent = String(message.value.length);
    }

    await loadAuthenticatedRole();

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        // Refresh the role from the server immediately before submission.
        const roleReady = await loadAuthenticatedRole(true);
        if (!roleReady) return;

        const valid = fields.map(validateField).every(Boolean);
        if (!valid) {
            showFeedback("Please correct the highlighted fields before submitting.", "error");
            const firstInvalid = fields.find((field) => field.getAttribute("aria-invalid") === "true");
            if (firstInvalid) firstInvalid.focus({ preventScroll: true });
            return;
        }

        const payload = {
            name: document.getElementById("contact-name").value.trim(),
            email: document.getElementById("contact-email").value.trim(),
            mobile: document.getElementById("contact-mobile").value.trim(),
            subject: subject.value.trim(),
            message: message.value.trim()
        };

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Sending...';
        }
        if (feedback) feedback.hidden = true;

        try {
            const response = await fetch("/api/contact-messages", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(payload)
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                const serverMessage = data.message || data.error || "We could not submit your message. Please try again.";
                throw new Error(serverMessage);
            }

            showFeedback(data.message || "Your message has been submitted successfully.", "success");
            form.reset();
            setRoleOptions(currentRole);
            fields.forEach((field) => setError(field, ""));
            if (messageCount) messageCount.textContent = "0";
        } catch (error) {
            showFeedback(error.message || "Unable to connect to ORGO right now. Please try again.", "error");
        } finally {
            if (submitButton) {
                submitButton.disabled = !currentRole;
                submitButton.innerHTML = submitButtonOriginal;
            }
        }
    });
});
