const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, '../../payment-service/payment.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
});

const paymentProto = grpc.loadPackageDefinition(packageDefinition).payment;

// Create gRPC client
const client = new paymentProto.PaymentService(
    'localhost:50051',
    grpc.credentials.createInsecure()
);

/**
 * Process a payment via gRPC
 * @param {number} amount - The amount to charge
 * @param {string} userId - The user making the payment
 * @returns {Promise<Object>} - Payment result
 */
function processPayment(amount, userId) {
    return new Promise((resolve, reject) => {
        console.log(`   Calling Payment Service for user ${userId} amount $${amount}...`);

        client.ProcessPayment({ amount, userId }, (error, response) => {
            if (error) {
                console.error('   Payment Service Error:', error);
                // Fallback or error handling
                resolve({
                    success: false,
                    transactionId: null,
                    amount: amount,
                    message: "Payment service unavailable"
                });
                return;
            }

            console.log(`   Payment Service Response: ${response.success ? 'SUCCESS' : 'FAILED'}`);
            resolve(response);
        });
    });
}

module.exports = {
    processPayment
};

