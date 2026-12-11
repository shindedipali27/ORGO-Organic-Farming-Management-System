/* ORGO Farmer Dashboard — API-first, session-aware */

(() => {

       "use strict";

       const API = {

           farmers: "/api/farmers",

           farms: "/api/farms",

           crops: "/api/crops",

           products: "/api/products",

           orders: "/api/orders",

           orderItems: "/api/order-items",

           summary: "/api/farmer/dashboard"

       };

       const KEY = {

           farm: "orgo_farmer_dashboard_farm",

           crops: "orgo_farmer_dashboard_crops",

           products: "orgo_farmer_dashboard_products",

           checklist: "orgo_farmer_dashboard_checklist",

           rec: "orgo_farmer_dashboard_recommendation",

        recResult: "orgo_farmer_dashboard_recommendation_result",

           verification: "orgo_farmer_dashboard_verification"

       };

       const $ = (selector, root = document) => root.querySelector(selector);

       const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

       const state = {

           farmerId: null,

           farmId: null,

           farm: null,

           crops: [],

           products: [],

           orders: [],

           summary: null,

           source: {

               farm: false,

               crops: false,

               products: false,

               summary: false,

               orders: false

           },

           modal: null,

           toast: null

       };

       function read(key, fallback) {

           try {

               const value = localStorage.getItem(key);

               return value === null ? fallback : JSON.parse(value);

           } catch {

               return fallback;

           }

       }

       function write(key, value) {

           try {

               localStorage.setItem(key, JSON.stringify(value));

               return true;

           } catch {

               console.error("Unable to save browser data:", key);

               return false;

           }

       }

       function esc(value) {
           return String(value ?? "").replace(/[&<>"']/g, char => ({
               "&": "&amp;",
               "<": "&lt;",
               ">": "&gt;",
               '"': "&quot;",
               "'": "&#39;"
           })[char]);
       }

       function num(value) {

           return Number.isFinite(Number(value)) ? Number(value) : 0;

       }

       function money(value) {

           return new Intl.NumberFormat("en-IN", {

               style: "currency",

               currency: "INR",

               maximumFractionDigits: 2

           }).format(num(value));

       }

       function date(value) {

           if (!value) return "—";

           const parsed = new Date(value);

           return Number.isNaN(parsed.getTime())

               ? esc(value)

               : parsed.toLocaleDateString("en-IN", {

                   day: "2-digit",

                   month: "short",

                   year: "numeric"

               });

       }

       function slug(value) {

           return String(value || "")

               .toLowerCase()

               .trim()

               .replace(/[^a-z0-9]+/g, "-")

               .replace(/^-|-$/g, "");

       }

       function toast(message) {

           const element = $("#toastMessage");

           if (element) {

               element.textContent = message;

           }

           if (state.toast) {

               state.toast.show();

           } else {

               window.alert(message);

           }

       }

       // All API requests send the current session cookie.

       async function request(url, options = {}) {

           const response = await fetch(url, {

               ...options,

               credentials: "include",

               headers: {

                   ...(options.body ? {

                       "Content-Type": "application/json"

                   } : {}),

                   ...(options.headers || {})

               }

           });

           if (!response.ok) {

               let details = "";

               try {

                   details = await response.text();

               } catch {

                   // Response body may be unavailable.

               }

               console.error("API request failed:", {

                   url,

                   status: response.status,

                   response: details

               });

               throw new Error(

                   `${response.status} ${response.statusText}`

               );

           }

           if (response.status === 204) {

               return null;

           }

           const contentType = response.headers.get("content-type") || "";

           return contentType.includes("application/json")

               ? response.json()

               : null;

       }

       async function farmerIdFromSession() {

        // Resolve the active account from the server; browser storage alone is not authentication.

        const result = await request("/api/users/me", { method: "GET" });

        const user = result?.user || result?.data || result;

        if (!user || result?.authenticated === false) {

            throw new Error("Your session is not authenticated. Please log in again.");

        }

        const role = String(user.role || user.userRole || user.authority || "")

            .replace(/^ROLE\\\\_/, "").toUpperCase();

        if (role && role !== "FARMER") {

            throw new Error("Farmer dashboard requires a FARMER account.");

        }

        const farmer = user.farmerProfile || user.farmer || user.profile || {};

        const candidate = user.farmerId ?? user.farmer_id ?? farmer.farmerId ?? farmer.id;

        if (candidate != null && /^\d+$/.test(String(candidate))) return Number(candidate);

        const storedProfile = read("orgo_farmer_profile", {});

        const storedId = storedProfile.farmerId ?? storedProfile.id;

        if (storedId != null && /^\d+$/.test(String(storedId))) return Number(storedId);

        throw new Error("The logged-in account has no farmer profile ID. Check /api/users/me response.");

    }

    function normalizeFarm(value = {}) {

           return {

               id: value.id ?? null,

               farmerId: value.farmerId ?? null,

               farmName: value.farmName ?? value.name ?? "",

               location: value.location ?? "",

               area: value.area ?? value.landArea ?? "",

               farmingMethod: value.farmingMethod ?? "Organic"

           };

       }

       function normalizeCrop(value = {}) {

           return {

               id: value.id ?? null,

               name: value.cropName ?? value.name ?? "",

               sowingDate: value.sowingDate ?? "",

               area: value.area ?? "",

               soilType: value.soilType ?? "",

               waterAvailability: value.waterAvailability ?? "",

               expectedHarvest: value.expectedHarvest ?? "",

               status: value.status ?? "Planned"

           };

       }

       function normalizeProduct(value = {}) {

           return {

               id: value.id ?? null,

               name: value.productName ?? value.name ?? "",

               category: value.category ?? "",

               price: num(value.price),

               quantity: num(value.quantity),

               unit: value.unit || "kg",

               description: value.description ?? "",

               image: value.image ?? "",

               organicStatus: value.organicStatus ?? "Pending",

               approvalStatus: value.approvalStatus ?? "Pending"

           };

       }

       function localFarm() {

           return normalizeFarm(read(KEY.farm, {}));

       }

       function localCrops() {

           const crops = read(KEY.crops, []);

           return Array.isArray(crops) ? crops.map(normalizeCrop) : [];

       }

       function localProducts() {

           const products = read(KEY.products, []);

           return Array.isArray(products)

               ? products.map(normalizeProduct)

               : [];

       }

       // Load farm from backend.

       async function loadFarm() {

           if (state.farmerId) {

               try {

                   const data = await request(

                       `${API.farms}/farmer/${state.farmerId}`

                   );

                   const farms = Array.isArray(data)

                       ? data

                       : data ? [data] : [];

                   if (farms.length > 0) {

                       state.farm = normalizeFarm(farms[0]);

                       state.farmId = state.farm.id;

                       state.source.farm = true;

                       write(KEY.farm, state.farm);

                       return;

                   }

                   // Empty backend response is not replaced with fake data.

                   state.farm = normalizeFarm({});

                   state.farmId = null;

                   state.source.farm = true;

                   return;

               } catch (error) {

                   console.warn("Farm API:", error.message);

               }

               try {

                   const farmer = await request(

                       `${API.farmers}/${state.farmerId}`

                   );

                   if (farmer) {

                       state.farm = normalizeFarm(farmer);

                       state.farmId = null;

                       state.source.farm = false;

                       return;

                   }

               } catch (error) {

                   console.warn("Farmer API:", error.message);

               }

           }

           state.farm = localFarm();

           state.farmId = state.farm.id;

           state.source.farm = false;

       }

       // Load crops from backend.

       async function loadCrops() {

           if (state.farmerId) {

               try {

                   const data = await request(

                       `${API.crops}/farmer/${state.farmerId}`

                   );

                   if (Array.isArray(data)) {

                       state.crops = data.map(normalizeCrop);

                       state.source.crops = true;

                       write(KEY.crops, state.crops);

                       return;

                   }

               } catch (error) {

                   console.warn("Crops API:", error.message);

               }

           }

           // Local data is only a fallback, not proof of MySQL persistence.

           state.crops = localCrops();

           state.source.crops = false;

       }

       // Load farmer products from backend.

       async function loadProducts() {

           if (state.farmerId) {

               try {

                   const data = await request(

                       `${API.products}/farmer/${state.farmerId}`

                   );

                   if (Array.isArray(data)) {

                       state.products = data.map(normalizeProduct);

                       state.source.products = true;

                       write(KEY.products, state.products);

                       return;

                   }

               } catch (error) {

                   console.warn("Products API:", error.message);

               }

           }

           state.products = localProducts();

           state.source.products = false;

       }

       async function loadSummary() {

           if (!state.farmerId) return;

           try {

               state.summary = await request(

                   `${API.summary}/${state.farmerId}/summary`

               );

               state.source.summary = !!state.summary;

           } catch (error) {

               state.summary = null;

               state.source.summary = false;

               console.warn("Dashboard summary API:", error.message);

           }

       }

       async function loadOrders() {
           state.orders = [];
           state.source.orders = false;
           state.ordersError = "";

           if (!state.farmerId) {
               state.ordersError = "Farmer profile ID is unavailable.";
               return;
           }

           try {
               const items = await request(
                   `/api/order-items/farmer/${encodeURIComponent(state.farmerId)}`
               );

               if (!Array.isArray(items)) {
                   throw new Error("Unexpected response from farmer orders API.");
               }

               const grouped = new Map();

               for (const item of items) {
                   if (!item || item.orderId == null) continue;

                   const key = String(item.orderId);
                   if (!grouped.has(key)) {
                       grouped.set(key, {
                           orderId: item.orderId,
                           amount: 0,
                           items: []
                       });
                   }

                   const group = grouped.get(key);
                   group.amount += num(item.quantity) * num(item.price);
                   group.items.push(item);
               }

               const orders = await Promise.all(
                   [...grouped.values()].map(async group => {
                       try {
                           const order = await request(
                               `${API.orders}/${encodeURIComponent(group.orderId)}`
                           );
                           if (!order) return null;

                           // Order status is stored on the parent order. A farmer may update it only
                           // when every item in that order belongs to this farmer.
                           let canUpdateStatus = false;
                           try {
                               const allItems = await request(
                                   `${API.orderItems}/order/${encodeURIComponent(group.orderId)}`
                               );
                               canUpdateStatus = Array.isArray(allItems) && allItems.length > 0
                                   && allItems.every(allItem => group.items.some(ownItem =>
                                       String(ownItem.id) === String(allItem.id)
                                   ));
                           } catch (itemError) {
                               console.warn(`Could not verify all items for order ${group.orderId}:`, itemError.message);
                           }

                           return {
                               ...group,
                               canUpdateStatus,
                               orderDate: order.orderDate ?? order.createdAt ?? order.createdDate ?? order.date,
                               paymentMethod: order.paymentMethod ?? order.paymentType ?? order.paymentStatus,
                               orderStatus: order.orderStatus ?? order.status ?? "PLACED"
                           };
                       } catch (error) {
                           console.warn(`Could not load order ${group.orderId}:`, error.message);
                           return null;
                       }
                   })
               );

               state.orders = orders.filter(Boolean).sort((a, b) =>
                   new Date(b.orderDate || 0).getTime() - new Date(a.orderDate || 0).getTime()
               );
               state.source.orders = true;
           } catch (error) {
               state.ordersError = error.message || "Could not load farmer orders.";
               console.error("Farmer orders API failed:", error);
           }
       }

       function statusBadge(status) {

           const value = status || "Pending";

           return `<span class="status-badge status-${slug(value)}">${esc(value)}</span>`;

       }

       function renderFarm() {

           const farm = state.farm || {};

           // The shared commonnavbar.js owns the authenticated name and

           // gender-based avatar. Do not overwrite those values here.

           $("#bannerFarmName").textContent =

               farm.farmName || "Your Farm";

           $("#bannerLocation").textContent =

               farm.location || "Add your farm location";

           $("#bannerArea").textContent = farm.area || "0";

           $("#bannerMethod").textContent =

               farm.farmingMethod || "Organic";

           $("#farmDetailName").textContent =

               farm.farmName || "Not added";

           $("#farmDetailLocation").textContent =

               farm.location || "Not added";

           $("#farmDetailArea").textContent =

               farm.area ? `${farm.area} acres` : "Not added";

           $("#farmDetailMethod").textContent =

               farm.farmingMethod || "Organic";

       }

       function progress(crop) {

           const status = String(crop.status || "").toLowerCase();

           if (status === "harvested") return 100;

           if (status === "ready for harvest") return 90;

           if (status === "growing") return 55;

           return 0;

       }

       function renderCropStatus() {

           const element = $("#cropStatusList");

           if (!state.crops.length) {

               element.innerHTML =

                   '<p class="empty-message">No crops recorded yet. Use Add Crop to begin.</p>';

               return;

           }

           element.innerHTML = state.crops.slice(0, 6).map(crop => {

               const percentage = progress(crop);

               return `

                   <div class="crop-status-item">

                       <div class="crop-status-top">

                           <span class="crop-status-name">

                               ${esc(crop.name || "Unnamed crop")}

                           </span>

                           <span class="crop-status-percent">

                               ${percentage}%

                           </span>

                       </div>

                       <div class="progress-track">

                           <div class="progress-fill"

                                style="width:${percentage}%"></div>

                       </div>

                       <div class="crop-status-meta">

                           <span>${esc(crop.status)}</span>

                           <span>

                               ${crop.area

                                   ? `${esc(crop.area)} acres`

                                   : "Area not set"}

                           </span>

                       </div>

                   </div>

               `;

           }).join("");

       }

       function renderCrops(search = "") {

           const element = $("#cropsTableBody");

           const query = search.toLowerCase().trim();

           const items = state.crops.filter(crop =>

               `${crop.name} ${crop.status} ${crop.soilType}`

                   .toLowerCase()

                   .includes(query)

           );

           $("#cropCountLabel").textContent =

               `${items.length} crop${items.length === 1 ? "" : "s"}`;

           if (!items.length) {

               element.innerHTML = `

                   <tr>

                       <td colspan="7" class="empty-cell">

                           ${query

                               ? "No matching crops found."

                               : "No crops recorded yet."}

                       </td>

                   </tr>

               `;

               return;

           }

           element.innerHTML = items.map(crop => `

               <tr>

                   <td class="crop-name-cell">

                       ${esc(crop.name)}

                       <span class="crop-subtext">

                           ${crop.area

                               ? `${esc(crop.area)} acres`

                               : "Area not set"}

                       </span>

                   </td>

                   <td>${date(crop.sowingDate)}</td>

                   <td>${esc(crop.soilType || "—")}</td>

                   <td>${esc(crop.waterAvailability || "—")}</td>

                   <td>${date(crop.expectedHarvest)}</td>

                   <td>${statusBadge(crop.status)}</td>

                   <td>

                       <button class="table-action"

                               data-edit-crop="${esc(crop.id)}"

                               title="Edit crop"

                               aria-label="Edit crop">

                           <i class="fa-solid fa-pen"></i>

                       </button>

                       <button class="table-action delete"

                               data-delete-crop="${esc(crop.id)}"

                               title="Delete crop"

                               aria-label="Delete crop">

                           <i class="fa-solid fa-trash"></i>

                       </button>

                   </td>

               </tr>

           `).join("");

       }

       function renderProducts() {

           const element = $("#productsTableBody");

           if (!state.products.length) {

               element.innerHTML = `

                   <tr>

                       <td colspan="6" class="empty-cell">

                           No products recorded yet.

                       </td>

                   </tr>

               `;

               return;

           }

           element.innerHTML = state.products.map(product => `

               <tr>

                   <td class="product-name-cell">

                       ${esc(product.name || "Unnamed product")}

                       <span class="crop-subtext">

                           ${esc(product.description)}

                       </span>

                   </td>

                   <td>${esc(product.category || "—")}</td>

                   <td>${money(product.price)}</td>

                   <td>${product.quantity}</td>

                   <td>${statusBadge(product.approvalStatus)}</td>

                   <td>

                       <button class="table-action"

                               data-edit-product="${esc(product.id)}"

                               title="Edit product"

                               aria-label="Edit product">

                           <i class="fa-solid fa-pen"></i>

                       </button>

                       <button class="table-action delete"

                               data-delete-product="${esc(product.id)}"

                               title="Delete product"

                               aria-label="Delete product">

                           <i class="fa-solid fa-trash"></i>

                       </button>

                   </td>

               </tr>

           `).join("");

       }

       function renderOrders() {
           const element = $("#ordersTableBody");

           if (state.ordersError) {
               element.innerHTML = `
                   <tr><td colspan="6" class="empty-cell">
                       Could not load orders: ${esc(state.ordersError)}
                   </td></tr>`;
               $("#pendingOrders").textContent = "—";
               return;
           }

           if (!state.orders.length) {
               element.innerHTML = `
                   <tr><td colspan="6" class="empty-cell">
                       No orders found for your products yet.
                   </td></tr>`;
               $("#pendingOrders").textContent = "0";
               return;
           }

           $("#pendingOrders").textContent = state.orders.filter(order =>
               !["DELIVERED", "COMPLETED", "CANCELLED"].includes(
                   String(order.orderStatus || "").toUpperCase()
               )
           ).length;

           // Offer only the next valid transition. Do not let the UI suggest
           // skipping delivery steps that the backend correctly rejects.
           const nextStatusesByCurrent = {
               PLACED: [["CONFIRMED", "Confirmed"], ["CANCELLED", "Cancelled"]],
               CONFIRMED: [["PACKED", "Packed"], ["CANCELLED", "Cancelled"]],
               PACKED: [["SHIPPED", "Shipped"], ["CANCELLED", "Cancelled"]],
               SHIPPED: [["OUT_FOR_DELIVERY", "Out for Delivery"]],
               OUT_FOR_DELIVERY: [["DELIVERED", "Delivered"]],
               DELIVERED: [],
               CANCELLED: []
           };

           element.innerHTML = state.orders.map(order => {
               const currentStatus = String(order.orderStatus || "PLACED")
                   .trim().toUpperCase().replace(/[ -]+/g, "_");
               const terminal = ["DELIVERED", "CANCELLED"].includes(currentStatus);
               const nextOptions = nextStatusesByCurrent[currentStatus] || [];
               const canEdit = order.canUpdateStatus === true && !terminal && nextOptions.length > 0;
               return `
                   <tr>
                       <td>#${esc(order.orderId)}</td>
                       <td>${date(order.orderDate)}</td>
                       <td>${esc(order.paymentMethod || "—")}</td>
                       <td>${money(order.amount)}</td>
                       <td>${statusBadge(currentStatus.replace(/_/g, " "))}</td>
                       <td>
                           <select class="form-select form-select-sm farmer-order-status"
                                   data-order-id="${esc(order.orderId)}"
                                   aria-label="Update status for order ${esc(order.orderId)}"
                                   ${canEdit ? "" : "disabled"}>
                               <option value="" selected>${terminal ? "Order closed" : (!order.canUpdateStatus ? "Admin manages multi-farmer order" : "Update status…")}</option>
                               ${nextOptions.map(([value, label]) => `
                                   <option value="${value}">${label}</option>
                               `).join("")}
                           </select>
                       </td>
                   </tr>
               `;
           }).join("");
       }

       async function updateFarmerOrderStatus(select) {
           const orderId = select.dataset.orderId;
           const status = select.value;
           if (!orderId || !status || !state.farmerId) return;

           select.disabled = true;

           try {
               const updated = await request(
                   `/api/order-items/farmer/${encodeURIComponent(state.farmerId)}/order/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`,
                   { method: "PUT" }
               );
               const savedStatus = String(updated?.orderStatus || status)
                   .trim().toUpperCase().replace(/[ -]+/g, "_");
               const order = state.orders.find(item => String(item.orderId) === String(orderId));
               if (order) order.orderStatus = savedStatus;
               await loadOrders();
               renderOrders();
               toast(`Order #${orderId} status updated to ${savedStatus.replace(/_/g, " ")}.`);
           } catch (error) {
               console.error("Farmer order status update failed:", error);
               select.value = "";
               toast(`Status update failed: ${error.message}. Please refresh and try again.`);
               // Refresh from the backend so the displayed status always reflects saved data.
               await loadOrders();
               renderOrders();
           } finally {
               const current = elementForOrderStatus(orderId);
               if (current) current.disabled = ["DELIVERED", "CANCELLED"].includes(
                   String(state.orders.find(order => String(order.orderId) === String(orderId))?.orderStatus || "")
                       .toUpperCase()
               );
           }
       }

       function elementForOrderStatus(orderId) {
           return document.querySelector(`.farmer-order-status[data-order-id="${CSS.escape(String(orderId))}"]`);
       }

       async function renderChart() {
           const chart = $("#salesChart");
           const range = $("#salesRange").value || "week";
           chart.innerHTML = `<p class="empty-message">Loading sales data…</p>`;
           try {
               if (!state.farmerId) throw new Error("Farmer profile ID is unavailable.");
               const data = await request(`${API.summary}/${encodeURIComponent(state.farmerId)}/sales?range=${encodeURIComponent(range)}`);
               const labels = Array.isArray(data.labels) ? data.labels : [];
               const values = Array.isArray(data.values) ? data.values.map(Number) : [];
               const total = Number(data.total || 0);
               $("#chartTotal").textContent = money(total);
               if (!labels.length) {
                   chart.innerHTML = `<p class="empty-message">No delivered sales found for this period.</p>`;
                   return;
               }
               const max = Math.max(...values, 1);
               chart.innerHTML = labels.map((label, index) => {
                   const value = Number.isFinite(values[index]) ? values[index] : 0;
                   const height = value > 0 ? Math.max(3, (value / max) * 100) : 2;
                   const shortLabel = range === "year" ? label.slice(5) : (range === "month" ? label.slice(8) : label.slice(5));
                   return `<div class="bar-column" title="${esc(label)}: ${esc(money(value))}"><span style="height:${height}%;" aria-label="${esc(money(value))}"></span><small>${esc(shortLabel)}</small></div>`;
               }).join("");
           } catch (error) {
               console.error("Sales chart API failed:", error);
               chart.innerHTML = `<p class="empty-message">Sales data could not be loaded. Please refresh and try again.</p>`;
               $("#chartTotal").textContent = "—";
           }
       }

       function renderStats() {

           const summary = state.summary || {};

           $("#totalCrops").textContent =

               summary.totalCrops ?? state.crops.length;

           $("#activeProducts").textContent =

               summary.totalProducts ??

               state.products.filter(product => product.quantity > 0).length;

           $("#pendingOrders").textContent = "—";

           $("#totalEarnings").textContent =

               summary.totalEarnings != null

                   ? money(summary.totalEarnings)

                   : "—";

           renderCropStatus();

           renderCrops($("#cropSearch").value);

           renderProducts();

           renderOrders();

           renderChart();

           const complete =

               state.source.farm &&

               state.source.crops &&

               state.source.products &&

               state.source.summary;

           $("#dataModeNotice").innerHTML = complete

               ? `

                   <i class="fa-solid fa-circle-check"></i>

                   <span>

                       Farm, crop, product and summary data loaded from

                       available ORGO APIs.

                   </span>

               `

               : `

                   <i class="fa-solid fa-circle-info"></i>

                   <span>

                       Some backend data is unavailable. Browser-local data

                       is not proof of MySQL persistence. Check API access

                       and sign in with an approved farmer account.

                   </span>

               `;

       }

       function openModal(title, html) {

           $("#modalTitle").textContent = title;

           $("#modalBody").innerHTML = html;

           state.modal.show();

       }

       function actions() {

           return `

               <div class="modal-actions">

                   <button type="button"

                           class="btn btn-outline-orgo"

                           data-bs-dismiss="modal">

                       Cancel

                   </button>

                   <button type="submit" class="btn btn-orgo">

                       <i class="fa-solid fa-check"></i>

                       Save Details

                   </button>

               </div>

           `;

       }

       function field(name, label, value = "", type = "text", extra = "") {

           return `

               <div class="form-field">

                   <label for="field-${name}">${label}</label>

                   <input id="field-${name}"

                          name="${name}"

                          type="${type}"

                          value="${esc(value)}"

                          ${extra}>

               </div>

           `;

       }

       function selectField(name, label, options, selected) {

           return `

               <div class="form-field">

                   <label for="field-${name}">${label}</label>

                   <select id="field-${name}" name="${name}" required>

                       ${options.map(option => `

                           <option value="${esc(option)}"

                               ${option === selected ? "selected" : ""}>

                               ${esc(option)}

                           </option>

                       `).join("")}

                   </select>

               </div>

           `;

       }

       function farmForm() {

           const farm = state.farm || {};

           openModal("Farm Profile", `

               <form id="farmForm">

                   <div class="modal-form-grid">

                       ${field("farmName", "Farm name", farm.farmName,

                           "text", "required maxlength='100'")}

                       ${field("location", "Farm location", farm.location,

                           "text", "required maxlength='160'")}

                       ${field("area", "Land area (acres)", farm.area,

                           "number", "required min='0.01' step='0.01'")}

                       ${selectField("farmingMethod", "Farming method",

                           ["Organic", "Natural", "Mixed", "Conventional"],

                           farm.farmingMethod || "Organic")}

                   </div>

                   ${actions()}

               </form>

           `);

           $("#farmForm").addEventListener("submit", saveFarm);

       }

       async function saveFarm(event) {

           event.preventDefault();

           const data = new FormData(event.currentTarget);

           const payload = {

               farmerId: state.farmerId,

               farmName: String(data.get("farmName")).trim(),

               location: String(data.get("location")).trim(),

               area: num(data.get("area")),

               farmingMethod: data.get("farmingMethod")

           };

           if (!state.farmerId) {

               toast("Farmer ID is missing. Please log in again.");

               return;

           }

           try {

               let saved;

               if (state.farmId) {

                   saved = await request(`${API.farms}/${state.farmId}`, {

                       method: "PUT",

                       body: JSON.stringify({

                           ...payload,

                           id: state.farmId

                       })

                   });

               } else {

                   saved = await request(API.farms, {

                       method: "POST",

                       body: JSON.stringify(payload)

                   });

               }

               state.farm = normalizeFarm(saved || payload);

               state.farmId = state.farm.id;

               state.source.farm = true;

               write(KEY.farm, state.farm);

               state.modal.hide();

               renderFarm();

               renderStats();

               toast("Farm profile saved through the backend API.");

           } catch (error) {

               console.error("Farm save failed:", error);

               toast("Farm was NOT confirmed saved. Check the backend error.");

           }

       }

       function cropForm(crop = null) {

           const value = crop || {};

           const editing = !!crop;

           openModal(editing ? "Edit Crop" : "Add Crop", `

               <form id="cropForm">

                   <input type="hidden"

                          name="id"

                          value="${esc(value.id ?? "")}">

                   <div class="modal-form-grid">

                       ${field("name", "Crop name", value.name,

                           "text", "required maxlength='100'")}

                       ${field("area", "Allocated area (acres)", value.area,

                           "number", "required min='0.01' step='0.01'")}

                       ${field("sowingDate", "Sowing date", value.sowingDate,

                           "date", "required")}

                       ${field("expectedHarvest", "Expected harvest",

                           value.expectedHarvest, "date", "required")}

                       ${selectField("soilType", "Soil type", [

                           "Black Soil",

                           "Red Soil",

                           "Alluvial Soil",

                           "Laterite Soil",

                           "Sandy Soil",

                           "Clay Soil",

                           "Other"

                       ], value.soilType || "Black Soil")}

                       ${selectField("waterAvailability", "Water availability",

                           ["Low", "Medium", "High"],

                           value.waterAvailability || "Medium")}

                       ${selectField("status", "Crop status", [

                           "Planned",

                           "Growing",

                           "Ready for Harvest",

                           "Harvested"

                       ], value.status || "Planned")}

                   </div>

                   ${actions()}

               </form>

           `);

           $("#cropForm").addEventListener("submit", event => {

               saveCrop(event, editing);

           });

       }

       // Never silently treat a local-only crop as a backend-saved crop.

       async function saveCrop(event, editing) {

           event.preventDefault();

           const data = new FormData(event.currentTarget);

           const id = data.get("id");

           if (!state.farmerId) {

               toast("Farmer ID is missing. Please log in again.");

               return;

           }

           if (!state.farmId) {

               toast("Farm ID is unavailable. Check My Farm and backend access.");

               return;

           }

           const payload = {

               cropName: String(data.get("name")).trim(),

               area: num(data.get("area")),

               sowingDate: data.get("sowingDate") || null,

               expectedHarvest: data.get("expectedHarvest") || null,

               soilType: data.get("soilType"),

               waterAvailability: data.get("waterAvailability"),

               status: data.get("status"),

               farm: {

                   id: state.farmId

               }

           };

           try {

               const url = editing

                   ? `${API.crops}/${encodeURIComponent(id)}`

                   : API.crops;

               const saved = await request(url, {

                   method: editing ? "PUT" : "POST",

                   body: JSON.stringify(

                       editing

                           ? { ...payload, id: Number(id) }

                           : payload

                   )

               });

               if (!saved || saved.id == null) {

                   throw new Error(

                       "Backend did not return a saved crop ID."

                   );

               }

               const crop = normalizeCrop(saved);

               state.crops = editing

                   ? state.crops.map(existing =>

                       String(existing.id) === String(id)

                           ? crop

                           : existing

                   )

                   : [...state.crops, crop];

               state.source.crops = true;

               write(KEY.crops, state.crops);

               state.modal.hide();

               renderStats();

               toast("Crop saved through the backend API.");

           } catch (error) {

               console.error("Crop API save failed:", error);

               toast(

                   `Crop was NOT confirmed saved. Backend error: ${error.message}`

               );

           }

       }

       async function deleteCrop(id) {

           if (!confirm("Delete this crop?")) return;

           if (!state.farmerId || !state.source.crops) {

               toast("Crop data is not confirmed from the backend. Refresh and retry.");

               return;

           }

           if (String(id).startsWith("local-") || id == null) {

               toast("This crop has no backend ID and cannot be deleted from MySQL.");

               return;

           }

           try {

               await request(`${API.crops}/${encodeURIComponent(id)}`, {

                   method: "DELETE"

               });

               state.crops = state.crops.filter(

                   crop => String(crop.id) !== String(id)

               );

               write(KEY.crops, state.crops);

               renderStats();

               toast("Crop deleted through the backend API.");

           } catch (error) {

               console.error("Crop delete failed:", error);

               toast(`Crop was not deleted: ${error.message}`);

           }

       }

       function productForm(product = null) {

           const value = product || {};

           const editing = !!product;

           openModal(editing ? "Edit Product" : "Add Product", `

               <form id="productForm">

                   <input type="hidden" name="id" value="${esc(value.id ?? "")}">

                   <div class="modal-form-grid">

                       ${field("name", "Product name", value.name,

                           "text", "required maxlength='120'")}

						   ${selectField("category", "Category", [

						       "Vegetables",

						       "Fruits",

						       "Seeds",

						       "Agricultural Products",

						       "Organic Products",

						       "Fertilizers",

						       "Other"

						   ], value.category || "Vegetables")}

                       ${field("price", "Price (₹)", value.price ?? "",

                           "number", "required min='0.01' step='0.01'")}

                       ${field("quantity", "Available stock",

                           value.quantity ?? 0, "number",

                           "required min='0' step='1'")}

                       ${selectField("unit", "Stock unit", [

"kg", "gram", "packet", "piece", "litre", "ml", "bag", "dozen"

], value.unit || "kg")}

${selectField("organicStatus", "Organic status", [

                           "Pending",

                           "Organic",

                           "Not Verified"

                       ], value.organicStatus || "Pending")}

                       <div class="form-field full">

                           <label for="field-description">Description</label>

                           <textarea id="field-description"

                                     name="description"

                                     maxlength="1000">${esc(value.description || "")}</textarea>

                       </div>

                       <div class="form-field full">

                           <label for="productImage">Product image</label>

                           <input class="form-control"

                                  id="productImage"

                                  name="imageFile"

                                  type="file"

                                  accept="image/jpeg,image/png,image/webp"

                                  ${editing ? "" : "required"}>

                           <small class="text-muted">

                               JPG, PNG or WEBP. Maximum size: 10 MB.

                           </small>

                           <div class="mt-3">

                               <img id="productImagePreview"

                                    alt="Product image preview"

                                    src="${value.image ? esc(value.image) : ""}"

                                    style="display:${value.image ? "block" : "none"};width:160px;height:130px;object-fit:cover;border-radius:10px;border:1px solid #ddd;">

                           </div>

                       </div>

                   </div>

                   ${actions()}

               </form>

           `);

           const form = $("#productForm");

           const imageInput = $("#productImage");

           const preview = $("#productImagePreview");

           imageInput.addEventListener("change", function () {

               const file = this.files && this.files[0];

               if (!file) return;

               const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

               if (!allowedTypes.includes(file.type)) {

                   toast("Please select a JPG, PNG or WEBP image.");

                   this.value = "";

                   return;

               }

               if (file.size > 10 * 1024 * 1024) {

                   toast("Image size must not exceed 10 MB.");

                   this.value = "";

                   return;

               }

               if (preview.dataset.objectUrl) {

                   URL.revokeObjectURL(preview.dataset.objectUrl);

               }

               const objectUrl = URL.createObjectURL(file);

               preview.dataset.objectUrl = objectUrl;

               preview.src = objectUrl;

               preview.style.display = "block";

           });

           form.addEventListener("submit", event => saveProduct(event, editing));

       }

       async function saveProduct(event, editing) {

           event.preventDefault();

           const form = event.currentTarget;

           const data = new FormData(form);

           const id = data.get("id");

           const imageFile = data.get("imageFile");

           const submitButton = form.querySelector('button[type="submit"]');

           if (!state.farmerId) {

               toast("Farmer ID is missing. Please log in again.");

               return;

           }

           if (submitButton) submitButton.disabled = true;

           try {

               const existingProduct = editing

                   ? state.products.find(item => String(item.id) === String(id))

                   : null;

               let imagePath = existingProduct?.image || "";

               if (imageFile && imageFile.size > 0) {

                   if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)) {

                       throw new Error("Please select a JPG, PNG or WEBP image.");

                   }

                   if (imageFile.size > 10 * 1024 * 1024) {

                       throw new Error("Image size must not exceed 10 MB.");

                   }

                   const uploadData = new FormData();

                   uploadData.append("image", imageFile);

                   // Do not set Content-Type manually: the browser adds the multipart boundary.

                   const uploadResponse = await fetch("/api/products/images/upload", {

                       method: "POST",

                       credentials: "include",

                       headers: { "Accept": "application/json" },

                       body: uploadData

                   });

                   if (!uploadResponse.ok) {

                       const details = await uploadResponse.text().catch(() => "");

                       throw new Error(

                           details || `Image upload failed (HTTP ${uploadResponse.status}).`

                       );

                   }

                   const uploadResult = await uploadResponse.json();

                   imagePath = uploadResult?.image || uploadResult?.imagePath || uploadResult?.url || "";

                   if (!imagePath) {

                       throw new Error("Upload endpoint did not return an image path.");

                   }

               }

               if (!imagePath) {

                   throw new Error("Please select a product image.");

               }

               const payload = {

                   productName: String(data.get("name") || "").trim(),

                   category: data.get("category"),

                   price: num(data.get("price")),

                   quantity: num(data.get("quantity")),

               unit: data.get("unit") || "kg",

                   description: String(data.get("description") || "").trim(),

                   organicStatus: data.get("organicStatus"),

                   image: imagePath,

                   approvalStatus: "PENDING"

               };

               const url = editing

                   ? `${API.products}/${encodeURIComponent(id)}`

                   : API.products;

               const saved = await request(url, {

                   method: editing ? "PUT" : "POST",

                   body: JSON.stringify(editing ? { ...payload, id: Number(id) } : payload)

               });

               if (!saved || saved.id == null) {

                   throw new Error("Backend did not return a saved product ID.");

               }

               const savedProduct = normalizeProduct(saved);

               state.products = editing

                   ? state.products.map(item =>

                       String(item.id) === String(id) ? savedProduct : item

                     )

                   : [...state.products, savedProduct];

               state.source.products = true;

               write(KEY.products, state.products);

               state.modal.hide();

               renderStats();

               toast(editing

                   ? "Product updated successfully."

                   : "Product and image saved successfully.");

           } catch (error) {

               console.error("Product save failed:", error);

               toast(`Product was NOT confirmed saved: ${error.message}`);

           } finally {

               if (submitButton) submitButton.disabled = false;

           }

       }

       async function deleteProduct(id) {

           if (!confirm("Delete this product listing?")) return;

           if (!state.farmerId || !state.source.products) {

               toast("Product data is not confirmed from the backend.");

               return;

           }

           try {

               await request(`${API.products}/${encodeURIComponent(id)}`, {

                   method: "DELETE"

               });

               state.products = state.products.filter(

                   product => String(product.id) !== String(id)

               );

               write(KEY.products, state.products);

               renderStats();

               toast("Product deleted through the backend API.");

           } catch (error) {

               console.error("Product delete failed:", error);

               toast(`Product was not deleted: ${error.message}`);

           }

       }

       function recommendationForm() {

           const old = read(KEY.rec, {

               soilType: "Black Soil",

               season: "Kharif",

               water: "Medium",

               area: ""

           });

           openModal("Crop Recommendations", `

               <form id="recommendationForm">

                   <div class="modal-form-grid">

                       ${selectField("soilType", "Soil type", [

                           "Black Soil",

                           "Red Soil",

                           "Alluvial Soil",

                           "Laterite Soil",

                           "Sandy Soil",

                           "Clay Soil",

                           "Other"

                       ], old.soilType)}

                       ${selectField("season", "Season",

                           ["Kharif", "Rabi", "Zaid"], old.season)}

                       ${selectField("water", "Water availability",

                           ["Low", "Medium", "High"], old.water)}

                       ${field("area", "Land area (acres)", old.area,

                           "number", "required min='0.01' step='0.01'")}

                   </div>

                   ${actions()}

               </form>

           `);

           $("#recommendationForm").addEventListener("submit", async event => {

               event.preventDefault();

               const data = new FormData(event.currentTarget);

               const conditions = {

                   soilType: data.get("soilType"),

                   season: data.get("season"),

                   water: data.get("water"),

                   area: num(data.get("area"))

               };

               write(KEY.rec, conditions);

               await renderRecommendations(conditions, true);

               state.modal.hide();

           });

       }

       function localSuggestions(conditions) {

           const rules = {

               "Black Soil": {

                   Kharif: ["Soybean", "Tur", "Groundnut"],

                   Rabi: ["Chickpea", "Wheat"],

                   Zaid: ["Watermelon", "Cucumber"]

               },

               "Red Soil": {

                   Kharif: ["Groundnut", "Millet"],

                   Rabi: ["Chickpea", "Mustard"],

                   Zaid: ["Cucumber", "Watermelon"]

               },

               "Alluvial Soil": {

                   Kharif: ["Rice", "Maize"],

                   Rabi: ["Wheat", "Peas"],

                   Zaid: ["Cucumber", "Vegetables"]

               },

               "Laterite Soil": {

                   Kharif: ["Rice", "Millet"],

                   Rabi: ["Pulses", "Vegetables"],

                   Zaid: ["Vegetables"]

               },

               "Sandy Soil": {

                   Kharif: ["Millet", "Groundnut"],

                   Rabi: ["Carrot", "Mustard"],

                   Zaid: ["Watermelon"]

               },

               "Clay Soil": {

                   Kharif: ["Rice", "Vegetables"],

                   Rabi: ["Wheat", "Peas"],

                   Zaid: ["Vegetables"]

               },

               Other: {

                   Kharif: ["Millet", "Pulses"],

                   Rabi: ["Pulses", "Vegetables"],

                   Zaid: ["Seasonal vegetables"]

               }

           };

           let crops = [

               ...(rules[conditions.soilType]?.[conditions.season] ||

                   ["Pulses", "Seasonal vegetables"])

           ];

           if (conditions.water === "Low") {

               crops = crops.filter(crop =>

                   ["Millet", "Chickpea", "Mustard", "Pulses", "Groundnut"]

                       .includes(crop)

               );

               if (!crops.length) {

                   crops = ["Millet", "Pulses"];

               }

           }

           return [...new Set(crops)];

       }

       async function renderRecommendations(conditions, regenerate = false) {

           const summary = $("#recommendationSummary");

           const results = $("#recommendationResults");

           if (!conditions) {

               results.innerHTML = `

                   <article class="recommendation-card">

                       <span class="crop-emoji">🌱</span>

                       <div><h3>Crop Recommendations</h3><p>Complete the conditions form to request recommendations from the ORGO backend.</p></div>

                   </article>`;

               return;

           }

           summary.innerHTML = `

               <i class="fa-solid fa-circle-check"></i>

               <span>Conditions: ${esc(conditions.soilType)} · ${esc(conditions.season)} · ${esc(conditions.water)} water · ${esc(conditions.area)} acres</span>`;

           const cached = read(KEY.recResult, null);

           const sameConditions = state.farmerId != null &&

               Number(cached?.farmerId) === Number(state.farmerId) &&

               cached?.conditions &&

               cached.conditions.soilType === conditions.soilType &&

               cached.conditions.season === conditions.season &&

               cached.conditions.water === conditions.water &&

               Number(cached.conditions.area) === Number(conditions.area);

           let recommendation = !regenerate && sameConditions ? cached.recommendation : null;

           if (!recommendation) {

               results.innerHTML = `

                   <article class="recommendation-card"><span class="crop-emoji">⏳</span><div><h3>Generating recommendations…</h3><p>Contacting the ORGO backend.</p></div></article>`;

               try {

                   const query = new URLSearchParams({

                       soilType: conditions.soilType,

                       season: conditions.season,

                       waterAvailability: conditions.water,

                       landArea: String(conditions.area)

                   });

                   const data = await request(`/api/recommendations/generate?${query.toString()}`, { method: "POST" });

                   if (!data) throw new Error("The backend returned an empty response.");

                   const raw = Array.isArray(data) ? data :

                       data.recommendedCrops ?? data.recommendations ?? data.cropNames ??

                       data.recommendedCrop ?? (data.cropName || data.name ? [data] : null);

                   let names = [];

                   if (Array.isArray(raw)) {

                       names = raw.map(item => typeof item === "string" ? item : item?.cropName || item?.name).filter(Boolean);

                   } else if (typeof raw === "string") {

                       names = raw.split(/[,;]/).map(item => item.trim()).filter(Boolean);

                   }

                   names = [...new Set(names.map(name => String(name).trim()).filter(Boolean))];

                   if (!names.length) throw new Error("The backend did not return crop names. Check the API response format.");

                   recommendation = {

                       cropNames: names,

                       growingPeriod: data.growingPeriod ?? data.duration ?? null,

                       waterRequirement: data.waterRequirement ?? null,

                       organicTips: data.organicTips ?? data.tips ?? null

                   };

                   // Browser cache only. MySQL persistence must be implemented by the backend.

                   write(KEY.recResult, { farmerId: state.farmerId, conditions, recommendation });

               } catch (error) {

                   console.error("Crop recommendation API failed:", error);

                   results.innerHTML = `

                       <article class="recommendation-card"><span class="crop-emoji">⚠️</span><div><h3>Recommendations unavailable</h3><p>${esc(error.message || "Could not load recommendations.")}</p><p>Please check the backend API and try again.</p></div></article>`;

                   return;

               }

           }

           const names = recommendation?.cropNames || [];

           if (!names.length) {

               results.innerHTML = `<article class="recommendation-card"><span class="crop-emoji">ℹ️</span><div><h3>No matching crops found</h3><p>Try different farming conditions.</p></div></article>`;

               return;

           }

           results.innerHTML = names.map(name => `

               <article class="recommendation-card"><span class="crop-emoji">🌱</span><div>

                   <h3>${esc(name)}</h3>

                   ${recommendation.growingPeriod ? `<p>Growing period: ${esc(recommendation.growingPeriod)}</p>` : ""}

                   ${recommendation.waterRequirement ? `<p>Water requirement: ${esc(recommendation.waterRequirement)}</p>` : ""}

                   <span class="fit-badge">Recommended Crop</span>

               </div></article>`).join("");

           if (recommendation.organicTips) {

               results.insertAdjacentHTML("beforeend", `

                   <article class="recommendation-card"><span class="crop-emoji">🌿</span><div><h3>Organic Farming Tips</h3><p>${esc(recommendation.organicTips)}</p></div></article>`);

           }

           // The server owns the history and filters it by the authenticated farmer.

           await loadRecommendationHistory();

       }

       function renderRecommendationHistory(records) {

           const container = $("#recommendationHistoryList");

           if (!container) return;

           if (!Array.isArray(records) || records.length === 0) {

               container.innerHTML = `

                   <article class="recommendation-card"><span class="crop-emoji">🌱</span><div><h3>No saved recommendations yet</h3><p>Use Find Crops to generate and save your first recommendation.</p></div></article>`;

               return;

           }

           container.innerHTML = records.map(record => {

               const crops = String(record.recommendedCrops || "")

                   .split(/[,;]/).map(name => name.trim()).filter(Boolean);

               return `

                   <article class="recommendation-card recommendation-history-card">

                     <span class="crop-emoji">📋</span>

                     <div>

                       <h3>Recommendation #${esc(record.id)}</h3>

                       <p><strong>Conditions:</strong> ${esc(record.soilType)} · ${esc(record.season)} · ${esc(record.waterAvailability)} water · ${esc(record.landArea)} acres</p>

                       <p><strong>Crops:</strong> ${esc(crops.join(", ") || "No crop names saved")}</p>

                       ${record.growingPeriod ? `<p><strong>Growing period:</strong> ${esc(record.growingPeriod)}</p>` : ""}

                       ${record.waterRequirement ? `<p><strong>Water requirement:</strong> ${esc(record.waterRequirement)}</p>` : ""}

                       ${record.organicTips ? `<p><strong>Organic tips:</strong> ${esc(record.organicTips)}</p>` : ""}

                     </div>

                   </article>`;

           }).join("");

       }

       async function loadRecommendationHistory() {

           const container = $("#recommendationHistoryList");

           if (!container) return;

           container.innerHTML = `<article class="recommendation-card"><span class="crop-emoji">⏳</span><div><h3>Loading history…</h3><p>Fetching records for the logged-in farmer.</p></div></article>`;

           try {

               const records = await request("/api/recommendations/history");

               renderRecommendationHistory(records);

           } catch (error) {

               console.error("Could not load recommendation history:", error);

               container.innerHTML = `<article class="recommendation-card"><span class="crop-emoji">⚠️</span><div><h3>History unavailable</h3><p>${esc(error.message || "Could not load your saved recommendations.")}</p><p>Check that you are logged in as a farmer and the backend has been restarted with the history update.</p></div></article>`;

           }

       }

       function setupChecklist() {

           const saved = read(KEY.checklist, {});

           $$("[data-check]").forEach(input => {

               input.checked = !!saved[input.dataset.check];

               input.addEventListener("change", () => {

                   const values = read(KEY.checklist, {});

                   values[input.dataset.check] = input.checked;

                   write(KEY.checklist, values);

                   updateChecklist();

               });

           });

           updateChecklist();

       }

       function updateChecklist() {

           const items = $$("[data-check]");

           $("#checklistCount").textContent =

               `${items.filter(item => item.checked).length}/${items.length}`;

       }

       function setupVerification() {

           const old = read(KEY.verification, null);

           if (old) {

               $("#verificationStatus").textContent =

                   `Recorded locally: ${old.name} (${old.size} bytes). Not uploaded.`;

           }

           $("#verificationForm").addEventListener("submit", event => {

               event.preventDefault();

               const file = $("#verificationFile").files[0];

               if (!file) {

                   toast("Select a document first.");

                   return;

               }

               if (!/.(pdf|jpe?g|png)$/i.test(file.name)) {

                   toast("Choose PDF, JPG or PNG.");

                   return;

               }

               const item = {

                   name: file.name,

                   size: file.size,

                   recordedAt: new Date().toISOString()

               };

               write(KEY.verification, item);

               $("#verificationStatus").textContent =

                   `Recorded locally: ${item.name} (${item.size} bytes). Not uploaded.`;

               event.currentTarget.reset();

               toast("Document details recorded locally only.");

           });

       }

       function setupNavigation() {

           const links = $$(".subnav-link");

           const sections = links

               .map(link => $(link.getAttribute("href")))

               .filter(Boolean);

           if (!("IntersectionObserver" in window)) return;

           const observer = new IntersectionObserver(entries => {

               entries.forEach(entry => {

                   if (!entry.isIntersecting) return;

                   links.forEach(link => {

                       link.classList.toggle(

                           "active",

                           link.getAttribute("href") === `#${entry.target.id}`

                       );

                   });

               });

           }, {

               rootMargin: "-18% 0px -70% 0px"

           });

           sections.forEach(section => observer.observe(section));

       }

       function setupEvents() {

           $$("[data-open-modal]").forEach(button => {

               button.addEventListener("click", () => {

                   switch (button.dataset.openModal) {

                       case "farm":

                           farmForm();

                           break;

                       case "crop":

                           cropForm();

                           break;

                       case "product":

                           productForm();

                           break;

                       case "recommendation":

                           recommendationForm();

                           break;

                   }

               });

           });

           $("#cropsTableBody").addEventListener("click", event => {

               const edit = event.target.closest("[data-edit-crop]");

               const remove = event.target.closest("[data-delete-crop]");

               if (edit) {

                   const crop = state.crops.find(item =>

                       String(item.id) === edit.dataset.editCrop

                   );

                   if (crop) cropForm(crop);

               }

               if (remove) {

                   deleteCrop(remove.dataset.deleteCrop);

               }

           });

           $("#productsTableBody").addEventListener("click", event => {

               const edit = event.target.closest("[data-edit-product]");

               const remove = event.target.closest("[data-delete-product]");

               if (edit) {

                   const product = state.products.find(item =>

                       String(item.id) === edit.dataset.editProduct

                   );

                   if (product) productForm(product);

               }

               if (remove) {

                   deleteProduct(remove.dataset.deleteProduct);

               }

           });

           $("#cropSearch").addEventListener("input", event => {

               renderCrops(event.target.value);

           });

           $("#salesRange").addEventListener("change", () => {
               renderChart();
           });

           $("#ordersTableBody").addEventListener("change", async event => {
               const select = event.target.closest(".farmer-order-status");
               if (select) await updateFarmerOrderStatus(select);
           });

           $("#refreshOrders").addEventListener("click", async () => {
               const button = $("#refreshOrders");
               button.disabled = true;
               try {
                   await loadOrders();
                   renderOrders();
                   toast(state.ordersError
                       ? "Orders could not be refreshed. Check the backend error."
                       : "Farmer orders refreshed.");
               } finally {
                   button.disabled = false;
               }
           });

           const refreshRecommendationHistory = $("#refreshRecommendationHistory");

           if (refreshRecommendationHistory) {

               refreshRecommendationHistory.addEventListener("click", loadRecommendationHistory);

           }

           setupFarmerNotifications();

           const logoutButton = $("#logoutButton");

           if (logoutButton) {

               logoutButton.addEventListener("click", async () => {

                   if (!confirm("Are you sure you want to logout?")) {

                       return;

                   }

                   logoutButton.disabled = true;

                   logoutButton.setAttribute("aria-busy", "true");

                   try {

                       // Invalidate the authenticated server session first.

                       const response = await fetch("/api/users/logout", {

                           method: "POST",

                           credentials: "include",

                           cache: "no-store",

                           headers: {

                               "Accept": "application/json"

                           }

                       });

                       if (!response.ok) {

                           const details = await response.text().catch(() => "");

                           throw new Error(

                               details || `Logout failed (HTTP ${response.status}).`

                           );

                       }

                       // Clear only this farmer dashboard's browser-side cached data.

                       const farmerStorageKeys = [

                           "orgo_farmer_profile",

                           KEY.farm,

                           KEY.crops,

                           KEY.products,

                           KEY.checklist,

                           KEY.rec,

                           KEY.recResult,

                           KEY.verification

                       ];

                       farmerStorageKeys.forEach(key => {

                           try {

                               localStorage.removeItem(key);

                           } catch (storageError) {

                               console.warn("Unable to clear cached farmer data:", storageError);

                           }

                       });

                       // Replace history so the Logout click does not return to this page.

                       window.location.replace("/html/farmer-login.html");

                   } catch (error) {

                       console.error("ORGO logout failed:", error);

                       toast("Logout could not be confirmed. Please try again.");

                       logoutButton.disabled = false;

                       logoutButton.removeAttribute("aria-busy");

                   }

               });

           }

       }

       async function setupFarmerNotifications() {
           const button = $("#notificationButton");
           if (!button) return;

           let panel = $("#orgoNotificationPanel");
           if (!panel) {
               panel = document.createElement("section");
               panel.id = "orgoNotificationPanel";
               panel.setAttribute("aria-label", "Notifications");
               Object.assign(panel.style, {
                   display: "none", position: "absolute", right: "0", top: "calc(100% + 10px)",
                   width: "min(360px, calc(100vw - 24px))", maxHeight: "420px", overflowY: "auto",
                   background: "#fffef8", color: "#243b2b", border: "1px solid #d8e5d0",
                   borderRadius: "12px", boxShadow: "0 12px 32px rgba(20, 50, 28, .18)",
                   zIndex: "2000", padding: "14px"
               });
               const holder = button.parentElement;
               if (holder) {
                   if (getComputedStyle(holder).position === "static") holder.style.position = "relative";
                   holder.appendChild(panel);
               }
           }

           let badge = button.querySelector(".orgo-notification-badge");
           if (!badge) {
               badge = document.createElement("span");
               badge.className = "orgo-notification-badge";
               Object.assign(badge.style, {
                   position: "absolute", top: "-4px", right: "-4px", minWidth: "18px", height: "18px",
                   borderRadius: "10px", padding: "0 4px", background: "#e0523d", color: "white",
                   fontSize: "11px", lineHeight: "18px", fontWeight: "700", display: "none", textAlign: "center"
               });
               button.style.position = "relative";
               button.appendChild(badge);
           }

           const escapeText = value => String(value ?? "").replace(/[&<>\"']/g, char => ({
               "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
           }[char]));

           async function loadNotifications() {
               panel.innerHTML = '<p style="margin:8px 0;color:#58705c">Loading notifications…</p>';
               panel.style.display = "block";
               try {
                   const data = await request("/api/notifications/mine", { method: "GET" });
                   const notifications = Array.isArray(data) ? data : (data.notifications || []);
                   const unread = Number(data.unreadCount ?? notifications.filter(item => !item.read).length);
                   badge.textContent = unread > 99 ? "99+" : String(unread);
                   badge.style.display = unread ? "block" : "none";
                   if (!notifications.length) {
                       panel.innerHTML = '<div style="padding:18px 6px;text-align:center;color:#58705c"><strong>No notifications yet</strong><p style="margin:6px 0 0;font-size:13px">Order and product updates will appear here.</p></div>';
                       return;
                   }
                   panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><strong>Notifications</strong><button type="button" id="orgoMarkAllRead" style="border:0;background:transparent;color:#187443;font-size:12px;font-weight:700;cursor:pointer">Mark all read</button></div>' + notifications.map(item => `
                       <button type="button" class="orgo-notification-item" data-notification-id="${Number(item.id)}" data-notification-read="${Boolean(item.read)}" style="display:block;width:100%;text-align:left;border:0;border-top:1px solid #e5ecdF;background:${item.read ? 'transparent' : '#edf6e8'};padding:11px 8px;cursor:pointer;color:inherit">
                         <span style="display:flex;justify-content:space-between;gap:8px;align-items:start"><strong style="font-size:13px">${escapeText(item.title || 'Notification')}</strong>${item.read ? '' : '<span style="width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#21834b;margin-top:5px"></span>'}</span>
                         <span style="display:block;font-size:12px;line-height:1.5;color:#58705c;margin-top:4px">${escapeText(item.message || '')}</span>
                       </button>`).join("");
                   panel.querySelectorAll(".orgo-notification-item").forEach(itemButton => {
                       itemButton.addEventListener("click", async () => {
                           if (itemButton.dataset.notificationRead === "true") return;
                           try {
                               await request(`/api/notifications/mine/${itemButton.dataset.notificationId}/read`, { method: "PUT" });
                               await loadNotifications();
                           } catch (error) { console.error("Could not mark notification as read:", error); toast("Could not update notification. Please try again."); }
                       });
                   });
                   const markAll = panel.querySelector("#orgoMarkAllRead");
                   if (markAll) markAll.addEventListener("click", async () => {
                       try {
                           await request("/api/notifications/mine/read-all", { method: "PUT" });
                           await loadNotifications();
                       } catch (error) { console.error("Could not mark notifications as read:", error); toast("Could not update notifications. Please try again."); }
                   });
               } catch (error) {
                   console.error("Could not load farmer notifications:", error);
                   panel.innerHTML = '<p style="margin:8px 0;color:#a33">Notifications could not be loaded. Please refresh or log in again.</p>';
               }
           }

           button.addEventListener("click", event => {
               event.stopPropagation();
               if (panel.style.display === "block") panel.style.display = "none";
               else loadNotifications();
           });
           document.addEventListener("click", event => {
               if (!panel.contains(event.target) && !button.contains(event.target)) panel.style.display = "none";
           });
           try {
               const data = await request("/api/notifications/mine", { method: "GET" });
               const notifications = Array.isArray(data) ? data : (data.notifications || []);
               const unread = Number(data.unreadCount ?? notifications.filter(item => !item.read).length);
               badge.textContent = unread > 99 ? "99+" : String(unread);
               badge.style.display = unread ? "block" : "none";
           } catch (error) {
               console.warn("Notification count unavailable:", error.message);
           }
       }

       async function init() {

           $("#currentDate").textContent =

               new Date().toLocaleDateString("en-IN", {

                   weekday: "long",

                   day: "numeric",

                   month: "long",

                   year: "numeric"

               });

           $("#footerYear").textContent = new Date().getFullYear();

           state.modal = new bootstrap.Modal($("#dashboardModal"));

           state.toast = new bootstrap.Toast($("#dashboardToast"), {

               delay: 3200

           });

           state.farmerId = await farmerIdFromSession();

        const cachedRecommendation = read(KEY.recResult, null);

        if (cachedRecommendation && Number(cachedRecommendation.farmerId) !== Number(state.farmerId)) {

            localStorage.removeItem(KEY.recResult);

        }

           await Promise.all([

               loadFarm(),

               loadCrops(),

               loadProducts(),

               loadSummary(),

               loadOrders()

           ]);

           renderFarm();

           renderRecommendations(read(KEY.rec, null));

           await loadRecommendationHistory();

           setupChecklist();

           setupVerification();

           setupNavigation();

           setupEvents();

           renderStats();

       }

       // If the browser restores this page from its back-forward cache, verify

       // the server session again before treating the dashboard as authenticated.

       window.addEventListener("pageshow", event => {

           if (!event.persisted) return;

           fetch("/api/users/me", {

               method: "GET",

               credentials: "include",

               cache: "no-store",

               headers: { "Accept": "application/json" }

           })

               .then(async response => {

                   if (!response.ok) throw new Error("Session is no longer authenticated.");

                   const user = await response.json();

                   const role = String(user && user.role ? user.role : "")

                       .replace(/^ROLE_/i, "")

                       .trim()

                       .toUpperCase();

                   if (!user || user.authenticated !== true || role !== "FARMER") {

                       throw new Error("An authenticated farmer session is required.");

                   }

               })

               .catch(() => {

                   window.location.replace("/html/farmer-login.html");

               });

       });

       document.addEventListener("DOMContentLoaded", () => {

           init().catch(error => {

               console.error("ORGO dashboard initialization failed:", error);

               const message = String(error && error.message ? error.message : "");

               if (/\b401\b|\b403\b|not authenticated|requires a FARMER account/i.test(message)) {

                   window.location.replace("/html/farmer-login.html");

                   return;

               }

               toast("Dashboard could not fully initialize. Check DevTools Console.");

           });

       });

})();
