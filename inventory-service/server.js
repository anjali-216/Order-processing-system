const { connectDB } = require('./config/db');
const { setupInfrastructure, consumeQueue } = require('../lib/rabbitmq');
const { handleOrderPaid, handlePaymentFailed } = require('./services/eventHandler');

async function start() {
    try {
        // Connect to MongoDB
        await connectDB();

        // Setup RabbitMQ infrastructure
        await setupInfrastructure();

        // Start consuming messages
        await consumeQueue('inventory.orders', async (message) => {
            const { routingKey, data } = message;

            switch (routingKey) {
                case 'order.paid':
                    await handleOrderPaid(message);
                    break;
                case 'order.payment_failed':
                    await handlePaymentFailed(message);
                    break;
                default:
                    console.log(`Unknown event: ${routingKey}`);
            }
        });

        console.log('\nInventory Service started');
        console.log('   Listening for events...\n');
    } catch (error) {
        console.error('Failed to start Inventory Service:', error);
        process.exit(1);
    }
}

// Handle shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down Inventory Service...');
    process.exit(0);
});

start();
