/**
 * Notification Service
 * 
 * This service handles sending notifications.
 * For Phase 1, it just logs to console.
 * 
 * Later, this will become a separate queue consumer service that sends
 * emails, SMS, push notifications, etc.
 

/**
 * Send a notification
 * @param {string} userId - The user to notify
 * @param {string} type - Notification type (order_paid, payment_failed, etc.)
 * @param {Object} data - Additional notification data
 */
function sendNotification(userId, type, data = {}) {
  const timestamp = new Date().toISOString();
  
  switch (type) {
    case 'order_paid':
      console.log(` [${timestamp}] Notification to user ${userId}: Order #${data.orderId} has been paid successfully! Amount: $${data.amount}`);
      break;
      
    case 'payment_failed':
      console.log(`[${timestamp}] Notification to user ${userId}: Payment failed for order #${data.orderId}. Please try again.`);
      break;
      
    case 'order_completed':
      console.log(` [${timestamp}] Notification to user ${userId}: Order #${data.orderId} is ready for shipping!`);
      break;
      
    case 'inventory_reserved':
      console.log(` [${timestamp}] Notification to user ${userId}: Items reserved for order #${data.orderId}`);
      break;
      
    case 'inventory_failed':
      console.log(` [${timestamp}] Notification to user ${userId}: Some items unavailable for order #${data.orderId}`);
      break;
      
    default:
      console.log(`[${timestamp}] Notification to user ${userId}: ${type} - ${JSON.stringify(data)}`);
  }
}

module.exports = {
  sendNotification
};

