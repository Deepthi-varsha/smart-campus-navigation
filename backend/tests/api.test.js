import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';

function startTestServer() {
  return new Promise((resolve) => {
    const app = createApp();
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`
      });
    });
  });
}

test('Campus Navigation API endpoints work and handle invalid destinations', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');

  // 2. Search buildings by query
  const searchRes = await fetch(`${baseUrl}/api/buildings?q=Library`);
  assert.equal(searchRes.status, 200);
  const searchData = await searchRes.json();
  assert.ok(searchData.buildings.some((b) => b.id === 'central-library'));

  // 3. Invalid building ID returns 404
  const missingRes = await fetch(`${baseUrl}/api/buildings/non-existent-block`);
  assert.equal(missingRes.status, 404);

  // 4. Valid shortest route calculation
  const routeRes = await fetch(
    `${baseUrl}/api/route?from=main-gate&to=central-library`
  );
  assert.equal(routeRes.status, 200);
  const routeData = await routeRes.json();
  assert.equal(routeData.from.id, 'main-gate');
  assert.equal(routeData.to.id, 'central-library');
  assert.ok(routeData.totalDistanceMeters > 0);
  assert.ok(routeData.estimatedWalkingMinutes >= 1);
  assert.ok(Array.isArray(routeData.path) && routeData.path.length >= 2);

  // 5. Invalid destination in /api/route returns 404 with error message
  const badRouteRes = await fetch(
    `${baseUrl}/api/route?from=main-gate&to=unknown-building`
  );
  assert.equal(badRouteRes.status, 404);
  const badRouteData = await badRouteRes.json();
  assert.ok(badRouteData.error);
});
