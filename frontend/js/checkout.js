function getShippingKey(user) {
    const u = user || getAuth().user;
    const id = u?.id ?? u?.email ?? "guest";
    return `rk_shipping_${id}`;
}

function purgeOtherShippingKeys(activeKey) {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k === "rk_shipping" || (k.startsWith("rk_shipping_") && k !== activeKey))) {
            keysToRemove.push(k);
        }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
}

function clearShippingInputs() {
    ["name", "phone", "address", "city", "pincode"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
}

function fillShippingInputs(s, fallbackName = "") {
    if (document.getElementById("name")) {
        document.getElementById("name").value = s?.name || fallbackName || "";
    }
    if (document.getElementById("phone")) document.getElementById("phone").value = s?.phone || "";
    if (document.getElementById("address")) document.getElementById("address").value = s?.address || "";
    if (document.getElementById("city")) document.getElementById("city").value = s?.city || "";
    if (document.getElementById("pincode")) document.getElementById("pincode").value = s?.pincode || "";
}

function readShippingInputs() {
    return {
        name: document.getElementById("name")?.value.trim() || "",
        phone: (document.getElementById("phone")?.value || "").replace(/\D/g, "").slice(-10),
        address: document.getElementById("address")?.value.trim() || "",
        city: document.getElementById("city")?.value.trim() || "",
        pincode: (document.getElementById("pincode")?.value || "").replace(/\D/g, "").slice(0, 6)
    };
}

function scheduleAutofillClear(fallbackName = "") {
    [150, 500].forEach((delay) => {
        setTimeout(() => {
            const { user } = getAuth();
            const activeKey = getShippingKey(user);
            const hasSaved = Boolean(localStorage.getItem(activeKey));
            if (!hasSaved) {
                clearShippingInputs();
                if (document.getElementById("name")) {
                    document.getElementById("name").value = fallbackName || user?.name || "";
                }
            }
        }, delay);
    });
}

async function loadUserShipping() {
    const { token, user } = getAuth();
    clearShippingInputs();

    if (!token || !user) return;

    const activeKey = getShippingKey(user);
    purgeOtherShippingKeys(activeKey);

    if (document.getElementById("name")) {
        document.getElementById("name").value = user.name || "";
    }

    const cached = JSON.parse(localStorage.getItem(activeKey) || "null");
    if (cached) {
        fillShippingInputs(cached, user.name || "");
    }

    try {
        const res = await fetch(`${API_BASE}/shipping`, {
            headers: authHeaders()
        });
        if (res.status === 401) {
            logout();
            return;
        }
        if (!res.ok) {
            scheduleAutofillClear(user.name || "");
            return;
        }

        const data = await res.json();
        const serverShipping = data.shipping || null;
        if (serverShipping) {
            localStorage.setItem(activeKey, JSON.stringify(serverShipping));
            fillShippingInputs(serverShipping, user.name || "");
        } else {
            localStorage.removeItem(activeKey);
            clearShippingInputs();
            if (document.getElementById("name")) {
                document.getElementById("name").value = user.name || "";
            }
            scheduleAutofillClear(user.name || "");
        }
    } catch (_) {
        scheduleAutofillClear(user.name || "");
    }
}

async function placeOrder(e) {
    e.preventDefault();
    const msg = document.getElementById("order-msg");
    const cart = getCart();
    const { token, user } = getAuth();

    if (!token || !user) {
        msg.textContent = "Please login first to place an order.";
        return;
    }
    if (cart.length === 0) {
        msg.textContent = "Your cart is empty.";
        return;
    }

    const shipping = readShippingInputs();

    const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ items: cart, shipping })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        msg.textContent = data.message || "Failed to place order";
        return;
    }

    localStorage.setItem(getShippingKey(user), JSON.stringify(shipping));
    saveCart([]);
    msg.textContent = `Order #${data.order.id} placed! Total: ₹${data.order.total}`;
    loadOrders();
}

async function loadOrders() {
    const list = document.getElementById("my-orders");
    if (!list) return;
    const { token } = getAuth();
    if (!token) {
        list.innerHTML = `<li>Please login to view your orders.</li>`;
        return;
    }

    const res = await fetch(`${API_BASE}/orders`, {
        headers: authHeaders()
    });
    if (res.status === 401) {
        logout();
        return;
    }
    if (!res.ok) {
        list.innerHTML = `<li>Could not load orders.</li>`;
        return;
    }
    const data = await res.json();
    const orders = data.orders || [];
    list.innerHTML = orders.length
        ? orders
              .map(
                  (o) =>
                      `<li><strong>#${o.id}</strong> — ${o.shipping?.name || ""} — ₹${o.total} (${o.status})</li>`
              )
              .join("")
        : `<li>No orders yet.</li>`;
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("checkout-form");
    if (form) form.setAttribute("autocomplete", "off");

    loadUserShipping();
    form?.addEventListener("submit", placeOrder);
    loadOrders();
});