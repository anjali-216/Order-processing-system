const orderServiceClient = require('../services/orderServiceClient');

async function createOrderController(req, res) {
  try {
    const { items } = req.body;

    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Items array is required and cannot be empty'
      });
    }

    // Use authenticated user's ID from JWT token
    const userId = req.user.id;

    const response = await orderServiceClient.createOrder(userId, items);

    if (response.success) {
      return res.status(201).json(response);
    } else {
      return res.status(400).json(response);
    }
  } catch (error) {
    console.error('Error processing order:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function listOrdersController(req, res) {
  try {
    const response = await orderServiceClient.listOrders();
    return res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function getOrderController(req, res) {
  try {
    const response = await orderServiceClient.getOrder(req.params.id);

    if (response.order) {
      return res.status(200).json(response.order);
    } else {
      return res.status(404).json({
        error: response.error || 'Order not found',
      });
    }
  } catch (error) {
    console.error('Error fetching order:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

module.exports = {
  createOrderController,
  listOrdersController,
  getOrderController,
};

