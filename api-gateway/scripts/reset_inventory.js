const { MongoClient } = require('mongodb');

const DEFAULT_URI = 'mongodb://127.0.0.1:27017';
const DEFAULT_DB_NAME = 'order_processing_db';

async function resetInventory() {
    const client = new MongoClient(DEFAULT_URI);

    try {
        await client.connect();
        console.log('Connected to MongoDB');

        const db = client.db(DEFAULT_DB_NAME);
        const products = db.collection('products');

        // Reset stock levels
        await products.updateOne(
            { productId: 1 },
            { $set: { stock: 10, updatedAt: new Date() } }
        );
        await products.updateOne(
            { productId: 2 },
            { $set: { stock: 50, updatedAt: new Date() } }
        );
        await products.updateOne(
            { productId: 3 },
            { $set: { stock: 30, updatedAt: new Date() } }
        );
        await products.updateOne(
            { productId: 4 },
            { $set: { stock: 15, updatedAt: new Date() } }
        );

        console.log('Inventory reset successfully!');
        console.log('   Laptop: 10 units');
        console.log('   Mouse: 50 units');
        console.log('   Keyboard: 30 units');
        console.log('   Monitor: 15 units');

        // Show current stock
        const allProducts = await products.find().toArray();
        console.log('\nCurrent Inventory:');
        allProducts.forEach(p => {
            console.log(`   ${p.name}: ${p.stock} units @ $${p.price}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await client.close();
    }
}

resetInventory();
