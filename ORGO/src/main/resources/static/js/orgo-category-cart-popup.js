(() => {
    const CART_KEYS = ["orgo_cart", "orgoCart"];

    const money = n => "₹" + (Number(n) || 0).toFixed(2);

    const readCart = () => {
        for (const key of CART_KEYS) {
            try {
                const v = JSON.parse(localStorage.getItem(key) || "null");
                if (Array.isArray(v) && v.length) return v;
            } catch (e) {}
        }
        return [];
    };

    const pick = (o, keys, fallback = "") => {
        for (const k of keys) {
            if (o && o[k] != null && o[k] !== "") return o[k];
        }
        return fallback;
    };

    const itemName = i =>
        String(pick(i, ["name", "productName", "product_name", "title"], "Product"));

    const itemPrice = i =>
        Number(pick(i, ["price", "productPrice", "product_price", "unitPrice"], 0)) || 0;

    const itemQty = i =>
        Math.max(1, Number(pick(i, ["quantity", "qty", "count"], 1)) || 1);

    const itemImage = i =>
        String(pick(i, ["image", "imageUrl", "image_url", "productImage", "img"], ""));

    /* Popup styling */
    const css = document.createElement("style");

    css.textContent = `
        #orgo-category-cart-modal {
            position: fixed;
            inset: 0;
            z-index: 100000;
            background: rgba(0, 0, 0, 0.62);
            display: none;
            align-items: center;
            justify-content: center;
            padding: 18px;
        }

        #orgo-category-cart-modal.show {
            display: flex;
        }

        #orgo-category-cart-modal .occ-dialog {
            width: min(560px, 100%);
            max-height: 85vh;
            overflow: auto;
            background: #ffffff;
            border-radius: 14px;
            box-shadow: 0 18px 60px #0005;
            color: #222222;
        }

        #orgo-category-cart-modal .occ-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 18px 22px;
            border-bottom: 1px solid #e6e6e6;
        }

        #orgo-category-cart-modal h3 {
            margin: 0;
            font-size: 21px;
            color: #242629;
        }

        #orgo-category-cart-modal .occ-close {
            border: 0;
            background: #f0f1eb;
            border-radius: 50%;
            width: 38px;
            height: 38px;
            font-size: 27px;
            cursor: pointer;
            color: #333333;
        }

        #orgo-category-cart-modal .occ-items {
            list-style: none;
            margin: 0;
            padding: 8px 22px;
            max-height: 45vh;
            overflow: auto;
        }

        #orgo-category-cart-modal .occ-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 0;
            border-bottom: 1px solid #eeeeee;
        }

        #orgo-category-cart-modal .occ-item img {
            width: 58px;
            height: 58px;
            object-fit: contain;
            border-radius: 8px;
            background: #f6f6f2;
        }

        #orgo-category-cart-modal .occ-details {
            flex: 1;
            min-width: 0;
        }

        #orgo-category-cart-modal .occ-name {
            font-weight: 700;
            margin-bottom: 4px;
        }

        #orgo-category-cart-modal .occ-sub {
            font-size: 13px;
            color: #666666;
        }

        #orgo-category-cart-modal .occ-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
            padding: 18px 22px;
            background: #fafbf8;
            border-top: 1px solid #eeeeee;
        }

        #orgo-category-cart-modal .occ-total {
            font-size: 17px;
            font-weight: 700;
            color: #242629;
        }

        /* Updated button color */
        #orgo-category-cart-modal .occ-continue {
            display: inline-block;
            background: #198754;
            color: #ffffff;
            text-decoration: none;
            font-weight: 700;
            border: none;
            border-radius: 7px;
            padding: 12px 16px;
            cursor: pointer;
            transition: background 0.2s ease;
        }

        #orgo-category-cart-modal .occ-continue:hover {
            background: #157347;
            color: #ffffff;
        }

        #orgo-category-cart-modal .occ-empty {
            padding: 22px;
            color: #666666;
        }

        /* Keep toast messages dark like the Home page */
        #orgoToastContainer .orgo-toast,
        #orgoVegetableToast {
            background: #242629 !important;
            color: #ffffff !important;
            border-color: #242629 !important;
            box-shadow: 0 8px 24px #0003 !important;
        }

        @media (max-width: 480px) {
            #orgo-category-cart-modal {
                padding: 10px;
            }

            #orgo-category-cart-modal .occ-head,
            #orgo-category-cart-modal .occ-foot {
                padding: 14px;
            }

            #orgo-category-cart-modal .occ-items {
                padding: 8px 14px;
            }

            #orgo-category-cart-modal .occ-continue {
                width: 100%;
                text-align: center;
            }
        }
    `;

    document.head.appendChild(css);

    /* Create popup */
    const modal = document.createElement("div");

    modal.id = "orgo-category-cart-modal";
    modal.setAttribute("aria-hidden", "true");

    modal.innerHTML = `
        <div class="occ-dialog"
             role="dialog"
             aria-modal="true"
             aria-labelledby="occ-title">

            <div class="occ-head">
                <h3 id="occ-title">🛒 Your Cart</h3>
                <button class="occ-close"
                        type="button"
                        aria-label="Close cart">×</button>
            </div>

            <ul class="occ-items"></ul>

            <div class="occ-foot">
                <span class="occ-total">Total: ₹0.00</span>

                <a class="occ-continue"
                   href="/html/shopingcard.html">
                    Continue to Cart / Checkout
                </a>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const list = modal.querySelector(".occ-items");
    const total = modal.querySelector(".occ-total");

    function render() {
        const cart = readCart();

        list.replaceChildren();

        let sum = 0;

        if (!cart.length) {
            const li = document.createElement("li");
            li.className = "occ-empty";
            li.textContent = "Your cart is empty.";
            list.appendChild(li);
        }

        cart.forEach(i => {
            const q = itemQty(i);
            const p = itemPrice(i);

            sum += p * q;

            const li = document.createElement("li");
            li.className = "occ-item";

            const src = itemImage(i);

            if (src) {
                const img = document.createElement("img");
                img.src = src;
                img.alt = itemName(i);

                img.onerror = () => img.remove();

                li.appendChild(img);
            }

            const d = document.createElement("div");
            d.className = "occ-details";

            const nm = document.createElement("div");
            nm.className = "occ-name";
            nm.textContent = itemName(i);

            const sub = document.createElement("div");
            sub.className = "occ-sub";
            sub.textContent = `${money(p)} × ${q}`;

            d.append(nm, sub);
            li.appendChild(d);

            const line = document.createElement("strong");
            line.textContent = money(p * q);

            li.appendChild(line);
            list.appendChild(li);
        });

        total.textContent = "Total: " + money(sum);
    }

    function open() {
        render();
        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function close() {
        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    modal.querySelector(".occ-close").addEventListener("click", close);

    modal.addEventListener("click", e => {
        if (e.target === modal) close();
    });

    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && modal.classList.contains("show")) {
            close();
        }
    });

    document.addEventListener("click", e => {
        const link = e.target.closest("a[href]");

        if (!link) return;

        const href = link.getAttribute("href") || "";

        const isCart =
            /(shopingcard|shoppingcart|shopping-cart|cart\.html)/i.test(href) ||
            link.matches('[aria-label*="cart" i], [data-action="open-cart"]');

        if (isCart && !link.classList.contains("occ-continue")) {
            e.preventDefault();
            open();
        }
    });

    window.addEventListener("storage", e => {
        if (CART_KEYS.includes(e.key)) {
            render();
        }
    });
})();