const { setupInfrastructure, consumeQueue } = require('../lib/rabbitmq');
const { sendNotification } = require('./services/notificationHandler');

async function start() {
    try {
        // Setup RabbitMQ infrastructure
        await setupInfrastructure();

        // Create a queue for notifications that binds to ALL order events
        const { getChannel } = require('../lib/rabbitmq');
        const channel = await getChannel();

        // Declare notification queue
        await channel.assertQueue('notifications.all', { durable: true });

        // Bind to all order events using wildcard
        await channel.bindQueue('notifications.all', 'orders', 'order.*');
        await channel.bindQueue('notifications.all', 'inventory', 'inventory.*');

        console.log('Notification queue setup complete');

        // Start consuming messages
        await consumeQueue('notifications.all', async (message) => {
            const { routingKey, data } = message;
            sendNotification(routingKey, data);
        });

        console.log('\nNotification Service started');
        console.log('   Listening for ALL order events...\n');
    } catch (error) {
        console.error('Failed to start Notification Service:', error);
        process.exit(1);
    }
}

// Handle shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down Notification Service...');
    process.exit(0);
});

start();
