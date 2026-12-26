const products = [
    {
        id: 1,
        name: "Wireless Headphones",
        price: 1999,
        category: "Electronics",
        stock: 15,
        description: "Over-ear wireless headphones with deep bass and 24-hour battery backup."
    },
    {
        id: 2,
        name: "Smart Watch",
        price: 2499,
        category: "Wearables",
        stock: 10,
        description: "Fitness tracking smartwatch with heart-rate monitor and AMOLED display."
    },
    {
        id: 3,
        name: "Running Shoes",
        price: 1799,
        category: "Footwear",
        stock: 20,
        description: "Lightweight breathable running shoes built for daily comfort."
    },
    {
        id: 4,
        name: "Travel Backpack",
        price: 1299,
        category: "Accessories",
        stock: 12,
        description: "Water-resistant everyday backpack with padded laptop compartment."
    }
    
];

function getProducts() {
    return products;
}

function getProductById(id) {
    const numId = Number(id);
    if (!Number.isInteger(numId)) return null;
    return products.find((p) => p.id === numId) || null;
}

module.exports = { getProducts, getProductById };