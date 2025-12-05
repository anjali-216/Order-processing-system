/**
 * Send a notification to a user
 * @param {string} userId - The user ID
 * @param {string} event - The event type
 * @param {Object} data - Additional data
 */
function sendNotification(userId, event, data) {
    console.log(`Notification: [${event}] to user ${userId}`, data);
    // In a real system, this would send emails, push notifications, etc.
}

module.exports = {
    sendNotification,
};

