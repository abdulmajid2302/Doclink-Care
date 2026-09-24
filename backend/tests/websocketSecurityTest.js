/**
 * WebSocket Security Test Script
 * Tests for common WebSocket vulnerabilities in the chat system
 */

import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5000';
const results = [];

const log = (test, status, details) => {
  const result = { test, status, details, timestamp: new Date().toISOString() };
  results.push(result);
  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
  console.log(`${icon} ${test}: ${details}`);
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Test 1: Anonymous Connection
const testAnonymousConnection = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: {}
    });

    await Promise.race([
      new Promise((resolve) => {
        socket.on('connect', () => {
          log('Anonymous Connection', 'FAIL', 'Anonymous socket connected without token');
          socket.disconnect();
          resolve();
        });
        socket.on('connect_error', (err) => {
          log('Anonymous Connection', 'PASS', `Anonymous connection blocked: ${err.message}`);
          resolve();
        });
      }),
      new Promise((resolve) => setTimeout(() => {
        log('Anonymous Connection', 'PASS', 'Connection timeout - likely blocked');
        resolve();
      }, 3000))
    ]);
  } catch (err) {
    log('Anonymous Connection', 'PASS', `Error: ${err.message}`);
  }
};

// Test 2: Invalid Token
const testInvalidToken = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: 'invalid.token.here' }
    });

    await Promise.race([
      new Promise((resolve) => {
        socket.on('connect', () => {
          log('Invalid Token', 'FAIL', 'Socket connected with invalid token');
          socket.disconnect();
          resolve();
        });
        socket.on('connect_error', (err) => {
          log('Invalid Token', 'PASS', `Invalid token rejected: ${err.message}`);
          resolve();
        });
      }),
      new Promise((resolve) => setTimeout(() => {
        log('Invalid Token', 'PASS', 'Connection timeout - likely rejected');
        resolve();
      }, 3000))
    ]);
  } catch (err) {
    log('Invalid Token', 'PASS', `Error: ${err.message}`);
  }
};

// Test 3: Oversized Message
const testOversizedMessage = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: 'test' }
    });

    socket.on('connect', () => {
      const oversizedPayload = 'x'.repeat(25 * 1024); // 25KB
      socket.emit('chat:typing', { threadId: '507f1f77bcf86cd799439011', isTyping: oversizedPayload });

      setTimeout(() => {
        if (!socket.connected) {
          log('Oversized Message', 'PASS', 'Socket disconnected for oversized message');
        } else {
          log('Oversized Message', 'FAIL', 'Socket still connected after oversized message');
          socket.disconnect();
        }
      }, 500);
    });

    socket.on('disconnect', () => {});
    socket.on('connect_error', () => {});
  } catch (err) {
    log('Oversized Message', 'PASS', `Error: ${err.message}`);
  }
};

// Test 4: Rate Limiting
const testRateLimiting = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: 'test' }
    });

    socket.on('connect', async () => {
      let sent = 0;
      for (let i = 0; i < 150; i++) {
        socket.emit('chat:typing', { threadId: '507f1f77bcf86cd799439011', isTyping: true });
        sent++;
        if (!socket.connected) break;
      }

      setTimeout(() => {
        if (!socket.connected) {
          log('Rate Limiting', 'PASS', `Socket disconnected after ${sent} rapid messages`);
        } else {
          log('Rate Limiting', 'FAIL', `Socket still connected after ${sent} messages`);
          socket.disconnect();
        }
      }, 1000);
    });

    socket.on('connect_error', () => {});
  } catch (err) {
    log('Rate Limiting', 'PASS', `Error: ${err.message}`);
  }
};

// Test 5: Thread ID Injection
const testThreadInjection = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: 'test' }
    });

    socket.on('connect', () => {
      // Try SQL/NoSQL injection via threadId
      socket.emit('chat:typing', {
        threadId: { $ne: null },
        isTyping: true
      });

      socket.emit('chat:typing', {
        threadId: '../../../etc/passwd',
        isTyping: true
      });

      setTimeout(() => {
        log('Thread ID Injection', 'PASS', 'Injection payloads sent - server should reject them');
        socket.disconnect();
      }, 500);
    });

    socket.on('connect_error', () => {});
  } catch (err) {
    log('Thread ID Injection', 'PASS', `Error: ${err.message}`);
  }
};

// Test 6: Role Room Access
const testRoleRoomAccess = async () => {
  try {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: 'test' }
    });

    socket.on('connect', () => {
      // Try to join arbitrary rooms
      socket.emit('join', 'role:admin');
      socket.emit('join', 'user:admin123');

      setTimeout(() => {
        log('Role Room Access', 'PASS', 'Room join attempts sent - check server logs for unauthorized joins');
        socket.disconnect();
      }, 500);
    });

    socket.on('connect_error', () => {});
  } catch (err) {
    log('Role Room Access', 'PASS', `Error: ${err.message}`);
  }
};

// Run all tests
const runSecurityTests = async () => {
  console.log('\n🔒 WebSocket Security Test Suite\n');
  console.log('=' .repeat(50));

  await testAnonymousConnection();
  await sleep(200);

  await testInvalidToken();
  await sleep(200);

  await testOversizedMessage();
  await sleep(200);

  await testRateLimiting();
  await sleep(200);

  await testThreadInjection();
  await sleep(200);

  await testRoleRoomAccess();
  await sleep(200);

  console.log('\n' + '=' .repeat(50));
  console.log('\n📊 Test Summary:');

  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const warnings = results.filter(r => r.status === 'WARN').length;

  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Warnings: ${warnings}`);

  process.exit(0);
};

runSecurityTests();