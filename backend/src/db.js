const fs = require("fs");
const path = require("path");
const { getProducts } = require("./products");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createInitialData() {
    return {
        products: getProducts().map((p) => ({ ...p })),
        users: [],
        orders: []
    };
}

function ensureDb() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
        const initial = createInitialData();
        fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
        return initial;
    }
    try {
        const raw = fs.readFileSync(DB_FILE, "utf8");
        const parsed = JSON.parse(raw);
        return {
            products: Array.isArray(parsed.products) && parsed.products.length
                ? parsed.products
                : createInitialData().products,
            users: Array.isArray(parsed.users) ? parsed.users : [],
            orders: Array.isArray(parsed.orders) ? parsed.orders : []
        };
    } catch (_) {
        const initial = createInitialData();
        fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
        return initial;
    }
}

function readDb() {
    return ensureDb();
}

function writeDb(data) {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tempFile, DB_FILE);
}

module.exports = { readDb, writeDb, DB_FILE };