const paymentService = require('../services/paymentService');

async function test() {
    console.log('Testing Payment Service Integration...');
    try {
        // Test case 1: Successful payment (statistically likely)
        console.log('Sending request: Amount=100, User=test-user');
        const result = await paymentService.processPayment(100.0, 'test-user');
        console.log('Result:', result);

        if (result && (result.success === true || result.success === false)) {
            console.log('Verification PASSED: Received valid response from gRPC service');
        } else {
            console.log('Verification FAILED: Unexpected response format');
            process.exit(1);
        }
    } catch (error) {
        console.error('Verification FAILED:', error);
        process.exit(1);
    }
}

test();
