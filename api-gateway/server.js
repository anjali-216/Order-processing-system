const express = require('express');
const bodyParser = require('body-parser');

const { connectDB } = require('./config/db');
const ordersRoute = require('./routes/orders');
const authRoute = require('./routes/auth');
const productsRoute = require('./routes/products');

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/auth', authRoute);
app.use('/orders', ordersRoute);
app.use('/products', productsRoute);

app.get('/', (req, res) => {
  res.json({
    message: 'Order Processing System ',
    endpoints: {
      'POST /auth/register': 'Register a new user',
      'POST /auth/login': 'Login and receive JWT',
      'GET /products': 'View all available products',
      'POST /orders': 'Create a new order',
      'GET /orders': 'Get all orders',
      'GET /orders/:id': 'Get order by ID',
    },
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 7000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log('\nOrder Processing System ');
      console.log(` Server running on http://localhost:${PORT}`);
      console.log('\nAvailable endpoints:');
      console.log(`  POST   http://localhost:${PORT}/auth/register`);
      console.log(`  POST   http://localhost:${PORT}/auth/login`);
      console.log(`  POST   http://localhost:${PORT}/orders`);
      console.log(`  GET    http://localhost:${PORT}/orders`);
      console.log(`  GET    http://localhost:${PORT}/orders/:id`);
      console.log(`  GET    http://localhost:${PORT}/health`);
      console.log('\nReady to process orders!\n');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

