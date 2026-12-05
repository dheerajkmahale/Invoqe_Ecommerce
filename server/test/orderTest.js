const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5005;
let server;

const request = ({ path, method = 'GET', body = null, headers = {} }) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };
    if (postData) {
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          let data;
          try {
            data = JSON.parse(rawData);
          } catch {
            data = rawData;
          }
          resolve({
            status: res.statusCode,
            body: data,
          });
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (postData) req.write(postData);
    req.end();
  });
};

const runTests = async () => {
  let passed = 0;
  let failed = 0;

  const assert = (condition, testName, details = '') => {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName} - ${details}`);
      failed++;
    }
  };

  try {
    server = app.listen(PORT, () => {});
    await new Promise((r) => setTimeout(r, 1000));

    console.log('\n--- STARTING PHASE 8 CHECKOUT & ORDER MANAGEMENT TESTS ---\n');

    // 1. Authenticate Customer A
    const userAEmail = `order_user_a_${Date.now()}@invoqe.com`;
    const regResA = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Order Customer A',
        email: userAEmail,
        password: 'Password123!',
      },
    });
    const tokenA = regResA.body?.data?.token;
    assert(regResA.status === 201 && tokenA, 'Customer A registration and token generation');
    const authHeadersA = { Authorization: `Bearer ${tokenA}` };

    // 2. Authenticate Customer B (isolation check)
    const userBEmail = `order_user_b_${Date.now()}@invoqe.com`;
    const regResB = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Order Customer B',
        email: userBEmail,
        password: 'Password123!',
      },
    });
    const tokenB = regResB.body?.data?.token;
    assert(regResB.status === 201 && tokenB, 'Customer B registration and token generation');
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    // 3. Admin login
    const adminLoginRes = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'admin@invoqe.com',
        password: 'Admin@Invoqe2026!',
      },
    });
    const adminToken = adminLoginRes.body?.data?.token;
    assert(adminLoginRes.status === 200 && adminToken, 'Admin authentication succeeds');
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };

    // 4. Retrieve catalog product
    const prodsRes = await request({ path: '/api/products?limit=2' });
    const products = prodsRes.body?.data?.products || [];
    assert(products.length >= 1, 'Catalog products retrieved for order checkout');
    const testProduct = products[0];
    const initialStock = testProduct.stock;

    // 5. Place an order with valid shipping address
    const orderPayload = {
      orderItems: [
        {
          productId: testProduct._id,
          quantity: 2,
        },
      ],
      shippingAddress: {
        fullName: 'Order Customer A',
        phone: '9876543210',
        address: '42 Silicon Avenue, Sector 5',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        country: 'India',
      },
      paymentMethod: 'card',
      couponCode: 'INVOQE10',
    };

    const createOrderRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: authHeadersA,
      body: orderPayload,
    });

    const createdOrder = createOrderRes.body?.data?.order;
    assert(
      createOrderRes.status === 201 &&
      createdOrder &&
      createdOrder.items.length === 1 &&
      createdOrder.trackingNumber.startsWith('INVOQE-'),
      'Customer places order with shipping address, items, and coupon discount',
      JSON.stringify(createOrderRes.body)
    );

    // 6. Verify inventory stock was reduced in database
    const verifyProdRes = await request({ path: `/api/products/${testProduct._id}` });
    const currentStock = verifyProdRes.body?.data?.product?.stock;
    assert(
      currentStock === initialStock - 2,
      `Inventory stock atomically decremented from ${initialStock} to ${currentStock}`
    );

    // 7. Verify out of stock / excess stock rejection
    const excessOrderRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: authHeadersA,
      body: {
        orderItems: [{ productId: testProduct._id, quantity: currentStock + 50 }],
        shippingAddress: orderPayload.shippingAddress,
        paymentMethod: 'cod',
      },
    });
    assert(
      excessOrderRes.status === 400 && excessOrderRes.body.message.includes('stock'),
      'Placing order exceeding inventory is rejected with HTTP 400 Bad Request'
    );

    // 8. GET /api/orders/my-orders for Customer A
    const myOrdersRes = await request({
      path: '/api/orders/my-orders',
      method: 'GET',
      headers: authHeadersA,
    });
    assert(
      myOrdersRes.status === 200 && myOrdersRes.body.data.orders.length === 1,
      'Customer A retrieves their order history'
    );

    // 9. Customer isolation check: Customer B orders must be empty
    const customerBOrdersRes = await request({
      path: '/api/orders/my-orders',
      method: 'GET',
      headers: authHeadersB,
    });
    assert(
      customerBOrdersRes.status === 200 && customerBOrdersRes.body.data.orders.length === 0,
      'Customer B order history is completely isolated from Customer A'
    );

    // 10. Customer B attempting to access Customer A order details -> 403 Forbidden
    const crossOrderAccessRes = await request({
      path: `/api/orders/${createdOrder._id}`,
      method: 'GET',
      headers: authHeadersB,
    });
    assert(
      crossOrderAccessRes.status === 403,
      'Customer B attempting to read Customer A order is blocked with HTTP 403 Forbidden'
    );

    // 11. Customer A cancels order
    const cancelRes = await request({
      path: `/api/orders/${createdOrder._id}/cancel`,
      method: 'PUT',
      headers: authHeadersA,
    });
    assert(
      cancelRes.status === 200 && cancelRes.body.data.order.orderStatus === 'cancelled',
      'Customer A cancels order successfully'
    );

    // 12. Verify stock was restored after cancellation
    const restoredProdRes = await request({ path: `/api/products/${testProduct._id}` });
    const restoredStock = restoredProdRes.body?.data?.product?.stock;
    assert(
      restoredStock === initialStock,
      `Inventory stock restored after cancellation from ${currentStock} back to ${restoredStock}`
    );

    // 13. Create a new COD order for status progression test
    const codOrderRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: authHeadersA,
      body: {
        orderItems: [{ productId: testProduct._id, quantity: 1 }],
        shippingAddress: orderPayload.shippingAddress,
        paymentMethod: 'cod',
      },
    });
    const codOrder = codOrderRes.body?.data?.order;
    assert(
      codOrderRes.status === 201 && codOrder.paymentMethod === 'cod',
      'Customer places Cash on Delivery (COD) order'
    );

    // 14. Admin updates order status to "shipped"
    const shipRes = await request({
      path: `/api/orders/${codOrder._id}/status`,
      method: 'PUT',
      headers: adminHeaders,
      body: { status: 'shipped' },
    });
    assert(
      shipRes.status === 200 && shipRes.body.data.order.orderStatus === 'shipped',
      'Admin updates order status to "shipped"'
    );

    // 15. Admin updates order status to "delivered"
    const deliverRes = await request({
      path: `/api/orders/${codOrder._id}/status`,
      method: 'PUT',
      headers: adminHeaders,
      body: { status: 'delivered' },
    });
    assert(
      deliverRes.status === 200 &&
      deliverRes.body.data.order.orderStatus === 'delivered' &&
      deliverRes.body.data.order.isDelivered === true &&
      deliverRes.body.data.order.isPaid === true,
      'Admin updates status to "delivered" which automatically marks COD order as paid'
    );

    // 16. Admin gets all platform orders
    const allOrdersRes = await request({
      path: '/api/orders',
      method: 'GET',
      headers: adminHeaders,
    });
    assert(
      allOrdersRes.status === 200 && allOrdersRes.body.data.orders.length >= 2,
      'Admin retrieves all orders across the entire platform'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 8 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    if (server) {
      server.close();
    }
  }
};

runTests();

