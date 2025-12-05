const express = require('express');
const router = express.Router();
const { getCollection } = require('../config/db');

// Get all products
router.get('/', async (req, res) => {
    try {
        const products = getCollection('products');
        const allProducts = await products.find({}).toArray();

        // Format products
        const formattedProducts = allProducts.map(product => ({
            productId: product.productId,
            name: product.name,
            price: product.price,
            stock: product.stock
        }));

        return res.status(200).json({
            count: formattedProducts.length,
            products: formattedProducts
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

module.exports = router;
