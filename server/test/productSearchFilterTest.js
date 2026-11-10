const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5003;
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
  console.log('   INVOQE PHASE 6: SEARCH, FILTERING & PAGINATION TEST SUITE ');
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
    // 1. Basic product listing
    const resListing = await request({ path: '/api/products' });
    assert(
      resListing.status === 200 && resListing.body.total > 0 && resListing.body.data?.products?.length > 0,
      'Test 1: Product listing returns catalog with total count'
    );

    // 2. Search by product name
    const resSearchName = await request({ path: '/api/products?search=MacBook' });
    assert(
      resSearchName.status === 200 &&
      resSearchName.body.data?.products?.some((p) => p.name.includes('MacBook')),
      'Test 2: Search by product name (/api/products?search=MacBook) returns MacBook'
    );

    // 3. Search by brand
    const resSearchBrand = await request({ path: '/api/products?search=Apple' });
    assert(
      resSearchBrand.status === 200 &&
      resSearchBrand.body.data?.products?.every((p) => p.brand.toLowerCase() === 'apple'),
      'Test 3: Search by brand (/api/products?search=Apple) returns Apple products'
    );

    // 4. Search by description keyword
    const resSearchDesc = await request({ path: '/api/products?search=noise%20canceling' });
    assert(
      resSearchDesc.status === 200 && resSearchDesc.body.data?.products?.length > 0,
      'Test 4: Search by description keyword (/api/products?search=noise canceling) matches headphones'
    );

    // 5. Category filtering
    const resCat = await request({ path: '/api/products?category=electronics' });
    assert(
      resCat.status === 200 &&
      resCat.body.data?.products?.every((p) => p.categorySlug === 'electronics'),
      'Test 5: Category filtering (/api/products?category=electronics) isolates department'
    );

    // 6. Price range filtering
    const resPrice = await request({ path: '/api/products?minPrice=10000&maxPrice=50000' });
    assert(
      resPrice.status === 200 &&
      resPrice.body.data?.products?.every((p) => p.price >= 10000 && p.price <= 50000),
      'Test 6: Price filtering (/api/products?minPrice=10000&maxPrice=50000) respects bounds'
    );

    // 7. Brand filtering
    const resBrand = await request({ path: '/api/products?brand=Sony' });
    assert(
      resBrand.status === 200 &&
      resBrand.body.data?.products?.every((p) => p.brand.toLowerCase() === 'sony'),
      'Test 7: Direct brand filtering (/api/products?brand=Sony) matches Sony products'
    );

    // 8. Rating filtering
    const resRating = await request({ path: '/api/products?rating=4.8' });
    assert(
      resRating.status === 200 &&
      resRating.body.data?.products?.every((p) => p.rating >= 4.8),
      'Test 8: Customer rating filtering (/api/products?rating=4.8) filters by threshold'
    );

    // 9. Stock filtering
    const resStock = await request({ path: '/api/products?inStock=true' });
    assert(
      resStock.status === 200 &&
      resStock.body.data?.products?.every((p) => p.stock > 0),
      'Test 9: Stock filtering (/api/products?inStock=true) returns only in-stock items'
    );

    // 10. Sorting by price: low to high
    const resSortLow = await request({ path: '/api/products?sort=price-low' });
    const prodsLow = resSortLow.body.data?.products || [];
    let isAscending = true;
    for (let i = 0; i < prodsLow.length - 1; i++) {
      if (prodsLow[i].price > prodsLow[i + 1].price) isAscending = false;
    }
    assert(
      resSortLow.status === 200 && isAscending && prodsLow.length > 0,
      'Test 10: Sorting by Price: Low to High returns items in ascending price order'
    );

    // 11. Sorting by price: high to low
    const resSortHigh = await request({ path: '/api/products?sort=price-high' });
    const prodsHigh = resSortHigh.body.data?.products || [];
    let isDescending = true;
    for (let i = 0; i < prodsHigh.length - 1; i++) {
      if (prodsHigh[i].price < prodsHigh[i + 1].price) isDescending = false;
    }
    assert(
      resSortHigh.status === 200 && isDescending && prodsHigh.length > 0,
      'Test 11: Sorting by Price: High to Low returns items in descending price order'
    );

    // 12. Pagination
    const resPage1 = await request({ path: '/api/products?page=1&limit=4' });
    const resPage2 = await request({ path: '/api/products?page=2&limit=4' });
    const p1FirstId = resPage1.body.data?.products?.[0]?._id;
    const p2FirstId = resPage2.body.data?.products?.[0]?._id;
    assert(
      resPage1.status === 200 &&
      resPage2.status === 200 &&
      resPage1.body.page === 1 &&
      resPage2.body.page === 2 &&
      p1FirstId !== p2FirstId,
      'Test 12: Pagination returns expected pages and disjoint items'
    );

    // 13. Multiple simultaneous filters
    const resMulti = await request({
      path: '/api/products?category=electronics&minPrice=20000&maxPrice=150000&rating=4.5&inStock=true&sort=price-low',
    });
    const multiProds = resMulti.body.data?.products || [];
    assert(
      resMulti.status === 200 &&
      multiProds.every(
        (p) =>
          p.categorySlug === 'electronics' &&
          p.price >= 20000 &&
          p.price <= 150000 &&
          p.rating >= 4.5 &&
          p.stock > 0
      ),
      'Test 13: Multiple simultaneous filters (Category + Price + Rating + InStock + Sort) work concurrently'
    );

    // 14. Empty search results
    const resEmpty = await request({ path: '/api/products?search=NonExistentSuperGadgetXYZ123' });
    assert(
      resEmpty.status === 200 && resEmpty.body.total === 0 && resEmpty.body.data?.products?.length === 0,
      'Test 14: Non-matching search query safely returns total 0 and empty array'
    );

    // 15. Distinct brands endpoint
    const resBrands = await request({ path: '/api/products/brands' });
    assert(
      resBrands.status === 200 && resBrands.body.data?.brands?.length > 0,
      'Test 15: Distinct brands endpoint (/api/products/brands) returns catalog brands'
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

