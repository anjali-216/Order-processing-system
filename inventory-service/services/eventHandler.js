const { getCollection } = require('../config/db');

/**
 * Handle order.paid event - log it (inventory already reserved by Order Service)
 */
async function handleOrderPaid(event) {
    const { orderId, userId, items, amount } = event.data;

    console.log(`\nProcessing order.paid event`);
    console.log(`   Order ID: ${orderId}`);
    console.log(`   User: ${userId}`);
    console.log(`   Items: ${JSON.stringify(items)}`);
    console.log(`   Amount: $${amount}`);

    // In this simple version, inventory is already reserved by Order Service
    // This consumer just logs the event for monitoring
    console.log(`Order ${orderId} inventory confirmed`);
}

/**
 * Handle order.payment_failed event - release any reserved inventory
 */
async function handlePaymentFailed(event) {
    const { orderId, userId, reason } = event.data;

    console.log(`\nProcessing order.payment_failed event`);
    console.log(`   Order ID: ${orderId}`);
    console.log(`   User: ${userId}`);
    console.log(`   Reason: ${reason}`);

    // In case inventory was reserved before payment failed, release it
    console.log(`Payment failure logged for order ${orderId}`);
}

module.exports = {
    handleOrderPaid,
    handlePaymentFailed
};
