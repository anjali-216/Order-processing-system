const { getCollection } = require('../config/db');

/**
 * Check if items are available in inventory
 * @param {Array} items - Array of {productId, quantity}
 * @returns {Promise<Object>} - {success: boolean, results: Array}
 */
async function checkAvailability(items) {
    const products = getCollection('products');
    const results = [];
    let allAvailable = true;

    for (const item of items) {
        // Ensure productId is a number for MongoDB query
        const productId = Number(item.productId);
        const product = await products.findOne({ productId: productId });

        if (!product) {
            results.push({
                productId: productId,
                requested: item.quantity,
                available: 0,
                success: false,
                message: 'Product not found',
            });
            allAvailable = false;
            continue;
        }

        const isAvailable = product.stock >= item.quantity;
        results.push({
            productId: productId,
            requested: item.quantity,
            available: product.stock,
            success: isAvailable,
            message: isAvailable ? 'Available' : 'Insufficient stock',
        });

        if (!isAvailable) {
            allAvailable = false;
        }
    }

    return {
        success: allAvailable,
        results,
    };
}

/**
 * Reserve items in inventory
 * @param {Array} items - Array of {productId, quantity}
 * @returns {Promise<Object>} - {success: boolean, results: Array}
 */
async function reserveItems(items) {
    const products = getCollection('products');
    const results = [];
    let allReserved = true;

    for (const item of items) {
        // Ensure productId is a number for MongoDB query
        const productId = Number(item.productId);
        console.log(`   🔍 DEBUG: Reserving productId=${productId} (type: ${typeof productId}), quantity=${item.quantity}`);

        const result = await products.findOneAndUpdate(
            {
                productId: productId,
                stock: { $gte: item.quantity },
            },
            {
                $inc: { stock: -item.quantity },
                $set: { updatedAt: new Date() },
            },
            { returnNewDocument: true }
        );

        console.log(`   🔍 DEBUG: Result = ${result ? 'FOUND' : 'NULL'}`);

        if (result) {  // ← FIXED: MongoDB v6 returns document directly, not in .value
            results.push({
                productId: productId,
                quantity: item.quantity,
                success: true,
                message: 'Reserved',
            });
        } else {
            results.push({
                productId: productId,
                quantity: item.quantity,
                success: false,
                message: 'Failed to reserve (insufficient stock or product not found)',
            });
            allReserved = false;
        }
    }

    return {
        success: allReserved,
        results,
    };
}

/**
 * Release reserved items back to inventory
 * @param {Array} items - Array of {productId, quantity}
 * @returns {Promise<Object>} - {success: boolean, results: Array}
 */
async function releaseItems(items) {
    const products = getCollection('products');
    const results = [];

    for (const item of items) {
        // Ensure productId is a number for MongoDB query
        const productId = Number(item.productId);
        const result = await products.findOneAndUpdate(
            { productId: productId },
            {
                $inc: { stock: item.quantity },
                $set: { updatedAt: new Date() },
            },
            { returnNewDocument: true }
        );

        results.push({
            productId: productId,
            quantity: item.quantity,
            success: !!result,  // ← FIXED: MongoDB v6 returns document directly
            message: result ? 'Released' : 'Product not found',
        });
    }

    return {
        success: true,
        results,
    };
}

module.exports = {
    checkAvailability,
    reserveItems,
    releaseItems,
};

