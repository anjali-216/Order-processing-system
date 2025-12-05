
const { MongoClient } = require('mongodb');

const DEFAULT_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DEFAULT_DB_NAME = process.env.MONGODB_DB || 'order_processing_db';

let client;
let db;

async function connectDB() {
    if (db) {
        return db;
    }

    client = new MongoClient(DEFAULT_URI, {
        connectTimeoutMS: 5000,
    });

    await client.connect();
    db = client.db(DEFAULT_DB_NAME);
    console.log(`Connected to MongoDB: ${DEFAULT_DB_NAME}`);

    await ensureIndexes();
    await seedProducts();

    return db;
}

function getDB() {
    if (!db) {
        throw new Error('Database not initialized. Call connectDB() first.');
    }
    return db;
}

function getCollection(name) {
    return getDB().collection(name);
}

async function ensureIndexes() {
    const products = getCollection('products');
    await products.createIndex({ productId: 1 }, { unique: true });

    const orders = getCollection('orders');
    await orders.createIndex({ userId: 1 });
    await orders.createIndex({ createdAt: -1 });
}

async function seedProducts() {
    const products = getCollection('products');
    const count = await products.estimatedDocumentCount();

    if (count > 0) {
        return;
    }

    const sampleProducts = [
        { productId: 1, name: 'Laptop', price: 999.99, stock: 10 },
        { productId: 2, name: 'Mouse', price: 29.99, stock: 50 },
        { productId: 3, name: 'Keyboard', price: 79.99, stock: 30 },
        { productId: 4, name: 'Monitor', price: 299.99, stock: 15 },
    ].map((product) => ({
        ...product,
        createdAt: new Date(),
        updatedAt: new Date(),
    }));

    await products.insertMany(sampleProducts);
    console.log(' Seeded products collection with sample data');
}

async function closeDB() {
    if (client) {
        await client.close();
        client = null;
        db = null;
    }
}

module.exports = {
    connectDB,
    getDB,
    getCollection,
    closeDB,
};

