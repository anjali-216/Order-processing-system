const { ObjectId } = require('mongodb');
const { getCollection } = require('../config/db');

async function insertOrder(orderDoc) {
    const orders = getCollection('orders');
    const result = await orders.insertOne(orderDoc);
    return result.insertedId;
}

async function findOrderById(orderId) {
    const orders = getCollection('orders');
    return orders.findOne({ _id: new ObjectId(orderId) });
}

async function findAllOrders() {
    const orders = getCollection('orders');
    return orders.find().sort({ createdAt: -1 }).toArray();
}

async function updateOrder(orderId, updates) {
    const orders = getCollection('orders');
    return orders.findOneAndUpdate(
        { _id: new ObjectId(orderId) },
        { $set: updates },
        { returnDocument: 'after' }
    );
}

function isValidOrderId(orderId) {
    return ObjectId.isValid(orderId);
}

module.exports = {
    insertOrder,
    findOrderById,
    findAllOrders,
    updateOrder,
    isValidOrderId,
};

