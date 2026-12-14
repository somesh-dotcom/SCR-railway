'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db');
const { createServer } = require('../src/http/router');

async function withServer(fn) {
  const db = createDatabase(':memory:');
  const server = createServer(db);
  await new Promise(resolve => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl, db);
  } finally {
    await new Promise(resolve => server.close(resolve));
    db.close();
  }
}

async function login(baseUrl, role_type, department, email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role_type, department, email, password })
  });
  assert.equal(res.status, 200);
  return res.headers.get('set-cookie').split(';')[0];
}

test('All 11 Feedback, Review & Notification acceptance scenarios', async () => {
  await withServer(async (baseUrl, db) => {
    const adminCookie = await login(baseUrl, 'ADMIN', '', 'hello@gmail.com', 'Hello@123');
    const techEmps = (await (await fetch(`${baseUrl}/api/employees?section=TECHNICAL`, { headers: { Cookie: adminCookie } })).json()).employees;
    const drawEmps = (await (await fetch(`${baseUrl}/api/employees?section=DRAWING`, { headers: { Cookie: adminCookie } })).json()).employees;
    const techUser = techEmps[0];
    const drawUser = drawEmps[0];
    const techCookie = await login(baseUrl, 'DEPARTMENT', 'TECHNICAL', techUser.email, 'Hello@123');
    const drawCookie = await login(baseUrl, 'DEPARTMENT', 'DRAWING', drawUser.email, 'Hello@123');

    // 1. Admin sends feedback to all sections
    const r1 = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ send_to_scope: 'ALL_SECTIONS', subject: 'All Sections Circular', comment_text: 'Submit monthly progress', priority: 'Important', remarks: 'Urgent' })
    });
    assert.equal(r1.status, 201);

    // 2. Admin sends feedback to an individual section
    const r2 = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ send_to_scope: 'SECTION', target_section: 'TECHNICAL', subject: 'Tech Section Review', comment_text: 'Check OHE earthing', priority: 'Normal' })
    });
    assert.equal(r2.status, 201);

    // 3. Admin sends feedback to an individual employee
    const r3 = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ send_to_scope: 'EMPLOYEE', target_section: 'TECHNICAL', target_user_id: techUser.id, subject: 'Individual Note', comment_text: 'Update pole register', priority: 'Urgent' })
    });
    assert.equal(r3.status, 201);
    const fb3 = await r3.json();

    // 4 & 5. Correct user receives alert & feedback appears in Office Section
    const techNotifs = await (await fetch(`${baseUrl}/api/notifications`, { headers: { Cookie: techCookie } })).json();
    assert.ok(techNotifs.unread >= 3);
    const techFb = await (await fetch(`${baseUrl}/api/feedback?section=TECHNICAL`, { headers: { Cookie: techCookie } })).json();
    assert.ok(techFb.feedback.some(f => f.id === fb3.id));

    // 6 & 7. Admin edits feedback and applies changes without duplicates
    const editRes = await fetch(`${baseUrl}/api/feedback/${fb3.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ subject: 'Individual Note Updated', comment_text: 'Update pole register today', priority: 'Urgent', remarks: 'Revised' })
    });
    assert.equal(editRes.status, 200);
    const techFbAfterEdit = await (await fetch(`${baseUrl}/api/feedback?section=TECHNICAL`, { headers: { Cookie: techCookie } })).json();
    assert.equal(techFbAfterEdit.feedback.filter(f => f.id === fb3.id).length, 1);
    assert.equal(techFbAfterEdit.feedback.find(f => f.id === fb3.id).subject, 'Individual Note Updated');

    // 8. User submits a response and remarks
    const respRes = await fetch(`${baseUrl}/api/feedback/${fb3.id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: techCookie },
      body: JSON.stringify({ user_response: 'Pole register updated', user_remarks: 'Completed' })
    });
    assert.equal(respRes.status, 200);

    // 9. Admin reviews the response and marks it as resolved
    const revRes = await fetch(`${baseUrl}/api/feedback/${fb3.id}/review`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ review_status: 'Resolved', remarks: 'Verified' })
    });
    assert.equal(revRes.status, 200);
    const revData = await revRes.json();
    assert.equal(revData.feedback.review_status, 'Resolved');

    // 10. Persistence check (re-querying returns same resolved state)
    const persisted = await (await fetch(`${baseUrl}/api/feedback/${fb3.id}`, { headers: { Cookie: techCookie } })).json();
    assert.equal(persisted.feedback.review_status, 'Resolved');

    // 11. Unauthorized user cannot access another user's individual feedback
    const unauthRes = await fetch(`${baseUrl}/api/feedback/${fb3.id}`, { headers: { Cookie: drawCookie } });
    assert.equal(unauthRes.status, 403);
  });
});
