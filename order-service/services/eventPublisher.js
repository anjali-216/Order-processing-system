const { publishEvent } = require('../../lib/rabbitmq');

/**
 * Publish order events to RabbitMQ
 */
async function publishOrderPaid(orderId, userId, items, amount) {
    await publishEvent('orders', 'order.paid', {
        orderId,
        userId,
        items,
        amount
    });
}

async function publishPaymentFailed(orderId, userId, reason) {
    await publishEvent('orders', 'order.payment_failed', {
        orderId,
        userId,
        reason
    });
}

async function publishInventoryReserved(orderId, items) {
    await publishEvent('inventory', 'inventory.reserved', {
        orderId,
        items
    });
}

async function publishInventoryFailed(orderId, items, reason) {
    await publishEvent('inventory', 'inventory.failed', {
        orderId,
        items,
        reason
    });
}

module.exports = {
    publishOrderPaid,
    publishPaymentFailed,
    publishInventoryReserved,
    publishInventoryFailed
};
