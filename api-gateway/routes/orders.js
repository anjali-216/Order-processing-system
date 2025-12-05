const express = require('express');
const {
  createOrderController,
  listOrdersController,
  getOrderController,
} = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// All order routes require authentication
router.post('/', authenticate, createOrderController);
router.get('/', authenticate, listOrdersController);
router.get('/:id', authenticate, getOrderController);

module.exports = router;
