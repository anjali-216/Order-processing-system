const {
    insertOrder,
    findOrderById,
    findAllOrders,
    updateOrder,
    isValidOrderId,
} = require('../models/order.model');
const { getProductByProductId } = require('../models/Product');
const { formatOrder, formatOrders } = require('../utils/order.utils');
const paymentClient = require('./paymentClient');
const inventoryService = require('./inventoryService');
const notificationService = require('./notificationService');
const eventPublisher = require('./eventPublisher');

async function calculateAmount(items) {
    let total = 0;

    for (const item of items) {
        const product = await getProductByProductId(item.productId);
        if (!product) {
            throw new Error(`Product ${item.productId} not found`);
        }

        total += product.price * item.quantity;
    }

    return parseFloat(total.toFixed(2));
}

function validateOrderPayload(userId, items) {
    if (!userId) {
        return { isValid: false, message: 'userId is required' };
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
        return { isValid: false, message: 'items array is required and cannot be empty' };
    }

    return { isValid: true };
}

async function createOrderService({ userId, items }) {
    const validation = validateOrderPayload(userId, items);
    if (!validation.isValid) {
        return {
            statusCode: 400,
            body: { error: validation.message },
        };
    }

    let amount;
    try {
        amount = await calculateAmount(items);
    } catch (error) {
        return {
            statusCode: 400,
            body: { error: error.message },
        };
    }

    console.log(`\nNew order received from user ${userId}`);
    console.log(`   Items: ${JSON.stringify(items)}`);
    console.log(`   Total amount: $${amount}`);

    // CHECK INVENTORY FIRST (before payment)
    const availabilityCheck = await inventoryService.checkAvailability(items);

    if (!availabilityCheck.success) {
        console.log(`\nInventory check failed - items not available`);

        return {
            statusCode: 400,
            body: {
                success: false,
                error: 'Some items are out of stock',
                inventory: availabilityCheck,
            },
        };
    }

    console.log(`\nInventory available - proceeding with order`);

    const now = new Date();
    const orderDoc = {
        userId,
        items,
        amount,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
    };

    const insertedId = await insertOrder(orderDoc);
    const order = formatOrder({ ...orderDoc, _id: insertedId });
    console.log(`   Order created: #${order.id}`);

    console.log(`\nProcessing payment...`);
    const paymentResult = await paymentClient.processPayment(amount, userId);

    if (!paymentResult.success) {
        const updatedOrderDoc = await updateOrder(order.id, {
            status: 'payment_failed',
            updatedAt: new Date(),
        });
        const updatedOrder = formatOrder(updatedOrderDoc);

        notificationService.sendNotification(userId, 'payment_failed', {
            orderId: order.id,
        });

        // Publish payment failed event
        await eventPublisher.publishPaymentFailed(order.id, userId, paymentResult.message);

        return {
            statusCode: 400,
            body: {
                success: false,
                order: updatedOrder,
                payment: paymentResult,
                error: 'Payment processing failed',
            },
        };
    }

    console.log(`\nReserving inventory...`);
    const inventoryResult = await inventoryService.reserveItems(items);

    if (!inventoryResult.success) {
        // This should rarely happen since we checked availability earlier
        // But could occur due to race conditions (concurrent orders)
        const reservedItems = inventoryResult.results
            .filter((result) => result.success)
            .map((result) => ({
                productId: result.productId,
                quantity: result.quantity,
            }));

        if (reservedItems.length > 0) {
            await inventoryService.releaseItems(reservedItems);
        }

        const updatedOrderDoc = await updateOrder(order.id, {
            status: 'inventory_failed',
            updatedAt: new Date(),
        });
        const updatedOrder = formatOrder(updatedOrderDoc);

        notificationService.sendNotification(userId, 'inventory_failed', {
            orderId: order.id,
        });

        console.log(`\nWARNING: Payment succeeded but inventory reservation failed!`);
        console.log(`   This requires manual refund for transaction: ${paymentResult.transactionId}`);

        return {
            statusCode: 400,
            body: {
                success: false,
                order: updatedOrder,
                payment: paymentResult,
                inventory: inventoryResult,
                error: 'Some items are out of stock (payment may need refund)',
            },
        };
    }

    const updatedOrderDoc = await updateOrder(order.id, {
        status: 'paid',
        updatedAt: new Date(),
    });
    const updatedOrder = formatOrder(updatedOrderDoc);
    console.log(`\nOrder #${order.id} completed successfully!`);

    notificationService.sendNotification(userId, 'order_paid', {
        orderId: order.id,
        amount,
    });
    notificationService.sendNotification(userId, 'inventory_reserved', {
        orderId: order.id,
    });

    // Publish order paid event
    await eventPublisher.publishOrderPaid(order.id, userId, items, amount);
    await eventPublisher.publishInventoryReserved(order.id, items);

    return {
        statusCode: 201,
        body: {
            success: true,
            order: updatedOrder,
            payment: paymentResult,
            inventory: inventoryResult,
        },
    };
}

async function listOrdersService() {
    const orders = await findAllOrders();
    return {
        statusCode: 200,
        body: {
            count: orders.length,
            orders: formatOrders(orders),
        },
    };
}

async function getOrderService(orderId) {
    if (!isValidOrderId(orderId)) {
        return {
            statusCode: 400,
            body: { error: 'Invalid order id' },
        };
    }

    const orderDoc = await findOrderById(orderId);
    const order = formatOrder(orderDoc);

    if (!order) {
        return {
            statusCode: 404,
            body: { error: 'Order not found' },
        };
    }

    return {
        statusCode: 200,
        body: order,
    };
}

module.exports = {
    createOrderService,
    listOrdersService,
    getOrderService,
};

