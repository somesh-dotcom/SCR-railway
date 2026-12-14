'use strict';

async function renderNotificationsView() {
  const root = document.getElementById('appRoot');
  let notifs = [];
  let unread = 0;
  let allUsers = [];
  try {
    const data = await api('/api/notifications');
    notifs = data.notifications || [];
    unread = data.unread || 0;
    if (isAdmin()) {
      const uData = await api('/api/users');
      allUsers = uData.users || [];
    }
  } catch (err) {
    root.innerHTML = `<div class="panel"><div class="panel-head"><h3>Notifications &amp; Alerts</h3></div><p style="padding:16px;">${esc(err.message)}</p></div>`;
    return;
  }

  window._notifUsers = allUsers;

  root.innerHTML = `
    ${isAdmin() ? `
      <div class="panel" style="flex:0 0 auto;">
        <div class="panel-head"><h3>Send Notification / Admin Comment</h3></div>
        <form id="sendNotifForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;padding:14px;">
          <select class="select" name="recipient_scope" id="notifScopeSel" onchange="updateNotifTargetDropdowns()">
            <option value="ALL">All Users</option>
            <option value="SECTION">Specific Section</option>
            <option value="USER">Individual User</option>
          </select>
          <select class="select" name="target_section" id="notifSectionSel" disabled onchange="updateNotifUserOptions()">
            <option value="">Select Section...</option>
            ${OFFICE_SECTIONS.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
          <select class="select" name="target_user_email" id="notifUserSel" disabled>
            <option value="">Select User...</option>
          </select>
          <input class="input" type="text" name="subject" placeholder="Subject *" required />
          <input class="input" type="text" name="message" placeholder="Comment / Announcement *" required style="grid-column:span 2;" />
          <button class="btn btn-primary" type="submit">Send Notification</button>
        </form>
      </div>
    ` : ''}

    <div class="panel" style="flex:0 0 auto;">
      <div class="panel-head">
        <h3>Notifications &amp; Alerts (${notifs.length}${!isAdmin() ? ` &middot; ${unread} Unread` : ''})</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Sender</th>
              <th>Subject</th>
              <th>Message / Comment</th>
              <th>Related Report</th>
              <th>Priority</th>
              <th>Date &amp; Time</th>
              ${!isAdmin() ? '<th style="text-align:center">Action</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${notifs.length === 0 ? `<tr><td colspan="${isAdmin() ? 7 : 8}" style="text-align:center;padding:18px;">No notifications yet.</td></tr>` : notifs.map(n => `
              <tr style="${!n.is_read ? 'font-weight:600;background:#e0f2fe;' : ''}">
                <td><span class="status-pill">${n.is_read ? 'Read' : 'Unread'}</span></td>
                <td>${esc(n.sender_name)}</td>
                <td><strong>${esc(n.subject)}</strong></td>
                <td>${esc(n.message)}</td>
                <td>${esc(n.target_depot || n.related_table || '—')}</td>
                <td>${typeof priorityPill === 'function' ? priorityPill(n.priority || 'Normal') : esc(n.priority || 'Normal')}</td>
                <td style="white-space:nowrap;">${esc(n.created_at || '')}</td>
                ${!isAdmin() ? `<td style="text-align:center;white-space:nowrap;">
                  ${n.feedback_id ? `<button class="btn btn-sm" type="button" onclick="openFeedbackDetailModal(${n.feedback_id})">View Feedback</button> ` : ''}
                  ${!n.is_read ? `<button class="btn btn-sm btn-primary" type="button" onclick="markNotifRead(${n.id})">Mark Read</button>` : ''}
                </td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const form = document.getElementById('sendNotifForm');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await api('/api/notifications', {
          method: 'POST',
          body: JSON.stringify({
            recipient_scope: form.recipient_scope.value,
            target_section: form.target_section.value,
            target_user_email: form.target_user_email.value,
            subject: form.subject.value,
            message: form.message.value
          })
        });
        showToast('Notification sent');
        await renderNotificationsView();
      } catch (err) {
        alert(err.message);
      }
    });
  }
}

function updateNotifTargetDropdowns() {
  const scope = (document.getElementById('notifScopeSel') || {}).value;
  const sec = document.getElementById('notifSectionSel');
  const usr = document.getElementById('notifUserSel');
  if (!sec || !usr) return;
  sec.disabled = (scope === 'ALL');
  usr.disabled = (scope !== 'USER');
  updateNotifUserOptions();
}

function updateNotifUserOptions() {
  const secVal = (document.getElementById('notifSectionSel') || {}).value || '';
  const usr = document.getElementById('notifUserSel');
  if (!usr) return;
  const list = (window._notifUsers || []).filter(u => !secVal || u.department === secVal);
  usr.innerHTML = '<option value="">Select User...</option>' + list.map(u => `<option value="${esc(u.email)}">${esc(u.display_name)} (${esc(u.department || 'ADMIN')})</option>`).join('');
}

async function markNotifRead(id) {
  await api(`/api/notifications/${id}/read`, { method: 'POST' });
  await renderNotificationsView();
}
