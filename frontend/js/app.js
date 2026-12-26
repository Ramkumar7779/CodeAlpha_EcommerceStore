const API_BASE = "http://localhost:5000/api";
let toastTimer = null;

function getProductImageUrl(product) {
    const images = {
        1: "./images/headphones.jpg",
        2: "./images/watch.jpg",
        3: "./images/shoes.jpg",
        4: "./images/backpack.jpg"
    };
    return images[product?.id] || "./images/headphones.jpg";
}

function showToast(msg) {
    let t = document.getElementById("rk-toast");
    if (!t) {
        t = document.createElement("div");
        t.id = "rk-toast";
        t.className = "rk-toast";
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

function getAuth() {
    return {
        token: localStorage.getItem("rk_token"),
        user: JSON.parse(localStorage.getItem("rk_user") || "null")
    };
}

function setAuth(token, user) {
    localStorage.setItem("rk_token", token);
    localStorage.setItem("rk_user", JSON.stringify(user));
}

function getCartKey() {
    const { user } = getAuth();
    const id = user?.id ?? user?.email ?? "guest";
    return `rk_cart_${id}`;
}

function getCart() {
    return JSON.parse(localStorage.getItem(getCartKey()) || "[]");
}

function saveCart(cart) {
    localStorage.setItem(getCartKey(), JSON.stringify(cart));
    updateCartBadge();
}

function addToCart(product, qty = 1) {
    const cart = getCart();
    const existing = cart.find((i) => i.id === product.id);
    if (existing) existing.qty += qty;
    else cart.push({ id: product.id, name: product.name, price: product.price, qty });
    saveCart(cart);
    showToast(`${product.name} added to cart`);
}

function updateCartBadge() {
    const badge = document.getElementById("cart-count");
    if (badge) badge.textContent = getCart().reduce((s, i) => s + i.qty, 0);
}

function authHeaders(extra = {}) {
    const { token } = getAuth();
    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extra
    };
}

function logout() {
    localStorage.removeItem("rk_token");
    localStorage.removeItem("rk_user");
    updateCartBadge();
    location.href = "index.html";
}

function renderNavAuth() {
    const el = document.getElementById("auth-nav");
    if (!el) return;
    const { user } = getAuth();

    if (!user) {
        el.innerHTML = `<a href="auth.html" class="btn-login-nav">Login / Register</a>`;
        return;
    }

    const firstLetter = (user.name || "U").trim().charAt(0).toUpperCase();
    el.innerHTML = `
        <div class="profile-menu">
            <div class="avatar-circle" id="avatar-btn" title="${user.name}">${firstLetter}</div>
            <div class="dropdown-box" id="profile-dropdown">
                <a href="profile.html">My Profile & Orders</a>
                <button onclick="logout()">Logout</button>
            </div>
        </div>
    `;

    const btn = document.getElementById("avatar-btn");
    const menu = document.getElementById("profile-dropdown");
    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        menu.classList.toggle("show");
    });
    document.addEventListener("click", () => menu.classList.remove("show"));
}

async function loadProductsGrid() {
    const grid = document.getElementById("products-grid");
    if (!grid) return;

    try {
        const res = await fetch(`${API_BASE}/products`);
        const data = await res.json();
        const products = Array.isArray(data) ? data : (data.products || []);

        grid.innerHTML = products.map((p) => {
            const safe = encodeURIComponent(JSON.stringify(p));
            return `
                <div class="card">
                    <img src="${getProductImageUrl(p)}" alt="${p.name}" />
                    <div class="card-body">
                        <h3>${p.name}</h3>
                        <p class="price">₹${p.price}</p>
                        <div style="display:flex; gap:8px; margin-top:auto;">
                            <a class="btn btn-outline" style="flex:1;" href="product.html?id=${p.id}">Details</a>
                            <button class="btn" style="flex:1;" data-product="${safe}" onclick="addFromBtn(this)">Add to Cart</button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    } catch (err) {
        grid.innerHTML = `<p>Backend server is not running.</p>`;
    }
}

function addFromBtn(btn) {
    addToCart(JSON.parse(decodeURIComponent(btn.dataset.product)));
}

async function loadProductDetails() {
    const box = document.getElementById("product-details");
    if (!box) return;
    const id = new URLSearchParams(location.search).get("id");
    const res = await fetch(`${API_BASE}/products/${id}`);
    const data = await res.json();
    const p = data?.product || (data?.id ? data : null);

    if (!res.ok || !p) {
        box.innerHTML = "<p>Product not found.</p>";
        return;
    }

    const safe = encodeURIComponent(JSON.stringify(p));
    box.innerHTML = `
        <div class="box details-layout">
            <img src="${getProductImageUrl(p)}" alt="${p.name}" />
            <div>
                <h2>${p.name}</h2>
                <p class="price" style="margin:12px 0;">₹${p.price}</p>
                <p style="margin-bottom:10px;">${p.description || ""}</p>
                <p style="margin-bottom:16px; color:#555;">Category: ${p.category || "General"} | Stock: ${p.stock ?? "In Stock"}</p>
                <button class="btn" data-product="${safe}" onclick="addFromBtn(this)">Add to Cart</button>
            </div>
        </div>
    `;
}

document.addEventListener("DOMContentLoaded", () => {
    updateCartBadge();
    renderNavAuth();
    loadProductsGrid();
    loadProductDetails();
});