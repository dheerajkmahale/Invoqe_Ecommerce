const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5007;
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

  let createdProductId = null;

  try {
    console.log('\n--- STARTING PHASE 10 PRODUCT REVIEWS & VERIFIED RATINGS TESTS ---\n');

    // Setup: Admin login
    const adminLoginRes = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'admin@invoqe.com',
        password: 'Admin@Invoqe2026!',
      },
    });
    const adminToken = adminLoginRes.body?.data?.token;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    assert(adminLoginRes.status === 200 && adminToken, 'Setup: Admin login succeeds');

    // Setup: Register Customer A (no purchase / undelivered order)
    const userAEmail = `rev_user_a_${Date.now()}@invoqe.com`;
    const regResA = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: { name: 'Reviewer Alpha', email: userAEmail, password: 'Password123!' },
    });
    const tokenA = regResA.body?.data?.token;
    const authHeadersA = { Authorization: `Bearer ${tokenA}` };

    // Setup: Register Customer B (will have a delivered order)
    const userBEmail = `rev_user_b_${Date.now()}@invoqe.com`;
    const regResB = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: { name: 'Reviewer Beta', email: userBEmail, password: 'Password123!' },
    });
    const tokenB = regResB.body?.data?.token;
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    // Setup: Register Customer C (will have an undelivered processing order)
    const userCEmail = `rev_user_c_${Date.now()}@invoqe.com`;
    const regResC = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: { name: 'Reviewer Gamma', email: userCEmail, password: 'Password123!' },
    });
    const tokenC = regResC.body?.data?.token;
    const authHeadersC = { Authorization: `Bearer ${tokenC}` };

    // Setup: Create dedicated test product with initial 0 rating & 0 reviews
    const catsRes = await request({ path: '/api/categories' });
    const categoryId = catsRes.body?.data?.categories?.[0]?._id;

    const prodRes = await request({
      path: '/api/admin/products',
      method: 'POST',
      headers: adminHeaders,
      body: {
        name: 'Phase 10 Review Verification Device',
        brand: 'InvoqeAudio',
        category: categoryId,
        price: 7999,
        originalPrice: 9999,
        stock: 20,
        thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        description: 'Dedicated product for Phase 10 automated review tests.',
      },
    });
    createdProductId = prodRes.body?.data?.product?._id;
    assert(prodRes.status === 201 && createdProductId, 'Setup: Dedicated test product created');

    // Test 1: Retrieve product reviews (initially empty)
    const getInitRes = await request({
      path: `/api/reviews/product/${createdProductId}`,
    });
    assert(
      getInitRes.status === 200 &&
      Array.isArray(getInitRes.body?.data?.reviews) &&
      getInitRes.body.data.reviews.length === 0 &&
      getInitRes.body.data.totalReviews === 0,
      'Test 1: Retrieve product reviews returns empty array and 0 count initially'
    );

    // Test 3: Reject unauthenticated review submission
    const unauthRevRes = await request({
      path: '/api/reviews',
      method: 'POST',
      body: {
        productId: createdProductId,
        rating: 5,
        comment: 'Trying without auth token',
      },
    });
    assert(
      unauthRevRes.status === 401,
      'Test 3: Unauthenticated review submission rejected with HTTP 401'
    );

    // Test 5: Reject ratings outside 1-5 (rating 0 and rating 6)
    const lowRatingRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: createdProductId, rating: 0, comment: 'Too low' },
    });
    const highRatingRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersA,
      body: { productId: createdProductId, rating: 6, comment: 'Too high' },
    });
    assert(
      lowRatingRes.status === 400 && highRatingRes.status === 400,
      'Test 5: Ratings outside 1-5 (0 and 6) rejected with HTTP 400'
    );

    // Test 6: Reject reviews for nonexistent product
    const fakeProdRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersA,
      body: {
        productId: '507f1f77bcf86cd799439011',
        rating: 4,
        comment: 'Does not exist',
      },
    });
    assert(
      fakeProdRes.status === 404,
      'Test 6: Review for nonexistent product rejected with HTTP 404'
    );

    // Test 2 & Security check: Submit valid review by Customer A (attempting to spoof isVerifiedPurchase: true)
    const createRevARes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersA,
      body: {
        productId: createdProductId,
        rating: 4,
        comment: 'Very solid build quality and clean acoustic balance.',
        isVerifiedPurchase: true, // Should be ignored by server
      },
    });
    const reviewA = createRevARes.body?.data?.review;
    assert(
      createRevARes.status === 201 &&
      reviewA &&
      reviewA.rating === 4 &&
      reviewA.isVerifiedPurchase === false &&
      reviewA.user?.email === undefined &&
      reviewA.user?.password === undefined,
      'Test 2: Valid review submitted; server ignores spoofed verified flag & excludes sensitive user data'
    );

    // Test 11 & 14: Verify Product.rating = 4 and Product.numReviews = 1 after creation
    const prodAfterA = await request({ path: `/api/products/${createdProductId}` });
    assert(
      prodAfterA.body?.data?.product?.rating === 4 &&
      prodAfterA.body?.data?.product?.numReviews === 1,
      'Test 11 & 14: Product rating (4.0) and numReviews (1) updated after first review'
    );

    // Test 4: Reject duplicate review from Customer A for same product
    const dupRevRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersA,
      body: {
        productId: createdProductId,
        rating: 5,
        comment: 'Attempting duplicate review',
      },
    });
    assert(
      dupRevRes.status === 400,
      'Test 4: Duplicate review by same user for same product rejected with HTTP 400'
    );

    // Admin review check: Admin does NOT automatically get verified purchase badge without delivered order
    const adminRevRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: adminHeaders,
      body: {
        productId: createdProductId,
        rating: 5,
        comment: 'Admin testing non-purchased review verification rule.',
      },
    });
    const adminReviewId = adminRevRes.body?.data?.review?._id;
    assert(
      adminRevRes.status === 201 && adminRevRes.body?.data?.review?.isVerifiedPurchase === false,
      'Security: Admin review without delivered order is NOT marked as verified purchase'
    );

    // Delete admin's temporary review so math stays clean for next tests
    await request({
      path: `/api/reviews/${adminReviewId}`,
      method: 'DELETE',
      headers: adminHeaders,
    });

    // Test 7: Place order for Customer B, mark as delivered by Admin, then submit review -> verified=true
    const shippingAddress = {
      fullName: 'Reviewer Beta',
      phone: '9876543210',
      address: '101 Residency Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
    };

    const orderBRes = await request({
      path: '/api/orders',
      method: 'POST',
      headers: authHeadersB,
      body: {
        orderItems: [{ productId: createdProductId, quantity: 1 }],
        shippingAddress,
        paymentMethod: 'card',
      },
    });
    const orderBId = orderBRes.body?.data?.order?._id;

    await request({
      path: `/api/orders/${orderBId}/status`,
      method: 'PUT',
      headers: adminHeaders,
      body: { status: 'delivered' },
    });

    const createRevBRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersB,
      body: {
        productId: createdProductId,
        rating: 2,
        comment: 'Arrived intact, battery lasted shorter than expected.',
      },
    });
    const reviewB = createRevBRes.body?.data?.review;
    assert(
      createRevBRes.status === 201 && reviewB?.isVerifiedPurchase === true,
      'Test 7: Review by customer with delivered order receives Verified Purchase badge'
    );

    // Check rating after Customer A (4) and Customer B (2) => avg = 3.0, numReviews = 2
    const prodAfterB = await request({ path: `/api/products/${createdProductId}` });
    assert(
      prodAfterB.body?.data?.product?.rating === 3 &&
      prodAfterB.body?.data?.product?.numReviews === 2,
      'Test 11 & 14: Product rating recalculated to 3.0 and numReviews = 2'
    );

    // Test 8: Customer C has undelivered ("processing") order -> isVerifiedPurchase must be false
    await request({
      path: '/api/orders',
      method: 'POST',
      headers: authHeadersC,
      body: {
        orderItems: [{ productId: createdProductId, quantity: 1 }],
        shippingAddress,
        paymentMethod: 'cod',
      },
    });
    const createRevCRes = await request({
      path: '/api/reviews',
      method: 'POST',
      headers: authHeadersC,
      body: {
        productId: createdProductId,
        rating: 3,
        comment: 'Still waiting for delivery but reviewing early.',
      },
    });
    const reviewC = createRevCRes.body?.data?.review;
    assert(
      createRevCRes.status === 201 && reviewC?.isVerifiedPurchase === false,
      'Test 8: Customer with undelivered order does NOT receive Verified Purchase badge'
    );

    // Delete reviewC so next math checks remain crystal clear
    await request({
      path: `/api/reviews/${reviewC._id}`,
      method: 'DELETE',
      headers: authHeadersC,
    });

    // Test 9: Prevent Customer B from editing Customer A's review
    const crossEditRes = await request({
      path: `/api/reviews/${reviewA._id}`,
      method: 'PUT',
      headers: authHeadersB,
      body: { rating: 1, comment: 'Tampered comment' },
    });
    assert(
      crossEditRes.status === 403,
      'Test 9: Editing another user\'s review rejected with HTTP 403'
    );

    // Test 10: Prevent Customer B from deleting Customer A's review
    const crossDeleteRes = await request({
      path: `/api/reviews/${reviewA._id}`,
      method: 'DELETE',
      headers: authHeadersB,
    });
    assert(
      crossDeleteRes.status === 403,
      'Test 10: Deleting another user\'s review rejected with HTTP 403'
    );

    // Test 12: Customer A edits their review from 4 -> 5 => new average (5 + 2) / 2 = 3.5
    const editRevARes = await request({
      path: `/api/reviews/${reviewA._id}`,
      method: 'PUT',
      headers: authHeadersA,
      body: { rating: 5, comment: 'After a week of use, this device is phenomenal!' },
    });
    const prodAfterEdit = await request({ path: `/api/products/${createdProductId}` });
    assert(
      editRevARes.status === 200 &&
      prodAfterEdit.body?.data?.product?.rating === 3.5 &&
      prodAfterEdit.body?.data?.product?.numReviews === 2,
      'Test 12 & 14: Product rating recalculated to 3.5 after Customer A edited rating to 5'
    );

    // Bonus Test A: Sorting by highest rated returns rating 5 before rating 2
    const sortHighestRes = await request({
      path: `/api/reviews/product/${createdProductId}?sort=highest`,
    });
    const sortedReviews = sortHighestRes.body?.data?.reviews || [];
    assert(
      sortHighestRes.status === 200 &&
      sortedReviews.length === 2 &&
      sortedReviews[0].rating === 5 &&
      sortedReviews[1].rating === 2,
      'Bonus: Sorting reviews by highest rated orders 5-star review first'
    );

    // Bonus Test B: Helpfulness voting (self-vote blocked, other user vote succeeds, duplicate blocked)
    const selfVoteRes = await request({
      path: `/api/reviews/${reviewA._id}/helpful`,
      method: 'POST',
      headers: authHeadersA,
    });
    assert(
      selfVoteRes.status === 400,
      'Bonus: User cannot vote their own review as helpful'
    );

    const voteRes = await request({
      path: `/api/reviews/${reviewA._id}/helpful`,
      method: 'POST',
      headers: authHeadersB,
    });
    assert(
      voteRes.status === 200 && voteRes.body?.data?.review?.helpfulCount === 1,
      'Bonus: Other user voting review as helpful increments helpfulCount to 1'
    );

    const dupVoteRes = await request({
      path: `/api/reviews/${reviewA._id}/helpful`,
      method: 'POST',
      headers: authHeadersB,
    });
    assert(
      dupVoteRes.status === 400,
      'Bonus: Duplicate helpfulness vote by same user rejected with HTTP 400'
    );

    // Test 13: Customer A deletes their review => only Customer B (rating 2) remains => rating=2, numReviews=1
    const delRevARes = await request({
      path: `/api/reviews/${reviewA._id}`,
      method: 'DELETE',
      headers: authHeadersA,
    });
    const prodAfterDelA = await request({ path: `/api/products/${createdProductId}` });
    assert(
      delRevARes.status === 200 &&
      prodAfterDelA.body?.data?.product?.rating === 2 &&
      prodAfterDelA.body?.data?.product?.numReviews === 1,
      'Test 13 & 14: Product rating recalculated to 2.0 and numReviews = 1 after review deletion'
    );

    // Delete remaining review B => rating = 0, numReviews = 0
    await request({
      path: `/api/reviews/${reviewB._id}`,
      method: 'DELETE',
      headers: authHeadersB,
    });
    const prodAfterDelAll = await request({ path: `/api/products/${createdProductId}` });
    assert(
      prodAfterDelAll.body?.data?.product?.rating === 0 &&
      prodAfterDelAll.body?.data?.product?.numReviews === 0,
      'Test 13 & 14: Deleting last review resets Product.rating to 0 and numReviews to 0'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 10 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    // Cleanup temporary test product
    if (createdProductId) {
      try {
        const adminLoginRes = await request({
          path: '/api/auth/login',
          method: 'POST',
          body: { email: 'admin@invoqe.com', password: 'Admin@Invoqe2026!' },
        });
        const adminToken = adminLoginRes.body?.data?.token;
        if (adminToken) {
          await request({
            path: `/api/admin/products/${createdProductId}`,
            method: 'DELETE',
            headers: { Authorization: `Bearer ${adminToken}` },
          });
        }
      } catch {
        // ignore cleanup error
      }
    }
    if (server) server.close();
  }
};

server = app.listen(PORT, async () => {
  console.log(`[Test Suite] Server running on temporary port ${PORT}`);
  await new Promise((r) => setTimeout(r, 1000));
  await runTests();
});
