const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5002;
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
  console.log('\n============================================================');
  console.log('    INVOQE PHASE 5: PRODUCT & CATEGORY MANAGEMENT TEST SUITE ');
  console.log('============================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`\x1b[32m✔ PASS\x1b[0m : ${title}`);
      passed++;
    } else {
      console.error(`\x1b[31m✖ FAIL\x1b[0m : ${title} - ${details}`);
      failed++;
    }
  };

  try {
    // Obtain admin token
    const adminLogin = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'admin@invoqe.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@Invoqe2026!',
      },
    });
    const adminToken = adminLogin.body.data?.token;

    // Register a test customer for RBAC tests
    const customerLogin = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Test Customer',
        email: `cust_${Date.now()}@example.com`,
        password: 'Password123!',
      },
    });
    const customerToken = customerLogin.body.data?.token;

    // 1. Get all categories
    const resCats = await request({ path: '/api/categories' });
    assert(
      resCats.status === 200 && resCats.body.count >= 6,
      'Test 1: Public GET /api/categories returns all categories'
    );

    // 2. Get category by slug
    const resCatSlug = await request({ path: '/api/categories/electronics' });
    assert(
      resCatSlug.status === 200 && resCatSlug.body.data?.category?.slug === 'electronics',
      'Test 2: Public GET /api/categories/:slug returns category details'
    );

    // 3. Category RBAC: Customer attempting to create category
    const resCatCustAttempt = await request({
      path: '/api/categories',
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { name: 'Gaming Consoles' },
    });
    assert(
      resCatCustAttempt.status === 403,
      'Test 3: Customer creating category is rejected with HTTP 403 Forbidden'
    );

    // 4. Admin creates category
    const resCatAdmin = await request({
      path: '/api/categories',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Gaming Consoles',
        description: 'Next gen gaming hardware and accessories',
      },
    });
    assert(
      resCatAdmin.status === 201 && resCatAdmin.body.data?.category?.slug === 'gaming-consoles',
      'Test 4: Admin creates new category with HTTP 201'
    );
    const createdCatId = resCatAdmin.body.data?.category?._id;

    // 5. Admin updates category
    const resCatUpdate = await request({
      path: `/api/categories/${createdCatId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { description: 'Updated gaming description' },
    });
    assert(
      resCatUpdate.status === 200 && resCatUpdate.body.data?.category?.description === 'Updated gaming description',
      'Test 5: Admin updates category with HTTP 200'
    );

    // 6. Admin deletes category
    const resCatDel = await request({
      path: `/api/categories/${createdCatId}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      resCatDel.status === 200,
      'Test 6: Admin deletes category with HTTP 200'
    );

    // 7. Get products catalog
    const resProds = await request({ path: '/api/products' });
    assert(
      resProds.status === 200 && resProds.body.data?.products?.length > 0,
      'Test 7: Public GET /api/products returns products list'
    );
    const sampleProductId = resProds.body.data.products[0]._id;

    // 8. Get featured products
    const resFeatured = await request({ path: '/api/products/featured' });
    assert(
      resFeatured.status === 200 && resFeatured.body.data?.products?.length > 0,
      'Test 8: Public GET /api/products/featured returns featured products'
    );

    // 9. Get trending products
    const resTrending = await request({ path: '/api/products/trending' });
    assert(
      resTrending.status === 200 && resTrending.body.data?.products?.length > 0,
      'Test 9: Public GET /api/products/trending returns trending products'
    );

    // 10. Get product by ID
    const resSingle = await request({ path: `/api/products/${sampleProductId}` });
    assert(
      resSingle.status === 200 && resSingle.body.data?.product?._id === sampleProductId,
      'Test 10: Public GET /api/products/:id returns product details'
    );

    // 11. Customer attempting to create product
    const resProdCustAttempt = await request({
      path: '/api/products',
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { name: 'Unauthorized Phone', brand: 'Generic', price: 9999 },
    });
    assert(
      resProdCustAttempt.status === 403,
      'Test 11: Customer creating product is rejected with HTTP 403 Forbidden'
    );

    // 12. Admin creates product
    const resProdAdmin = await request({
      path: '/api/products',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Sony PlayStation 5 Slim Digital Edition',
        brand: 'Sony',
        categorySlug: 'electronics',
        price: 44990,
        originalPrice: 49990,
        description: 'Next-gen gaming with ultra-high speed SSD and ray tracing support.',
        thumbnail: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=800&q=80',
        stock: 15,
        badge: 'New Launch',
        isFeatured: true,
      },
    });
    assert(
      resProdAdmin.status === 201 && resProdAdmin.body.data?.product?.brand === 'Sony',
      'Test 12: Admin creates new product with HTTP 201'
    );
    const createdProdId = resProdAdmin.body.data?.product?._id;

    // 13. Admin updates product
    const resProdUpdate = await request({
      path: `/api/products/${createdProdId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { stock: 25 },
    });
    assert(
      resProdUpdate.status === 200 && resProdUpdate.body.data?.product?.stock === 25,
      'Test 13: Admin updates product stock to 25 with HTTP 200'
    );

    // 14. Admin deletes product
    const resProdDelete = await request({
      path: `/api/products/${createdProdId}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      resProdDelete.status === 200,
      'Test 14: Admin deletes product with HTTP 200'
    );

    // 15. Keyword search filter
    const resSearch = await request({ path: '/api/products?search=Sony' });
    assert(
      resSearch.status === 200 && resSearch.body.data?.products?.every((p) => p.name.includes('Sony') || p.brand.includes('Sony')),
      'Test 15: Keyword search /api/products?search=Sony returns matched products'
    );

    console.log('\n------------------------------------------------------------');
    console.log(`Results: ${passed} Passed, ${failed} Failed`);
    console.log('------------------------------------------------------------\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
};

server = app.listen(PORT, async () => {
  console.log(`[Test Suite] Server running on temporary port ${PORT}`);
  await runTests();
});

