const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5004;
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

    console.log('\n--- STARTING PHASE 7 PERSISTENT CART & WISHLIST TESTS ---\n');

    // 1. Authenticate Customer A
    const userAEmail = `cart_user_a_${Date.now()}@invoqe.com`;
    const regResA = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Cart Customer A',
        email: userAEmail,
        password: 'Password123!',
      },
    });

    const tokenA = regResA.body?.data?.token;
    assert(regResA.status === 201 && tokenA, 'Customer A registration and token generation');

    const authHeadersA = { Authorization: `Bearer ${tokenA}` };

    // 2. Authenticate Customer B (for isolation checks)
    const userBEmail = `cart_user_b_${Date.now()}@invoqe.com`;
    const regResB = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Cart Customer B',
        email: userBEmail,
        password: 'Password123!',
      },
    });
    const tokenB = regResB.body?.data?.token;
    assert(regResB.status === 201 && tokenB, 'Customer B registration and token generation');
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    // 3. Fetch products from catalog
    const prodsRes = await request({ path: '/api/products?limit=5' });
    const products = prodsRes.body?.data?.products || [];
    assert(products.length >= 2, 'Catalog products retrieved for cart testing', `Found ${products.length} products`);

    const product1 = products[0];
    const product2 = products[1];

    // 4. GET /api/cart initially empty
    const initialCartRes = await request({
      path: '/api/cart',
      method: 'GET',
      headers: authHeadersA,
    });
    assert(
      initialCartRes.status === 200 && initialCartRes.body.data.cart.items.length === 0,
      'Initial cart for Customer A is empty'
    );

    // 5. POST /api/cart: Add product1
    const addRes1 = await request({
      path: '/api/cart',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id, quantity: 2 },
    });
    assert(
      addRes1.status === 200 &&
      addRes1.body.data.cart.items.length === 1 &&
      addRes1.body.data.cart.items[0].quantity === 2 &&
      addRes1.body.data.cart.totalPrice === product1.price * 2,
      'Add product to cart with correct quantity and server-enforced price calculation',
      JSON.stringify(addRes1.body)
    );

    // 6. Stock limit validation: Try adding more than available stock
    const excessQty = (product1.stock || 20) + 10;
    const addExcessRes = await request({
      path: '/api/cart',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id, quantity: excessQty },
    });
    assert(
      addExcessRes.status === 400 && addExcessRes.body.message.includes('stock'),
      'Exceeding available stock is rejected with a descriptive 400 error',
      `Status: ${addExcessRes.status}, Message: ${addExcessRes.body.message}`
    );

    // 7. PUT /api/cart/:productId: Update quantity
    const updateRes = await request({
      path: `/api/cart/${product1._id}`,
      method: 'PUT',
      headers: authHeadersA,
      body: { quantity: 3 },
    });
    assert(
      updateRes.status === 200 &&
      updateRes.body.data.cart.items[0].quantity === 3 &&
      updateRes.body.data.cart.totalPrice === product1.price * 3,
      'Update cart item quantity recalculates cart subtotal correctly'
    );

    // 8. POST /api/cart/sync: Guest cart merge on login
    const syncRes = await request({
      path: '/api/cart/sync',
      method: 'POST',
      headers: authHeadersA,
      body: {
        items: [
          { productId: product2._id, quantity: 1 },
        ],
      },
    });
    assert(
      syncRes.status === 200 &&
      syncRes.body.data.cart.items.length === 2 &&
      syncRes.body.data.cart.totalItems === 4,
      'Guest cart synchronized and merged seamlessly into user MongoDB cart',
      JSON.stringify(syncRes.body)
    );

    // 9. DELETE /api/cart/:productId: Remove single product
    const removeRes = await request({
      path: `/api/cart/${product2._id}`,
      method: 'DELETE',
      headers: authHeadersA,
    });
    assert(
      removeRes.status === 200 &&
      removeRes.body.data.cart.items.length === 1 &&
      removeRes.body.data.cart.items[0].product._id === product1._id,
      'Remove single product from cart'
    );

    // 10. Customer Cart Isolation: Customer B must have 0 items
    const cartBRes = await request({
      path: '/api/cart',
      method: 'GET',
      headers: authHeadersB,
    });
    assert(
      cartBRes.status === 200 && cartBRes.body.data.cart.items.length === 0,
      'Customer cart isolation: Customer B cart is completely empty and isolated from Customer A'
    );

    // 11. DELETE /api/cart: Clear cart
    const clearCartRes = await request({
      path: '/api/cart',
      method: 'DELETE',
      headers: authHeadersA,
    });
    assert(
      clearCartRes.status === 200 &&
      clearCartRes.body.data.cart.items.length === 0 &&
      clearCartRes.body.data.cart.totalPrice === 0,
      'Clear cart empties all items and resets subtotal to 0'
    );

    // 12. GET /api/wishlist initially empty
    const initialWishlistRes = await request({
      path: '/api/wishlist',
      method: 'GET',
      headers: authHeadersA,
    });
    assert(
      initialWishlistRes.status === 200 &&
      initialWishlistRes.body.data.wishlist.products.length === 0,
      'Initial wishlist for Customer A is empty'
    );

    // 13. POST /api/wishlist: Add product
    const addWishRes = await request({
      path: '/api/wishlist',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id },
    });
    assert(
      addWishRes.status === 200 &&
      addWishRes.body.data.wishlist.products.length === 1 &&
      addWishRes.body.data.wishlist.products[0]._id === product1._id &&
      addWishRes.body.data.wishlist.products[0].name === product1.name,
      'Add product to wishlist with populated product details'
    );

    // 14. Wishlist duplicate prevention
    const addDuplicateWishRes = await request({
      path: '/api/wishlist',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id },
    });
    assert(
      addDuplicateWishRes.status === 200 &&
      addDuplicateWishRes.body.data.wishlist.products.length === 1,
      'Wishlist prevents duplicate entries of the same product'
    );

    // 15. POST /api/wishlist/toggle: Toggle off and on
    const toggleOffRes = await request({
      path: '/api/wishlist/toggle',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id },
    });
    assert(
      toggleOffRes.status === 200 &&
      toggleOffRes.body.action === 'removed' &&
      toggleOffRes.body.data.wishlist.products.length === 0,
      'Wishlist toggle removes item when already present'
    );

    const toggleOnRes = await request({
      path: '/api/wishlist/toggle',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: product1._id },
    });
    assert(
      toggleOnRes.status === 200 &&
      toggleOnRes.body.action === 'added' &&
      toggleOnRes.body.data.wishlist.products.length === 1,
      'Wishlist toggle adds item back when not present'
    );

    // 16. POST /api/wishlist/sync: Guest wishlist merge
    const syncWishRes = await request({
      path: '/api/wishlist/sync',
      method: 'POST',
      headers: authHeadersA,
      body: {
        productIds: [product2._id],
      },
    });
    assert(
      syncWishRes.status === 200 &&
      syncWishRes.body.data.wishlist.products.length === 2,
      'Guest wishlist synchronized and merged on login'
    );

    // 17. DELETE /api/wishlist/:productId: Remove single product from wishlist
    const removeWishRes = await request({
      path: `/api/wishlist/${product2._id}`,
      method: 'DELETE',
      headers: authHeadersA,
    });
    assert(
      removeWishRes.status === 200 &&
      removeWishRes.body.data.wishlist.products.length === 1 &&
      removeWishRes.body.data.wishlist.products[0]._id === product1._id,
      'Remove single product from wishlist'
    );

    // 18. Wishlist user isolation
    const wishlistBRes = await request({
      path: '/api/wishlist',
      method: 'GET',
      headers: authHeadersB,
    });
    assert(
      wishlistBRes.status === 200 &&
      wishlistBRes.body.data.wishlist.products.length === 0,
      'Wishlist isolation: Customer B wishlist is isolated from Customer A'
    );

    // 19. DELETE /api/wishlist: Clear wishlist
    const clearWishRes = await request({
      path: '/api/wishlist',
      method: 'DELETE',
      headers: authHeadersA,
    });
    assert(
      clearWishRes.status === 200 &&
      clearWishRes.body.data.wishlist.products.length === 0,
      'Clear wishlist removes all saved products'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 7 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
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

