const { MongoClient } = require('mongodb');

const DEFAULT_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DEFAULT_DB_NAME = process.env.MONGODB_DB || 'order_processing_db';

let client = null;
let db = null;

async function connectDB() {
    if (db) return db;

    client = new MongoClient(DEFAULT_URI);
    await client.connect();
    db = client.db(DEFAULT_DB_NAME);

    console.log(`Connected to MongoDB: ${DEFAULT_DB_NAME}`);
    return db;
}

function getCollection(name) {
    if (!db) {
        throw new Error('Database not connected');
    }
    return db.collection(name);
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
    getCollection,
    closeDB
};
