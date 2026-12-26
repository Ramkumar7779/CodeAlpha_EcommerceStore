function changeQty(id, delta) {
    const cart = getCart()
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0);
    saveCart(cart);
    renderCart();
}

function removeItem(id) {
    saveCart(getCart().filter((item) => item.id !== id));
    renderCart();
}

function renderCart() {
    const container = document.getElementById("cart-content");
    if (!container) return;
    const cart = getCart();
    if (cart.length === 0) {
        container.innerHTML = `<p>Your cart is empty. <a href="index.html">Shop now</a></p>`;
        return;
    }
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    container.innerHTML = `
        <table>
            <thead>
                <tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th>Action</th></tr>
            </thead>
            <tbody>
                ${cart
                    .map(
                        (i) => `
                    <tr>
                        <td>${i.name}</td>
                        <td>₹${i.price}</td>
                        <td>
                            <button onclick="changeQty(${i.id}, -1)">-</button>
                            <span style="margin:0 8px;">${i.qty}</span>
                            <button onclick="changeQty(${i.id}, 1)">+</button>
                        </td>
                        <td>₹${i.price * i.qty}</td>
                        <td><button onclick="removeItem(${i.id})">Remove</button></td>
                    </tr>
                `
                    )
                    .join("")}
            </tbody>
        </table>
        <h3 style="margin-top:16px;">Total: ₹${total}</h3>
        <a class="btn" style="margin-top:12px;" href="checkout.html">Proceed to Checkout</a>
    `;
}

document.addEventListener("DOMContentLoaded", renderCart);function changeQty(id, delta) {
    const cart = getCart()
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0);
    saveCart(cart);
    renderCart();
}

function removeItem(id) {
    saveCart(getCart().filter((item) => item.id !== id));
    renderCart();
}

function renderCart() {
    const container = document.getElementById("cart-content");
    if (!container) return;
    const cart = getCart();
    if (cart.length === 0) {
        container.innerHTML = `<p>Your cart is empty. <a href="index.html">Shop now</a></p>`;
        return;
    }
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    container.innerHTML = `
        <table>
            <thead>
                <tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th>Action</th></tr>
            </thead>
            <tbody>
                ${cart
                    .map(
                        (i) => `
                    <tr>
                        <td>${i.name}</td>
                        <td>₹${i.price}</td>
                        <td>
                            <button onclick="changeQty(${i.id}, -1)">-</button>
                            <span style="margin:0 8px;">${i.qty}</span>
                            <button onclick="changeQty(${i.id}, 1)">+</button>
                        </td>
                        <td>₹${i.price * i.qty}</td>
                        <td><button onclick="removeItem(${i.id})">Remove</button></td>
                    </tr>
                `
                    )
                    .join("")}
            </tbody>
        </table>
        <h3 style="margin-top:16px;">Total: ₹${total}</h3>
        <a class="btn" style="margin-top:12px;" href="checkout.html">Proceed to Checkout</a>
    `;
}

document.addEventListener("DOMContentLoaded", renderCart);