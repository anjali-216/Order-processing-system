const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, 'payment.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
});

const paymentProto = grpc.loadPackageDefinition(packageDefinition).payment;

/**
 * Process a payment
 * @param {object} call - The gRPC call
 * @param {function} callback - The callback to return response
 */
function processPayment(call, callback) {
    const { amount, userId } = call.request;

    console.log(`Processing payment of $${amount} for user ${userId}`);

    // Simulate payment processing delay (100-500ms)
    const delay = Math.random() * 400 + 100;

    setTimeout(() => {
        // Payment always succeeds
        const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        console.log(`Payment successful: ${transactionId}`);

        callback(null, {
            success: true,
            transactionId: transactionId,
            amount: amount,
            message: "Payment processed successfully"
        });
    }, delay);
}

function main() {
    const server = new grpc.Server();
    server.addService(paymentProto.PaymentService.service, { processPayment: processPayment });

    const address = '0.0.0.0:50051';
    server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (err, port) => {
        if (err) {
            console.error(`Failed to bind server: ${err.message}`);
            return;
        }
        console.log(`Payment Service running at ${address}`);
        server.start(); // Note: server.start() is not needed in newer grpc versions if using bindAsync with callback, but keeping for compatibility or explicit start if needed depending on version. Actually in @grpc/grpc-js it is often not needed but harmless or deprecated. Let's check version. Using ^1.10.0. bindAsync callback is enough but explicit start is fine.
    });
}

main();
