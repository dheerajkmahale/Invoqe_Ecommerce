const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5006;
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
    console.log('\n--- STARTING PHASE 9 ADMIN DASHBOARD & ANALYTICS TESTS ---\n');

    // 1. Register a regular customer for RBAC negative tests & user management test
    const customerEmail = `admin_test_cust_${Date.now()}@invoqe.com`;
    const regCustRes = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Phase 9 Test Customer',
        email: customerEmail,
        password: 'Password123!',
      },
    });
    const customerToken = regCustRes.body?.data?.token;
    const customerId = regCustRes.body?.data?.user?._id;
    assert(regCustRes.status === 201 && customerToken && customerId, 'Test customer created');
    const customerHeaders = { Authorization: `Bearer ${customerToken}` };

    // 2. Authenticate seeded Admin
    const adminLoginRes = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'admin@invoqe.com',
        password: 'Admin@Invoqe2026!',
      },
    });
    const adminToken = adminLoginRes.body?.data?.token;
    const adminId = adminLoginRes.body?.data?.user?._id;
    assert(adminLoginRes.status === 200 && adminToken, 'Admin login succeeds');
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };

    // 3. Unauthenticated access to /api/admin/analytics must return 401
    const unauthAnalytics = await request({ path: '/api/admin/analytics' });
    assert(
      unauthAnalytics.status === 401,
      'Unauthenticated request to /api/admin/analytics rejected with HTTP 401'
    );

    // 4. Customer access to /api/admin/analytics must return 403
    const custAnalytics = await request({
      path: '/api/admin/analytics',
      headers: customerHeaders,
    });
    assert(
      custAnalytics.status === 403,
      'Customer attempting to access /api/admin/analytics rejected with HTTP 403'
    );

    // 5. Admin GET /api/admin/analytics succeeds with complete structure
    const analyticsRes = await request({
      path: '/api/admin/analytics',
      headers: adminHeaders,
    });
    const analyticsData = analyticsRes.body?.data;
    assert(
      analyticsRes.status === 200 &&
      analyticsData?.summary &&
      typeof analyticsData.summary.totalRevenue === 'number' &&
      typeof analyticsData.summary.totalOrders === 'number' &&
      typeof analyticsData.summary.totalProducts === 'number' &&
      typeof analyticsData.summary.totalUsers === 'number' &&
      Array.isArray(analyticsData.revenueTrend) &&
      analyticsData.revenueTrend.length === 6 &&
      Array.isArray(analyticsData.orderStatusBreakdown) &&
      Array.isArray(analyticsData.categoryBreakdown),
      'Admin retrieves live analytics summary, 6-month trend, order status mix, and category breakdown',
      JSON.stringify(analyticsRes.body)
    );

    // 6. Admin GET /api/admin/categories returns categories with productCount
    const adminCatsRes = await request({
      path: '/api/admin/categories',
      headers: adminHeaders,
    });
    const cats = adminCatsRes.body?.data?.categories || [];
    assert(
      adminCatsRes.status === 200 &&
      cats.length > 0 &&
      typeof cats[0].productCount === 'number',
      'Admin retrieves categories enriched with live product counts'
    );

    // 7. Admin GET /api/admin/users returns users without password hashes
    const adminUsersRes = await request({
      path: '/api/admin/users',
      headers: adminHeaders,
    });
    const users = adminUsersRes.body?.data?.users || [];
    assert(
      adminUsersRes.status === 200 &&
      users.length >= 2 &&
      users.every((u) => u.password === undefined),
      'Admin retrieves user directory with password hashes excluded'
    );

    // 8. Admin promotes customer to admin and demotes back
    const promoteRes = await request({
      path: `/api/admin/users/${customerId}/role`,
      method: 'PUT',
      headers: adminHeaders,
      body: { role: 'admin' },
    });
    assert(
      promoteRes.status === 200 && promoteRes.body?.data?.user?.role === 'admin',
      'Admin promotes customer to admin role'
    );

    const demoteRes = await request({
      path: `/api/admin/users/${customerId}/role`,
      method: 'PUT',
      headers: adminHeaders,
      body: { role: 'customer' },
    });
    assert(
      demoteRes.status === 200 && demoteRes.body?.data?.user?.role === 'customer',
      'Admin demotes user back to customer role'
    );

    // 9. Admin self-deletion protection
    const selfDeleteRes = await request({
      path: `/api/admin/users/${adminId}`,
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert(
      selfDeleteRes.status === 400,
      'Admin self-deletion attempt rejected with HTTP 400'
    );

    // 10. Admin deletes test customer account
    const deleteCustRes = await request({
      path: `/api/admin/users/${customerId}`,
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert(
      deleteCustRes.status === 200,
      'Admin deletes test customer account successfully'
    );

    // 11. Admin creates, updates, and deletes a product via /api/admin/products
    const targetCategory = cats[0];
    const createProdRes = await request({
      path: '/api/admin/products',
      method: 'POST',
      headers: adminHeaders,
      body: {
        name: 'Admin Console Verification Headset',
        brand: 'InvoqeTest',
        category: targetCategory._id,
        price: 4999,
        originalPrice: 6999,
        stock: 12,
        thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        description: 'Automated test product created via /api/admin/products',
      },
    });
    const createdProdId = createProdRes.body?.data?.product?._id;
    assert(
      createProdRes.status === 201 && createdProdId,
      'Admin creates product via /api/admin/products'
    );

    const updateProdRes = await request({
      path: `/api/admin/products/${createdProdId}`,
      method: 'PUT',
      headers: adminHeaders,
      body: { stock: 42, price: 4599 },
    });
    assert(
      updateProdRes.status === 200 &&
      updateProdRes.body?.data?.product?.stock === 42 &&
      updateProdRes.body?.data?.product?.price === 4599,
      'Admin updates product price and stock via /api/admin/products/:id'
    );

    const deleteProdRes = await request({
      path: `/api/admin/products/${createdProdId}`,
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert(
      deleteProdRes.status === 200,
      'Admin deletes temporary test product via /api/admin/products/:id'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 9 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
  }
};

server = app.listen(PORT, async () => {
  console.log(`[Test Suite] Server running on temporary port ${PORT}`);
  await new Promise((r) => setTimeout(r, 1000));
  await runTests();
});
