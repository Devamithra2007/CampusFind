const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000';

// Helper to make HTTP requests
function request(method, pathUrl, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathUrl, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: { ...headers }
    };

    let postData = body;
    if (body && typeof body === 'object' && !(body instanceof Buffer)) {
      postData = JSON.stringify(body);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    } else if (body instanceof Buffer) {
      options.headers['Content-Length'] = body.length;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json !== null ? json : data,
          raw: data
        });
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

// Multipart form-data builder for testing file uploads
function makeMultipart(fields, fileField = null) {
  const boundary = '----CampusFindTestBoundary' + Date.now();
  const buffers = [];

  for (const [key, val] of Object.entries(fields)) {
    buffers.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
    ));
  }

  if (fileField) {
    const { fieldName, fileName, contentType, content } = fileField;
    buffers.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${fileName}"\r\nContent-Type: ${contentType}\r\n\r\n`
    ));
    buffers.push(Buffer.isBuffer(content) ? content : Buffer.from(content));
    buffers.push(Buffer.from('\r\n'));
  }

  buffers.push(Buffer.from(`--${boundary}--\r\n`));
  const fullBody = Buffer.concat(buffers);

  return {
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': fullBody.length
    },
    body: fullBody
  };
}

async function runTestSuite() {
  const results = [];
  const logTest = (num, name, pass, expected, actual, notes = '') => {
    results.push({ testNo: num, name, pass, expected, actual, notes });
    console.log(`[${pass ? 'PASS' : 'FAIL'}] Test ${num}: ${name} -> Expected: ${expected} | Actual: ${actual}`);
    if (notes) console.log(`       Notes: ${notes}`);
  };

  console.log('========================================================');
  console.log('   Starting CampusFind Comprehensive Audit Test Suite   ');
  console.log('========================================================\n');

  let studentToken = null;
  let adminToken = null;
  let studentUser = null;
  let createdLostItemId = null;
  let createdFoundItemId = null;
  let createdClaimId = null;

  // 1. Backend startup & Health endpoint
  try {
    const res = await request('GET', '/api/health');
    const pass = res.status === 200 && res.data && res.data.success === true;
    logTest(1, 'Backend Health Endpoint (GET /api/health)', pass, 'HTTP 200, success: true', `HTTP ${res.status}, success: ${res.data?.success}`, res.data?.message);
  } catch (err) {
    logTest(1, 'Backend Health Endpoint (GET /api/health)', false, 'HTTP 200', err.message);
  }

  // 2. Database Connection & Seed Data verification
  try {
    const res = await request('GET', '/api/found-items');
    const pass = res.status === 200 && res.data && Array.isArray(res.data.items) && res.data.items.length > 0;
    logTest(2, 'Database Connection & Seed Data Verification', pass, 'HTTP 200 with catalog items > 0', `HTTP ${res.status}, items: ${res.data?.items?.length || 0}`);
  } catch (err) {
    logTest(2, 'Database Connection & Seed Data Verification', false, 'HTTP 200 with seed items', err.message);
  }

  // 3. User Registration (Valid data)
  const uniqueTestEmail = `test.student.${Date.now()}@campus.edu`;
  try {
    const res = await request('POST', '/api/auth/register', {}, {
      full_name: 'Test Student User',
      student_staff_id: 'STU-TEST-999',
      email: uniqueTestEmail,
      password: 'CampusPassword#2026',
      confirm_password: 'CampusPassword#2026',
      role: 'student'
    });
    const pass = res.status === 201 && res.data && res.data.success && res.data.token;
    if (pass) {
      studentToken = res.data.token;
      studentUser = res.data.user;
    }
    logTest(3, 'User Registration with Valid Credentials', pass, 'HTTP 201, token issued', `HTTP ${res.status}, token: ${Boolean(res.data?.token)}`);
  } catch (err) {
    logTest(3, 'User Registration with Valid Credentials', false, 'HTTP 201', err.message);
  }

  // 4. Duplicate Registration Handling
  try {
    const res = await request('POST', '/api/auth/register', {}, {
      full_name: 'Duplicate Student User',
      student_staff_id: 'STU-TEST-DUP',
      email: uniqueTestEmail,
      password: 'CampusPassword#2026',
      confirm_password: 'CampusPassword#2026',
      role: 'student'
    });
    const pass = res.status === 400 && res.data && res.data.success === false;
    logTest(4, 'Duplicate Registration Rejection', pass, 'HTTP 400 duplicate email error', `HTTP ${res.status}, message: ${res.data?.message}`);
  } catch (err) {
    logTest(4, 'Duplicate Registration Rejection', false, 'HTTP 400', err.message);
  }

  // 5. Successful Login (Valid credentials)
  try {
    const res = await request('POST', '/api/auth/login', {}, {
      email: uniqueTestEmail,
      password: 'CampusPassword#2026'
    });
    const pass = res.status === 200 && res.data && res.data.success && res.data.token;
    if (pass && !studentToken) studentToken = res.data.token;
    logTest(5, 'User Login with Valid Credentials', pass, 'HTTP 200, JWT token returned', `HTTP ${res.status}, user: ${res.data?.user?.email}`);
  } catch (err) {
    logTest(5, 'User Login with Valid Credentials', false, 'HTTP 200', err.message);
  }

  // Also log in as admin seed user: admin@campusfind.edu / CampusFind#2026
  try {
    const res = await request('POST', '/api/auth/login', {}, {
      email: 'admin@campusfind.edu',
      password: 'CampusFind#2026'
    });
    if (res.status === 200 && res.data && res.data.token) {
      adminToken = res.data.token;
    }
  } catch (err) {
    console.error('Failed to log in as seed admin:', err.message);
  }

  // 6. Invalid Login Handling (Wrong password)
  try {
    const res = await request('POST', '/api/auth/login', {}, {
      email: uniqueTestEmail,
      password: 'IncorrectPassword#999'
    });
    const pass = res.status === 401 && res.data && res.data.success === false;
    logTest(6, 'Invalid Login Rejection (Wrong Password)', pass, 'HTTP 401 Invalid email or password', `HTTP ${res.status}, message: ${res.data?.message}`);
  } catch (err) {
    logTest(6, 'Invalid Login Rejection', false, 'HTTP 401', err.message);
  }

  // 7. Protected Route Access (Without token vs With valid token)
  try {
    const noTokenRes = await request('GET', '/api/claims/my');
    const withTokenRes = await request('GET', '/api/claims/my', {
      'Authorization': `Bearer ${studentToken}`
    });
    const pass = noTokenRes.status === 401 && withTokenRes.status === 200;
    logTest(7, 'Protected Route Token Verification (GET /api/claims/my)', pass, 'Without token: 401, With token: 200', `Without token: ${noTokenRes.status}, With token: ${withTokenRes.status}`);
  } catch (err) {
    logTest(7, 'Protected Route Token Verification', false, '401 then 200', err.message);
  }

  // 8. Lost-Item Creation (POST /api/lost-items)
  try {
    const res = await request('POST', '/api/lost-items', {
      'Authorization': `Bearer ${studentToken}`
    }, {
      item_name: 'Audit Test Scientific Calculator',
      category: 'Electronics',
      date_lost: '2026-10-20',
      time_lost: '11:00:00',
      location: 'Science Building Lab 3',
      description: 'Silver casing scientific calculator with serial test tag on bottom.',
      identifying_details: 'Custom green sticker on backside',
      approximate_value: '$45',
      contact_method: 'Email'
    });
    const pass = res.status === 201 && res.data && res.data.success && res.data.itemId;
    if (pass) createdLostItemId = res.data.itemId;
    logTest(8, 'Lost-Item Creation (POST /api/lost-items)', pass, 'HTTP 201, itemId returned', `HTTP ${res.status}, itemId: ${res.data?.itemId}, ticket: ${res.data?.ticketId}`);
  } catch (err) {
    logTest(8, 'Lost-Item Creation', false, 'HTTP 201', err.message);
  }

  // 9. Lost-Item Retrieval by ID (GET /api/lost-items/:id)
  try {
    const res = await request('GET', `/api/lost-items/${createdLostItemId}`);
    const pass = res.status === 200 && res.data && res.data.item && res.data.item.id === createdLostItemId;
    logTest(9, 'Lost-Item Retrieval by ID (GET /api/lost-items/:id)', pass, 'HTTP 200 with item details', `HTTP ${res.status}, item_name: ${res.data?.item?.item_name}`);
  } catch (err) {
    logTest(9, 'Lost-Item Retrieval by ID', false, 'HTTP 200', err.message);
  }

  // 10. Lost-Item Update (PUT /api/lost-items/:id)
  try {
    const res = await request('PUT', `/api/lost-items/${createdLostItemId}`, {
      'Authorization': `Bearer ${studentToken}`
    }, {
      description: 'Updated description: Silver casing scientific calculator with serial test tag on bottom. Found near desk 4.'
    });
    const pass = res.status === 200 && res.data && res.data.success;
    logTest(10, 'Lost-Item Update (PUT /api/lost-items/:id)', pass, 'HTTP 200, item updated', `HTTP ${res.status}, message: ${res.data?.message}`);
  } catch (err) {
    logTest(10, 'Lost-Item Update', false, 'HTTP 200', err.message);
  }

  // 11. Found-Item Creation (POST /api/found-items)
  try {
    const res = await request('POST', '/api/found-items', {
      'Authorization': `Bearer ${studentToken}`
    }, {
      item_name: 'Audit Test Blue Campus Umbrella',
      category: 'Accessories',
      date_found: '2026-10-21',
      time_found: '14:30:00',
      location: 'Library Entrance',
      current_location: 'Campus Security Main Desk',
      description: 'Navy blue compact automatic folding umbrella left in umbrella stand.',
      identifying_details: 'Has white university athletics logo',
      contact_method: 'Email'
    });
    const pass = res.status === 201 && res.data && res.data.success && res.data.itemId;
    if (pass) createdFoundItemId = res.data.itemId;
    logTest(11, 'Found-Item Creation (POST /api/found-items)', pass, 'HTTP 201, itemId returned', `HTTP ${res.status}, itemId: ${res.data?.itemId}, ticket: ${res.data?.ticketId}`);
  } catch (err) {
    logTest(11, 'Found-Item Creation', false, 'HTTP 201', err.message);
  }

  // 12. Search & Filter Testing (Keyword, category, location)
  try {
    const resSearch = await request('GET', '/api/found-items?search=Umbrella');
    const resCat = await request('GET', '/api/found-items?category=Accessories');
    const resLoc = await request('GET', '/api/found-items?location=Library');
    const resMulti = await request('GET', '/api/found-items?category=Accessories&location=Library');
    const resEmpty = await request('GET', '/api/found-items?search=NonExistentItemXYZ123456');

    const pass = resSearch.status === 200 && resSearch.data.count >= 1 &&
                 resCat.status === 200 &&
                 resLoc.status === 200 &&
                 resMulti.status === 200 &&
                 resEmpty.status === 200 && resEmpty.data.count === 0;

    logTest(12, 'Search & Multi-Filter APIs', pass, 'Correct filtered items and empty array for non-matches', `Search count: ${resSearch.data?.count}, Empty count: ${resEmpty.data?.count}`);
  } catch (err) {
    logTest(12, 'Search & Multi-Filter APIs', false, 'HTTP 200 filtered responses', err.message);
  }

  // 13. Claim Submission & Duplicate Prevention (POST /api/claims)
  try {
    // Valid claim
    const res = await request('POST', '/api/claims', {
      'Authorization': `Bearer ${studentToken}`
    }, {
      item_type: 'found',
      item_id: createdFoundItemId,
      proof: 'This is my umbrella. It has a small rip on the inner canopy seam and my initials on the handle strap.'
    });
    const pass1 = res.status === 201 && res.data && res.data.success;
    if (pass1) createdClaimId = res.data.claim?.id;

    // Duplicate claim attempt by same user
    const dupRes = await request('POST', '/api/claims', {
      'Authorization': `Bearer ${studentToken}`
    }, {
      item_type: 'found',
      item_id: createdFoundItemId,
      proof: 'Submitting a second duplicate claim for the exact same item.'
    });
    const pass2 = dupRes.status === 400;

    logTest(13, 'Claim Submission & Duplicate Claim Prevention', pass1 && pass2, 'First: 201 created, Duplicate: 400 rejected', `First claim: ${res.status}, Duplicate: ${dupRes.status} (${dupRes.data?.message})`);
  } catch (err) {
    logTest(13, 'Claim Submission & Duplicate Claim Prevention', false, '201 then 400', err.message);
  }

  // 14. Admin Claim Approval & RBAC Check (PUT /api/claims/:id/approve)
  try {
    // Unauthorized attempt by student
    const studentAttempt = await request('PUT', `/api/claims/${createdClaimId}/approve`, {
      'Authorization': `Bearer ${studentToken}`
    });
    const rbacPass = studentAttempt.status === 403;

    // Authorized attempt by admin
    const adminAttempt = await request('PUT', `/api/claims/${createdClaimId}/approve`, {
      'Authorization': `Bearer ${adminToken}`
    });
    const adminPass = adminAttempt.status === 200 && adminAttempt.data.success;

    logTest(14, 'Claim Approval RBAC (Student Forbidden, Admin Approved)', rbacPass && adminPass, 'Student: 403 Forbidden, Admin: 200 Success', `Student: ${studentAttempt.status}, Admin: ${adminAttempt.status} (${adminAttempt.data?.message})`);
  } catch (err) {
    logTest(14, 'Claim Approval RBAC', false, '403 then 200', err.message);
  }

  // 15. Valid Image Upload & Invalid File Type Handling
  try {
    // 15a: Invalid file upload (.txt instead of image)
    const invalidMultipart = makeMultipart(
      { item_name: 'Invalid File Upload Test', category: 'Other', date_found: '2026-10-22', location: 'Canteen', description: 'Testing invalid file type rejection.' },
      { fieldName: 'image', fileName: 'malicious_script.txt', contentType: 'text/plain', content: 'alert("test");' }
    );
    const invalidRes = await request('POST', '/api/found-items', {
      'Authorization': `Bearer ${studentToken}`,
      ...invalidMultipart.headers
    }, invalidMultipart.body);

    const invalidPass = invalidRes.status === 400 && invalidRes.data?.message?.includes('Invalid file type');

    // 15b: Valid 1x1 transparent PNG upload
    const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
    const validMultipart = makeMultipart(
      { item_name: 'Valid Uploaded Image Test Item', category: 'Accessories', date_found: '2026-10-22', location: 'Hostel A', description: 'Item uploaded with valid PNG image.' },
      { fieldName: 'image', fileName: 'test-icon.png', contentType: 'image/png', content: png1x1 }
    );
    const validRes = await request('POST', '/api/found-items', {
      'Authorization': `Bearer ${studentToken}`,
      ...validMultipart.headers
    }, validMultipart.body);

    const validPass = validRes.status === 201 && validRes.data?.item?.image_path?.startsWith('uploads/');
    const uploadedImagePath = validRes.data?.item?.image_path;

    // Check static image accessibility
    let staticAccessible = false;
    if (uploadedImagePath) {
      const imgRes = await request('GET', `/${uploadedImagePath}`);
      staticAccessible = imgRes.status === 200;
    }

    logTest(15, 'Image Upload Validation & Static Route Serving', invalidPass && validPass && staticAccessible, 'Reject .txt (400), Accept .png (201), Serve image (200)', `Invalid reject: ${invalidRes.status}, Valid upload: ${validRes.status}, Static serve: ${staticAccessible ? '200 OK' : 'Failed'}`);
  } catch (err) {
    logTest(15, 'Image Upload Validation & Static Serving', false, 'Reject invalid, accept valid', err.message);
  }

  // 16. Ownership Security on Item Deletion & Cleanup
  try {
    // Another student attempt to delete createdLostItemId
    const otherUserRes = await request('POST', '/api/auth/register', {}, {
      full_name: 'Other Student User',
      student_staff_id: 'STU-OTHER-001',
      email: `other.student.${Date.now()}@campus.edu`,
      password: 'CampusPassword#2026',
      confirm_password: 'CampusPassword#2026',
      role: 'student'
    });
    const otherToken = otherUserRes.data?.token;

    const unauthDelete = await request('DELETE', `/api/lost-items/${createdLostItemId}`, {
      'Authorization': `Bearer ${otherToken}`
    });
    const unauthPass = unauthDelete.status === 403;

    // Owner deletes own item
    const authDelete = await request('DELETE', `/api/lost-items/${createdLostItemId}`, {
      'Authorization': `Bearer ${studentToken}`
    });
    const authPass = authDelete.status === 200 && authDelete.data.success;

    logTest(16, 'Item Deletion Ownership Authorization', unauthPass && authPass, 'Non-owner: 403 Forbidden, Owner: 200 Deleted', `Non-owner: ${unauthDelete.status}, Owner: ${authDelete.status} (${authDelete.data?.message})`);
  } catch (err) {
    logTest(16, 'Item Deletion Ownership Authorization', false, '403 then 200', err.message);
  }

  console.log('\n========================================================');
  console.log(`Test Execution Summary: ${results.filter(r => r.pass).length} / ${results.length} PASSED`);
  console.log('========================================================');
}

runTestSuite().catch(console.error);
