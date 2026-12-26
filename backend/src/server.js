const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { readDb, writeDb } = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// First run ensures backend/data/db.json is created with initial products
readDb();

function makeToken(userId) {
    const payload = Buffer.from(JSON.stringify({ id: userId, iat: Date.now() })).toString("base64url");
    const sig = crypto.createHmac("sha256", process.env.JWT_SECRET || "rk-dev-secret").update(payload).digest("base64url");
    return `${payload}.${sig}`;
}

function hashPassword(password) {
    return crypto.createHash("sha256").update(password).digest("hex");
}

function getBearerUserId(req) {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    const [payload] = token.split(".");
    if (!payload) return null;
    try {
        const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        return parsed?.id || null;
    } catch (_) {
        return null;
    }
}

app.get("/api/products", (req, res) => {
    const db = readDb();
    res.json({ products: db.products });
});

app.get("/api/products/:id", (req, res) => {
    const db = readDb();
    const numId = Number(req.params.id);
    const product = db.products.find((p) => Number(p.id) === numId);
    if (!product) {
        return res.status(404).json({ message: "Product not found." });
    }
    return res.json({ product });
});

app.post("/api/auth/register", (req, res) => {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required." });
    }

    const db = readDb();
    if (db.users.some((u) => u.email === email)) {
        return res.status(409).json({ message: "Account already exists." });
    }

    const user = { id: db.users.length + 1, name, email, passwordHash: hashPassword(password) };
    db.users.push(user);
    writeDb(db);

    return res.status(201).json({
        token: makeToken(user.id),
        user: { id: user.id, name: user.name, email: user.email }
    });
});

app.post("/api/auth/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    const db = readDb();
    const user = db.users.find((u) => u.email === email && u.passwordHash === hashPassword(password));
    if (!user) {
        return res.status(401).json({ message: "Invalid email or password." });
    }

    return res.json({
        token: makeToken(user.id),
        user: { id: user.id, name: user.name, email: user.email }
    });
});

app.get("/api/orders", (req, res) => {
    const db = readDb();
    const userId = getBearerUserId(req);
    const filtered = userId ? db.orders.filter((o) => o.userId === userId) : db.orders;
    return res.json({ orders: filtered });
});

app.post("/api/orders", (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) {
        return res.status(400).json({ message: "Cart items missing." });
    }

    const rawShipping = req.body?.shipping || {};
    const shipping = {
        name: String(rawShipping.name || "").trim(),
        phone: String(rawShipping.phone || "").replace(/\D/g, "").slice(-10),
        address: String(rawShipping.address || "").trim(),
        city: String(rawShipping.city || "").trim(),
        pincode: String(rawShipping.pincode || "").replace(/\D/g, "").slice(0, 6)
    };

    if (!shipping.name || shipping.phone.length !== 10 || !shipping.address || !shipping.city || shipping.pincode.length !== 6) {
        return res.status(400).json({ message: "Shipping fields invalid." });
    }

    const db = readDb();
    let computedTotal = 0;
    const normalizedItems = [];

    for (const item of items) {
        const product = db.products.find((p) => Number(p.id) === Number(item.id));
        const qty = Number(item.qty);
        if (!product || !Number.isFinite(qty) || qty <= 0) {
            return res.status(400).json({ message: `Invalid product id: ${item.id}` });
        }
        if (typeof product.stock === "number" && qty > product.stock) {
            return res.status(409).json({ message: `Insufficient stock for ${product.name}.` });
        }
        computedTotal += Number(product.price) * qty;
        normalizedItems.push({ id: product.id, name: product.name, price: product.price, qty });
    }

    for (const item of normalizedItems) {
        const product = db.products.find((p) => Number(p.id) === Number(item.id));
        if (product && typeof product.stock === "number") {
            product.stock -= item.qty;
        }
    }

    const order = {
        id: Date.now(),
        userId: getBearerUserId(req) || "guest",
        items: normalizedItems,
        shipping,
        total: computedTotal,
        status: "Placed",
        date: new Date().toLocaleDateString()
    };

    db.orders.unshift(order);
    writeDb(db);
    return res.status(201).json({ order });
});

app.post("/api/orders/:id/cancel", (req, res) => {
    const orderId = Number(req.params.id);
    const db = readDb();
    const order = db.orders.find((o) => Number(o.id) === orderId);
    if (!order) {
        return res.status(404).json({ message: "Order not found." });
    }

    const userId = getBearerUserId(req);
    if (userId && order.userId && order.userId !== "guest" && order.userId !== userId) {
        return res.status(403).json({ message: "Not allowed to cancel this order." });
    }

    if (order.status === "Cancelled") {
        return res.json({ order });
    }

    for (const item of order.items || []) {
        const product = db.products.find((p) => Number(p.id) === Number(item.id));
        if (product && typeof product.stock === "number") {
            product.stock += Number(item.qty) || 0;
        }
    }

    order.status = "Cancelled";
    writeDb(db);
    return res.json({ order });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});