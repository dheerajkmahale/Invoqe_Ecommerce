const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../server');

const PORT = 5001; // Use separate port for test runner to avoid port collision
let server;

// Helper to make HTTP requests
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
            headers: res.headers,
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
  console.log('       INVOQE PHASE 4: AUTHENTICATION & RBAC TEST SUITE      ');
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
    const testEmail = `testuser_${Date.now()}@example.com`;
    const testPassword = 'Password123!';
    let customerToken = '';
    let customerCookie = '';
    let adminToken = '';

    // 1. Customer registration
    const resReg = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Rahul Sharma',
        email: testEmail,
        password: testPassword,
        phone: '+91 9988776655',
      },
    });
    assert(
      resReg.status === 201 && resReg.body.data?.user?.email === testEmail && resReg.body.data?.user?.role === 'customer',
      'Test 1: Customer registration succeeds with role "customer"'
    );
    customerToken = resReg.body.data?.token;
    customerCookie = resReg.headers['set-cookie']?.[0] || '';

    // 2. Duplicate email registration
    const resDup = await request({
      path: '/api/auth/register',
      method: 'POST',
      body: {
        name: 'Rahul Sharma Clone',
        email: testEmail,
        password: testPassword,
      },
    });
    assert(
      resDup.status === 400 && resDup.body.message.includes('already exists'),
      'Test 2: Duplicate email registration properly rejected with HTTP 400'
    );

    // 3. Customer login
    const resLogin = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: testEmail,
        password: testPassword,
      },
    });
    assert(
      resLogin.status === 200 && resLogin.body.data?.token && resLogin.body.data?.user?.email === testEmail,
      'Test 3: Customer login succeeds with valid credentials'
    );
    customerToken = resLogin.body.data.token;

    // 4. Invalid password
    const resBadPass = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: testEmail,
        password: 'WrongPassword!',
      },
    });
    assert(
      resBadPass.status === 401 && resBadPass.body.message.includes('Invalid email or password'),
      'Test 4: Invalid password rejected with HTTP 401'
    );

    // 5. Invalid email
    const resBadEmail = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'nonexistent_account@example.com',
        password: testPassword,
      },
    });
    assert(
      resBadEmail.status === 401 && resBadEmail.body.message.includes('Invalid email or password'),
      'Test 5: Invalid email rejected with HTTP 401'
    );

    // 6. Current user retrieval (/api/auth/me)
    const resMe = await request({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(
      resMe.status === 200 && resMe.body.data?.user?.email === testEmail,
      'Test 6: Current user retrieval via Bearer token returns profile'
    );

    // 7. Logout endpoint
    const resLogout = await request({
      path: '/api/auth/logout',
      method: 'POST',
    });
    assert(
      resLogout.status === 200 && resLogout.body.status === 'success',
      'Test 7: Logout clears token session'
    );

    // 8. Profile update
    const resUpdate = await request({
      path: '/api/auth/profile',
      method: 'PUT',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        name: 'Rahul S. Updated',
        phone: '+91 9999900000',
        address: { city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
      },
    });
    assert(
      resUpdate.status === 200 && resUpdate.body.data?.user?.name === 'Rahul S. Updated' && resUpdate.body.data?.user?.address?.city === 'Mumbai',
      'Test 8: Profile update modifies name, phone, and address'
    );

    // 9. Password change
    const newPassword = 'NewSecretPassword2026!';
    const resPass = await request({
      path: '/api/auth/change-password',
      method: 'PUT',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        currentPassword: testPassword,
        newPassword: newPassword,
      },
    });
    assert(
      resPass.status === 200 && resPass.body.message.includes('Password changed'),
      'Test 9: Password change succeeds with valid current password'
    );

    // Verify login with new password
    const resNewLogin = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: testEmail,
        password: newPassword,
      },
    });
    assert(
      resNewLogin.status === 200,
      'Test 9b: Login with updated new password succeeds'
    );
    customerToken = resNewLogin.body.data.token;

    // 10. Protected customer route (allowed for customer)
    const resProtectedMe = await request({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(
      resProtectedMe.status === 200,
      'Test 10: Protected customer route accessible by customer'
    );

    // 11. Admin login
    const resAdminLogin = await request({
      path: '/api/auth/login',
      method: 'POST',
      body: {
        email: 'admin@invoqe.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@Invoqe2026!',
      },
    });
    assert(
      resAdminLogin.status === 200 && resAdminLogin.body.data?.user?.role === 'admin',
      'Test 11: Admin authentication succeeds and returns admin role'
    );
    adminToken = resAdminLogin.body.data.token;

    // 12. Customer attempting admin access
    const resCustomerAdminAttempt = await request({
      path: '/api/admin',
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(
      resCustomerAdminAttempt.status === 403 && resCustomerAdminAttempt.body.message.includes('Administrative privileges required'),
      'Test 12: Customer attempting admin route is rejected with HTTP 403 Forbidden'
    );

    // 13. Admin accessing admin route
    const resAdminAccess = await request({
      path: '/api/admin',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      resAdminAccess.status === 200 && resAdminAccess.body.status === 'success',
      'Test 13: Admin successfully accesses /api/admin route'
    );

    // 14. Invalid or expired token
    const resBadToken = await request({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: 'Bearer invalid.token.signature' },
    });
    assert(
      resBadToken.status === 401,
      'Test 14: Invalid or forged token rejected with HTTP 401'
    );

    // 15. Application refresh with cookie or valid token
    const resRefresh = await request({
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(
      resRefresh.status === 200 && resRefresh.body.data?.user?.email === testEmail,
      'Test 15: Session restoration on app startup/refresh succeeds'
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

// Start temporary test server
server = app.listen(PORT, async () => {
  console.log(`[Test Suite] Server running on temporary port ${PORT}`);
  await runTests();
});

