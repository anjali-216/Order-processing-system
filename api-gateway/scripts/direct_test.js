// Direct test - bypass gRPC
const { MongoClient } = require('mongodb');

async function directReservationTest() {
    const client = new MongoClient('mongodb://127.0.0.1:27017');
    await client.connect();

    const db = client.db('order_processing_db');
    const products = db.collection('products');

    // Exactly what the code does
    const item = { productId: 2, quantity: 1 };
    const productId = Number(item.productId);

    console.log(`Testing with productId=${productId}, type=${typeof productId}`);

    // Try with returnNewDocument instead of returnDocument
    const result = await products.findOneAndUpdate(
        {
            productId: productId,
            stock: { $gte: item.quantity },
        },
        {
            $inc: { stock: -item.quantity },
            $set: { updatedAt: new Date() },
        },
        { returnNewDocument: true }  // ← Changed from returnDocument: 'after'
    );

    console.log('Result object:', result);
    console.log('Result.value:', result.value);

    if (result.value) {
        console.log('SUCCESS! Stock after:', result.value.stock);
        // Rollback
        await products.updateOne({ productId: 2 }, { $inc: { stock: 1 } });
    } else {
        console.log('FAILED!');
        const product = await products.findOne({ productId: 2 });
        console.log('Product in DB:', product);
    }

    await client.close();
}

directReservationTest();
