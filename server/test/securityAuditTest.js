const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');
const { getJwtSecret } = require('../utils/generateToken');

const PORT = 5008;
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

  let tempProdId = null;
  let adminHeaders = null;

  try {
    console.log('\n--- STARTING PHASE 11 SECURITY & BUG-FIX AUDIT TESTS ---\n');

    // 1. Regex injection / malformed brand query should return 200 safely, not 500
    const regexBrandRes = await request({
      path: '/api/products?brand=Sony%5B(test)',
    });
    assert(
      regexBrandRes.status === 200 && Array.isArray(regexBrandRes.body?.data?.products),
      'Test 1: Malformed regex characters in brand filter return 200 safely (no 500 crash)'
    );

    // 2. NoSQL operator payload in login rejected cleanly with 400 (not 500 or bypass)
    const nosqlLoginRes = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: { email: { $gt: '' }, password: 'Password123!' },
    });
    assert(
      nosqlLoginRes.status === 400,
      'Test 2: NoSQL operator payload in login rejected cleanly with HTTP 400'
    );

    // 3. NoSQL operator payload in register rejected cleanly with 400
    const nosqlRegRes = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: { name: 'Bad', email: { $ne: null }, password: 'Password123!' },
    });
    assert(
      nosqlRegRes.status === 400,
      'Test 3: NoSQL operator payload in register rejected cleanly with HTTP 400'
    );

    // 4. Modern email with + alias and >3 char TLD registers cleanly
    const modernEmail = `audit+user_${Date.now()}@invoqe.store`;
    const modernRegRes = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Audit Tester',
        email: modernEmail,
        password: 'Password123!',
      },
    });
    const userToken = modernRegRes.body?.data?.token;
    const userHeaders = { Authorization: `Bearer ${userToken}` };
    assert(
      modernRegRes.status === 201 && userToken,
      'Test 4: Modern email format (+ subaddress and .store TLD) succeeds'
    );

    // 5. Production JWT_SECRET guard throws if missing in production
    const origEnv = process.env.NODE_ENV;
    const origSecret = process.env.JWT_SECRET;
    let threwInProd = false;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      getJwtSecret();
    } catch {
      threwInProd = true;
    } finally {
      process.env.NODE_ENV = origEnv;
      if (origSecret !== undefined) process.env.JWT_SECRET = origSecret;
    }
    assert(
      threwInProd,
      'Test 5: Missing JWT_SECRET in NODE_ENV=production throws explicit error instead of using fallback literal'
    );

    // Setup: Admin login and create low-stock temporary product (stock = 4, price = 2500)
    const adminLoginRes = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: { email: 'admin@invoqe.com', password: 'Admin@Invoqe2026!' },
    });
    adminHeaders = { Authorization: `Bearer ${adminLoginRes.body?.data?.token}` };
    const catsRes = await request({ path: '/api/categories' });
    const categoryId = catsRes.body?.data?.categories?.[0]?._id;

    const createProdRes = await request({
      path: '/api/admin/products',
      method: 'POST',
      headers: adminHeaders,
      body: {
        name: 'Phase 11 Stock Guard Device',
        brand: 'InvoqeAudit',
        category: categoryId,
        price: 2500,
        originalPrice: 3000,
        stock: 4,
        thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        description: 'Temporary product for order stock integrity testing.',
      },
    });
    tempProdId = createProdRes.body?.data?.product?._id;
    assert(createProdRes.status === 201 && tempProdId, 'Setup: Low-stock test product created (stock: 4)');

    const shippingAddress = {
      fullName: 'Audit Tester',
      phone: '9876543210',
      address: '10 Security Lane',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
    };

    // 6. Duplicate productId entries in orderItems cannot bypass stock limit
    const dupOrderRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: userHeaders,
      body: {
        orderItems: [
          { productId: tempProdId, quantity: 3 },
          { productId: tempProdId, quantity: 3 },
        ],
        shippingAddress,
        paymentMethod: 'cod',
      },
    });
    const prodAfterDup = await request({ path: `/api/products/${tempProdId}` });
    assert(
      dupOrderRes.status === 400 && prodAfterDup.body?.data?.product?.stock === 4,
      'Test 6: Duplicate productIds in orderItems aggregating beyond stock rejected (stock stays 4)'
    );

    // 7. Invalid paymentMethod rejected BEFORE decrementing stock
    const badPayRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: userHeaders,
      body: {
        orderItems: [{ productId: tempProdId, quantity: 2 }],
        shippingAddress,
        paymentMethod: 'crypto_invalid',
      },
    });
    const prodAfterBadPay = await request({ path: `/api/products/${tempProdId}` });
    assert(
      badPayRes.status === 400 && prodAfterBadPay.body?.data?.product?.stock === 4,
      'Test 7: Invalid paymentMethod fails without leaking product stock (stock stays 4)'
    );

    // 8. Client-submitted price tampering ignored (server enforces 2500 * 3 = 7500)
    const validOrderRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: userHeaders,
      body: {
        orderItems: [{ productId: tempProdId, quantity: 3, price: 1 }],
        shippingAddress,
        paymentMethod: 'COD',
      },
    });
    const createdOrder = validOrderRes.body?.data?.order;
    assert(
      validOrderRes.status === 201 &&
      createdOrder?.itemsPrice === 7500 &&
      createdOrder?.totalPrice === 7500,
      'Test 8: Client-tampered price ignored; live MongoDB price (7500) enforced & uppercase COD normalized'
    );

    // 9. Double cancel does not double-restore stock (stock goes 1 -> 4, second cancel -> 400)
    await request({
      path: `/api/orders/${createdOrder._id}/cancel`,
      method: 'PUT',
      headers: userHeaders,
    });
    const secondCancelRes = await request({
      path: `/api/orders/${createdOrder._id}/cancel`,
      method: 'PUT',
      headers: userHeaders,
    });
    const prodAfterDoubleCancel = await request({ path: `/api/products/${tempProdId}` });
    assert(
      secondCancelRes.status === 400 && prodAfterDoubleCancel.body?.data?.product?.stock === 4,
      'Test 9: Repeat cancel rejected with 400 and stock remains 4 (no double restoration)'
    );

    // 10. Admin cannot reactivate cancelled order if stock dropped below order quantity
    await request({
      path: `/api/admin/products/${tempProdId}`,
      method: 'PUT',
      headers: adminHeaders,
      body: { stock: 1 },
    });
    const reactivateRes = await request({
      path: `/api/admin/orders/${createdOrder._id}/status`,
      method: 'PUT',
      headers: adminHeaders,
      body: { status: 'processing' },
    });
    const prodAfterReactivate = await request({ path: `/api/products/${tempProdId}` });
    assert(
      reactivateRes.status === 400 && prodAfterReactivate.body?.data?.product?.stock === 1,
      'Test 10: Admin un-cancelling order when stock is insufficient fails safely (stock stays 1)'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 11 AUDIT TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);
  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    if (tempProdId && adminHeaders) {
      try {
        await request({
          path: `/api/admin/products/${tempProdId}`,
          method: 'DELETE',
          headers: adminHeaders,
        });
      } catch {
        // ignore cleanup error
      }
    }
    if (server) server.close();
  }

  process.exit(failed > 0 ? 1 : 0);
};

server = app.listen(PORT, async () => {
  console.log(`[Test Suite] Server running on temporary port ${PORT}`);
  await new Promise((r) => setTimeout(r, 1000));
  await runTests();
});
