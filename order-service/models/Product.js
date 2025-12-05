
const { getCollection } = require('../config/db');

function formatProduct(doc) {
    if (!doc) {
        return null;
    }

    const { _id, ...rest } = doc;
    return {
        id: _id.toString(),
        ...rest,
    };
}

async function getProductByProductId(productId) {
    const products = getCollection('products');
    const doc = await products.findOne({ productId: Number(productId) });
    return formatProduct(doc);
}

async function getAllProducts() {
    const products = getCollection('products');
    const docs = await products.find().sort({ productId: 1 }).toArray();
    return docs.map(formatProduct);
}

module.exports = {
    getProductByProductId,
    getAllProducts,
};

