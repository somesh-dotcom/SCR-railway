'use strict';

const { ValidationError, AuthError, NotFoundError } = require('../utils/errors');

const VALID_PRIORITIES = ['Normal', 'Important', 'Urgent'];
const VALID_REVIEW_STATUSES = [
  'Pending Review',
  'Action Required',
  'Response Submitted',
  'Under Review',
  'Resolved'
];

function resolveUserId(db, user) {
  if (!user) return 0;
  if (user.user_id) return Number(user.user_id);
  if (user.account_id) return Number(user.account_id);
  if (user.email) {
    const acc = db.prepare('SELECT id FROM portal_accounts WHERE LOWER(email) = LOWER(?)').get(user.email);
    if (acc) return Number(acc.id);
  }
  return Number(user.id || 0);
}

function formatEmpId(userId) {
  return `EMP-${String(userId).padStart(4, '0')}`;
}

function generateFeedbackUid(db) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM feedback_records').get().cnt + 1;
  return `FB-${datePart}-${String(count).padStart(4, '0')}`;
}

function getEmployeesBySection(db, section) {
  const sec = String(section || '').trim().toUpperCase();
  let rows;
  if (sec && sec !== 'ALL') {
    rows = db.prepare(`
      SELECT id, email, display_name, department, role_type
      FROM portal_accounts
      WHERE role_type = 'DEPARTMENT' AND UPPER(department) = ?
      ORDER BY display_name ASC, id ASC
    `).all(sec);
  } else {
    rows = db.prepare(`
      SELECT id, email, display_name, department, role_type
      FROM portal_accounts
      WHERE role_type = 'DEPARTMENT'
      ORDER BY department ASC, display_name ASC, id ASC
    `).all();
  }
  return rows.map(u => ({
    id: u.id,
    employee_id: formatEmpId(u.id),
    email: u.email,
    display_name: u.display_name || u.email.split('@')[0],
    department: u.department
  }));
}

function createFeedback(db, adminUser, body) {
  if (!adminUser || adminUser.role_type !== 'ADMIN') {
    throw new AuthError('Only Admin can send feedback.', { code: 'ADMIN_ONLY', statusCode: 403 });
  }

  const sendToScope = String(body.send_to_scope || 'ALL_SECTIONS').toUpperCase();
  if (!['ALL_SECTIONS', 'SECTION', 'EMPLOYEE'].includes(sendToScope)) {
    throw new ValidationError('Invalid Send To option.');
  }

  const targetSection = sendToScope === 'SECTION' || sendToScope === 'EMPLOYEE'
    ? String(body.target_section || '').trim().toUpperCase()
    : '';
  let targetUserId = sendToScope === 'EMPLOYEE' ? Number(body.target_user_id || 0) : null;
  if (sendToScope === 'EMPLOYEE' && !targetUserId && body.target_email) {
    const acc = db.prepare("SELECT id FROM portal_accounts WHERE LOWER(email) = LOWER(?) AND role_type = 'DEPARTMENT'").get(String(body.target_email).trim());
    if (acc) targetUserId = Number(acc.id);
  }

  if (sendToScope === 'SECTION' && !targetSection) {
    throw new ValidationError('Please select an Office Section.');
  }
  if (sendToScope === 'EMPLOYEE' && !targetUserId) {
    throw new ValidationError('Please select an Employee.');
  }

  const subject = String(body.subject || '').trim();
  const commentText = String(body.comment_text || '').trim();
  const priority = VALID_PRIORITIES.includes(body.priority) ? body.priority : 'Normal';
  const remarks = String(body.remarks || '').trim();
  const relatedReport = String(body.related_report || '').trim();
  const relatedTable = String(body.related_table || '').trim();
  const relatedRecordId = Number(body.related_record_id || 0);

  if (!subject) throw new ValidationError('Subject is required.');
  if (!commentText) throw new ValidationError('Comment / Feedback is required.');

  let recipients = [];
  let empIdStr = '';
  let empNameStr = '';

  if (sendToScope === 'ALL_SECTIONS') {
    recipients = db.prepare("SELECT id, email, display_name, department FROM portal_accounts WHERE role_type = 'DEPARTMENT'").all();
    empIdStr = 'ALL';
    empNameStr = 'All Office Sections';
  } else if (sendToScope === 'SECTION') {
    recipients = db.prepare("SELECT id, email, display_name, department FROM portal_accounts WHERE role_type = 'DEPARTMENT' AND UPPER(department) = ?").all(targetSection);
    empIdStr = 'SECTION';
    empNameStr = `${targetSection} Section`;
  } else {
    const emp = db.prepare("SELECT id, email, display_name, department FROM portal_accounts WHERE id = ? AND role_type = 'DEPARTMENT'").get(targetUserId);
    if (!emp) throw new ValidationError('Selected employee not found.');
    recipients = [emp];
    empIdStr = formatEmpId(emp.id);
    empNameStr = emp.display_name || emp.email.split('@')[0];
  }

  if (recipients.length === 0) {
    throw new ValidationError('No recipients found for the selected target.');
  }

  const uid = generateFeedbackUid(db);
  const info = db.prepare(`
    INSERT INTO feedback_records (
      feedback_uid, sender_user_id, sender_name, send_to_scope, target_section,
      target_user_id, employee_id, employee_name, related_report, related_table,
      related_record_id, subject, comment_text, priority, remarks, review_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Review')
  `).run(
    uid,
    adminUser.account_id || adminUser.user_id || adminUser.id || 1,
    adminUser.display_name || 'TRDADMIN',
    sendToScope,
    targetSection,
    targetUserId,
    empIdStr,
    empNameStr,
    relatedReport,
    relatedTable,
    relatedRecordId,
    subject,
    commentText,
    priority,
    remarks
  );

  const feedbackId = Number(info.lastInsertRowid);
  const insRecipient = db.prepare(`
    INSERT OR IGNORE INTO feedback_recipients (feedback_id, user_id, user_email, department, is_read)
    VALUES (?, ?, ?, ?, 0)
  `);
  for (const r of recipients) {
    insRecipient.run(feedbackId, r.id, r.email, r.department || '');
  }

  const notifScope = sendToScope === 'ALL_SECTIONS' ? 'ALL' : (sendToScope === 'SECTION' ? 'SECTION' : 'USER');
  const targetEmail = sendToScope === 'EMPLOYEE' ? recipients[0].email : '';
  db.prepare(`
    INSERT INTO notifications (
      recipient_scope, target_section, target_user_email, target_depot,
      sender_name, subject, message, related_table, related_record_id, feedback_id, priority
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    notifScope,
    targetSection,
    targetEmail,
    relatedReport,
    adminUser.display_name || 'TRDADMIN',
    subject,
    commentText,
    relatedTable || 'feedback_records',
    feedbackId,
    feedbackId,
    priority
  );

  return { id: feedbackId, feedback_uid: uid, recipient_count: recipients.length };
}

function listFeedback(db, user, query = {}) {
  const sectionFilter = String(query.section || '').trim().toUpperCase();
  const statusFilter = String(query.status || '').trim();
  const priorityFilter = String(query.priority || '').trim();
  const search = String(query.search || '').trim().toLowerCase();

  let rows;
  if (user.role_type === 'ADMIN') {
    rows = db.prepare(`
      SELECT f.*,
        (SELECT COUNT(*) FROM feedback_recipients r WHERE r.feedback_id = f.id) AS total_recipients,
        (SELECT COUNT(*) FROM feedback_recipients r WHERE r.feedback_id = f.id AND r.is_read = 1) AS read_count,
        (SELECT r.user_response FROM feedback_recipients r WHERE r.feedback_id = f.id AND r.user_response != '' ORDER BY r.responded_at DESC LIMIT 1) AS latest_user_response,
        (SELECT r.user_remarks FROM feedback_recipients r WHERE r.feedback_id = f.id AND r.user_remarks != '' ORDER BY r.responded_at DESC LIMIT 1) AS latest_user_remarks
      FROM feedback_records f
      ORDER BY f.id DESC
    `).all();
  } else {
    const uid = resolveUserId(db, user);
    rows = db.prepare(`
      SELECT f.*,
        r.is_read,
        r.read_at,
        r.user_response,
        r.user_remarks,
        r.responded_at
      FROM feedback_records f
      INNER JOIN feedback_recipients r ON r.feedback_id = f.id AND r.user_id = ?
      ORDER BY f.id DESC
    `).all(uid);
  }

  return rows.filter(row => {
    if (sectionFilter && sectionFilter !== 'ALL') {
      const matchesSection = String(row.target_section || '').toUpperCase() === sectionFilter
        || row.send_to_scope === 'ALL_SECTIONS';
      if (!matchesSection) return false;
    }
    if (statusFilter && statusFilter !== 'ALL' && row.review_status !== statusFilter) return false;
    if (priorityFilter && priorityFilter !== 'ALL' && row.priority !== priorityFilter) return false;
    if (search) {
      const hay = `${row.feedback_uid} ${row.subject} ${row.comment_text} ${row.employee_name} ${row.employee_id} ${row.target_section} ${row.related_report} ${row.remarks}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

function getFeedbackDetail(db, user, feedbackId) {
  const id = Number(feedbackId);
  const record = db.prepare('SELECT * FROM feedback_records WHERE id = ?').get(id);
  if (!record) throw new NotFoundError('Feedback record not found.');

  if (user.role_type !== 'ADMIN') {
    const uid = resolveUserId(db, user);
    const recipient = db.prepare('SELECT * FROM feedback_recipients WHERE feedback_id = ? AND user_id = ?').get(id, uid);
    if (!recipient) {
      throw new AuthError('You are not authorized to view this feedback.', { code: 'FORBIDDEN', statusCode: 403 });
    }
    const history = db.prepare('SELECT * FROM feedback_edit_history WHERE feedback_id = ? ORDER BY id DESC').all(id);
    return { feedback: record, recipient, recipients: [recipient], edit_history: history };
  }

  const recipients = db.prepare(`
    SELECT r.*, u.display_name
    FROM feedback_recipients r
    LEFT JOIN portal_accounts u ON u.id = r.user_id
    WHERE r.feedback_id = ?
    ORDER BY r.id ASC
  `).all(id);
  const history = db.prepare('SELECT * FROM feedback_edit_history WHERE feedback_id = ? ORDER BY id DESC').all(id);
  return { feedback: record, recipients, edit_history: history };
}

function updateFeedback(db, adminUser, feedbackId, body) {
  if (!adminUser || adminUser.role_type !== 'ADMIN') {
    throw new AuthError('Only Admin can edit feedback.', { code: 'ADMIN_ONLY', statusCode: 403 });
  }
  const id = Number(feedbackId);
  const existing = db.prepare('SELECT * FROM feedback_records WHERE id = ?').get(id);
  if (!existing) throw new NotFoundError('Feedback record not found.');

  const newSubject = String(body.subject !== undefined ? body.subject : existing.subject).trim();
  const newComment = String(body.comment_text !== undefined ? body.comment_text : existing.comment_text).trim();
  const newPriority = VALID_PRIORITIES.includes(body.priority) ? body.priority : existing.priority;
  const newRemarks = String(body.remarks !== undefined ? body.remarks : existing.remarks).trim();

  if (!newSubject) throw new ValidationError('Subject cannot be empty.');
  if (!newComment) throw new ValidationError('Comment / Feedback cannot be empty.');

  db.prepare(`
    INSERT INTO feedback_edit_history (
      feedback_id, edited_by_user_id, edited_by_name,
      previous_subject, previous_comment, previous_priority, previous_remarks,
      new_subject, new_comment, new_priority, new_remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    adminUser.account_id || adminUser.user_id || adminUser.id || 1,
    adminUser.display_name || 'TRDADMIN',
    existing.subject,
    existing.comment_text,
    existing.priority,
    existing.remarks,
    newSubject,
    newComment,
    newPriority,
    newRemarks
  );

  db.prepare(`
    UPDATE feedback_records
    SET subject = ?, comment_text = ?, priority = ?, remarks = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(newSubject, newComment, newPriority, newRemarks, id);

  // Mark unread for recipients so they see the updated feedback alert
  db.prepare('UPDATE feedback_recipients SET is_read = 0, read_at = NULL WHERE feedback_id = ?').run(id);

  // Update the canonical notification or insert an update alert
  const existingNotif = db.prepare('SELECT id FROM notifications WHERE feedback_id = ? ORDER BY id DESC LIMIT 1').get(id);
  if (existingNotif) {
    db.prepare(`
      UPDATE notifications
      SET subject = ?, message = ?, priority = ?, created_at = datetime('now')
      WHERE id = ?
    `).run(`[Updated] ${newSubject}`, newComment, newPriority, existingNotif.id);
    db.prepare('DELETE FROM notification_reads WHERE notification_id = ?').run(existingNotif.id);
  }

  return db.prepare('SELECT * FROM feedback_records WHERE id = ?').get(id);
}

function submitUserResponse(db, user, feedbackId, body) {
  const id = Number(feedbackId);
  const uid = resolveUserId(db, user);
  const recipient = db.prepare('SELECT * FROM feedback_recipients WHERE feedback_id = ? AND user_id = ?').get(id, uid);
  if (!recipient) {
    throw new AuthError('You are not authorized to respond to this feedback.', { code: 'FORBIDDEN', statusCode: 403 });
  }

  const userResponse = String(body.user_response || '').trim();
  const userRemarks = String(body.user_remarks || '').trim();
  if (!userResponse) throw new ValidationError('Response is required.');

  db.prepare(`
    UPDATE feedback_recipients
    SET user_response = ?, user_remarks = ?, responded_at = datetime('now'), is_read = 1, read_at = COALESCE(read_at, datetime('now'))
    WHERE feedback_id = ? AND user_id = ?
  `).run(userResponse, userRemarks, id, uid);

  db.prepare(`
    UPDATE feedback_records
    SET review_status = 'Response Submitted', updated_at = datetime('now')
    WHERE id = ?
  `).run(id);

  return { ok: true };
}

function updateReviewStatus(db, adminUser, feedbackId, body) {
  if (!adminUser || adminUser.role_type !== 'ADMIN') {
    throw new AuthError('Only Admin can update review status.', { code: 'ADMIN_ONLY', statusCode: 403 });
  }
  const id = Number(feedbackId);
  const existing = db.prepare('SELECT * FROM feedback_records WHERE id = ?').get(id);
  if (!existing) throw new NotFoundError('Feedback record not found.');

  const status = String(body.review_status || '').trim();
  if (!VALID_REVIEW_STATUSES.includes(status)) {
    throw new ValidationError('Invalid review status.');
  }

  const remarks = body.remarks !== undefined ? String(body.remarks).trim() : existing.remarks;
  db.prepare(`
    UPDATE feedback_records
    SET review_status = ?, remarks = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(status, remarks, id);

  return db.prepare('SELECT * FROM feedback_records WHERE id = ?').get(id);
}

function markFeedbackRead(db, user, feedbackId) {
  const id = Number(feedbackId);
  const uid = resolveUserId(db, user);
  db.prepare(`
    UPDATE feedback_recipients
    SET is_read = 1, read_at = COALESCE(read_at, datetime('now'))
    WHERE feedback_id = ? AND user_id = ?
  `).run(id, uid);

  const notif = db.prepare('SELECT id FROM notifications WHERE feedback_id = ?').get(id);
  if (notif) {
    db.prepare('INSERT OR IGNORE INTO notification_reads (notification_id, user_email) VALUES (?, ?)').run(notif.id, user.email);
  }
  return { ok: true };
}

module.exports = {
  VALID_PRIORITIES,
  VALID_REVIEW_STATUSES,
  getEmployeesBySection,
  createFeedback,
  listFeedback,
  getFeedbackDetail,
  updateFeedback,
  submitUserResponse,
  updateReviewStatus,
  markFeedbackRead
};
