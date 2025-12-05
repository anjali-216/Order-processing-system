const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, '../order-service/order.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
});

const orderProto = grpc.loadPackageDefinition(packageDefinition).order;

// Create gRPC client
const client = new orderProto.OrderService(
    'localhost:50052',
    grpc.credentials.createInsecure()
);

/**
 * Create a new order via gRPC
 * @param {string} userId - The user ID
 * @param {Array} items - Array of {productId, quantity}
 * @returns {Promise<Object>} - Order creation result
 */
function createOrder(userId, items) {
    return new Promise((resolve, reject) => {
        console.log(`Calling Order Service for user ${userId}...`);

        client.CreateOrder({ userId, items }, (error, response) => {
            if (error) {
                console.error('Order Service Error:', error);
                resolve({
                    success: false,
                    error: 'Order service unavailable',
                });
                return;
            }

            console.log('Order Service Response:', response.success ? 'SUCCESS' : 'FAILED');
            resolve(response);
        });
    });
}

/**
 * Get an order by ID via gRPC
 * @param {string} orderId - The order ID
 * @returns {Promise<Object>} - Order details
 */
function getOrder(orderId) {
    return new Promise((resolve, reject) => {
        console.log(`Calling Order Service to get order ${orderId}...`);

        client.GetOrder({ orderId }, (error, response) => {
            if (error) {
                console.error('Order Service Error:', error);
                resolve({
                    error: 'Order service unavailable',
                });
                return;
            }

            resolve(response);
        });
    });
}

/**
 * List all orders via gRPC
 * @returns {Promise<Object>} - List of orders
 */
function listOrders() {
    return new Promise((resolve, reject) => {
        console.log(`Calling Order Service to list orders...`);

        client.ListOrders({}, (error, response) => {
            if (error) {
                console.error('Order Service Error:', error);
                resolve({
                    count: 0,
                    orders: [],
                });
                return;
            }

            resolve(response);
        });
    });
}

module.exports = {
    createOrder,
    getOrder,
    listOrders,
};

