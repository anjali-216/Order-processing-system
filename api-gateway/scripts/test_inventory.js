const { MongoClient } = require('mongodb');

const DEFAULT_URI = 'mongodb://127.0.0.1:27017';
const DEFAULT_DB_NAME = 'order_processing_db';

async function testInventoryReservation() {
    const client = new MongoClient(DEFAULT_URI);

    try {
        await client.connect();
        console.log('Connected to MongoDB');

        const db = client.db(DEFAULT_DB_NAME);
        const products = db.collection('products');

        // Test data
        const testItem = { productId: 2, quantity: 1 };

        console.log('\n📋 Testing inventory reservation for Mouse (productId: 2)');

        // Check current stock
        const productBefore = await products.findOne({ productId: 2 });
        console.log(`   Stock before: ${productBefore.stock}`);

        // Try to reserve (this is what the code does)
        const productId = Number(testItem.productId);  // ← THE FIX
        console.log(`   ProductId type: ${typeof productId} = ${productId}`);

        const result = await products.findOneAndUpdate(
            {
                productId: productId,
                stock: { $gte: testItem.quantity },
            },
            {
                $inc: { stock: -testItem.quantity },
                $set: { updatedAt: new Date() },
            },
            { returnDocument: 'after' }
        );

        if (result.value) {
            console.log(`   SUCCESS! Reserved 1 unit`);
            console.log(`   Stock after: ${result.value.stock}`);

            // Rollback for testing
            await products.updateOne(
                { productId: 2 },
                { $inc: { stock: 1 } }
            );
            console.log(`   ↩️  Rolled back for testing`);
        } else {
            console.log(`   FAILED! Could not reserve`);
            console.log(`   This means the query didn't match any document`);
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await client.close();
    }
}

testInventoryReservation();
