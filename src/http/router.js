'use strict';

const http = require('node:http');
const { URL } = require('node:url');
const { OFFICE_SECTIONS } = require('../config/constants');
const { hashPassword } = require('../db');
const { AppError, NotFoundError, MethodNotAllowedError } = require('../utils/errors');
const { logWarn, logError } = require('../utils/logger');
const { createRequestId, sendJson, readJsonBody } = require('./httpHelpers');
const { serveStatic } = require('./staticHandler');
const { requireUser, getAuthenticatedUser, loginUser, logoutUser } = require('../services/authService');
const { getDashboardSummary } = require('../services/dashboardService');
const { buildReportPayload } = require('../services/reportService');
const { listTableRows, createTableRow, updateTableRow, deleteTableRow } = require('../services/tableService');
const { buildXlsxWorkbook } = require('../exporters/xlsxExporter');
const { buildCsvReport, buildPdfReport } = require('../exporters/reportExporter');
const feedbackService = require('../services/feedbackService');
const { getAuthorizedGeoDepots } = require('../services/geoService');

/**
 * Create the HTTP request router bound to a SQLite database handle.
 */
function createServer(db) {
  return http.createServer(async (req, res) => {
    const requestId = createRequestId();
    let pathname = '/';

    try {
      const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      pathname = parsedUrl.pathname;

      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/public/glance' && req.method === 'GET') {
        const glance = db.prepare('SELECT * FROM glance_metrics ORDER BY sort_order ASC, id ASC').all();
        const deptAccounts = db
          .prepare("SELECT department, employee_id, designation, email, display_name FROM portal_accounts WHERE role_type = 'DEPARTMENT' ORDER BY id ASC")
          .all();
        return sendJson(res, 200, {
          glance,
          departments: OFFICE_SECTIONS,
          department_users: deptAccounts
        }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const { cookieHeader, user } = loginUser(db, body);
        return sendJson(res, 200, { user }, { 'Set-Cookie': cookieHeader, 'X-Request-Id': requestId });
      }

      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        const cookieHeader = logoutUser(db, req);
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader, 'X-Request-Id': requestId });
      }

      if (pathname === '/api/auth/me' && req.method === 'GET') {
        const user = getAuthenticatedUser(db, req);
        if (!user) {
          return sendJson(res, 401, { error: 'Not authenticated', code: 'NOT_AUTHENTICATED', requestId }, { 'X-Request-Id': requestId });
        }
        return sendJson(res, 200, {
          user: {
            role_type: user.role_type,
            department: user.department,
            employee_id: user.employee_id || '',
            designation: user.designation || '',
            email: user.email,
            display_name: user.display_name
          }
        }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/users' && req.method === 'GET') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const users = db.prepare("SELECT id, role_type, department, employee_id, designation, email, display_name FROM portal_accounts ORDER BY role_type ASC, department ASC, id ASC").all();
        return sendJson(res, 200, { users }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/users' && req.method === 'POST') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const body = await readJsonBody(req);
        const roleType = String(body.role_type || 'DEPARTMENT').trim().toUpperCase() === 'ADMIN' ? 'ADMIN' : 'DEPARTMENT';
        const dept = roleType === 'ADMIN' ? '' : String(body.department || '').trim().toUpperCase();
        const email = String(body.email || '').trim().toLowerCase();
        const displayName = String(body.display_name || '').trim();
        const empId = String(body.employee_id || '').trim();
        const desig = String(body.designation || '').trim();
        const password = String(body.password || 'Hello@123');
        if ((roleType === 'DEPARTMENT' && !dept) || !email || !displayName) {
          return sendJson(res, 400, { error: 'Role, Email, and Display Name (plus Department for Department users) are required.' }, { 'X-Request-Id': requestId });
        }
        const exists = db.prepare('SELECT id FROM portal_accounts WHERE LOWER(email) = ?').get(email);
        if (exists) {
          return sendJson(res, 409, { error: 'A user with this email already exists.' }, { 'X-Request-Id': requestId });
        }
        const info = db.prepare("INSERT INTO portal_accounts (role_type, department, employee_id, designation, email, display_name, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)").run(roleType, dept, empId, desig, email, displayName, hashPassword(password));
        return sendJson(res, 201, { id: info.lastInsertRowid }, { 'X-Request-Id': requestId });
      }

      const userIdMatch = pathname.match(/^\/api\/users\/(\d+)$/);
      if (userIdMatch && req.method === 'PUT') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const targetId = Number(userIdMatch[1]);
        const body = await readJsonBody(req);
        const roleType = String(body.role_type || 'DEPARTMENT').trim().toUpperCase() === 'ADMIN' ? 'ADMIN' : 'DEPARTMENT';
        const dept = roleType === 'ADMIN' ? '' : String(body.department || '').trim().toUpperCase();
        const email = String(body.email || '').trim().toLowerCase();
        const displayName = String(body.display_name || '').trim();
        const empId = String(body.employee_id || '').trim();
        const desig = String(body.designation || '').trim();
        if ((roleType === 'DEPARTMENT' && !dept) || !email || !displayName) {
          return sendJson(res, 400, { error: 'Role, Email, and Display Name are required.' }, { 'X-Request-Id': requestId });
        }
        if (body.password && String(body.password).trim()) {
          db.prepare("UPDATE portal_accounts SET role_type = ?, department = ?, employee_id = ?, designation = ?, email = ?, display_name = ?, password_hash = ? WHERE id = ?")
            .run(roleType, dept, empId, desig, email, displayName, hashPassword(String(body.password)), targetId);
        } else {
          db.prepare("UPDATE portal_accounts SET role_type = ?, department = ?, employee_id = ?, designation = ?, email = ?, display_name = ? WHERE id = ?")
            .run(roleType, dept, empId, desig, email, displayName, targetId);
        }
        return sendJson(res, 200, { ok: true }, { 'X-Request-Id': requestId });
      }

      if (userIdMatch && req.method === 'DELETE') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const targetId = Number(userIdMatch[1]);
        if (user.id === targetId) return sendJson(res, 400, { error: 'Cannot delete your own active account.' }, { 'X-Request-Id': requestId });
        db.prepare("DELETE FROM portal_accounts WHERE id = ?").run(targetId);
        return sendJson(res, 200, { ok: true }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/notifications' && req.method === 'GET') {
        const user = requireUser(db, req);
        let rows;
        if (user.role_type === 'ADMIN') {
          rows = db.prepare('SELECT n.*, 1 AS is_read FROM notifications n ORDER BY n.id DESC LIMIT 100').all();
        } else {
          rows = db.prepare(`
            SELECT n.*, CASE WHEN r.notification_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
            FROM notifications n
            LEFT JOIN notification_reads r ON r.notification_id = n.id AND LOWER(r.user_email) = LOWER(?)
            WHERE n.recipient_scope = 'ALL'
               OR (n.recipient_scope = 'SECTION' AND UPPER(n.target_section) = UPPER(?))
               OR (n.recipient_scope = 'USER' AND LOWER(n.target_user_email) = LOWER(?))
            ORDER BY n.id DESC LIMIT 100
          `).all(user.email, user.department || '', user.email);
        }
        const unread = rows.filter(r => !r.is_read).length;
        return sendJson(res, 200, { notifications: rows, unread }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/notifications' && req.method === 'POST') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const body = await readJsonBody(req);
        const scope = String(body.recipient_scope || 'ALL').toUpperCase();
        const section = String(body.target_section || '').toUpperCase();
        const targetEmail = String(body.target_user_email || '').toLowerCase();
        const targetDepot = String(body.target_depot || '');
        const subject = String(body.subject || 'Admin Notification').trim();
        const message = String(body.message || '').trim();
        if (!message) return sendJson(res, 400, { error: 'Message is required.' }, { 'X-Request-Id': requestId });
        const info = db.prepare(`
          INSERT INTO notifications (recipient_scope, target_section, target_user_email, target_depot, sender_name, subject, message, related_table, related_record_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(scope, section, targetEmail, targetDepot, user.display_name || 'TRDADMIN', subject, message, String(body.related_table || ''), Number(body.related_record_id || 0));
        if (body.related_table === 'office_section_items' && body.related_record_id) {
          db.prepare("UPDATE office_section_items SET remarks = CASE WHEN remarks = '' THEN ? ELSE remarks || ' | ' || ? END WHERE id = ?")
            .run(`[Admin: ${message}]`, `[Admin: ${message}]`, Number(body.related_record_id));
        }
        return sendJson(res, 201, { id: info.lastInsertRowid }, { 'X-Request-Id': requestId });
      }

      const notifReadMatch = pathname.match(/^\/api\/notifications\/(\d+)\/read$/);
      if (notifReadMatch && req.method === 'POST') {
        const user = requireUser(db, req);
        const notifId = Number(notifReadMatch[1]);
        db.prepare('INSERT OR IGNORE INTO notification_reads (notification_id, user_email) VALUES (?, ?)').run(notifId, user.email);
        const notifRow = db.prepare('SELECT feedback_id FROM notifications WHERE id = ?').get(notifId);
        if (notifRow && notifRow.feedback_id) {
          feedbackService.markFeedbackRead(db, user, notifRow.feedback_id);
        }
        return sendJson(res, 200, { ok: true }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/employees' && req.method === 'GET') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const section = parsedUrl.searchParams.get('section') || 'ALL';
        const employees = feedbackService.getEmployeesBySection(db, section);
        return sendJson(res, 200, { employees }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/feedback' && req.method === 'GET') {
        const user = requireUser(db, req);
        const rows = feedbackService.listFeedback(db, user, {
          section: parsedUrl.searchParams.get('section') || '',
          status: parsedUrl.searchParams.get('status') || '',
          priority: parsedUrl.searchParams.get('priority') || '',
          search: parsedUrl.searchParams.get('search') || ''
        });
        return sendJson(res, 200, { feedback: rows }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/feedback' && req.method === 'POST') {
        const user = requireUser(db, req);
        const body = await readJsonBody(req);
        const result = feedbackService.createFeedback(db, user, body);
        return sendJson(res, 201, result, { 'X-Request-Id': requestId });
      }

      const fbDetailMatch = pathname.match(/^\/api\/feedback\/(\d+)$/);
      if (fbDetailMatch && req.method === 'GET') {
        const user = requireUser(db, req);
        const detail = feedbackService.getFeedbackDetail(db, user, fbDetailMatch[1]);
        return sendJson(res, 200, detail, { 'X-Request-Id': requestId });
      }
      if (fbDetailMatch && req.method === 'PUT') {
        const user = requireUser(db, req);
        const body = await readJsonBody(req);
        const updated = feedbackService.updateFeedback(db, user, fbDetailMatch[1], body);
        return sendJson(res, 200, { feedback: updated }, { 'X-Request-Id': requestId });
      }

      const fbRespondMatch = pathname.match(/^\/api\/feedback\/(\d+)\/respond$/);
      if (fbRespondMatch && req.method === 'POST') {
        const user = requireUser(db, req);
        const body = await readJsonBody(req);
        const result = feedbackService.submitUserResponse(db, user, fbRespondMatch[1], body);
        return sendJson(res, 200, result, { 'X-Request-Id': requestId });
      }

      const fbReviewMatch = pathname.match(/^\/api\/feedback\/(\d+)\/review$/);
      if (fbReviewMatch && req.method === 'PUT') {
        const user = requireUser(db, req);
        const body = await readJsonBody(req);
        const updated = feedbackService.updateReviewStatus(db, user, fbReviewMatch[1], body);
        return sendJson(res, 200, { feedback: updated }, { 'X-Request-Id': requestId });
      }

      const fbReadMatch = pathname.match(/^\/api\/feedback\/(\d+)\/read$/);
      if (fbReadMatch && req.method === 'POST') {
        const user = requireUser(db, req);
        const result = feedbackService.markFeedbackRead(db, user, fbReadMatch[1]);
        return sendJson(res, 200, result, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/sop' && req.method === 'GET') {
        const user = requireUser(db, req);
        let docs;
        if (user.role_type === 'ADMIN') {
          docs = db.prepare('SELECT id, title, description, category, doc_date, remarks, recipient_scope, target_section, target_user_email, file_name, uploaded_by, created_at FROM sop_documents ORDER BY id DESC').all();
        } else {
          docs = db.prepare(`
            SELECT id, title, description, category, doc_date, remarks, recipient_scope, target_section, target_user_email, file_name, uploaded_by, created_at
            FROM sop_documents
            WHERE recipient_scope = 'ALL'
               OR (recipient_scope = 'SECTION' AND UPPER(target_section) = UPPER(?))
               OR (recipient_scope = 'USER' AND LOWER(target_user_email) = LOWER(?))
            ORDER BY id DESC
          `).all(user.department || '', user.email);
        }
        return sendJson(res, 200, { documents: docs }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/sop' && req.method === 'POST') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        const body = await readJsonBody(req);
        if (!body.title || !body.file_data_base64) {
          return sendJson(res, 400, { error: 'Title and PDF file are required.' }, { 'X-Request-Id': requestId });
        }
        const info = db.prepare(`
          INSERT INTO sop_documents (title, description, category, doc_date, remarks, recipient_scope, target_section, target_user_email, file_name, file_data_base64, uploaded_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          String(body.title).trim(),
          String(body.description || ''),
          String(body.category || 'General SOP'),
          String(body.doc_date || new Date().toISOString().slice(0, 10)),
          String(body.remarks || ''),
          String(body.recipient_scope || 'ALL').toUpperCase(),
          String(body.target_section || '').toUpperCase(),
          String(body.target_user_email || '').toLowerCase(),
          String(body.file_name || 'document.pdf'),
          String(body.file_data_base64),
          user.display_name || 'TRDADMIN'
        );
        return sendJson(res, 201, { id: info.lastInsertRowid }, { 'X-Request-Id': requestId });
      }

      const sopDelMatch = pathname.match(/^\/api\/sop\/(\d+)$/);
      if (sopDelMatch && req.method === 'DELETE') {
        const user = requireUser(db, req);
        if (user.role_type !== 'ADMIN') return sendJson(res, 403, { error: 'Admin only' }, { 'X-Request-Id': requestId });
        db.prepare('DELETE FROM sop_documents WHERE id = ?').run(Number(sopDelMatch[1]));
        return sendJson(res, 200, { ok: true }, { 'X-Request-Id': requestId });
      }

      const sopDlMatch = pathname.match(/^\/api\/sop\/(\d+)\/download$/);
      if (sopDlMatch && req.method === 'GET') {
        const user = requireUser(db, req);
        const doc = db.prepare('SELECT * FROM sop_documents WHERE id = ?').get(Number(sopDlMatch[1]));
        if (!doc) return sendJson(res, 404, { error: 'Document not found' }, { 'X-Request-Id': requestId });
        if (user.role_type !== 'ADMIN') {
          const allowed = doc.recipient_scope === 'ALL'
            || (doc.recipient_scope === 'SECTION' && doc.target_section.toUpperCase() === (user.department || '').toUpperCase())
            || (doc.recipient_scope === 'USER' && doc.target_user_email.toLowerCase() === user.email.toLowerCase());
          if (!allowed) return sendJson(res, 403, { error: 'Access denied' }, { 'X-Request-Id': requestId });
        }
        const buf = Buffer.from(doc.file_data_base64.replace(/^data:application\/pdf;base64,/, ''), 'base64');
        res.writeHead(200, {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${doc.file_name.replace(/"/g, '')}"`,
          'Content-Length': buf.length
        });
        res.end(buf);
        return;
      }

      if (pathname === '/api/geo' && req.method === 'GET') {
        requireUser(db, req);
        const locations = db.prepare('SELECT * FROM geo_locations ORDER BY id ASC').all();
        return sendJson(res, 200, { locations }, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/geo/depots' && req.method === 'GET') {
        const user = requireUser(db, req);
        const data = getAuthorizedGeoDepots(db, user);
        return sendJson(res, 200, data, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/dashboard' && req.method === 'GET') {
        const user = requireUser(db, req);
        return sendJson(res, 200, getDashboardSummary(db, user, parsedUrl.searchParams), { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/reports/preview' && req.method === 'GET') {
        const user = requireUser(db, req);
        const payload = buildReportPayload(db, user, parsedUrl.searchParams);
        return sendJson(res, 200, payload, { 'X-Request-Id': requestId });
      }

      if (pathname === '/api/reports/export' && req.method === 'GET') {
        const user = requireUser(db, req);
        const payload = buildReportPayload(db, user, parsedUrl.searchParams);
        const format = String(parsedUrl.searchParams.get('format') || 'xlsx').toLowerCase();
        const safeLabel = payload.period_label.replace(/[^a-zA-Z0-9_-]+/g, '_');
        const ownerTag = user.role_type === 'ADMIN'
          ? 'ADMIN'
          : `${user.department}_${(user.display_name || 'USER').replace(/[^a-zA-Z0-9_-]+/g, '_')}`;
        const basisTag = payload.basis && payload.basis !== 'category' ? `_${payload.basis.toUpperCase()}` : '';
        const baseName = `TRD_SC_${ownerTag}${basisTag}_${safeLabel}`;

        let fileBuffer;
        let contentType;
        let ext;
        if (format === 'pdf') {
          fileBuffer = buildPdfReport(payload);
          contentType = 'application/pdf';
          ext = 'pdf';
        } else if (format === 'csv') {
          fileBuffer = buildCsvReport(payload);
          contentType = 'text/csv; charset=utf-8';
          ext = 'csv';
        } else {
          fileBuffer = buildXlsxWorkbook(payload.sheets);
          contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          ext = 'xlsx';
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${baseName}.${ext}"`,
          'Content-Length': fileBuffer.length,
          'Cache-Control': 'no-store',
          'X-Request-Id': requestId
        });
        res.end(fileBuffer);
        return;
      }

      const tableMatch = pathname.match(/^\/api\/tables\/([a-z_]+)(?:\/(\d+))?$/);
      if (tableMatch) {
        const user = requireUser(db, req);
        const table = tableMatch[1];
        const idParam = tableMatch[2] ? Number(tableMatch[2]) : null;

        if (req.method === 'GET' && !idParam) {
          const rows = listTableRows(db, user, table, parsedUrl.searchParams.get('filter'));
          return sendJson(res, 200, { table, rows }, { 'X-Request-Id': requestId });
        }
        if (req.method === 'GET' && idParam) {
          const rows = listTableRows(db, user, table, null);
          const row = rows.find(r => String(r.id) === String(idParam));
          if (!row) {
            return sendJson(res, 404, { error: 'Record not found', code: 'NOT_FOUND' }, { 'X-Request-Id': requestId });
          }
          return sendJson(res, 200, { table, row }, { 'X-Request-Id': requestId });
        }
        if (req.method === 'POST' && !idParam) {
          const rawBody = await readJsonBody(req);
          const created = createTableRow(db, user, table, rawBody);
          return sendJson(res, 201, { row: created }, { 'X-Request-Id': requestId });
        }
        if (req.method === 'PUT' && idParam) {
          const rawBody = await readJsonBody(req);
          const updated = updateTableRow(db, user, table, idParam, rawBody);
          return sendJson(res, 200, { row: updated }, { 'X-Request-Id': requestId });
        }
        if (req.method === 'DELETE' && idParam) {
          const result = deleteTableRow(db, user, table, idParam);
          return sendJson(res, 200, result, { 'X-Request-Id': requestId });
        }

        throw new MethodNotAllowedError('Method not allowed', { module: 'src/http/router', details: { method: req.method, pathname } });
      }

      if (pathname.startsWith('/api/')) {
        throw new NotFoundError('API route not found', { module: 'src/http/router', details: { method: req.method, pathname } });
      }

      return serveStatic(pathname, res, requestId);
    } catch (err) {
      const isExpected = err instanceof AppError && err.statusCode < 500;
      const status = err instanceof AppError ? err.statusCode : 500;
      const code = err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR';

      if (isExpected) {
        logWarn('src/http/router', err.message, { requestId, method: req.method, pathname, statusCode: status, code, details: err.details || null });
      } else {
        logError('src/http/router', err, { requestId, method: req.method, pathname, statusCode: status });
      }

      return sendJson(
        res,
        status,
        {
          error: err.message || 'Server error',
          code,
          requestId,
          ...(err instanceof AppError && err.details ? { details: err.details } : {})
        },
        { 'X-Request-Id': requestId }
      );
    }
  });
}

module.exports = {
  createServer
};
