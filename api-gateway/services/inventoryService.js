/**
 * Inventory Service - MongoDB implementation
 */

const { getCollection } = require('../config/db');

/**
 * Check if items are available in stock (without reserving)
 */
async function checkAvailability(items) {
  console.log(' Checking inventory availability...');

  const products = getCollection('products');
  const results = [];
  let allAvailable = true;

  for (const item of items) {
    const product = await products.findOne({ productId: Number(item.productId) });

    if (!product) {
      results.push({
        productId: item.productId,
        success: false,
        message: 'Product not found',
      });
      allAvailable = false;
      continue;
    }

    if (product.stock < item.quantity) {
      results.push({
        productId: item.productId,
        productName: product.name,
        success: false,
        message: `Insufficient stock. Available: ${product.stock}, Requested: ${item.quantity}`,
      });
      allAvailable = false;
      continue;
    }

    // Item is available
    results.push({
      productId: item.productId,
      productName: product.name,
      availableStock: product.stock,
      requestedQuantity: item.quantity,
      success: true,
      message: 'Available',
    });
  }

  return {
    success: allAvailable,
    results,
  };
}


async function reserveItems(items) {
  console.log(' Checking inventory for items...');

  const products = getCollection('products');
  const results = [];
  let allAvailable = true;

  for (const item of items) {
    const product = await products.findOne({ productId: Number(item.productId) });

    if (!product) {
      results.push({
        productId: item.productId,
        success: false,
        message: 'Product not found',
      });
      allAvailable = false;
      continue;
    }

    if (product.stock < item.quantity) {
      results.push({
        productId: item.productId,
        productName: product.name,
        success: false,
        message: `Insufficient stock. Available: ${product.stock}, Requested: ${item.quantity}`,
      });
      allAvailable = false;
      continue;
    }

    const updateResult = await products.updateOne(
      {
        _id: product._id,
        stock: { $gte: item.quantity },
      },
      {
        $inc: { stock: -item.quantity },
        $set: { updatedAt: new Date() },
      }
    );

    if (updateResult.modifiedCount === 1) {
      const remainingStock = product.stock - item.quantity;
      console.log(` Reserved ${item.quantity}x ${product.name}. Remaining stock: ${remainingStock}`);
      results.push({
        productId: item.productId,
        productName: product.name,
        quantity: item.quantity,
        success: true,
        message: 'Items reserved successfully',
      });
    } else {
      results.push({
        productId: item.productId,
        productName: product.name,
        success: false,
        message: 'Reservation failed due to concurrent update',
      });
      allAvailable = false;
    }
  }

  return {
    success: allAvailable,
    results,
  };
}

async function releaseItems(items) {
  console.log('Releasing reserved items...');
  const products = getCollection('products');

  for (const item of items) {
    await products.updateOne(
      { productId: Number(item.productId) },
      {
        $inc: { stock: item.quantity },
        $set: { updatedAt: new Date() },
      }
    );
  }
}

module.exports = {
  checkAvailability,
  reserveItems,
  releaseItems,
};


