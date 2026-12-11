




(() => {
    "use strict";

    // ==========================================
    // ORGO ADMIN DASHBOARD
    // PART 1: SETUP, HELPERS AND API CONNECTION
    // ==========================================

    const API = {
        summary: "/api/admin/dashboard/summary",
        reports: "/api/admin/reports/summary",
        farmers: "/api/admin/farmers",
        customers: "/api/admin/customers",
        farms: "/api/admin/farms",
        crops: "/api/admin/crops",
        products: "/api/admin/products",
        verifications: "/api/organic-verifications",
        orders: "/api/admin/orders",
        reviews: "/api/admin/reviews",
        categories: "/api/admin/categories",
        guides: "/api/guides",
        notifications: "/api/notifications/mine",
        contactMessages: "/api/contact-messages"
    };

    const state = {
        activeSection: "overview",
        summary: {},

        data: {
            farmers: [],
            customers: [],
            farms: [],
            crops: [],
            products: [],
            verifications: [],
            orders: [],
            reviews: [],
            categories: [],
            guides: [],
            notifications: [],
            contactMessages: []
        },

        loaded: {},
        charts: {},
        pendingAction: null,
        pendingOrderStatusId: null,
        savingOrderStatus: false,
        notificationUnreadCount: 0
    };

    // ==========================================
    // DOM SELECTORS
    // ==========================================

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        Array.from(root.querySelectorAll(selector));

    // ==========================================
    // SECTION TITLES
    // ==========================================

    const sectionTitles = {
        overview: "Dashboard Overview",
        farmers: "Manage Farmers",
        customers: "Manage Customers",
        farms: "Farms & Crops",
        products: "Manage Products",
        verifications: "Organic Verification",
        orders: "Manage Orders",
        reviews: "Reviews & Ratings",
        categories: "Product Categories",
        guides: "Organic Farming Guides",
        reports: "Reports & Analytics",
        notifications: "Notifications",
        contactMessages: "Contact Messages"
    };

    // ==========================================
    // GENERAL HELPERS
    // ==========================================

    function getValue(object, ...keys) {
        for (const key of keys) {
            if (
                object &&
                object[key] !== undefined &&
                object[key] !== null &&
                object[key] !== ""
            ) {
                return object[key];
            }
        }

        return "";
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function formatNumber(value) {
        const number = Number(value ?? 0);

        return Number.isFinite(number)
            ? number.toLocaleString("en-IN")
            : "0";
    }

    function formatMoney(value) {
        const number = Number(value ?? 0);

        return Number.isFinite(number)
            ? number.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 2
            })
            : "₹0.00";
    }

    function formatDate(value) {
        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleDateString("en-IN");
    }

    // ==========================================
    // TOAST NOTIFICATIONS
    // ==========================================

    function showToast(message, type = "success") {
        let toast = $("#adminToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "adminToast";
            toast.className = "admin-toast";
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.dataset.type = type;
        toast.hidden = false;

        if (toast.hideTimer) {
            clearTimeout(toast.hideTimer);
        }

        toast.hideTimer = setTimeout(() => {
            toast.remove();
        }, 3500);
    }

    // ==========================================
    // CONNECTION BANNER
    // HTML ID: connectionBanner
    // ==========================================

    function setBanner(message, type = "info") {
        const banner = $("#connectionBanner");

        if (!banner) {
            return;
        }

        banner.replaceChildren();

        const icon = document.createElement("i");

        icon.className =
            type === "success"
                ? "fa-solid fa-circle-check"
                : type === "error"
                    ? "fa-solid fa-circle-exclamation"
                    : "fa-solid fa-circle-info";

        const text = document.createElement("span");
        text.textContent = message;

        banner.append(icon, text);
        banner.dataset.type = type;
    }

    // ==========================================
    // BACKEND REQUEST HELPER
    // ==========================================

    async function request(url, options = {}) {
        const config = {
            method: options.method || "GET",
            credentials: "same-origin",

            headers: {
                Accept: "application/json",
                ...(options.headers || {})
            }
        };

        if (options.body !== undefined) {
            config.headers["Content-Type"] = "application/json";
            config.body = JSON.stringify(options.body);
        }

        const response = await fetch(url, config);

        if (response.status === 204) {
            return null;
        }

        const contentType =
            response.headers.get("content-type") || "";

        const result = contentType.includes("application/json")
            ? await response.json()
            : await response.text();

        if (!response.ok) {
            let message = "";

            if (result && typeof result === "object") {
                message =
                    result.message ||
                    result.error ||
                    result.detail ||
                    "";
            } else {
                message = result;
            }

            throw new Error(
                message ||
                `${response.status} ${response.statusText}`
            );
        }

        return result;
    }

    // ==========================================
    // NORMALIZE API RESPONSE
    // Supports arrays and common wrappers.
    // ==========================================

    function unwrapResponse(result, key = "") {
        if (Array.isArray(result)) {
            return result;
        }

        if (!result || typeof result !== "object") {
            return [];
        }

        const possibleKeys = [
            "content",
            "data",
            "items",
            "records",
            key
        ];

        for (const name of possibleKeys) {
            if (name && Array.isArray(result[name])) {
                return result[name];
            }
        }

        return [];
    }

    // ==========================================
    // LOAD LIST DATA FROM BACKEND
    // ==========================================

    async function loadList(section, force = false) {
        if (!API[section]) {
            throw new Error(
                `API endpoint not configured: ${section}`
            );
        }

        if (state.loaded[section] && !force) {
            return state.data[section] || [];
        }

        const result = await request(API[section]);
        let records;
        if (section === "notifications") {
            records = Array.isArray(result?.notifications) ? result.notifications : unwrapResponse(result, section);
            state.notificationUnreadCount = Number(result?.unreadCount || 0);
            updateNotificationBell();
        } else {
            records = unwrapResponse(result, section);
        }

        state.data[section] = records;
        state.loaded[section] = true;

        return records;
    }

    // PART 1 ENDS HERE.
    // PART 2 CONTINUES IN THE SAME FILE.
	
	// ==========================================
	// PART 2: DASHBOARD SUMMARY AND CHARTS
	// ==========================================

	async function loadSummary() {
	    const result = await request(API.summary);

	    const data =
	        result?.data &&
	        typeof result.data === "object" &&
	        !Array.isArray(result.data)
	            ? result.data
	            : result;

	    if (!data || typeof data !== "object") {
	        throw new Error("Invalid dashboard summary response.");
	    }

	    state.summary = data;

	    const summaryCards = {
        totalFarmers: "#statFarmers",
        totalCustomers: "#statCustomers",
        totalProducts: "#statProducts",
        totalOrders: "#statOrders",
        deliveredSales: "#statSales"
    };

    Object.entries(summaryCards).forEach(([key, selector]) => {
        const element = $(selector);
        const value = key === "deliveredSales"
            ? (data.deliveredSales ?? data.totalSales)
            : data[key];
        if (!element || value == null) return;
        element.textContent = key === "deliveredSales"
            ? formatMoney(value)
            : formatNumber(value);
    });

    const salesValueElement = $("#statSales");
    if (salesValueElement) {
        salesValueElement.setAttribute("aria-label", "Delivered sales: " +
            formatMoney(data.deliveredSales ?? data.totalSales ?? 0));
        const salesCard = salesValueElement.closest(
            ".stat-card, .stat-card-item, .dashboard-stat, .stat-item, .overview-card"
        );
        const salesLabel = salesCard?.querySelector(
            "h2, h3, h4, .stat-title, .stat-label, .card-title, label"
        );
        if (salesLabel) salesLabel.textContent = "Delivered Sales";
    }

    updateOrderStatusSummary(data);
	    updateOrdersChart(data);

	    setBanner(
	        "Dashboard connected successfully.",
	        "success"
	    );

	    updateServiceStatus(
	        "serviceDashboardStatus",
	        "serviceDashboardDot",
	        "Connected",
	        "connected"
	    );

	    state.loaded.summary = true;

	    return data;
	}

	// ==========================================
	// ORDER STATUS SUMMARY
	// ==========================================

	function updateOrderStatusSummary(data) {
	    const container = $("#orderStatusSummary");

	    if (!container) {
	        return;
	    }

	    const statuses = [
        { label: "Placed", key: "placedOrders" },
        { label: "Confirmed", key: "confirmedOrders" },
        { label: "Packed", key: "packedOrders" },
        { label: "Shipped", key: "shippedOrders" },
        { label: "Out for Delivery", key: "outForDeliveryOrders" },
        { label: "Delivered", key: "deliveredOrders" },
        { label: "Cancelled", key: "cancelledOrders" }
    ];

    container.innerHTML = statuses.map(status => `
	        <div class="status-summary-item">
	            <span>${escapeHTML(status.label)}</span>
	            <strong>${formatNumber(data[status.key] ?? 0)}</strong>
	        </div>
	    `).join("");
	}

	// ==========================================
	// OVERVIEW ORDER CHART
	// ==========================================

	function updateOrdersChart(data) {
	    const canvas = $("#ordersChart");
	    const fallback = $("#ordersChartFallback");

	    if (!canvas) {
	        return;
	    }

	    if (typeof Chart === "undefined") {
	        if (fallback) {
	            fallback.hidden = false;
	            fallback.textContent =
	                "Chart.js is unavailable. Please check the script loading.";
	        }

	        return;
	    }

	    const labels = [
        "Placed", "Confirmed", "Packed", "Shipped",
        "Out for Delivery", "Delivered", "Cancelled"
    ];
    const values = [
        Number(data.placedOrders ?? 0),
        Number(data.confirmedOrders ?? 0),
        Number(data.packedOrders ?? 0),
        Number(data.shippedOrders ?? 0),
        Number(data.outForDeliveryOrders ?? 0),
        Number(data.deliveredOrders ?? 0),
        Number(data.cancelledOrders ?? 0)
    ];

    if (state.charts.overviewOrders) {
	        state.charts.overviewOrders.destroy();
	    }

	    state.charts.overviewOrders = new Chart(canvas, {
	        type: "doughnut",

	        data: {
	            labels,
	            datasets: [{
	                label: "Orders",
	                data: values,
	                borderWidth: 2,
	                hoverOffset: 6
	            }]
	        },

	        options: {
	            responsive: true,
	            maintainAspectRatio: false,

	            plugins: {
	                legend: {
	                    position: "bottom"
	                },

	                tooltip: {
	                    callbacks: {
	                        label(context) {
	                            return `${context.label}: ${context.raw}`;
	                        }
	                    }
	                }
	            }
	        }
	    });

	    if (fallback) {
	        fallback.hidden = true;
	    }
	}

	// ==========================================
	// SERVICE CONNECTION STATUS
	// ==========================================

	function updateServiceStatus(id, dotId, message, status) {
	    const statusElement = document.getElementById(id);
	    const dotElement = document.getElementById(dotId);

	    if (statusElement) {
	        statusElement.textContent = message;
	    }

	    if (dotElement) {
	        dotElement.classList.remove("good", "bad", "checking");

	        if (status === "connected") {
	            dotElement.classList.add("good");
	        } else if (status === "checking") {
	            dotElement.classList.add("checking");
	        } else {
	            dotElement.classList.add("bad");
	        }
	    }
	}

	// ==========================================
	// PENDING APPROVAL DETECTION
	// ==========================================

	function isPendingApproval(record, section) {
	    const status = String(
	        getValue(
	            record,
	            "approvalStatus",
	            "status",
	            "verificationStatus"
	        )
	    ).trim().toLowerCase();

	    if (section === "farmers" && record.organicVerified === true) {
	        return false;
	    }

	    if ([
	        "approved",
	        "active",
	        "verified",
	        "accepted",
	        "completed"
	    ].includes(status)) {
	        return false;
	    }

	    return [
	        "pending",
	        "unverified",
	        "awaiting approval",
	        "pending approval",
	        "under review",
	        "submitted"
	    ].includes(status) ||
	    (
	        section === "farmers" &&
	        record.organicVerified === false
	    );
	}

	// ==========================================
	// PENDING REVIEWS / NEEDS ATTENTION
	// HTML ID: attentionList
	// ==========================================

	function renderAttentionList() {
	    const container = $("#attentionList");

	    if (!container) {
	        return;
	    }

	    const farmersLoaded = state.loaded.farmers === true;
	    const productsLoaded = state.loaded.products === true;

	    if (!farmersLoaded && !productsLoaded) {
	        container.innerHTML = `
	            <div class="status-empty">
	                Could not load pending items. Check the Management APIs.
	            </div>
	        `;
	        return;
	    }

	    const attention = [];

	    if (farmersLoaded) {
	        state.data.farmers
	            .filter(record => isPendingApproval(record, "farmers"))
	            .slice(0, 3)
	            .forEach(record => {
	                attention.push({
	                    icon: "fa-tractor",
	                    title: "Farmer approval needed",
	                    detail:
	                        getValue(
	                            record,
	                            "fullName",
	                            "name",
	                            "farmerName",
	                            "username"
	                        ) ||
	                        `Farmer #${getValue(
	                            record,
	                            "id",
	                            "farmerId",
	                            "userId"
	                        ) || "—"}`,
	                    section: "farmers"
	                });
	            });
	    }

	    if (productsLoaded) {
	        state.data.products
	            .filter(record => isPendingApproval(record, "products"))
	            .slice(0, 3)
	            .forEach(record => {
	                attention.push({
	                    icon: "fa-box-open",
	                    title: "Product approval needed",
	                    detail:
	                        getValue(
	                            record,
	                            "productName",
	                            "name",
	                            "title"
	                        ) ||
	                        `Product #${getValue(
	                            record,
	                            "id",
	                            "productId"
	                        ) || "—"}`,
	                    section: "products"
	                });
	            });
	    }

	    const manageAllButton = container.closest(".panel")?.querySelector(".panel-heading [data-section]");
	    if (manageAllButton) {
	        manageAllButton.dataset.section = attention[0]?.section || "farmers";
	    }

	    if (!attention.length) {
	        container.innerHTML = `
	            <div class="status-empty">
	                No pending approvals found in the records currently loaded.
	            </div>
	        `;
	        return;
	    }

	    container.innerHTML = attention.slice(0, 5).map(item => `
	        <div class="attention-row">
	            <span class="attention-icon">
	                <i class="fa-solid ${escapeHTML(item.icon)}"></i>
	            </span>

	            <span>
	                <strong>${escapeHTML(item.title)}</strong>
	                <small>${escapeHTML(item.detail)}</small>
	            </span>

	            <button
	                type="button"
	                data-section="${escapeHTML(item.section)}">
	                Review
	            </button>
	        </div>
	    `).join("");
	}

	// ==========================================
	// MANAGEMENT API CONNECTION CHECK
	// ==========================================

	async function refreshOverviewServices() {
	    updateServiceStatus(
	        "serviceDashboardStatus",
	        "serviceDashboardDot",
	        "Checking",
	        "checking"
	    );

	    updateServiceStatus(
	        "serviceRecordsStatus",
	        "serviceRecordsDot",
	        "Checking",
	        "checking"
	    );

	    // Verify dashboard summary endpoint.
	    try {
	        await loadSummary();

	        updateServiceStatus(
	            "serviceDashboardStatus",
	            "serviceDashboardDot",
	            "Connected",
	            "connected"
	        );
	    } catch (error) {
	        console.error("Dashboard API check failed:", error);

	        updateServiceStatus(
	            "serviceDashboardStatus",
	            "serviceDashboardDot",
	            "Unavailable",
	            "unavailable"
	        );
	    }

	    // Test the existing management endpoints.
	    const sections = [
	        "farmers",
	        "customers",
	        "products",
	        "orders"
	    ];

	    const results = await Promise.allSettled(
	        sections.map(section => loadList(section, true))
	    );

	    const successCount = results.filter(
	        result => result.status === "fulfilled"
	    ).length;

	    results.forEach((result, index) => {
	        if (result.status === "rejected") {
	            state.loaded[sections[index]] = false;

	            console.error(
	                `${sections[index]} API check failed:`,
	                result.reason
	            );
	        }
	    });

	    if (successCount === sections.length) {
	        updateServiceStatus(
	            "serviceRecordsStatus",
	            "serviceRecordsDot",
	            "Connected",
	            "connected"
	        );
	    } else if (successCount > 0) {
	        updateServiceStatus(
	            "serviceRecordsStatus",
	            "serviceRecordsDot",
	            `Partial (${successCount}/${sections.length})`,
	            "unavailable"
	        );
	    } else {
	        updateServiceStatus(
	            "serviceRecordsStatus",
	            "serviceRecordsDot",
	            "Unavailable",
	            "unavailable"
	        );
	    }

	    updateCounts();
	    renderAttentionList();
	}

	// ==========================================
	// NAVIGATION BADGE COUNTS
	// ==========================================

	function updateCounts() {
	    const countSelectors = {
	        farmers: "#pendingFarmerBadge",
		    };

	    Object.entries(countSelectors).forEach(([section, selector]) => {
	        const element = $(selector);

	        if (!element || state.loaded[section] !== true) {
	            return;
	        }

	        const records = state.data[section] || [];

	        const pending = records.filter(record =>
	            isPendingApproval(record, section)
	        );

	        element.textContent = formatNumber(pending.length);
	    });
	}

	// ==========================================
	// REFRESH SUMMARY
	// ==========================================

	async function refreshSummary() {
	    try {
	        state.loaded.summary = false;

	        await loadSummary();

	        showToast("Dashboard summary refreshed.");

	    } catch (error) {
	        console.error(
	            "Dashboard summary refresh failed:",
	            error
	        );

	        setBanner(
	            `Could not refresh dashboard: ${error.message}`,
	            "error"
	        );

	        showToast(
	            error.message || "Dashboard refresh failed.",
	            "error"
	        );
	    }
	}

	// PART 2 ENDS HERE.
	// PART 3 CONTINUES IN THE SAME FILE.
	
	// ==========================================
	// PART 3: MANAGEMENT TABLES AND NAVIGATION
	// ==========================================

	function createBadge(status) {
	    const safeStatus = String(status || "Unknown");
	    const cssStatus = safeStatus
	        .toLowerCase()
	        .replace(/[^a-z0-9]+/g, "-");

	    return `
	        <span class="status-badge status-${escapeHTML(cssStatus)}">
	            ${escapeHTML(safeStatus)}
	        </span>
	    `;
	}

	function createActionButton(action, id, label, icon, type = "") {
	    return `
	        <button
	            type="button"
	            class="action-btn ${escapeHTML(type)}"
	            data-action="${escapeHTML(action)}"
	            data-id="${escapeHTML(id)}"
	            title="${escapeHTML(label)}"
	            aria-label="${escapeHTML(label)}">
	            <i class="${escapeHTML(icon)}"></i>
	        </button>
	    `;
	}

	function emptyTableRow(columns, message = "No records found.") {
	    return `
	        <tr>
	            <td colspan="${columns}" class="table-empty">
	                ${escapeHTML(message)}
	            </td>
	        </tr>
	    `;
	}

	function personCell(name, detail = "") {
	    return `
	        <div class="admin-person">
	            <strong>${escapeHTML(name || "—")}</strong>
	            ${detail
	                ? `<small>${escapeHTML(detail)}</small>`
	                : ""}
	        </div>
	    `;
	}

	// ==========================================
	// RENDER MANAGEMENT TABLES
	// ==========================================

	function renderTable(section, records) {
	    const tableSelectors = {
	        farmers: "#farmersTable",
	        customers: "#customersTable",
	        farms: "#farmsTable",
	        crops: "#cropsTable",
	        products: "#productsTable",
	        verifications: "#verificationsTable",
	        orders: "#ordersTable",
	        reviews: "#reviewsTable",
	        categories: "#categoriesTable",
	        guides: "#guidesTable",
	        contactMessages: "#contactMessagesTable"
	    };

	    const tbody = $(tableSelectors[section]);

	    if (!tbody) {
	        if (section === "notifications") {
	            renderNotifications(records);
	        }
	        return;
	    }

	    const columns = {
	        farmers: 5,
	        customers: 5,
	        farms: 6,
	        crops: 7,
	        products: 7,
	        verifications: 7,
	        orders: 7,
	        reviews: 6,
	        categories: 3,
	        guides: 4,
	        contactMessages: 7
	    };

	    if (!Array.isArray(records) || records.length === 0) {
	        tbody.innerHTML = emptyTableRow(
	            columns[section] || 5
	        );
	        updateTableFooter(section, 0);
	        return;
	    }

	    switch (section) {
	        case "farmers":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "farmerId", "userId");
	                const name = getValue(record, "name", "fullName", "farmerName", "username");
	                const email = getValue(record, "email");
	                const rawStatus = getValue(record, "status", "approvalStatus");
	                const status = String(rawStatus || "PENDING").trim().toUpperCase();
	                const isPending = !rawStatus || status === "PENDING" || status === "UNVERIFIED";
	                const buttons = [];

	                // Null/blank status records are treated as Pending for admin review.
	                if (isPending) {
	                    buttons.push(
	                        createActionButton("approve-farmer", id, "Approve farmer", "fa-solid fa-check", "success"),
	                        createActionButton("reject-farmer", id, "Reject farmer", "fa-solid fa-xmark", "danger")
	                    );
	                }

	                // Keep the existing block flow; blocked farmers can be restored

	                // through the existing approve endpoint (it sets status to APPROVED).

	                if (status === "BLOCKED") {

	                    buttons.push(createActionButton("unblock-farmer", id, "Unblock farmer", "fa-solid fa-unlock", "success"));

	                } else if (status !== "DELETED") {

	                    buttons.push(createActionButton("block-farmer", id, "Block farmer", "fa-solid fa-ban", "danger"));

	                }
	                buttons.push(createActionButton("delete-farmer", id, "Delete farmer", "fa-solid fa-trash", "danger"));

	                return `
	                    <tr>
	                        <td>${personCell(name, email)}</td>
	                        <td>${escapeHTML(getValue(record, "phone", "phoneNumber", "mobile") || "—")}</td>
	                        <td>${escapeHTML(getValue(record, "location", "address", "village") || "—")}</td>
	                        <td>${createBadge(rawStatus || "Pending")}</td>
	                        <td><div class="table-actions">${buttons.join("")}</div></td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "customers":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(
	                    record, "id", "customerId", "userId"
	                );

	                return `
	                    <tr>
	                        <td>${personCell(
	                            getValue(
	                                record,
	                                "name",
	                                "fullName",
	                                "username"
	                            )
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "email") || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "phone",
	                                "phoneNumber",
	                                "mobile"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "location",
	                                "address"
	                            ) || "—"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${createActionButton(
	                                    "delete-customer",
	                                    id,
	                                    "Delete customer",
	                                    "fa-solid fa-trash",
	                                    "danger"
	                                )}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "farms":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "farmId");

	                return `
	                    <tr>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "farmName",
	                                "name",
	                                "title"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "farmerId", "userId") || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "location",
	                                "address",
	                                "village"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "area",
	                                "farmArea",
	                                "size"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "farmingMethod",
	                                "method"
	                            ) || "—"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${createActionButton(
	                                    "delete-farm",
	                                    id,
	                                    "Delete farm",
	                                    "fa-solid fa-trash",
	                                    "danger"
	                                )}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "crops":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "cropId");

	                return `
	                    <tr>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "cropName",
	                                "name",
	                                "title"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "farmName") ||
                                getValue(record.farm, "farmName", "name") ||
                                getValue(
                                    state.data.farms.find(farm =>
                                        String(getValue(farm, "id", "farmId")) ===
                                        String(getValue(record, "farmId") || getValue(record.farm, "id", "farmId"))
                                    ),
                                    "farmName", "name"
                                ) ||
                                getValue(record, "farmId") ||
                                "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "area", "cropArea") || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "soilType", "soil") || "—"
	                        )} / ${escapeHTML(
	                            getValue(record, "waterAvailability", "waterSource", "water") || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "expectedHarvest", "expectedHarvestDate", "harvestDate") || "—"
	                        )}</td>
	                        <td>${createBadge(
	                            getValue(record, "status") || "Planned"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${createActionButton(
	                                    "delete-crop",
	                                    id,
	                                    "Delete crop",
	                                    "fa-solid fa-trash",
	                                    "danger"
	                                )}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "verifications":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "verificationId");
	                const name = getValue(record, "documentName", "document_name", "fileName", "filename") || "Certification document";
	                const rawPath = getValue(record, "documentPath", "document_path", "filePath", "path");
	                const path = String(rawPath || "").replace(/\\/g, "/");
	                const safePath = path && !/^javascript:/i.test(path) ? (path.startsWith("/") || /^https?:\/\//i.test(path) ? path : `/${path}`) : "";
	                const status = String(getValue(record, "status", "approvalStatus") || "PENDING").toUpperCase();
	                const submitted = getValue(record, "submittedAt", "submitted_at", "createdAt", "created_at");
	                const actions = [];
	                if (safePath) actions.push(`<a class="action-btn" href="${escapeHTML(safePath)}" target="_blank" rel="noopener noreferrer" title="View certificate" aria-label="View certificate"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>`);
	                if (status === "PENDING") {
	                    actions.push(createActionButton("approve-verification", id, "Approve certificate", "fa-solid fa-check", "success"));
	                    actions.push(createActionButton("reject-verification", id, "Reject certificate", "fa-solid fa-xmark", "danger"));
	                }
	                return `<tr>
	                    <td>${personCell(name, safePath ? "Open document in new tab" : "File path unavailable")}</td>
	                    <td>${escapeHTML((() => {
	                        const farmerId = getValue(record, "farmerId", "farmer_id");
	                        if (!farmerId) return "—";
	                        const farmer = (state.data.farmers || []).find(item =>
	                            String(getValue(item, "id", "farmerId")) === String(farmerId)
	                        );
	                        return farmer
	                            ? (getValue(farmer, "fullName", "name", "farmerName") || `Farmer #${farmerId}`)
	                            : `Farmer #${farmerId}`;
	                    })())}</td>
	                    <td>${escapeHTML((() => {
	                        const productId = getValue(record, "productId", "product_id");
	                        if (!productId) return "—";
	                        const product = (state.data.products || []).find(item =>
	                            String(getValue(item, "id", "productId")) === String(productId)
	                        );
	                        return product
	                            ? (getValue(product, "productName", "name", "title") || `Product #${productId}`)
	                            : `Product #${productId}`;
	                    })())}</td>
	                    <td>${escapeHTML(formatDate(submitted))}</td>
	                    <td>${escapeHTML(getValue(record, "remarks") || "—")}</td>
	                    <td>${createBadge(status)}</td>
	                    <td><div class="table-actions">${actions.join("") || "—"}</div></td>
	                </tr>`;
	            }).join("");
	            break;

	        case "products":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "productId");
	                const status = getValue(
	                    record, "approvalStatus", "status"
	                ) || "Pending";

	                const buttons = [];

	                if (String(status).toLowerCase() === "pending") {
	                    buttons.push(
	                        createActionButton(
	                            "approve-product",
	                            id,
	                            "Approve product",
	                            "fa-solid fa-check",
	                            "success"
	                        ),
	                        createActionButton(
	                            "reject-product",
	                            id,
	                            "Reject product",
	                            "fa-solid fa-xmark",
	                            "danger"
	                        )
	                    );
	                }

	                buttons.push(
	                    createActionButton(
	                        "delete-product",
	                        id,
	                        "Delete product",
	                        "fa-solid fa-trash",
	                        "danger"
	                    )
	                );

	                return `
	                    <tr>
	                        <td>${personCell(
	                            getValue(
	                                record,
	                                "name",
	                                "productName",
	                                "title"
	                            ),
	                            ""
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "categoryName",
	                                "category"
	                            ) || "—"
	                        )}</td>
	                        <td>${formatMoney(
	                            getValue(record, "price", "sellingPrice")
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "stock",
	                                "quantity",
	                                "availableQuantity"
	                            ) || "—"
	                        )}</td>
	                        <td>${createBadge(status)}</td>
	                        <td>${escapeHTML(
	                            getValue(record, "farmerName", "sellerName") ||
                            getValue(record.farmer, "fullName", "name", "username") ||
                            getValue(record.farmer, "farmName") ||
                            "—"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${buttons.join("")}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "orders":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "orderId");
	                const status = getValue(
	                    record, "status", "orderStatus"
	                ) || "Placed";

	                const normalizedStatus = String(status).trim().toUpperCase();
	                // Keep the row action aligned with the backend OrderStatusRules.
                // The backend uses OUT_FOR_DELIVERY -> DELIVERED (not SHIPPED -> DELIVERED).
                const nextStatus = {
                    PLACED: "CONFIRMED",
                    CONFIRMED: "PACKED",
                    PACKED: "SHIPPED",
                    SHIPPED: "OUT_FOR_DELIVERY",
                    OUT_FOR_DELIVERY: "DELIVERED"
                };

                const next = nextStatus[normalizedStatus];

	                return `
	                    <tr>
	                        <td>#${escapeHTML(id || "—")}</td>
	                        <td>${escapeHTML(
                            getValue(record, "customerName", "userName", "customerEmail") ||
                            (state.data.customers || []).find(customer =>
                                String(getValue(customer, "id", "customerId")) === String(
                                    getValue(record, "customerId", "customer_id") || record.customer?.id || record.customer?.user?.id || ""
                                )
                            )?.fullName ||
                            getValue(record, "customerId", "customer_id") || record.customer?.id || record.customer?.user?.id || "—"
                        )}</td>
	                        <td>${formatDate(
	                            getValue(
	                                record,
	                                "orderDate",
	                                "createdAt",
	                                "date"
	                            )
	                        )}</td>
	                        <td>${formatMoney(
	                            getValue(
	                                record,
	                                "totalAmount",
	                                "total",
	                                "amount",
	                                "orderTotal"
	                            )
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "paymentMethod",
	                                "paymentStatus",
	                                "paymentType"
	                            ) || "—"
	                        )}</td>
	                        <td>${createBadge(status)}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${next ? createActionButton(
	                                    "update-order-status",
	                                    id,
	                                    `Mark order ${next}`,
	                                    "fa-solid fa-arrow-right",
	                                    "success"
	                                ) : ""}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "reviews": {
            const customers = Array.isArray(state.data.customers) ? state.data.customers : [];
            const customerById = new Map(customers.map(customer => [
                String(getValue(customer, "id", "customerId")), customer
            ]));
            tbody.innerHTML = records.map(record => {
                const id = getValue(record, "id", "reviewId");
                const productId = getValue(record, "productId") ||
                    getValue(record.product, "id", "productId") || "—";
                const customerId = getValue(record, "customerId", "customer_id") ||
                    getValue(record.customer, "id", "customerId") || "";
                const customer = record.customer || customerById.get(String(customerId));
                const customerName = getValue(customer, "fullName", "name", "username") ||
                    getValue(record, "customerName", "fullName", "username") ||
                    (customerId ? `Customer #${customerId}` : "—");
                const rating = getValue(record, "rating", "stars");
                const comment = getValue(record, "comment", "review", "message");

                return `
                    <tr>
                        <td>#${escapeHTML(id || "—")}</td>
                        <td>${escapeHTML(productId)}</td>
                        <td>${escapeHTML(customerName)}</td>
                        <td>${rating !== "" ? `${escapeHTML(rating)} / 5` : "—"}</td>
                        <td class="review-comment-cell">${escapeHTML(comment || "—")}</td>
                        <td>
                            <div class="table-actions">
                                ${createActionButton(
                                    "delete-review",
                                    id,
                                    "Delete review",
                                    "fa-solid fa-trash",
                                    "danger"
                                )}
                            </div>
                        </td>
                    </tr>
                `;
            }).join("");
            break;
        }

	        case "categories":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "categoryId");

	                return `
	                    <tr>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "name",
	                                "categoryName",
	                                "title"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "description"
	                            ) || "—"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${createActionButton(
	                                    "delete-category",
	                                    id,
	                                    "Delete category",
	                                    "fa-solid fa-trash",
	                                    "danger"
	                                )}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "guides":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id", "guideId");

	                return `
	                    <tr>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "title",
	                                "name"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "category",
	                                "topic"
	                            ) || "—"
	                        )}</td>
	                        <td>${escapeHTML(
	                            getValue(
	                                record,
	                                "author",
	                                "createdBy"
	                            ) || "—"
	                        )}</td>
	                        <td>
	                            <div class="table-actions">
	                                ${createActionButton(
	                                    "delete-guide",
	                                    id,
	                                    "Delete guide",
	                                    "fa-solid fa-trash",
	                                    "danger"
	                                )}
	                            </div>
	                        </td>
	                    </tr>
	                `;
	            }).join("");
	            break;

	        case "contactMessages":
	            tbody.innerHTML = records.map(record => {
	                const id = getValue(record, "id");
	                const status = String(getValue(record, "status") || "NEW").toUpperCase();
	                const name = getValue(record, "name") || "—";
	                const email = getValue(record, "email") || "—";
	                const mobile = getValue(record, "mobile") || "—";
	                const subject = getValue(record, "subject") || "—";
	                const senderRole = String(getValue(record, "role") || "—").toUpperCase();
	                const message = getValue(record, "message") || "—";
	                const createdAt = getValue(record, "createdAt");
	                return `
	                    <tr>
	                        <td><div class="person-cell"><span class="person-avatar"><i class="fa-regular fa-user"></i></span><span><strong>${escapeHTML(name)}</strong><small>#${escapeHTML(id)}</small></span></div></td>
	                        <td><strong>${escapeHTML(email)}</strong><small style="display:block;margin-top:4px">${escapeHTML(mobile)}</small></td>
	                        <td><strong>${escapeHTML(subject)}</strong><small style="display:block;margin-top:4px">${escapeHTML(senderRole)}</small></td>
	                        <td class="contact-message-cell">${escapeHTML(message)}</td>
	                        <td>${escapeHTML(formatDate(createdAt))}</td>
	                        <td>${createBadge(status)}</td>
	                        <td><select class="inline-select contact-message-status" data-contact-message-id="${escapeHTML(id)}" data-previous-status="${escapeHTML(status)}" aria-label="Update status for message ${escapeHTML(id)}">
	                            <option value="NEW" ${status === "NEW" ? "selected" : ""}>New / Unread</option>
	                            <option value="READ" ${status === "READ" ? "selected" : ""}>Read</option>
	                            <option value="RESOLVED" ${status === "RESOLVED" ? "selected" : ""}>Resolved</option>
	                        </select></td>
	                    </tr>`;
	            }).join("");
	            break;

	        default:
	            tbody.innerHTML = emptyTableRow(
	                columns[section] || 5,
	                "This section has no table renderer yet."
	            );
	    }

	    updateTableFooter(section, records.length);
	}

	// ==========================================
	// TABLE FOOTER
	// ==========================================

	function updateTableFooter(section, count) {
	    const footerSelectors = {
	        farmers: "#farmersFooter",
	        customers: "#customersFooter",
	        farms: "#farmsFooter",
	        crops: "#cropsFooter",
	        products: "#productsFooter",
	        verifications: "#verificationsFooter",
	        orders: "#ordersFooter",
	        reviews: "#reviewsFooter",
	        categories: "#categoriesCount",
	        guides: "#guidesFooter",
	        contactMessages: "#contactMessagesFooter"
	    };

	    const footer = $(footerSelectors[section]);

	    if (footer) {
	        footer.textContent = section === "orders"
	            ? `${formatNumber(count)} order${count === 1 ? "" : "s"} loaded`
	            : section === "contactMessages"
	                ? `${formatNumber(count)} contact message${count === 1 ? "" : "s"} loaded`
	                : formatNumber(count);
	    }
	}

	// ==========================================
	// NOTIFICATIONS
	// ==========================================

	function updateNotificationBell() {
	    const bell = $(".notification-trigger");
	    if (!bell) return;
	    let badge = bell.querySelector(".nav-notification-count");
	    if (!badge) {
	        badge = document.createElement("span");
	        badge.className = "nav-notification-count";
	        bell.appendChild(badge);
	    }
	    const count = Math.max(0, Number(state.notificationUnreadCount || 0));
	    badge.textContent = count > 99 ? "99+" : String(count);
	    badge.hidden = count === 0;
	    bell.setAttribute("aria-label", count ? `Open notifications, ${count} unread` : "Open notifications");
	}

	function renderNotifications(records) {
	    const container = $("#notificationsList, #notificationsContainer, #notificationList");
	    if (!container) return;
	    if (!Array.isArray(records) || records.length === 0) {
	        container.innerHTML = '<div class="status-empty">No notifications found.</div>';
	        updateNotificationBell();
	        return;
	    }
	    container.innerHTML = records.slice().sort((a, b) => Number(b.id || 0) - Number(a.id || 0)).map(record => {
	        const id = getValue(record, "id", "notificationId");
	        const isRead = Boolean(record.read ?? record.isRead);
	        const title = getValue(record, "title") || "Notification";
	        const message = getValue(record, "message", "content");
	        const type = getValue(record, "type");
	        return `
	            <article class="notification-row ${isRead ? "is-read" : "is-unread"}">
	                <div class="notification-icon"><i class="fa-regular fa-bell"></i></div>
	                <div class="notification-content">
	                    <div class="notification-title-line"><strong>${escapeHTML(title)}</strong>${createBadge(isRead ? "Read" : "Unread")}</div>
	                    ${message ? `<p>${escapeHTML(message)}</p>` : ""}
	                    ${type ? `<small>${escapeHTML(String(type).replaceAll("_", " "))}</small>` : ""}
	                </div>
	                <div class="table-actions">
	                    ${!isRead ? `<button class="mini-button approve" type="button" data-action="mark-notification-read" data-id="${escapeHTML(id)}" title="Mark as read" aria-label="Mark notification as read"><i class="fa-solid fa-check"></i></button>` : ""}
	                    ${createActionButton("delete-notification", id, "Delete notification", "fa-solid fa-trash", "danger")}
	                </div>
	            </article>`;
	    }).join("");
	    updateNotificationBell();
	}

	// ==========================================
	// LOAD SECTION DATA
	// ==========================================

	async function loadSectionData(section, force = false) {
        // Farms & Crops contains two independently backed tables.
        if (section === "farms") {
            const results = await Promise.allSettled([
                loadList("farms", force),
                loadList("crops", force)
            ]);
            const farmResult = results[0];
            const cropResult = results[1];

            if (farmResult.status === "fulfilled") {
                state.data.farms = farmResult.value;
                state.loaded.farms = true;
                renderTable("farms", farmResult.value);
            } else {
                console.error("Could not load farms:", farmResult.reason);
                renderTable("farms", []);
                showToast(`Could not load farms: ${farmResult.reason?.message || "Request failed"}`, "error");
            }

            if (cropResult.status === "fulfilled") {
                state.data.crops = cropResult.value;
                state.loaded.crops = true;
                renderTable("crops", cropResult.value);
            } else {
                console.error("Could not load crops:", cropResult.reason);
                renderTable("crops", []);
                showToast(`Could not load crops: ${cropResult.reason?.message || "Request failed"}`, "error");
            }
            updateCounts();
            return;
        }

	    if (section === "overview") {
	        if (force || !state.loaded.summary) {
	            await loadSummary();
	            state.loaded.summary = true;
	        }
	        return;
	    }

	    if (section === "reports") {
	        await loadReports();
	        return;
	    }

	    if (!Object.prototype.hasOwnProperty.call(
	        state.data,
	        section
	    )) {
	        console.warn("Unknown dashboard section:", section);
	        return;
	    }

	    try {
	        const records = await loadList(section, force);
        if (section === "reviews") {
            // Customer names are supporting data; keep reviews usable if this request fails.
            try {
                if (force || !state.loaded.customers) await loadList("customers", force);
            } catch (customerError) {
                console.warn("Customer names unavailable for Reviews; showing customer IDs.", customerError);
            }
        }
        if (section === "orders") {
            // Customer names are supporting data; keep orders usable if this request fails.
            try {
                if (force || !state.loaded.customers) await loadList("customers", force);
            } catch (customerError) {
                console.warn("Customer names unavailable for Orders; showing customer IDs.", customerError);
            }
        }
	        if (section === "verifications") {
	            const related = await Promise.allSettled([
	                loadList("farmers"),
	                loadList("products")
	            ]);
	            if (related[0].status === "fulfilled") state.data.farmers = related[0].value;
	            if (related[1].status === "fulfilled") state.data.products = related[1].value;
	        }
	        renderTable(section, records);
        if (section === "contactMessages") {
            const query = String($("#contactMessagesSearch")?.value || "").trim().toLowerCase();
            const selected = String($("#contactMessagesFilter")?.value || "all").toUpperCase();
            $$("#contactMessagesTable tr").forEach(row => {
                if (row.querySelector(".table-empty")) { row.hidden = false; return; }
                const rowStatus = String(row.children[5]?.textContent || "").trim().toUpperCase();
                row.hidden = !(row.textContent.toLowerCase().includes(query) && (selected === "ALL" || rowStatus === selected));
            });
        }
        if (section === "reviews") {
            const searchText = String($("#reviewsSearch")?.value || "").trim().toLowerCase();
            $$("#reviewsTable tr").forEach(row => {
                const isPlaceholder = row.querySelector(".table-empty");
                row.hidden = !isPlaceholder && Boolean(searchText) &&
                    !row.textContent.toLowerCase().includes(searchText);
            });
        }
	        if (section === "farmers") applyFarmerFilters();
	        if (section === "verifications") {
	            const searchText = String($("#verificationsSearch")?.value || "").trim().toLowerCase();
	            const selected = String($("#verificationsFilter")?.value || "all").toUpperCase();
	            $$("#verificationsTable tr").forEach(row => {
	                const matchesSearch = !searchText || row.textContent.toLowerCase().includes(searchText);
	                const status = row.children[5]?.textContent?.trim().toUpperCase() || "";
	                row.hidden = !(matchesSearch && (selected === "ALL" || status === selected));
	            });
	        }
	        updateCounts();
	    } catch (error) {
	        console.error(`Could not load ${section}:`, error);

        // Do not make a failed Reviews API request look like an empty database.
        if (section === "reviews") {
            const tbody = $("#reviewsTable");
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="6" class="table-empty">Could not load reviews: ${escapeHTML(error.message || "Request failed")}. Use Refresh list to try again.</td></tr>`;
            }
            const footer = $("#reviewsFooter");
            if (footer) footer.textContent = "Reviews could not be loaded";
        } else if (section === "contactMessages") {
            const tbody = $("#contactMessagesTable");
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="7" class="table-empty">Could not load contact messages: ${escapeHTML(error.message || "Request failed")}. Use Refresh messages to try again.</td></tr>`;
            }
            const footer = $("#contactMessagesFooter");
            if (footer) footer.textContent = "Contact messages could not be loaded";
        } else {
            renderTable(section, []);
        }

	        showToast(
	            `Could not load ${section}: ${error.message}`,
	            "error"
	        );
	    }
	}

	// ==========================================
	// DASHBOARD SECTION NAVIGATION
	// ==========================================

	function openSection(section) {
	    if (!sectionTitles[section]) {
	        console.warn("Unknown section:", section);
	        return;
	    }

	    state.activeSection = section;

	    $$(".dashboard-section").forEach(element => {
	        const isActive = element.id === `section-${section}`;

	        element.classList.toggle("active", isActive);
	        element.hidden = !isActive;
	    });

	    $$(".side-link").forEach(button => {
	        const isActive = button.dataset.section === section;

	        button.classList.toggle("active", isActive);

	        if (isActive) {
	            button.setAttribute("aria-current", "page");
	        } else {
	            button.removeAttribute("aria-current");
	        }
	    });

	    const title = $("#topbarSectionTitle");

	    if (title) {
	        title.textContent = sectionTitles[section];
	    }

	    loadSectionData(section).catch(error => {
	        console.error("Section loading failed:", error);
	    });
	}

	// ==========================================
	// FARMERS SEARCH, STATUS FILTER AND REFRESH
	// ==========================================

	function applyFarmerFilters() {
	    const tbody = $("#farmersTable");
	    if (!tbody) return;

	    const search = String($("#farmersSearch")?.value || "").trim().toLowerCase();
	    const selectedStatus = String($("#farmersFilter")?.value || "all").trim().toLowerCase();

	    $$ ("tr", tbody).forEach(row => {
	        if (row.querySelector(".table-empty")) {
	            row.hidden = false;
	            return;
	        }
	        const rowText = row.textContent.toLowerCase();
	        const statusText = String(row.children[3]?.textContent || "").trim().toLowerCase().replace(/[ _-]+/g, " ");
        const normalizedFilter = selectedStatus.replace(/[ _-]+/g, " ");
	        const matchesSearch = !search || rowText.includes(search);
	        let matchesStatus = true;
	        if (selectedStatus !== "all") {
	            matchesStatus = selectedStatus === "pending"
	                ? statusText.includes("pending") || statusText.includes("unverified")
	                : statusText === selectedStatus;
	        }
	        row.hidden = !(matchesSearch && matchesStatus);
	    });
	}

    function filterTableForSection(section, query) {
        const selectors = { guides: "#guidesTable" };
        const tbody = $(selectors[section]);
        if (!tbody) return;
        const searchText = String(query || "").trim().toLowerCase();
        $$("tr", tbody).forEach(row => {
            if (row.querySelector(".table-empty")) { row.hidden = false; return; }
            row.hidden = Boolean(searchText) && !row.textContent.toLowerCase().includes(searchText);
        });
    }

	// PRODUCTS SEARCH + APPROVAL FILTER
	function applyProductFilters() {
	    const tbody = $("#productsTable");
	    if (!tbody) return;
	    const search = String($("#productsSearch")?.value || "").trim().toLowerCase();
	    const selectedStatus = String($("#productsFilter")?.value || "all").trim().toLowerCase();
	    $$("tr", tbody).forEach(row => {
	        if (row.querySelector(".table-empty")) { row.hidden = false; return; }
	        const rowText = row.textContent.toLowerCase();
	        const statusText = String(row.children[4]?.textContent || "").trim().toLowerCase();
	        const matchesSearch = !search || rowText.includes(search);
	        const matchesStatus = selectedStatus === "all" || statusText.includes(selectedStatus);
	        row.hidden = !(matchesSearch && matchesStatus);
	    });
	}

	// SEARCH / TABLE FILTER
	// ==========================================

	function filterTable(query) {
	    const tableSelectors = {
	        farmers: "#farmersTable",
	        customers: "#customersTable",
	        farms: "#farmsTable",
	        crops: "#cropsTable",
	        products: "#productsTable",
	        orders: "#ordersTable",
	        reviews: "#reviewsTable",
	        categories: "#categoriesTable",
	        guides: "#guidesTable",
	        contactMessages: "#contactMessagesTable"
	    };

	    const tbody = $(tableSelectors[state.activeSection]);

	    if (!tbody) return;

	    const searchText = String(query || "")
	        .trim()
	        .toLowerCase();

	    $$("tr", tbody).forEach(row => {
	        row.hidden = Boolean(searchText) &&
	            !row.textContent.toLowerCase().includes(searchText);
	    });
	}

	// PART 3 ENDS HERE.
	// PART 4 CONTINUES IN THE SAME FILE.
	
	    // ==========================================
	    // PART 4: REPORTS, ACTIONS, EVENTS & INIT
	    // ==========================================

	    // ==========================================
	    // REPORTS AND ANALYTICS
	    // ==========================================

	    async function loadReports() {
	        try {
	            const result = await request(API.reports);
	            const data = result?.data && typeof result.data === "object"
	                ? result.data
	                : result;

	            if (!data || typeof data !== "object" || Array.isArray(data)) {
	                throw new Error("Invalid reports response.");
	            }

	            // Keep selectors aligned with the Reports section in admin-dashboard.html.
	            const reportCards = {
	                totalOrders: "#reportOrders",
	                totalSales: "#reportSales",
	                placedOrders: "#reportPlaced",
	                deliveredOrders: "#reportDelivered"
	            };

	            Object.entries(reportCards).forEach(([key, selector]) => {
	                const element = $(selector);
	                if (!element) return;
	                if (data[key] == null) {
	                    element.textContent = "—";
	                    return;
	                }
	                element.textContent = key === "totalSales"
	                    ? formatMoney(data[key])
	                    : formatNumber(data[key]);
	            });

	            const orderCanvas = $("#reportChart");
	            const chartFallback = $("#reportChartFallback");
	            const statusItems = [
	                ["Placed", "placedOrders"],
	                ["Confirmed", "confirmedOrders"],
	                ["Packed", "packedOrders"],
	                ["Shipped", "shippedOrders"],
	                ["Out for delivery", "outForDeliveryOrders"],
	                ["Delivered", "deliveredOrders"],
	                ["Cancelled", "cancelledOrders"]
	            ];
	            const statusValues = statusItems.map(([, key]) => Number(data[key] ?? 0));
	            const hasStatusData = statusValues.some(value => Number.isFinite(value) && value > 0);

	            if (orderCanvas && typeof Chart !== "undefined" && hasStatusData) {
	                state.charts.reportsOrders?.destroy();
	                state.charts.reportsOrders = new Chart(orderCanvas, {
	                    type: "doughnut",
	                    data: {
	                        labels: statusItems.map(([label]) => label),
	                        datasets: [{ data: statusValues }]
	                    },
	                    options: {
	                        responsive: true,
	                        maintainAspectRatio: false,
	                        plugins: { legend: { position: "bottom" } }
	                    }
	                });
	                chartFallback?.classList.add("hidden");
	            } else {
	                state.charts.reportsOrders?.destroy();
	                state.charts.reportsOrders = null;
	                if (chartFallback) {
	                    chartFallback.textContent = typeof Chart === "undefined"
	                        ? "Chart library is unavailable. Refresh the page to try again."
	                        : "No order status data is available yet.";
	                    chartFallback.classList.remove("hidden");
	                }
	            }

	            return data;
	        } catch (error) {
	            console.error("Reports loading failed:", error);
	            showToast(`Could not load reports: ${error.message}`, "error");
	            throw error;
	        }
	    }

	    // ==========================================
	    // FIND RECORD BY ID
	    // ==========================================

	    function findRecord(section, id) {
	        const records = state.data[section] || [];

	        return records.find(record => {
	            const recordId = getValue(
	                record,
	                "id",
	                "farmerId",
	                "customerId",
	                "farmId",
	                "cropId",
	                "productId",
	                "orderId",
	                "reviewId",
	                "categoryId",
	                "guideId",
	                "notificationId"
	            );

	            return String(recordId) === String(id);
	        }) || null;
	    }

	    // ==========================================
	    // CONFIRMATION DIALOG
	    // ==========================================

	    function askConfirmation(message, callback) {
	        const backdrop = $("#confirmBackdrop");
	        const messageElement = $("#confirmText");

	        if (!backdrop) {
	            if (window.confirm(message)) {
	                Promise.resolve()
	                    .then(callback)
	                    .catch(error => {
	                        showToast(error.message, "error");
	                    });
	            }
	            return;
	        }

	        if (messageElement) {
	            messageElement.textContent = message;
	        }

	        state.pendingAction = callback;
	        backdrop.hidden = false;
	        backdrop.setAttribute("aria-hidden", "false");
	    }

	    function closeConfirmation() {
	        const backdrop = $("#confirmBackdrop");

	        if (backdrop) {
	            backdrop.hidden = true;
	            backdrop.setAttribute("aria-hidden", "true");
	        }

	        state.pendingAction = null;
	    }

	    async function confirmAction() {
	        const callback = state.pendingAction;
	        closeConfirmation();

	        if (typeof callback === "function") {
	            await callback();
	        }
	    }

	    // ==========================================
	    // EXECUTE API ACTION
	    // ==========================================

	    async function executeAction(
	        url,
	        method,
	        section,
	        successMessage,
	        body
	    ) {
	        const options = { method };

	        if (body !== undefined) {
	            options.body = body;
	        }

	        await request(url, options);

	        if (section && state.data[section]) {
	            state.loaded[section] = false;
	            await loadSectionData(section, true);
	        }

	        if (
	            ["farmers", "customers", "products", "orders"]
	                .includes(section)
	        ) {
	            state.loaded.summary = false;

	            try {
	                await loadSummary();
	                state.loaded.summary = true;
	            } catch (error) {
	                console.error("Summary refresh failed:", error);
	            }
	        }

	        showToast(successMessage || "Action completed successfully.");
	    }



    // ==========================================
    // ORDER STATUS UPDATE MODAL
    // Uses the ADMIN endpoint and persists status in MySQL.
    // ==========================================

    const ORDER_STATUSES = [
        "PLACED",
        "CONFIRMED",
        "PACKED",
        "SHIPPED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "CANCELLED"
    ];

    function openOrderStatusModal(orderId) {
        const order = findRecord("orders", orderId);
        const backdrop = $("#orderStatusBackdrop");
        const select = $("#orderStatusSelect");
        const orderLabel = $("#orderStatusOrderId");
        const saveButton = $("#saveOrderStatus");

        if (!backdrop || !select || !saveButton) {
            showToast("Order status dialog is not available on this page.", "error");
            return;
        }

        const currentStatus = String(
            getValue(order, "orderStatus", "status") || "PLACED"
        ).trim().toUpperCase().replace(/[ -]+/g, "_");

        state.pendingOrderStatusId = String(orderId);
        state.savingOrderStatus = false;

        if (orderLabel) {
            orderLabel.textContent = `Order #${orderId} · Current status: ${currentStatus}`;
        }

        const normalizedCurrent = ORDER_STATUSES.includes(currentStatus)
            ? currentStatus
            : "PLACED";
        const nextByStatus = {
            PLACED: ["CONFIRMED", "CANCELLED"],
            CONFIRMED: ["PACKED", "CANCELLED"],
            PACKED: ["SHIPPED", "CANCELLED"],
            SHIPPED: ["OUT_FOR_DELIVERY"],
            OUT_FOR_DELIVERY: ["DELIVERED"],
            DELIVERED: [],
            CANCELLED: []
        };
        const allowedNext = nextByStatus[normalizedCurrent] || [];
        select.innerHTML = `<option value="${normalizedCurrent}">Current: ${normalizedCurrent.replace(/_/g, " ")}</option>`
            + allowedNext.map(value => `<option value="${value}">${value.replace(/_/g, " ")}</option>`).join("");
        select.value = normalizedCurrent;
        select.disabled = allowedNext.length === 0;

        saveButton.disabled = allowedNext.length === 0;
        saveButton.innerHTML = allowedNext.length === 0
            ? '<i class="fa-solid fa-lock"></i> Order closed'
            : '<i class="fa-solid fa-check"></i> Save status';
        backdrop.hidden = false;
        backdrop.setAttribute("aria-hidden", "false");
        select.focus();
    }

    function closeOrderStatusModal() {
        const backdrop = $("#orderStatusBackdrop");
        if (backdrop && !state.savingOrderStatus) {
            backdrop.hidden = true;
            backdrop.setAttribute("aria-hidden", "true");
            state.pendingOrderStatusId = null;
        }
    }

    async function saveOrderStatus() {
        if (state.savingOrderStatus) return;

        const orderId = state.pendingOrderStatusId;
        const select = $("#orderStatusSelect");
        const saveButton = $("#saveOrderStatus");

        if (!orderId || !select || !saveButton) {
            showToast("Select an order and a status first.", "error");
            return;
        }

        const status = String(select.value || "").trim().toUpperCase();
        if (!ORDER_STATUSES.includes(status)) {
            showToast("Please choose a valid order status.", "error");
            return;
        }

        const order = findRecord("orders", orderId);
        const currentStatus = String(
            getValue(order, "orderStatus", "status") || ""
        ).toUpperCase();

        if (status === currentStatus) {
            closeOrderStatusModal();
            showToast("The order already has this status.", "info");
            return;
        }

        state.savingOrderStatus = true;
        saveButton.disabled = true;
        saveButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';

        try {
            await request(
                `${API.orders}/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`,
                { method: "PUT" }
            );

            const backdrop = $("#orderStatusBackdrop");
            if (backdrop) {
                backdrop.hidden = true;
                backdrop.setAttribute("aria-hidden", "true");
            }
            state.pendingOrderStatusId = null;

            state.loaded.orders = false;
            await loadSectionData("orders", true);

            state.loaded.summary = false;
            try {
                await loadSummary();
                state.loaded.summary = true;
            } catch (summaryError) {
                console.warn("Order status saved, but dashboard summary refresh failed.", summaryError);
            }

            showToast(`Order #${orderId} status updated to ${status}.`, "success");
        } catch (error) {
            console.error("Order status update failed:", error);
            showToast(
                error.message || "Could not update order status. Please try again.",
                "error"
            );
        } finally {
            state.savingOrderStatus = false;
            saveButton.disabled = false;
            saveButton.innerHTML = '<i class="fa-solid fa-check"></i> Save status';
        }
    }

	    // ==========================================
	    // ACTION HANDLERS
	    // IMPORTANT:
	    // Confirm these endpoints in your controllers.
	    // ==========================================

	    async function runAction(action, id) {
	        if (action === "refresh-dashboard") {
	            await refreshSummary();
	            return;
	        }

	        if (!id) {
	            showToast("Record ID is missing.", "error");
	            return;
	        }

	        if (action === "approve-verification" || action === "reject-verification") {
	            const approving = action === "approve-verification";
	            const decision = approving ? "approve" : "reject";
	            const promptText = approving
	                ? "Optional remarks for approval (leave blank if none):"
	                : "Enter the reason for rejecting this certificate:";
	            const remarks = window.prompt(promptText, "");
	            if (remarks === null) return;
	            if (!approving && !remarks.trim()) {
	                showToast("Please enter a rejection reason.", "error");
	                return;
	            }
	            const query = new URLSearchParams();
	            if (remarks.trim()) query.set("remarks", remarks.trim());
	            const suffix = query.toString() ? `?${query.toString()}` : "";
	            await request(`${API.verifications}/${encodeURIComponent(id)}/${decision}${suffix}`, { method: "PUT" });
	            state.loaded.verifications = false;
	            await loadSectionData("verifications", true);
	            showToast(approving ? "Certificate approved successfully." : "Certificate rejected successfully.", "success");
	            return;
	        }

	        const encodedId = encodeURIComponent(id);

	        const actionMap = {
	            "approve-farmer": {
	                url: `${API.farmers}/${encodedId}/approve`,
	                method: "PUT",
	                section: "farmers",
	                confirm: "Approve this farmer?",
	                success: "Farmer approved."
	            },
	            "reject-farmer": {
	                url: `${API.farmers}/${encodedId}/reject`,
	                method: "PUT",
	                section: "farmers",
	                confirm: "Reject this farmer?",
	                success: "Farmer rejected."
	            },
	            "block-farmer": {
	                url: `${API.farmers}/${encodedId}/block`,
	                method: "PUT",
	                section: "farmers",
	                confirm: "Block this farmer? Their record will remain saved with BLOCKED status.",
	                success: "Farmer blocked."
	            },
	            "unblock-farmer": {
                // Existing approve endpoint only changes farmer status to APPROVED.
                url: `${API.farmers}/${encodedId}/approve`,
                method: "PUT",
                section: "farmers",
                confirm: "Unblock this farmer and restore APPROVED status?",
                success: "Farmer unblocked and approved."
            },
            "delete-farmer": {
	                url: `${API.farmers}/${encodedId}`,
	                method: "DELETE",
	                section: "farmers",
	                confirm: "Delete this farmer?",
	                success: "Farmer deleted."
	            },
	            "delete-customer": {
	                url: `${API.customers}/${encodedId}`,
	                method: "DELETE",
	                section: "customers",
	                confirm: "Delete this customer?",
	                success: "Customer deleted."
	            },
	            "delete-farm": {
	                url: `${API.farms}/${encodedId}`,
	                method: "DELETE",
	                section: "farms",
	                confirm: "Delete this farm?",
	                success: "Farm deleted."
	            },
	            "delete-crop": {
	                url: `${API.crops}/${encodedId}`,
	                method: "DELETE",
	                section: "crops",
	                confirm: "Delete this crop?",
	                success: "Crop deleted."
	            },
	            "approve-product": {
	                url: `${API.products}/${encodedId}/approve`,
	                method: "PUT",
	                section: "products",
	                confirm: "Approve this product?",
	                success: "Product approved."
	            },
	            "reject-product": {
	                url: `${API.products}/${encodedId}/reject`,
	                method: "PUT",
	                section: "products",
	                confirm: "Reject this product?",
	                success: "Product rejected."
	            },
	            "delete-product": {
	                url: `${API.products}/${encodedId}`,
	                method: "DELETE",
	                section: "products",
	                confirm: "Delete this product?",
	                success: "Product deleted."
	            },
	            "delete-review": {
	                url: `${API.reviews}/${encodedId}`,
	                method: "DELETE",
	                section: "reviews",
	                confirm: "Delete this review?",
	                success: "Review deleted."
	            },
	            "delete-category": {
	                url: `${API.categories}/${encodedId}`,
	                method: "DELETE",
	                section: "categories",
	                confirm: "Delete this category?",
	                success: "Category deleted."
	            },
	            "delete-guide": {
	                url: `${API.guides}/${encodedId}`,
	                method: "DELETE",
	                section: "guides",
	                confirm: "Delete this guide?",
	                success: "Guide deleted."
	            },
	            "mark-notification-read": {
                url: `${API.notifications}/${encodedId}/read`,
                method: "PUT",
                section: "notifications",
                success: "Notification marked as read."
            },
            "delete-notification": {
	                url: `${API.notifications}/${encodedId}`,
	                method: "DELETE",
	                section: "notifications",
	                confirm: "Delete this notification?",
	                success: "Notification deleted."
	            }
	        };

        if (action === "update-order-status") {
            openOrderStatusModal(id);
            return;
        }

	        const config = actionMap[action];

	        if (!config) {
	            showToast("This action is not configured.", "error");
	            return;
	        }

	        askConfirmation(config.confirm, () =>
	            executeAction(
	                config.url,
	                config.method,
	                config.section,
	                config.success
	            )
	        );
	    }

	    // ==========================================
	    // ADMIN PROFILE
	    // ==========================================

	    function loadAdminProfile() {
	        let user = null;

	        try {
	            user = JSON.parse(localStorage.getItem("user") || "null");
	        } catch (error) {
	            console.warn("Could not read stored user.", error);
	        }

	        const name =
	            user?.username ||
	            user?.name ||
	            user?.fullName ||
	            "Admin";

	        $$("#adminName, [data-admin-name], .admin-name")
	            .forEach(element => {
	                element.textContent = name;
	            });

	        $$("#adminEmail, [data-admin-email], .admin-email")
	            .forEach(element => {
	                element.textContent = user?.email || "";
	            });

	        const displayName = $("#adminDisplayName");
	        if (displayName) displayName.textContent = "Admin";

	        // Reuse the same gender-based avatar assets and fallback as the
	        // shared ORGO navbar profile logic.
	        const avatar = $("#adminAvatarImage");
	        if (avatar) {
	            const gender = String(user?.gender || "").trim().toUpperCase();
	            avatar.src = (gender === "FEMALE" || gender === "F")
	                ? "/Images/profile2.png"
	                : "/Images/profile1.png";
	            avatar.alt = (name || "Admin") + " profile avatar";
	            avatar.onerror = () => {
	                avatar.onerror = null;
	                avatar.src = "/Images/profile1.png";
	            };
	        }
	    }
	    // ==========================================
	    // EVENT LISTENERS
	    // ==========================================

	    function bindEvents() {
            // Notification controls use the authenticated admin's own notification stream.
            $("#markAllNotificationsRead")?.addEventListener("click", async () => {
                try {
                    await request(`${API.notifications}/read-all`, { method: "PUT" });
                    state.loaded.notifications = false;
                    await loadSectionData("notifications", true);
                    showToast("All notifications marked as read.", "success");
                } catch (error) {
                    showToast(`Could not update notifications: ${error.message}`, "error");
                }
            });
            $$('[data-refresh="notifications"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    button.disabled = true;
                    try {
                        state.loaded.notifications = false;
                        await loadSectionData("notifications", true);
                        showToast("Notifications refreshed.", "success");
                    } catch (error) {
                        showToast(`Could not refresh notifications: ${error.message}`, "error");
                    } finally { button.disabled = false; }
                });
            });
            // Contact Us submissions are loaded from the existing public POST/admin GET API.
            $$('[data-refresh="contactMessages"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    if (button.disabled) return;
                    button.disabled = true;
                    try {
                        await loadSectionData("contactMessages", true);
                        showToast("Contact messages refreshed.", "success");
                    } catch (error) {
                        showToast(`Could not refresh contact messages: ${error.message}`, "error");
                    } finally { button.disabled = false; }
                });
            });
            const contactSearch = $("#contactMessagesSearch");
            const contactFilter = $("#contactMessagesFilter");
            const applyContactFilters = () => {
                const query = String(contactSearch?.value || "").trim().toLowerCase();
                const status = String(contactFilter?.value || "all").toUpperCase();
                $$("#contactMessagesTable tr").forEach(row => {
                    if (row.querySelector(".table-empty")) { row.hidden = false; return; }
                    const rowStatus = String(row.children[5]?.textContent || "").trim().toUpperCase();
                    row.hidden = !(row.textContent.toLowerCase().includes(query) && (status === "ALL" || rowStatus === status));
                });
            };
            contactSearch?.addEventListener("input", applyContactFilters);
            contactFilter?.addEventListener("change", applyContactFilters);

            // Reports refresh always fetches a fresh summary from the backend.
            $$('[data-refresh="reports"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    if (button.disabled) return;

                    const originalContent = button.innerHTML;
                    button.disabled = true;
                    button.innerHTML = '<i class="fa-solid fa-rotate fa-spin" aria-hidden="true"></i> Refreshing…';
                    try {
                        await loadReports();
                        showToast("Reports refreshed successfully.", "success");
                    } catch (error) {
                        // loadReports already displays the backend error.
                    } finally {
                        button.disabled = false;
                        button.innerHTML = originalContent;
                    }
                });
            });
            // Farmers search and status filter.
            const farmersSearch = $("#farmersSearch");
            farmersSearch?.addEventListener("input", applyFarmerFilters);

            const farmersFilter = $("#farmersFilter");
            farmersFilter?.addEventListener("change", applyFarmerFilters);

            // Products search, status filter and explicit backend refresh.
            const productsSearch = $("#productsSearch");
            productsSearch?.addEventListener("input", applyProductFilters);
            const productsFilter = $("#productsFilter");
            productsFilter?.addEventListener("change", applyProductFilters);

            $$('[data-refresh="products"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (button.disabled) return;

                    const originalContent = button.innerHTML;
                    const tbody = $("#productsTable");
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    button.innerHTML = '<i class="fa-solid fa-rotate fa-spin" aria-hidden="true"></i> Refreshing…';
                    if (tbody) {
                        tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Refreshing products from the server…</td></tr>';
                    }

                    try {
                        // Bypass the in-memory cache and fetch the latest product records.
                        const result = await request(API.products, { method: "GET" });
                        const records = unwrapResponse(result, "products");
                        state.data.products = records;
                        state.loaded.products = true;
                        renderTable("products", records);
                        applyProductFilters();
                        updateCounts();
                        showToast(`Products refreshed (${records.length} records).`, "success");
                    } catch (error) {
                        console.error("[ORGO] Products refresh failed:", error);
                        if (tbody) {
                            tbody.innerHTML = `<tr><td colspan="7" class="table-empty">Could not refresh products: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                        }
                        showToast(error.message || "Could not refresh products list.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                        button.innerHTML = originalContent;
                    }
                });
            });

            // Refresh only the Farmers table; keep current search/filter selections.
            $$('[data-refresh="farmers"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    try {
                        await loadSectionData("farmers", true);
                        showToast("Farmers list refreshed.", "success");
                    } catch (error) {
                        showToast(error.message || "Could not refresh farmers list.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                    }
                });
            });

            // Refresh Farms and Crops directly from their backend endpoints.
            [
                { selector: '[data-refresh="farms"]', section: "farms", label: "Farms" },
                { selector: '[data-refresh="crops"]', section: "crops", label: "Crops" }
            ].forEach(({ selector, section, label }) => {
                $$(selector).forEach(button => {
                    button.addEventListener("click", async event => {
                        event.preventDefault();
                        event.stopPropagation();
                        button.disabled = true;
                        button.setAttribute("aria-busy", "true");
                        const tbody = section === "farms" ? $("#farmsTable") : $("#cropsTable");
                        const colspan = section === "farms" ? 6 : 7;
                        if (tbody) {
                            tbody.innerHTML = `<tr><td colspan="${colspan}" class="table-empty">Refreshing ${label.toLowerCase()} records…</td></tr>`;
                        }
                        try {
                            const result = await request(API[section]);
                            const records = unwrapResponse(result, section);
                            state.data[section] = records;
                            state.loaded[section] = true;
                            renderTable(section, records);
                            updateCounts();
                            showToast(`${label} refreshed (${records.length} records).`, "success");
                        } catch (error) {
                            console.error(`[ORGO] ${label} refresh failed:`, error);
                            if (tbody) {
                                tbody.innerHTML = `<tr><td colspan="${colspan}" class="table-empty">Could not refresh ${label.toLowerCase()}: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                            }
                            showToast(error.message || `Could not refresh ${label.toLowerCase()}.`, "error");
                        } finally {
                            button.disabled = false;
                            button.removeAttribute("aria-busy");
                        }
                    });
                });
            });

            // Refresh Customers directly from the backend (bypass any cached list).
            $$('[data-refresh="customers"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    const tbody = $("#customersTable");
                    if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Refreshing customer records…</td></tr>';
                    try {
                        console.info("[ORGO] Refreshing customers from", API.customers);
                        const result = await request(API.customers);
                        const records = unwrapResponse(result, "customers");
                        state.data.customers = records;
                        state.loaded.customers = true;
                        renderTable("customers", records);
                        updateCounts();

                        // Reapply the current search after rendering fresh records.
                        const searchInput = $("#customersSearch");
                        if (searchInput) {
                            const searchText = searchInput.value.trim().toLowerCase();
                            const tableBody = $("#customersTable");
                            if (tableBody) {
                                $$("tr", tableBody).forEach(row => {
                                    row.hidden = Boolean(searchText) &&
                                        !row.textContent.toLowerCase().includes(searchText);
                                });
                            }
                        }
                        showToast(`Customers refreshed (${records.length} records).`, "success");
                    } catch (error) {
                        console.error("[ORGO] Customers refresh failed:", error);
                        if (tbody) tbody.innerHTML = `<tr><td colspan="5" class="table-empty">Could not refresh customers: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                        showToast(error.message || "Could not refresh customers list.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                    }
                });
            });

            // Customer search.
            const customersSearch = $("#customersSearch");
            customersSearch?.addEventListener("input", event => {
                const tbody = $("#customersTable");
                const searchText = String(event.target.value || "").trim().toLowerCase();
                if (tbody) {
                    $$("tr", tbody).forEach(row => {
                        row.hidden = Boolean(searchText) &&
                            !row.textContent.toLowerCase().includes(searchText);
                    });
                }
            });

            // Reviews search: review ID, product ID, customer ID/name, rating, and comment.
            const applyReviewSearch = () => {
                const searchText = String($("#reviewsSearch")?.value || "").trim().toLowerCase();
                const tbody = $("#reviewsTable");
                if (!tbody) return;
                $$("tr", tbody).forEach(row => {
                    const isPlaceholder = row.querySelector(".table-empty");
                    row.hidden = !isPlaceholder && Boolean(searchText) &&
                        !row.textContent.toLowerCase().includes(searchText);
                });
            };
            $("#reviewsSearch")?.addEventListener("input", applyReviewSearch);

            // Refresh Reviews from the backend, bypassing cached records and preserving search.
            $$('[data-refresh="reviews"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (button.disabled) return;
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    const originalContent = button.innerHTML;
                    const tbody = $("#reviewsTable");
                    if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Refreshing reviews from the server…</td></tr>';
                    try {
                        // Refresh customers independently; review listing still works if this endpoint fails.
                        try {
                            const customerResult = await request(API.customers);
                            state.data.customers = unwrapResponse(customerResult, "customers");
                            state.loaded.customers = true;
                        } catch (customerError) {
                            console.warn("Could not refresh customer names for Reviews.", customerError);
                        }
                        const result = await request(API.reviews);
                        const records = unwrapResponse(result, "reviews");
                        state.data.reviews = records;
                        state.loaded.reviews = true;
                        renderTable("reviews", records);
                        applyReviewSearch();
                        updateCounts();
                        showToast(`Reviews refreshed (${records.length} records).`, "success");
                    } catch (error) {
                        console.error("[ORGO] Reviews refresh failed:", error);
                        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="table-empty">Could not refresh reviews: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                        const footer = $("#reviewsFooter");
                        if (footer) footer.textContent = "Reviews could not be loaded";
                        showToast(error.message || "Could not refresh reviews.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                        button.innerHTML = originalContent;
                    }
                });
            });

            // Orders search and status filter.
            const applyOrderFilters = () => {
                const searchText = String($("#ordersSearch")?.value || "").trim().toLowerCase();
                const selectedStatus = String($("#ordersFilter")?.value || "all").trim().toUpperCase();
                $$("#ordersTable tr").forEach(row => {
                    const rowText = row.textContent.toLowerCase();
                    const rowStatus = row.children[5]?.textContent?.trim().toUpperCase() || "";
                    row.hidden = !((!searchText || rowText.includes(searchText)) &&
                        (selectedStatus === "ALL" || selectedStatus === "" || rowStatus === selectedStatus));
                });
            };
            $("#ordersSearch")?.addEventListener("input", applyOrderFilters);
            $("#ordersFilter")?.addEventListener("change", applyOrderFilters);

            // Refresh Orders from backend, preserving current search/filter selections.
            $$('[data-refresh="orders"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (button.disabled) return;
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    const originalContent = button.innerHTML;
                    button.innerHTML = '<i class="fa-solid fa-rotate fa-spin" aria-hidden="true"></i> Refreshing…';
                    const tbody = $("#ordersTable");
                    if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Refreshing orders from the server…</td></tr>';
                    try {
                        const result = await request(API.orders);
                        const records = unwrapResponse(result, "orders");
                        state.data.orders = records;
                        state.loaded.orders = true;
                        try {
                            const customerResult = await request(API.customers);
                            state.data.customers = unwrapResponse(customerResult, "customers");
                            state.loaded.customers = true;
                        } catch (customerError) {
                            console.warn("Could not refresh customer names for Orders.", customerError);
                        }
                        renderTable("orders", records);
                        applyOrderFilters();
                        updateCounts();
                        showToast(`Orders refreshed (${records.length} records).`, "success");
                    } catch (error) {
                        console.error("[ORGO] Orders refresh failed:", error);
                        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="table-empty">Could not refresh orders: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                        showToast(error.message || "Could not refresh orders.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                        button.innerHTML = originalContent;
                    }
                });
            });

            // Organic Verification: combine search and status filtering.
            const applyVerificationFilters = () => {
                const searchText = String($("#verificationsSearch")?.value || "").trim().toLowerCase();
                const selectedStatus = String($("#verificationsFilter")?.value || "all").toUpperCase();
                $$("#verificationsTable tr").forEach(row => {
                    const rowText = row.textContent.toLowerCase();
                    const statusText = row.children[5]?.textContent?.trim().toUpperCase() || "";
                    const matchesSearch = !searchText || rowText.includes(searchText);
                    const matchesStatus = selectedStatus === "ALL" || statusText === selectedStatus;
                    row.hidden = !(matchesSearch && matchesStatus);
                });
            };

            $("#verificationsSearch")?.addEventListener("input", applyVerificationFilters);
            $("#verificationsFilter")?.addEventListener("change", applyVerificationFilters);

            // Refresh Organic Verification directly from the backend, bypassing cached data.
            $$('[data-refresh="verifications"]').forEach(button => {
                button.addEventListener("click", async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (button.disabled) return;

                    const originalContent = button.innerHTML;
                    const tbody = $("#verificationsTable");
                    button.disabled = true;
                    button.setAttribute("aria-busy", "true");
                    button.innerHTML = '<i class="fa-solid fa-rotate fa-spin" aria-hidden="true"></i> Refreshing…';
                    if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Refreshing verification records…</td></tr>';

                    try {
                        // Load the related names if they have not already been loaded.
                        const [verificationResult, farmersResult, productsResult] = await Promise.all([
                            request(API.verifications),
                            loadList("farmers", true).catch(() => state.data.farmers || []),
                            loadList("products", true).catch(() => state.data.products || [])
                        ]);
                        const records = unwrapResponse(verificationResult, "verifications");
                        state.data.verifications = records;
                        state.loaded.verifications = true;
                        if (Array.isArray(farmersResult)) state.data.farmers = farmersResult;
                        if (Array.isArray(productsResult)) state.data.products = productsResult;
                        renderTable("verifications", records);
                        applyVerificationFilters();
                        updateCounts();
                        showToast(`Organic verification refreshed (${records.length} records).`, "success");
                    } catch (error) {
                        console.error("[ORGO] Organic verification refresh failed:", error);
                        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="table-empty">Could not refresh verification records: ${escapeHTML(error.message || "Request failed")}</td></tr>`;
                        showToast(error.message || "Could not refresh Organic Verification.", "error");
                    } finally {
                        button.disabled = false;
                        button.removeAttribute("aria-busy");
                        button.innerHTML = originalContent;
                    }
                });
            });

            // Navbar bell is a shortcut to the same backend-backed Notifications page.
            $(".notification-trigger")?.addEventListener("click", event => {
                event.preventDefault();
                openSection("notifications");
            });
	        // Shared section navigation for sidebar links, Quick Actions,
	        // Needs Attention review buttons and dashboard shortcuts.
	        document.addEventListener("click", event => {
	            const trigger = event.target.closest("[data-section]");
	            if (!trigger) return;

	            const section = trigger.dataset.section;
	            if (!section || !sectionTitles[section]) return;

	            event.preventDefault();
	            openSection(section);
	        });

	        // Table search
	        const searchInput = $(
	            "#adminSearch, #tableSearch, [data-admin-search]"
	        );

	        searchInput?.addEventListener("input", event => {
	            filterTable(event.target.value);
	        });

	        // Refresh dashboard
	        const refreshButton = $(
	            "#refreshDashboard, [data-refresh-dashboard]"
	        );

	        refreshButton?.addEventListener("click", async event => {
	            event.preventDefault();

	            try {
	                await refreshSummary();

	                if (state.activeSection !== "overview") {
	                    await loadSectionData(state.activeSection, true);
	                }
	            } catch (error) {
	                showToast(error.message, "error");
	            }
	        });

        // Order status modal controls.
        const orderStatusSaveButton = $("#saveOrderStatus");
        const orderStatusCancelButton = $("#cancelOrderStatus");
        const orderStatusCloseButton = $("#closeOrderStatus");
        const orderStatusBackdrop = $("#orderStatusBackdrop");

        orderStatusSaveButton?.addEventListener("click", event => {
            event.preventDefault();
            saveOrderStatus();
        });

        orderStatusCancelButton?.addEventListener("click", event => {
            event.preventDefault();
            closeOrderStatusModal();
        });

        orderStatusCloseButton?.addEventListener("click", event => {
            event.preventDefault();
            closeOrderStatusModal();
        });

        orderStatusBackdrop?.addEventListener("click", event => {
            if (event.target === orderStatusBackdrop) closeOrderStatusModal();
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") closeOrderStatusModal();
        });

        // Persist Contact Us message status changes without affecting other dashboard actions.
        document.addEventListener("change", async event => {
            const select = event.target.closest(".contact-message-status");
            if (!select) return;
            const id = select.dataset.contactMessageId;
            const previous = select.dataset.previousStatus || "NEW";
            select.disabled = true;
            try {
                const updated = await request(`${API.contactMessages}/${encodeURIComponent(id)}/status`, {
                    method: "PUT", body: { status: select.value }
                });
                const record = state.data.contactMessages.find(item => String(item.id) === String(id));
                if (record) record.status = updated?.status || select.value;
                select.dataset.previousStatus = updated?.status || select.value;
                await loadSectionData("contactMessages", true);
                showToast("Contact message status updated.", "success");
            } catch (error) {
                select.value = previous;
                showToast(`Could not update message status: ${error.message}`, "error");
            } finally { select.disabled = false; }
        });
	        // Handle dynamically rendered action buttons and confirmation.
	        document.addEventListener("click", event => {
	            const target = event.target instanceof Element
	                ? event.target
	                : event.target?.parentElement;

	            const actionButton = target?.closest("[data-action]");

	            if (actionButton) {
	                event.preventDefault();

	                runAction(
	                    actionButton.dataset.action,
	                    actionButton.dataset.id ||
	                    actionButton.dataset.recordId
	                ).catch(error => {
	                    console.error("Action failed:", error);
	                    showToast(
	                        error.message || "Action failed.",
	                        "error"
	                    );
	                });

	                return;
	            }

	            if (target?.closest("#confirmAccept")) {
	                event.preventDefault();

	                confirmAction().catch(error => {
	                    showToast(error.message, "error");
	                });

	                return;
	            }

	            if (target?.closest("#confirmCancel")) {
	                event.preventDefault();
	                closeConfirmation();
	            }
	        });

        // Add Category uses the dashboard's styled modal instead of window.prompt().
        const addCategoryButton = $("#addCategoryButton");
        const categoryBackdrop = $("#categoryModalBackdrop");
        const categoryForm = $("#categoryModalForm");
        const categoryNameInput = $("#categoryNameInput");
        const categoryDescriptionInput = $("#categoryDescriptionInput");
        const categorySaveButton = $("#categoryModalSave");

        function closeCategoryModal() {
            if (categoryBackdrop) categoryBackdrop.hidden = true;
            categoryForm?.reset();
            if (categorySaveButton) {
                categorySaveButton.disabled = false;
                categorySaveButton.innerHTML = '<i class="fa-solid fa-plus"></i> Add category';
            }
        }

        function openCategoryModal() {
            if (!categoryBackdrop) return;
            categoryBackdrop.hidden = false;
            window.setTimeout(() => categoryNameInput?.focus(), 40);
        }

        addCategoryButton?.addEventListener("click", event => {
            event.preventDefault();
            openCategoryModal();
        });
        $("#categoryModalClose")?.addEventListener("click", closeCategoryModal);
        $("#categoryModalCancel")?.addEventListener("click", closeCategoryModal);
        categoryBackdrop?.addEventListener("click", event => {
            if (event.target === categoryBackdrop) closeCategoryModal();
        });
        categoryForm?.addEventListener("submit", async event => {
            event.preventDefault();
            const categoryName = categoryNameInput?.value.trim() || "";
            const description = categoryDescriptionInput?.value.trim() || "";
            if (!categoryName) {
                categoryNameInput?.focus();
                showToast("Please enter a category name.", "error");
                return;
            }
            if (categorySaveButton) {
                categorySaveButton.disabled = true;
                categorySaveButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
            }
            try {
                await request(API.categories, {
                    method: "POST",
                    body: { categoryName, description }
                });
                closeCategoryModal();
                await loadSectionData("categories", true);
                showToast("Category added successfully.", "success");
            } catch (error) {
                console.error("[ORGO] Add category failed:", error);
                showToast(error.message || "Could not add category.", "error");
                if (categorySaveButton) {
                    categorySaveButton.disabled = false;
                    categorySaveButton.innerHTML = '<i class="fa-solid fa-plus"></i> Add category';
                }
            }
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && categoryBackdrop && !categoryBackdrop.hidden) closeCategoryModal();
        });

        // Add Guide uses a styled modal and persists directly to the existing /api/guides endpoint.
        const addGuideButton = $("#addGuideButton");
        const guideBackdrop = $("#guideModalBackdrop");
        const guideForm = $("#guideModalForm");
        const guideTitleInput = $("#guideTitleInput");
        const guideCategoryInput = $("#guideCategoryInput");
        const guideContentInput = $("#guideContentInput");
        const guideSaveButton = $("#guideModalSave");

        function closeGuideModal() {
            if (guideBackdrop) guideBackdrop.hidden = true;
            guideForm?.reset();
            if (guideSaveButton) {
                guideSaveButton.disabled = false;
                guideSaveButton.innerHTML = '<i class="fa-solid fa-plus"></i> Add guide';
            }
        }

        function openGuideModal() {
            if (!guideBackdrop) return;
            guideBackdrop.hidden = false;
            window.setTimeout(() => guideTitleInput?.focus(), 40);
        }

        addGuideButton?.addEventListener("click", event => {
            event.preventDefault();
            openGuideModal();
        });
        $("#guideModalClose")?.addEventListener("click", closeGuideModal);
        $("#guideModalCancel")?.addEventListener("click", closeGuideModal);
        guideBackdrop?.addEventListener("click", event => {
            if (event.target === guideBackdrop) closeGuideModal();
        });
        guideForm?.addEventListener("submit", async event => {
            event.preventDefault();
            const title = guideTitleInput?.value.trim() || "";
            const category = guideCategoryInput?.value.trim() || "";
            const content = guideContentInput?.value.trim() || "";
            if (!title || !category || !content) {
                showToast("Please fill in the title, category and guide content.", "error");
                return;
            }
            if (guideSaveButton) {
                guideSaveButton.disabled = true;
                guideSaveButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
            }
            try {
                await request(API.guides, { method: "POST", body: { title, category, content } });
                closeGuideModal();
                await loadSectionData("guides", true);
                showToast("Guide added successfully.", "success");
            } catch (error) {
                console.error("[ORGO] Add guide failed:", error);
                showToast(error.message || "Could not add guide.", "error");
                if (guideSaveButton) {
                    guideSaveButton.disabled = false;
                    guideSaveButton.innerHTML = '<i class="fa-solid fa-plus"></i> Add guide';
                }
            }
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && guideBackdrop && !guideBackdrop.hidden) closeGuideModal();
        });
        $("#guidesSearch")?.addEventListener("input", event => filterTableForSection("guides", event.target.value));

	        // Logout
	        const logoutButtons = $$(
	            "#adminLogout, #logoutBtn, [data-admin-logout]"
	        );

	        logoutButtons.forEach(button => {
	            button.addEventListener("click", async event => {
	                event.preventDefault();

	                if (!window.confirm("Are you sure you want to logout?")) {
	                    return;
	                }

	                try {
	                    await request("/api/users/logout", {
	                        method: "POST"
	                    });
	                } catch (error) {
	                    console.warn("Logout request failed:", error);
	                } finally {
	                    localStorage.removeItem("token");
	                    localStorage.removeItem("user");
	                    window.location.href = "admin-login.html";
	                }
	            });
	        });

	        // Escape closes confirmation dialog.
	        document.addEventListener("keydown", event => {
	            if (event.key === "Escape") {
	                closeConfirmation();
	            }
	        });
	    }

	    // ==========================================
	    // INITIALIZATION
	    // ==========================================

	    async function initAdminDashboard() {
	        loadAdminProfile();
	        bindEvents();

	        setBanner("Connecting to ORGO services...", "info");

	        try {
	            await loadSummary();
	            state.loaded.summary = true;
	            try {
	                await loadList("notifications", true);
	            } catch (notificationError) {
	                console.warn("Admin notifications could not be loaded at startup:", notificationError);
	            }

	            console.log(
	                "ORGO Admin Dashboard initialized successfully."
	            );
	        } catch (error) {
	            console.error(
	                "Admin dashboard initialization failed:",
	                error
	            );

	            setBanner(
	                `Dashboard could not connect: ${error.message}`,
	                "error"
	            );
	        }
	        // Populate Overview service health and pending badges at startup.
	        await refreshOverviewServices();
	    }

	    // Start after the HTML has loaded.
	    if (document.readyState === "loading") {
	        document.addEventListener(
	            "DOMContentLoaded",
	            initAdminDashboard,
	            { once: true }
	        );
	    } else {
	        initAdminDashboard();
	    }

	})();
