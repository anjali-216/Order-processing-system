const amqp = require('amqplib');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';

let connection = null;
let channel = null;

/**
 * Connect to RabbitMQ
 */
async function connect() {
    if (connection) {
        return connection;
    }

    try {
        connection = await amqp.connect(RABBITMQ_URL);
        console.log('Connected to RabbitMQ');

        connection.on('error', (err) => {
            console.error('RabbitMQ connection error:', err);
            connection = null;
            channel = null;
        });

        connection.on('close', () => {
            console.log('RabbitMQ connection closed');
            connection = null;
            channel = null;
        });

        return connection;
    } catch (error) {
        console.error('Failed to connect to RabbitMQ:', error);
        throw error;
    }
}

/**
 * Get or create a channel
 */
async function getChannel() {
    if (channel) {
        return channel;
    }

    const conn = await connect();
    channel = await conn.createChannel();

    // Set prefetch to 1 for fair distribution
    await channel.prefetch(1);

    return channel;
}

/**
 * Setup exchanges and queues
 */
async function setupInfrastructure() {
    const ch = await getChannel();

    // Declare exchanges
    await ch.assertExchange('orders', 'topic', { durable: true });
    await ch.assertExchange('inventory', 'topic', { durable: true });

    // Declare dead letter exchange
    await ch.assertExchange('dlx', 'topic', { durable: true });

    // Declare main queue for inventory service
    await ch.assertQueue('inventory.orders', {
        durable: true,
        arguments: {
            'x-dead-letter-exchange': 'dlx',
            'x-dead-letter-routing-key': 'inventory.orders.failed'
        }
    });

    // Declare dead letter queue
    await ch.assertQueue('inventory.orders.dlq', { durable: true });

    // Bind queues to exchanges
    await ch.bindQueue('inventory.orders', 'orders', 'order.paid');
    await ch.bindQueue('inventory.orders', 'orders', 'order.payment_failed');
    await ch.bindQueue('inventory.orders.dlq', 'dlx', 'inventory.orders.failed');

    console.log('RabbitMQ infrastructure setup complete');
}

/**
 * Publish an event
 * @param {string} exchange - Exchange name
 * @param {string} routingKey - Routing key
 * @param {object} data - Event data
 */
async function publishEvent(exchange, routingKey, data) {
    try {
        const ch = await getChannel();

        const message = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
            routingKey,
            data
        };

        const sent = ch.publish(
            exchange,
            routingKey,
            Buffer.from(JSON.stringify(message)),
            {
                persistent: true,
                contentType: 'application/json'
            }
        );

        if (sent) {
            console.log(`Published event: ${routingKey}`, { eventId: message.id });
            return true;
        } else {
            console.error(`Failed to publish event: ${routingKey}`);
            return false;
        }
    } catch (error) {
        console.error(`Error publishing event ${routingKey}:`, error);
        return false;
    }
}

/**
 * Consume messages from a queue
 * @param {string} queue - Queue name
 * @param {function} handler - Message handler function
 */
async function consumeQueue(queue, handler) {
    const ch = await getChannel();

    await ch.consume(queue, async (msg) => {
        if (!msg) return;

        try {
            const content = JSON.parse(msg.content.toString());
            console.log(`Received event: ${content.routingKey}`, { eventId: content.id });

            await handler(content);

            // Acknowledge message
            ch.ack(msg);
            console.log(`Processed event: ${content.routingKey}`, { eventId: content.id });
        } catch (error) {
            console.error('Error processing message:', error);

            // Check retry count
            const retryCount = (msg.properties.headers && msg.properties.headers['x-retry-count']) || 0;

            if (retryCount < 3) {
                // Retry: reject and requeue
                console.log(`Retrying message (attempt ${retryCount + 1}/3)`);
                ch.nack(msg, false, true);
            } else {
                // Max retries reached: send to DLQ
                console.log(`Max retries reached, sending to DLQ`);
                ch.nack(msg, false, false);
            }
        }
    });

    console.log(`Listening to queue: ${queue}`);
}

/**
 * Close connection
 */
async function close() {
    if (channel) {
        await channel.close();
        channel = null;
    }
    if (connection) {
        await connection.close();
        connection = null;
    }
    console.log('RabbitMQ connection closed');
}

module.exports = {
    connect,
    getChannel,
    setupInfrastructure,
    publishEvent,
    consumeQueue,
    close
};
