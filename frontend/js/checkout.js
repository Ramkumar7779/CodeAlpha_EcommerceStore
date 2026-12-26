async function placeOrder(e) {
    e.preventDefault();
    const msg = document.getElementById("order-msg");
    const cart = getCart();
    const { token } = getAuth();

    if (cart.length === 0) {
        msg.textContent = "Your cart is empty.";
        return;
    }

    const payload = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        address: document.getElementById("address").value.trim(),
        items: cart
    };

    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
        msg.textContent = data.message || "Failed to place order";
        return;
    }

    localStorage.removeItem("rk_cart");
    updateCartBadge();
    msg.textContent = `Order #${data.order.id} placed! Total: ₹${data.order.totalAmount}`;
    loadOrders();
}

async function loadOrders() {
    const list = document.getElementById("my-orders");
    if (!list) return;
    const res = await fetch(`${API_BASE}/orders`);
    const data = await res.json();
    const orders = data.orders || [];
    list.innerHTML = orders
        .map((o) => `<li><strong>#${o.id}</strong> — ${o.name} — ₹${o.totalAmount} (${o.status})</li>`)
        .join("");
}

document.addEventListener("DOMContentLoaded", () => {
    const { user } = getAuth();
    if (user) {
        if (document.getElementById("name")) document.getElementById("name").value = user.name || "";
        if (document.getElementById("email")) document.getElementById("email").value = user.email || "";
    }
    document.getElementById("checkout-form")?.addEventListener("submit", placeOrder);
    loadOrders();
});