/* Feedback, Comments, Review & Sent History UI */

const REVIEW_STATUS_OPTIONS = [
  'Pending Review',
  'Action Required',
  'Response Submitted',
  'Under Review',
  'Resolved'
];

const PRIORITY_BADGE_MAP = {
  Normal: 'badge-normal',
  Important: 'badge-important',
  Urgent: 'badge-urgent'
};

function priorityPill(priority) {
  const p = priority || 'Normal';
  const cls = PRIORITY_BADGE_MAP[p] || 'badge-normal';
  return `<span class="fb-badge ${cls}">${esc(p)}</span>`;
}

function reviewStatusPill(status) {
  const s = status || 'Pending Review';
  const slug = s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `<span class="fb-status fb-status-${slug}">${esc(s)}</span>`;
}

async function loadFeedbackState(section = '') {
  const qs = section ? `?section=${encodeURIComponent(section)}` : '';
  const data = await api(`/api/feedback${qs}`);
  state.feedbackList = data.feedback || [];
  return state.feedbackList;
}

async function loadEmployeesForSection(section) {
  if (!isAdmin()) return [];
  const data = await api(`/api/employees?section=${encodeURIComponent(section || 'ALL')}`);
  state.feedbackEmployees = data.employees || [];
  return state.feedbackEmployees;
}

function renderAdminFeedbackSection() {
  if (!isAdmin()) return '';
  const list = state.feedbackList || [];
  const employees = state.feedbackEmployees || [];
  const nextSno = list.length + 1;
  const nowStr = new Date().toLocaleString('en-IN', { hour12: true });
  const sendTo = state.fbFormSendTo || 'ALL_SECTIONS';
  const selSection = state.fbFormSection || 'TECHNICAL';
  const selEmpId = state.fbFormEmpId || '';
  const selEmp = employees.find(e => String(e.id) === String(selEmpId));
  const empNameVal = selEmp ? selEmp.display_name : (sendTo === 'ALL_SECTIONS' ? 'All Office Sections' : (sendTo === 'SECTION' ? `${selSection} Section` : ''));

  const sections = OFFICE_SECTIONS || ['TECHNICAL', 'DRAWING', 'WORKS', 'TENDERS', 'BUDGET', 'STORES', 'BILLS', 'ESTABLISHMENT', 'DAR', 'IT'];

  return `
    <div class="card fb-section-card" style="margin-top:16px;">
      <div class="card-header fb-navy-header">
        <h3 class="card-title" style="color:#fff;">Comments &amp; Feedback</h3>
        <span class="fb-header-sub">Admin-to-User Official Communication &amp; Review</span>
      </div>
      <form id="adminFeedbackForm" class="fb-form-grid" style="padding:16px;">
        <div class="fb-field">
          <label>S.No</label>
          <input class="input" type="text" value="${nextSno}" readonly />
        </div>
        <div class="fb-field">
          <label>Date and Time</label>
          <input class="input" type="text" value="${esc(nowStr)}" readonly />
        </div>
        <div class="fb-field">
          <label>Send To</label>
          <select class="select" id="fbSendTo">
            <option value="ALL_SECTIONS" ${sendTo === 'ALL_SECTIONS' ? 'selected' : ''}>All Office Sections</option>
            <option value="SECTION" ${sendTo === 'SECTION' ? 'selected' : ''}>Individual Office Section</option>
            <option value="EMPLOYEE" ${sendTo === 'EMPLOYEE' ? 'selected' : ''}>Individual Employee</option>
          </select>
        </div>
        <div class="fb-field">
          <label>Office Section</label>
          <select class="select" id="fbOfficeSection" ${sendTo === 'ALL_SECTIONS' ? 'disabled' : ''}>
            ${sections.map(sec => `<option value="${esc(sec)}" ${selSection === sec ? 'selected' : ''}>${esc(sec)}</option>`).join('')}
          </select>
        </div>
        <div class="fb-field">
          <label>Employee ID</label>
          <select class="select" id="fbEmployeeId" ${sendTo !== 'EMPLOYEE' ? 'disabled' : ''}>
            <option value="">-- Select Employee --</option>
            ${employees.map(emp => `<option value="${emp.id}" ${String(selEmpId) === String(emp.id) ? 'selected' : ''}>${esc(emp.employee_id)} (${esc(emp.display_name)})</option>`).join('')}
          </select>
        </div>
        <div class="fb-field">
          <label>Employee Name</label>
          <input class="input" type="text" id="fbEmployeeName" value="${esc(empNameVal)}" readonly />
        </div>
        <div class="fb-field">
          <label>Related Report / Work Entry</label>
          <input class="input" type="text" id="fbRelatedReport" placeholder="e.g. OHE Monthly Report / Work #12" value="${esc(state.fbFormRelated || '')}" />
        </div>
        <div class="fb-field">
          <label>Priority</label>
          <select class="select" id="fbPriority">
            <option value="Normal" ${(state.fbFormPriority || 'Normal') === 'Normal' ? 'selected' : ''}>Normal</option>
            <option value="Important" ${state.fbFormPriority === 'Important' ? 'selected' : ''}>Important</option>
            <option value="Urgent" ${state.fbFormPriority === 'Urgent' ? 'selected' : ''}>Urgent</option>
          </select>
        </div>
        <div class="fb-field fb-col-span-2">
          <label>Subject *</label>
          <input class="input" type="text" id="fbSubject" placeholder="Enter feedback subject" required value="${esc(state.fbFormSubject || '')}" />
        </div>
        <div class="fb-field fb-col-span-2">
          <label>Comment / Feedback *</label>
          <textarea class="input" id="fbComment" rows="3" placeholder="Enter detailed comment or instruction..." required>${esc(state.fbFormComment || '')}</textarea>
        </div>
        <div class="fb-field fb-col-span-2">
          <label>Remarks</label>
          <input class="input" type="text" id="fbRemarks" placeholder="Optional remarks" value="${esc(state.fbFormRemarks || '')}" />
        </div>
        <div class="fb-actions fb-col-span-2">
          <button type="submit" class="btn btn-primary" id="fbSendBtn">Send Feedback</button>
          <button type="button" class="btn" id="fbClearBtn">Clear</button>
        </div>
      </form>
    </div>

    <div class="card fb-history-card" style="margin-top:16px;">
      <div class="card-header fb-navy-header">
        <h3 class="card-title" style="color:#fff;">Sent Comments History (${list.length})</h3>
        <div class="fb-filter-bar">
          <input class="input" type="text" id="fbHistorySearch" placeholder="Search subject, employee, remarks..." value="${esc(state.fbHistorySearch || '')}" style="max-width:240px;" />
        </div>
      </div>
      <div class="table-wrap fb-table-scroll">
        <table class="fb-table">
          <thead>
            <tr>
              <th>S.No</th>
              <th>Date &amp; Time</th>
              <th>Office Section</th>
              <th>Employee ID</th>
              <th>Employee Name</th>
              <th>Subject</th>
              <th>Comment / Feedback</th>
              <th>Priority</th>
              <th>Read Status</th>
              <th>Review Status</th>
              <th>User Response</th>
              <th>Remarks</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr><td colspan="13" class="empty-state">No feedback sent yet.</td></tr>
            ` : list.map((f, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${esc(f.created_at || '—')}</td>
                <td><strong>${esc(f.target_section || (f.send_to_scope === 'ALL_SECTIONS' ? 'ALL' : '—'))}</strong></td>
                <td>${esc(f.employee_id || '—')}</td>
                <td>${esc(f.employee_name || '—')}</td>
                <td><strong>${esc(f.subject)}</strong></td>
                <td class="fb-cell-wrap">${esc(f.comment_text)}</td>
                <td>${priorityPill(f.priority)}</td>
                <td>${f.read_count || 0} / ${f.total_recipients || 1} Read</td>
                <td>${reviewStatusPill(f.review_status)}</td>
                <td class="fb-cell-wrap">${esc(f.latest_user_response || '—')}</td>
                <td class="fb-cell-wrap">${esc(f.remarks || '—')}</td>
                <td class="fb-row-actions">
                  <button type="button" class="btn btn-sm" onclick="openFeedbackDetailModal(${f.id})">View</button>
                  <button type="button" class="btn btn-sm btn-primary" onclick="openEditFeedbackModal(${f.id})">Edit</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function bindAdminFeedbackHandlers() {
  const sendToEl = document.getElementById('fbSendTo');
  const secEl = document.getElementById('fbOfficeSection');
  const empEl = document.getElementById('fbEmployeeId');
  const form = document.getElementById('adminFeedbackForm');
  const clearBtn = document.getElementById('fbClearBtn');
  const searchEl = document.getElementById('fbHistorySearch');

  if (sendToEl) {
    sendToEl.addEventListener('change', async () => {
      state.fbFormSendTo = sendToEl.value;
      if (sendToEl.value === 'EMPLOYEE') {
        await loadEmployeesForSection(state.fbFormSection || 'TECHNICAL');
      }
      renderApp();
    });
  }

  if (secEl) {
    secEl.addEventListener('change', async () => {
      state.fbFormSection = secEl.value;
      state.fbFormEmpId = '';
      if ((state.fbFormSendTo || 'ALL_SECTIONS') === 'EMPLOYEE') {
        await loadEmployeesForSection(secEl.value);
      }
      renderApp();
    });
  }

  if (empEl) {
    empEl.addEventListener('change', () => {
      state.fbFormEmpId = empEl.value;
      const emp = (state.feedbackEmployees || []).find(e => String(e.id) === String(empEl.value));
      const nameInput = document.getElementById('fbEmployeeName');
      if (nameInput) nameInput.value = emp ? emp.display_name : '';
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.fbFormSubject = '';
      state.fbFormComment = '';
      state.fbFormRemarks = '';
      state.fbFormRelated = '';
      state.fbFormPriority = 'Normal';
      renderApp();
    });
  }

  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const sendTo = document.getElementById('fbSendTo')?.value || 'ALL_SECTIONS';
      const targetSection = document.getElementById('fbOfficeSection')?.value || '';
      const targetUserId = document.getElementById('fbEmployeeId')?.value || '';
      const relatedReport = document.getElementById('fbRelatedReport')?.value.trim() || '';
      const priority = document.getElementById('fbPriority')?.value || 'Normal';
      const subject = document.getElementById('fbSubject')?.value.trim() || '';
      const commentText = document.getElementById('fbComment')?.value.trim() || '';
      const remarks = document.getElementById('fbRemarks')?.value.trim() || '';

      try {
        await api('/api/feedback', {
          method: 'POST',
          body: JSON.stringify({
            send_to_scope: sendTo,
            target_section: targetSection,
            target_user_id: targetUserId ? Number(targetUserId) : null,
            related_report: relatedReport,
            priority,
            subject,
            comment_text: commentText,
            remarks
          })
        });
        showToast('Feedback sent successfully!');
        state.fbFormSubject = '';
        state.fbFormComment = '';
        state.fbFormRemarks = '';
        state.fbFormRelated = '';
        await loadFeedbackState();
        await refreshNotifications();
        renderApp();
      } catch (err) {
        showToast(err.message || 'Failed to send feedback', true);
      }
    });
  }

  if (searchEl) {
    searchEl.addEventListener('input', async () => {
      state.fbHistorySearch = searchEl.value;
      const data = await api(`/api/feedback?search=${encodeURIComponent(searchEl.value)}`);
      state.feedbackList = data.feedback || [];
      renderApp();
    });
  }
}

function renderSectionFeedbackTab(section) {
  const list = (state.feedbackList || []).filter(f => {
    if (!section || section === 'ALL') return true;
    return String(f.target_section || '').toUpperCase() === section.toUpperCase() || f.send_to_scope === 'ALL_SECTIONS';
  });

  return `
    <div class="card">
      <div class="card-header fb-navy-header">
        <h3 class="card-title" style="color:#fff;">${esc(section)} &mdash; Feedback &amp; Review Register</h3>
        <div class="fb-filter-bar">
          <input class="input" type="text" id="secFbSearch" placeholder="Search feedback..." value="${esc(state.secFbSearch || '')}" style="max-width:220px;" />
        </div>
      </div>
      <div class="table-wrap fb-table-scroll">
        <table class="fb-table">
          <thead>
            <tr>
              <th>S.No</th>
              <th>Date</th>
              <th>Employee ID</th>
              <th>Employee Name</th>
              <th>Work Title / Report Reference</th>
              <th>Admin Comment</th>
              <th>Priority</th>
              <th>User Response</th>
              <th>Review Status</th>
              <th>Remarks</th>
              <th>Last Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr><td colspan="12" class="empty-state">No feedback records for ${esc(section)}.</td></tr>
            ` : list.map((f, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${esc(f.created_at || '—')}</td>
                <td>${esc(f.employee_id || '—')}</td>
                <td>${esc(f.employee_name || '—')}</td>
                <td>${esc(f.related_report || f.subject)}</td>
                <td class="fb-cell-wrap"><strong>${esc(f.subject)}:</strong> ${esc(f.comment_text)}</td>
                <td>${priorityPill(f.priority)}</td>
                <td class="fb-cell-wrap">${esc(isAdmin() ? (f.latest_user_response || '—') : (f.user_response || '—'))}</td>
                <td>${reviewStatusPill(f.review_status)}</td>
                <td class="fb-cell-wrap">${esc(isAdmin() ? (f.remarks || '—') : (f.user_remarks || f.remarks || '—'))}</td>
                <td>${esc(f.updated_at || f.created_at || '—')}</td>
                <td class="fb-row-actions">
                  <button type="button" class="btn btn-sm btn-primary" onclick="openFeedbackDetailModal(${f.id})">${isAdmin() ? 'Review' : 'Open / Respond'}</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function openFeedbackDetailModal(feedbackId) {
  try {
    const data = await api(`/api/feedback/${feedbackId}`);
    const f = data.feedback;
    const recipient = data.recipient || (data.recipients && data.recipients[0]) || {};

    if (!isAdmin()) {
      await api(`/api/feedback/${feedbackId}/read`, { method: 'POST' });
      await refreshNotifications();
    }

    const modal = document.getElementById('modalBackdrop');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');
    if (!modal || !titleEl || !bodyEl) return;

    titleEl.textContent = `Feedback ${f.feedback_uid} — ${f.subject}`;
    bodyEl.innerHTML = `
      <div class="fb-modal-detail">
        <div class="fb-detail-meta">
          <span><strong>From:</strong> ${esc(f.sender_name)}</span>
          <span><strong>Priority:</strong> ${priorityPill(f.priority)}</span>
          <span><strong>Status:</strong> ${reviewStatusPill(f.review_status)}</span>
          <span><strong>Created:</strong> ${esc(f.created_at)}</span>
          <span><strong>Updated:</strong> ${esc(f.updated_at)}</span>
        </div>
        ${f.related_report ? `<p><strong>Related Report / Work:</strong> ${esc(f.related_report)}</p>` : ''}
        <div class="fb-comment-box">
          <div class="fb-box-label">Admin Comment / Instruction</div>
          <p>${esc(f.comment_text)}</p>
          ${f.remarks ? `<div class="fb-box-remarks"><strong>Admin Remarks:</strong> ${esc(f.remarks)}</div>` : ''}
        </div>

        ${!isAdmin() ? `
          <form id="userRespondForm" style="margin-top:14px;">
            <div class="fb-field">
              <label>Your Response *</label>
              <textarea class="input" id="userRespText" rows="3" required placeholder="Enter your response...">${esc(recipient.user_response || '')}</textarea>
            </div>
            <div class="fb-field" style="margin-top:8px;">
              <label>Remarks</label>
              <input class="input" type="text" id="userRespRemarks" placeholder="Optional remarks" value="${esc(recipient.user_remarks || '')}" />
            </div>
            <div class="fb-actions" style="margin-top:12px;">
              <button type="submit" class="btn btn-primary">Submit Response</button>
              <button type="button" class="btn" onclick="closeModal()">Close</button>
            </div>
          </form>
        ` : `
          <div style="margin-top:14px;">
            <div class="fb-box-label">Recipient Responses (${(data.recipients || []).length})</div>
            <div class="table-wrap" style="max-height:180px;overflow:auto;">
              <table class="fb-table">
                <thead><tr><th>Employee</th><th>Read</th><th>Response</th><th>Remarks</th></tr></thead>
                <tbody>
                  ${(data.recipients || []).map(r => `
                    <tr>
                      <td>${esc(r.display_name || r.user_email)}</td>
                      <td>${r.is_read ? 'Read' : 'Unread'}</td>
                      <td>${esc(r.user_response || '—')}</td>
                      <td>${esc(r.user_remarks || '—')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <form id="adminReviewForm" style="margin-top:14px;">
              <div class="fb-field">
                <label>Update Review Status</label>
                <select class="select" id="adminReviewStatus">
                  ${REVIEW_STATUS_OPTIONS.map(st => `<option value="${esc(st)}" ${f.review_status === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
                </select>
              </div>
              <div class="fb-field" style="margin-top:8px;">
                <label>Admin Remarks</label>
                <input class="input" type="text" id="adminReviewRemarks" value="${esc(f.remarks || '')}" />
              </div>
              <div class="fb-actions" style="margin-top:12px;">
                <button type="submit" class="btn btn-primary">Update Review Status</button>
                <button type="button" class="btn" onclick="closeModal()">Close</button>
              </div>
            </form>
          </div>
        `}
      </div>
    `;
    modal.classList.remove('hidden');

    const userForm = document.getElementById('userRespondForm');
    if (userForm) {
      userForm.addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await api(`/api/feedback/${feedbackId}/respond`, {
            method: 'POST',
            body: JSON.stringify({
              user_response: document.getElementById('userRespText').value.trim(),
              user_remarks: document.getElementById('userRespRemarks').value.trim()
            })
          });
          showToast('Response submitted.');
          closeModal();
          await loadFeedbackState();
          renderApp();
        } catch (err) {
          showToast(err.message || 'Failed to submit response', true);
        }
      });
    }

    const adminForm = document.getElementById('adminReviewForm');
    if (adminForm) {
      adminForm.addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await api(`/api/feedback/${feedbackId}/review`, {
            method: 'PUT',
            body: JSON.stringify({
              review_status: document.getElementById('adminReviewStatus').value,
              remarks: document.getElementById('adminReviewRemarks').value.trim()
            })
          });
          showToast('Review status updated.');
          closeModal();
          await loadFeedbackState();
          renderApp();
        } catch (err) {
          showToast(err.message || 'Failed to update review status', true);
        }
      });
    }
  } catch (err) {
    showToast(err.message || 'Unable to load feedback details', true);
  }
}

async function openEditFeedbackModal(feedbackId) {
  try {
    const data = await api(`/api/feedback/${feedbackId}`);
    const f = data.feedback;
    const modal = document.getElementById('modalBackdrop');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');
    if (!modal || !titleEl || !bodyEl) return;

    titleEl.textContent = `Edit Feedback ${f.feedback_uid}`;
    bodyEl.innerHTML = `
      <form id="editFeedbackForm">
        <div class="fb-field">
          <label>Subject *</label>
          <input class="input" type="text" id="editFbSubject" value="${esc(f.subject)}" required />
        </div>
        <div class="fb-field" style="margin-top:8px;">
          <label>Comment / Feedback *</label>
          <textarea class="input" id="editFbComment" rows="3" required>${esc(f.comment_text)}</textarea>
        </div>
        <div class="fb-field" style="margin-top:8px;">
          <label>Priority</label>
          <select class="select" id="editFbPriority">
            <option value="Normal" ${f.priority === 'Normal' ? 'selected' : ''}>Normal</option>
            <option value="Important" ${f.priority === 'Important' ? 'selected' : ''}>Important</option>
            <option value="Urgent" ${f.priority === 'Urgent' ? 'selected' : ''}>Urgent</option>
          </select>
        </div>
        <div class="fb-field" style="margin-top:8px;">
          <label>Remarks</label>
          <input class="input" type="text" id="editFbRemarks" value="${esc(f.remarks || '')}" />
        </div>
        <div class="fb-actions" style="margin-top:12px;">
          <button type="submit" class="btn btn-primary">Apply Changes</button>
          <button type="button" class="btn" onclick="closeModal()">Cancel</button>
        </div>
      </form>
    `;
    modal.classList.remove('hidden');

    document.getElementById('editFeedbackForm').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await api(`/api/feedback/${feedbackId}`, {
          method: 'PUT',
          body: JSON.stringify({
            subject: document.getElementById('editFbSubject').value.trim(),
            comment_text: document.getElementById('editFbComment').value.trim(),
            priority: document.getElementById('editFbPriority').value,
            remarks: document.getElementById('editFbRemarks').value.trim()
          })
        });
        showToast('Feedback updated and recipients notified.');
        closeModal();
        await loadFeedbackState();
        renderApp();
      } catch (err) {
        showToast(err.message || 'Failed to update feedback', true);
      }
    });
  } catch (err) {
    showToast(err.message || 'Unable to load feedback for editing', true);
  }
}

async function openQuickFeedbackModal(rowId, section, workTitle) {
  if (!isAdmin()) return;
  const modal = document.getElementById('modalBackdrop');
  const titleEl = document.getElementById('modalTitle');
  const bodyEl = document.getElementById('modalBody');
  if (!modal || !titleEl || !bodyEl) return;

  titleEl.textContent = `Send Feedback — ${workTitle}`;
  bodyEl.innerHTML = `
    <form id="quickFbForm">
      <div class="fb-field">
        <label>Office Section</label>
        <input class="input" type="text" value="${esc(section)}" readonly />
      </div>
      <div class="fb-field" style="margin-top:8px;">
        <label>Related Work Entry</label>
        <input class="input" type="text" id="qFbRelated" value="${esc(workTitle)}" readonly />
      </div>
      <div class="fb-field" style="margin-top:8px;">
        <label>Subject *</label>
        <input class="input" type="text" id="qFbSubject" required placeholder="Feedback subject" value="Review: ${esc(workTitle)}" />
      </div>
      <div class="fb-field" style="margin-top:8px;">
        <label>Comment / Feedback *</label>
        <textarea class="input" id="qFbComment" rows="3" required placeholder="Enter comment or instruction..."></textarea>
      </div>
      <div class="fb-field" style="margin-top:8px;">
        <label>Priority</label>
        <select class="select" id="qFbPriority">
          <option value="Normal">Normal</option>
          <option value="Important">Important</option>
          <option value="Urgent">Urgent</option>
        </select>
      </div>
      <div class="fb-field" style="margin-top:8px;">
        <label>Remarks</label>
        <input class="input" type="text" id="qFbRemarks" placeholder="Optional remarks" />
      </div>
      <div class="fb-actions" style="margin-top:12px;">
        <button type="submit" class="btn btn-primary">Send Feedback</button>
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('quickFbForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          send_to_scope: 'SECTION',
          target_section: section,
          related_report: workTitle,
          related_table: 'office_section_items',
          related_record_id: rowId,
          priority: document.getElementById('qFbPriority').value,
          subject: document.getElementById('qFbSubject').value.trim(),
          comment_text: document.getElementById('qFbComment').value.trim(),
          remarks: document.getElementById('qFbRemarks').value.trim()
        })
      });
      showToast('Feedback sent to ' + section + ' section!');
      closeModal();
    } catch (err) {
      showToast(err.message || 'Failed to send feedback', true);
    }
  });
}

async function openRowFeedbackModal(rowId, feedbackId) {
  if (!isAdmin()) return;
  let rows = state.tableCache['office_section_items'] || (state.data && state.data.office_section_items) || [];
  let row = rows.find(r => Number(r.id) === Number(rowId));
  if (!row) {
    try {
      const fetched = await api(`/api/tables/office_section_items/${rowId}`);
      row = fetched.row || fetched.data || fetched;
    } catch (_) {
      row = null;
    }
  }
  if (!row || !row.id) {
    showToast('Work register row not found.', true);
    return;
  }

  let existing = null;
  if (feedbackId) {
    try {
      const detail = await api(`/api/feedback/${feedbackId}`);
      existing = detail.feedback;
    } catch (_) {
      existing = null;
    }
  }

  const modal = document.getElementById('modalBackdrop');
  const titleEl = document.getElementById('modalTitle');
  const bodyEl = document.getElementById('modalBody');
  if (!modal || !titleEl || !bodyEl) return;

  const empId = row.employee_id || '—';
  const empName = row.employee_name || row.submitted_by || '—';
  const section = row.section_name || 'TECHNICAL';
  const subCat = row.subsection || row.sub_category || '—';
  const slNo = row.sl_no || row.id;
  const recDate = row.submission_date || row.date || '—';
  const existingRemarks = row.remarks || '—';
  const workTitle = row.work_title || row.task || row.description || `Work #${row.id}`;
  const nowStr = existing ? existing.created_at : new Date().toLocaleString('en-IN', { hour12: true });
  const statusOpts = ['Approved', 'Needs Correction', 'Under Review', 'Rejected', 'Pending Review', 'Resolved'];

  titleEl.textContent = existing ? `Edit Review — ${workTitle}` : `Feedback & Review — ${workTitle}`;
  bodyEl.innerHTML = `
    <form id="rowFeedbackForm" class="fb-form-grid">
      <div class="fb-field">
        <label>Serial Number</label>
        <input class="input" type="text" value="${esc(slNo)}" readonly />
      </div>
      <div class="fb-field">
        <label>Date</label>
        <input class="input" type="text" value="${esc(recDate)}" readonly />
      </div>
      <div class="fb-field">
        <label>Office Section</label>
        <input class="input" type="text" value="${esc(section)}" readonly />
      </div>
      <div class="fb-field">
        <label>Sub Category</label>
        <input class="input" type="text" value="${esc(subCat)}" readonly />
      </div>
      <div class="fb-field">
        <label>Submitted By</label>
        <input class="input" type="text" value="${esc(empName)}" readonly />
      </div>
      <div class="fb-field">
        <label>Employee ID</label>
        <input class="input" type="text" value="${esc(empId)}" readonly />
      </div>
      <div class="fb-field fb-col-span-2">
        <label>Description / Work Title / Drawing Name</label>
        <input class="input" type="text" value="${esc(workTitle)}" readonly />
      </div>
      <div class="fb-field fb-col-span-2">
        <label>Existing Remarks</label>
        <input class="input" type="text" value="${esc(existingRemarks)}" readonly />
      </div>
      <div class="fb-field fb-col-span-2">
        <label>Admin Feedback / Comment *</label>
        <textarea class="input" id="rowFbComment" rows="3" required placeholder="Enter comment or instruction...">${esc(existing ? existing.comment_text : '')}</textarea>
      </div>
      <div class="fb-field">
        <label>Review Status</label>
        <select class="select" id="rowFbStatus">
          ${statusOpts.map(st => `<option value="${esc(st)}" ${(existing ? existing.review_status : 'Under Review') === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
        </select>
      </div>
      <div class="fb-field">
        <label>Admin Remarks</label>
        <input class="input" type="text" id="rowFbRemarks" placeholder="Optional admin remarks" value="${esc(existing ? existing.remarks : '')}" />
      </div>
      <div class="fb-actions fb-col-span-2" style="margin-top:8px;">
        <button type="submit" class="btn btn-primary">${existing ? 'Apply Changes' : 'Save &amp; Notify'}</button>
        <button type="button" class="btn" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `;
  modal.classList.remove('hidden');

  document.getElementById('rowFeedbackForm').addEventListener('submit', async e => {
    e.preventDefault();
    const commentText = document.getElementById('rowFbComment').value.trim();
    const reviewStatus = document.getElementById('rowFbStatus').value;
    const remarks = document.getElementById('rowFbRemarks').value.trim();
    try {
      if (existing) {
        await api(`/api/feedback/${existing.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            subject: existing.subject || `Review: ${workTitle}`,
            comment_text: commentText,
            priority: existing.priority || 'Normal',
            remarks
          })
        });
        await api(`/api/feedback/${existing.id}/review`, {
          method: 'PUT',
          body: JSON.stringify({ review_status: reviewStatus, remarks })
        });
        showToast('Feedback updated and employee notified.');
      } else {
        const res = await api('/api/feedback', {
          method: 'POST',
          body: JSON.stringify({
            send_to_scope: row.email ? 'EMPLOYEE' : 'SECTION',
            target_section: section,
            target_email: row.email || '',
            related_report: workTitle,
            related_table: 'office_section_items',
            related_record_id: row.id,
            priority: 'Normal',
            subject: `Review: ${workTitle}`,
            comment_text: commentText,
            remarks
          })
        });
        if (reviewStatus !== 'Pending Review' && res.id) {
          await api(`/api/feedback/${res.id}/review`, {
            method: 'PUT',
            body: JSON.stringify({ review_status: reviewStatus, remarks })
          });
        }
        showToast('Feedback saved and employee notified.');
      }
      closeModal();
      await loadFeedbackState(section);
      await refreshNotifications();
      renderCurrentView();
    } catch (err) {
      showToast(err.message || 'Failed to save feedback', true);
    }
  });
}
