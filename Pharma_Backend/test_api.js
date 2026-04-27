// Quick API test script
const http = require('http');

const testEndpoint = (method, path, data = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        console.log(`\n${method} ${path}`);
        console.log(`Status: ${res.statusCode}`);
        console.log(`Response: ${body}`);
        resolve({ status: res.statusCode, body });
      });
    });

    req.on('error', (error) => {
      console.error(`Error: ${error.message}`);
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

async function runTests() {
  console.log('=== Testing Pharmacy Backend API ===\n');

  try {
    // Test 1: Register a new user
    console.log('Test 1: Register new user');
    await testEndpoint('POST', '/api/users/register', {
      name: 'Test User',
      email: 'test@example.com',
      password: 'test123',
      role: 'cashier'
    });

    // Test 2: Login
    console.log('\nTest 2: Login');
    const loginResult = await testEndpoint('POST', '/api/users/login', {
      email: 'test@example.com',
      password: 'test123'
    });

    // Test 3: Get categories (no auth needed based on your routes)
    console.log('\nTest 3: Get categories');
    await testEndpoint('GET', '/api/categories');

    console.log('\n=== All tests completed ===');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

runTests();
