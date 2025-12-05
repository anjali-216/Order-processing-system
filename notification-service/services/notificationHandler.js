/**
 * Handle all order events and send notifications
 */

function sendNotification(eventType, data) {
    const timestamp = new Date().toISOString();

    console.log(`\nNOTIFICATION`);
    console.log(`   Type: ${eventType}`);
    console.log(`   Time: ${timestamp}`);

    switch (eventType) {
        case 'order.paid':
            console.log(`   Order ${data.orderId} paid successfully!`);
            console.log(`   User: ${data.userId}`);
            console.log(`   Amount: $${data.amount}`);
            console.log(`   Email sent: "Your order has been confirmed!"`);
            break;

        case 'order.payment_failed':
            console.log(`   Payment failed for order ${data.orderId}`);
            console.log(`   User: ${data.userId}`);
            console.log(`   Reason: ${data.reason}`);
            console.log(`   Email sent: "Payment failed, please try again"`);
            break;

        case 'inventory.reserved':
            console.log(`   Inventory reserved for order ${data.orderId}`);
            console.log(`   Items: ${JSON.stringify(data.items)}`);
            console.log(`   SMS sent: "Your order is being prepared"`);
            break;

        case 'inventory.failed':
            console.log(`   Inventory failed for order ${data.orderId}`);
            console.log(`   Reason: ${data.reason}`);
            console.log(`   Email sent: "Item out of stock"`);
            break;

        default:
            console.log(`   ℹ️  Unknown event: ${eventType}`);
    }

    console.log(`   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
}

module.exports = {
    sendNotification
};
