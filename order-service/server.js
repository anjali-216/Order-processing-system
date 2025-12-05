const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { connectDB } = require('./config/db');
const {
    createOrderService,
    getOrderService,
    listOrdersService,
} = require('./services/orderLogic');
const { formatOrder, formatOrders } = require('./utils/order.utils');
const { setupInfrastructure } = require('../lib/rabbitmq');

const PROTO_PATH = path.join(__dirname, 'order.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
});

const orderProto = grpc.loadPackageDefinition(packageDefinition).order;

/**
 * Convert order object to gRPC Order message
 */
function toGrpcOrder(order) {
    if (!order) {
        return null;
    }

    return {
        id: order.id,
        userId: order.userId,
        items: order.items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
        })),
        amount: order.amount,
        status: order.status,
        createdAt: order.createdAt.toISOString ? order.createdAt.toISOString() : order.createdAt,
        updatedAt: order.updatedAt.toISOString ? order.updatedAt.toISOString() : order.updatedAt,
    };
}

/**
 * Convert payment result to gRPC PaymentResult message
 */
function toGrpcPaymentResult(payment) {
    if (!payment) {
        return null;
    }

    return {
        success: payment.success,
        transactionId: payment.transactionId || '',
        amount: payment.amount,
        message: payment.message || '',
    };
}

/**
 * Convert inventory result to gRPC InventoryResult message
 */
function toGrpcInventoryResult(inventory) {
    if (!inventory) {
        return null;
    }

    return {
        success: inventory.success,
        results: inventory.results.map(result => ({
            productId: result.productId,
            quantity: result.quantity,
            success: result.success,
            message: result.message || '',
        })),
    };
}

/**
 * Create a new order
 */
async function createOrder(call, callback) {
    const { userId, items } = call.request;

    console.log(`\n gRPC CreateOrder request from user ${userId}`);

    try {
        const result = await createOrderService({
            userId,
            items: items.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
            })),
        });

        const response = {
            success: result.body.success || false,
            order: result.body.order ? toGrpcOrder(result.body.order) : null,
            payment: result.body.payment ? toGrpcPaymentResult(result.body.payment) : null,
            inventory: result.body.inventory ? toGrpcInventoryResult(result.body.inventory) : null,
            error: result.body.error || '',
        };

        callback(null, response);
    } catch (error) {
        console.error('CreateOrder error:', error);
        callback(null, {
            success: false,
            order: null,
            payment: null,
            inventory: null,
            error: error.message || 'Internal server error',
        });
    }
}

/**
 * Get an order by ID
 */
async function getOrder(call, callback) {
    const { orderId } = call.request;

    console.log(`\ngRPC GetOrder request for order ${orderId}`);

    try {
        const result = await getOrderService(orderId);

        if (result.statusCode === 200) {
            callback(null, {
                order: toGrpcOrder(result.body),
                error: '',
            });
        } else {
            callback(null, {
                order: null,
                error: result.body.error || 'Order not found',
            });
        }
    } catch (error) {
        console.error('GetOrder error:', error);
        callback(null, {
            order: null,
            error: error.message || 'Internal server error',
        });
    }
}

/**
 * List all orders
 */
async function listOrders(call, callback) {
    console.log(`\ngRPC ListOrders request`);

    try {
        const result = await listOrdersService();

        callback(null, {
            count: result.body.count,
            orders: result.body.orders.map(toGrpcOrder),
        });
    } catch (error) {
        console.error('ListOrders error:', error);
        callback(null, {
            count: 0,
            orders: [],
        });
    }
}


async function startServer() {
    try {
        // Connect to database first
        await connectDB();

        // Setup RabbitMQ infrastructure
        await setupInfrastructure();

        const server = new grpc.Server();
        server.addService(orderProto.OrderService.service, {
            CreateOrder: createOrder,
            GetOrder: getOrder,
            ListOrders: listOrders,
        });

        const address = '0.0.0.0:50052';
        server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (err, port) => {
            if (err) {
                console.error(`Failed to bind server: ${err.message}`);
                return;
            }
            console.log(`\nOrder Service running at ${address}`);
            console.log(`   Ready to process orders via gRPC!\n`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer().catch(err => {
    console.error('Failed to start Order Service:', err);
    process.exit(1);
});

