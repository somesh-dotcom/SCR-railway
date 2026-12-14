'use strict';

function getReportQueryString() {
  const r = state.report;
  const params = new URLSearchParams();
  params.set('basis', r.basis || 'category');
  if (isAdmin()) {
    params.set('scope', r.scope);
    if (r.category && r.category !== 'ALL' && r.category !== 'SELECTED') {
      params.set('category', r.category);
    }
    if (r.scope === 'department') {
      params.set('department', r.department === 'ALL' ? 'TECHNICAL' : r.department);
    } else if (r.scope === 'selected') {
      params.set('sheets', r.selectedSheets.join(','));
    } else if (r.department !== 'ALL') {
      params.set('department', r.department);
    }
    if (r.subdiv !== 'ALL') params.set('subdiv', r.subdiv);
    if (r.depot !== 'ALL') params.set('depot', r.depot);
  } else {
    params.set('scope', 'my');
  }
  if (r.status !== 'ALL') params.set('status', r.status);
  if (r.priority && r.priority !== 'ALL') params.set('priority', r.priority);
  if (r.task && r.task.trim()) params.set('task', r.task.trim());
  if (r.pole && r.pole.trim()) params.set('pole', r.pole.trim());
  params.set('period', r.period);
  if (r.period === 'custom') {
    params.set('from', r.from);
    params.set('to', r.to);
  } else if (r.period === 'month') {
    params.set('month', r.month);
  } else if (r.period === 'year') {
    params.set('year', r.year);
  } else if (r.period !== 'all') {
    params.set('date', r.date);
  }
  return params.toString();
}

async function renderReportsView() {
  const r = state.report;
  const qs = getReportQueryString();
  const payload = await api(`/api/reports/preview?${qs}`);
  r.preview = payload;

  const sheets = payload.sheets || [];
  const preferredKey = r.activeSheetKey || payload.default_sheet_key || 'summary';
  const activeSheet = sheets.find(s => s.key === preferredKey) || sheets[0];
  if (activeSheet) r.activeSheetKey = activeSheet.key;

  const basisButtons = isAdmin()
    ? [
        { key: 'category', label: 'Standard (Category-Wise)' },
        { key: 'issues', label: 'Issues Basis' },
        { key: 'task', label: 'Task / Activity Basis' },
        { key: 'pole', label: 'Pole / Location & Depot Basis' },
        { key: 'subdiv', label: 'Sub-Division Basis' },
        { key: 'department', label: 'Department Basis' },
        { key: 'status', label: 'Status & Priority Basis' }
      ]
    : [
        { key: 'category', label: 'Standard (My Register)' },
        { key: 'issues', label: 'Issues Basis' },
        { key: 'task', label: 'Task / Activity Basis' },
        { key: 'pole', label: 'Location / Site Basis' },
        { key: 'status', label: 'Status & Priority Basis' }
      ];

  const periodButtons = [
    { key: 'day', label: 'Day' },
    { key: 'week', label: 'Week' },
    { key: 'month', label: 'Month' },
    { key: 'year', label: 'Year' },
    { key: 'custom', label: 'Custom Range' },
    { key: 'all', label: 'All Time' }
  ];

  const categoryButtons = [
    { key: 'ALL', label: 'All Categories' },
    { key: 'GLANCE', label: 'TRD At A Glance' },
    { key: 'OFFICE_SECTIONS', label: 'Office Sections (10)' },
    { key: 'FIELD_DEPOTS', label: 'Field Depots Progress' },
    { key: 'SELECTED', label: 'Selected Worksheets' }
  ];

  const sum = payload.summary || {};
  const analysis = payload.analysis || {};
  const depotUnits = state.dashboard?.segregated_snapshots?.ohe_units || [];

  return `
    <div class="category-panel">
      <div class="category-top">
        <div>
          <h2 class="category-heading">${isAdmin() ? 'Reports &amp; Category-Wise Analysis' : `My ${esc(state.user.department)} Reports &amp; Analysis`}</h2>
          <span class="category-desc">
            ${isAdmin()
              ? 'Filter by Basis, Category, Period, Task/Activity, Pole/KM Location, Sub-Division, Depot, or Status and download in PDF or Excel.'
              : `Filter your ${esc(state.user.department)} work by Basis, Period, Status, Priority, Task, or Location and export in PDF or Excel.`}
          </span>
        </div>
        <div class="toolbar-right export-group">
          <a class="btn btn-export-pdf" id="downloadPdfBtn" href="/api/reports/export?${esc(qs)}&format=pdf">Download PDF (.pdf)</a>
          <a class="btn btn-export-xlsx" id="downloadExcelBtn" href="/api/reports/export?${esc(qs)}&format=xlsx">Download Excel (.xlsx)</a>

        </div>
      </div>

      <div class="subcat-row">
        <span class="subcat-label">Report Basis</span>
        ${basisButtons.map(bb => `
          <button class="subcat-btn ${r.basis === bb.key ? 'active' : ''}" data-report-basis="${bb.key}">
            ${esc(bb.label)}
          </button>
        `).join('')}
      </div>

      ${isAdmin() ? `
        <div class="subcat-row">
          <span class="subcat-label">Category</span>
          ${categoryButtons.map(cb => `
            <button class="subcat-btn ${r.category === cb.key ? 'active' : ''}" data-report-category="${cb.key}">
              ${esc(cb.label)}
            </button>
          `).join('')}
        </div>

        ${r.category === 'SELECTED' || r.scope === 'selected' ? `
          <div class="subcat-row">
            <span class="subcat-label">Select Data</span>
            ${ALL_REPORT_SHEET_OPTIONS.map(opt => {
              const checked = r.selectedSheets.includes(opt.key);
              return `
                <label class="subcat-btn ${checked ? 'active' : ''}" style="cursor:pointer;">
                  <input type="checkbox" data-select-sheet="${esc(opt.key)}" ${checked ? 'checked' : ''} style="margin:0;" />
                  <span>${esc(opt.label)}</span>
                </label>
              `;
            }).join('')}
          </div>
        ` : ''}
      ` : ''}

      <div class="subcat-row">
        <span class="subcat-label">Period</span>
        ${periodButtons.map(pb => `
          <button class="subcat-btn ${r.period === pb.key ? 'active' : ''}" data-report-period="${pb.key}">
            ${esc(pb.label)}
          </button>
        `).join('')}
        ${renderPeriodInputControl(r.period, r.date, r.month, r.year, r.from, r.to, 'report')}
      </div>

      <div class="subcat-row">
        <span class="subcat-label">Pole / Task</span>
        ${isAdmin() ? `
          <select class="select" id="reportDept" aria-label="Department">
            <option value="ALL" ${r.department === 'ALL' ? 'selected' : ''}>All Departments</option>
            ${OFFICE_SECTIONS.map(sec => `<option value="${sec}" ${r.department === sec ? 'selected' : ''}>${sec}</option>`).join('')}
          </select>
          <select class="select" id="reportSubdiv" aria-label="Sub Division">
            <option value="ALL" ${r.subdiv === 'ALL' ? 'selected' : ''}>All Sub-Divisions</option>
            ${SUB_DIVISIONS.map(sd => `<option value="${sd}" ${r.subdiv === sd ? 'selected' : ''}>${sd}</option>`).join('')}
          </select>
          <select class="select" id="reportDepot" aria-label="Depot">
            <option value="ALL" ${r.depot === 'ALL' ? 'selected' : ''}>All Depots</option>
            ${depotUnits.map(u => `<option value="${esc(u.depot_name)}" ${r.depot === u.depot_name ? 'selected' : ''}>${esc(u.depot_name)}</option>`).join('')}
          </select>
        ` : ''}
        <select class="select" id="reportStatus" aria-label="Status">
          <option value="ALL" ${r.status === 'ALL' ? 'selected' : ''}>All Statuses</option>
          ${['In Progress', 'Pending', 'Completed', 'On Hold', 'Not Started'].map(st => `<option value="${st}" ${r.status === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
        <select class="select" id="reportPriority" aria-label="Priority">
          <option value="ALL" ${r.priority === 'ALL' ? 'selected' : ''}>All Priorities</option>
          ${['High', 'Medium', 'Low'].map(pr => `<option value="${pr}" ${r.priority === pr ? 'selected' : ''}>${pr} Priority</option>`).join('')}
        </select>
        <input class="input" type="text" id="reportTask" value="${esc(r.task)}" placeholder="Filter by Task / Activity..." style="min-width:170px;" />
        <input class="input" type="text" id="reportPole" value="${esc(r.pole)}" placeholder="Filter by Pole / KM / Location..." style="min-width:180px;" />
        <button class="btn btn-sm btn-primary" type="button" id="applyReportSearchBtn" onclick="applyReportSearch()">OK / Search</button>
        <button class="btn btn-sm" type="button" id="resetReportFiltersBtn">Reset Filters</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card kpi-blue">
        <div class="kpi-head"><span class="kpi-label">Active Period &amp; Scope</span></div>
        <div class="kpi-value" style="font-size:15px;">${esc(payload.period_label)}</div>
        <div class="kpi-sub">${sum.sheets_count || 0} worksheet(s) in export</div>
      </div>
      <div class="kpi-card kpi-purple">
        <div class="kpi-head"><span class="kpi-label">Matched Records</span></div>
        <div class="kpi-value">${sum.total_records ?? 0}</div>
        <div class="kpi-sub">Included across PDF &amp; Excel</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-head"><span class="kpi-label">Completed Tasks</span></div>
        <div class="kpi-value">${sum.completed ?? 0}</div>
        <div class="kpi-sub">Completed items</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-head"><span class="kpi-label">In Progress / Pending</span></div>
        <div class="kpi-value">${(sum.in_progress ?? 0) + (sum.pending ?? 0)}</div>
        <div class="kpi-sub">${sum.in_progress ?? 0} Active · ${sum.pending ?? 0} Pending</div>
      </div>
      <div class="kpi-card kpi-red">
        <div class="kpi-head"><span class="kpi-label">On Hold / Not Started</span></div>
        <div class="kpi-value">${(sum.on_hold ?? 0) + (sum.not_started ?? 0)}</div>
        <div class="kpi-sub">${sum.on_hold ?? 0} On Hold · ${sum.not_started ?? 0} Not Started</div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:24px;width:100%;min-width:0;margin-bottom:24px;">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">How Report Is Generated (Filter Breakdown)</h3>
          <span class="seg-pill">${(analysis.how_generated || []).length} rules active</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Filter Criterion</th>
                <th>Selection</th>
                <th>How Applied to Data</th>
                ${isAdmin() ? '<th class="sticky-right-col" style="min-width:130px;text-align:center;">COMMENT</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${(analysis.how_generated || []).map((item, idx) => `
                <tr>
                  <td><strong>${esc(item.filter)}</strong></td>
                  <td><span class="seg-pill">${esc(item.selected)}</span></td>
                  <td>${esc(item.effect)}</td>
                  ${isAdmin() ? `<td class="sticky-right-col" style="text-align:center;"><button type="button" class="btn btn-outline btn-sm report-comment-btn" data-rpt-source="filter" data-rpt-label="${esc(item.filter)}" data-rpt-selection="${esc(item.selected)}" style="border:1px solid #1d4ed8;color:#1d4ed8;background:#fff;display:inline-flex;align-items:center;gap:5px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>Comment</button></td>` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Category-Wise &amp; Status Analysis</h3>
          <span class="seg-pill">${sum.total_records ?? 0} matched rows</span>
        </div>
        <div class="table-wrap" style="margin-bottom:12px;">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th style="text-align:right">Sheets</th>
                <th style="text-align:right">Records</th>
                <th style="text-align:right">Completed</th>
                <th style="text-align:right">Share</th>
              </tr>
            </thead>
            <tbody>
              ${(analysis.category_breakdown || []).length === 0 ? `
                <tr><td colspan="5" class="empty-state">No categories selected.</td></tr>
              ` : (analysis.category_breakdown || []).map(c => `
                <tr>
                  <td><strong>${esc(c.category)}</strong></td>
                  <td style="text-align:right">${c.sheets}</td>
                  <td style="text-align:right"><strong>${c.records}</strong></td>
                  <td style="text-align:right">${c.completed}</td>
                  <td style="text-align:right">${c.share_pct}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="analysis-bars">
          ${(analysis.status_breakdown || []).map(s => `
            <div class="analysis-bar-row">
              <span class="analysis-bar-label">${esc(s.status)}</span>
              <div class="analysis-bar-track"><span style="width:${s.pct}%;"></span></div>
              <span class="analysis-bar-val">${s.count} (${s.pct}%)</span>
            </div>
          `).join('')}
        </div>
        ${isAdmin() ? `
          <hr style="border:none;border-top:1px solid #cbd5e1;margin:16px 0;" />
          <div class="admin-inline-comments">
            <h4 style="margin:0 0 10px 0;color:#103B73;font-size:14px;font-weight:700;">Admin Comments &amp; Feedback</h4>
            <form id="inlineReportFeedbackForm" style="display:grid;gap:10px;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label style="display:grid;gap:3px;font-size:12px;">
                  <span><strong>Status</strong></span>
                  <select class="input" name="status_filter" id="inlineFbStatus">
                    <option value="All">All</option>
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Pending">Pending</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Not Started">Not Started</option>
                  </select>
                </label>
                <label style="display:grid;gap:3px;font-size:12px;">
                  <span><strong>Recipient Type</strong></span>
                  <select class="input" name="send_to" id="inlineFbRecipientType">
                    <option value="SECTION">Office Section</option>
                    <option value="DEPOT">Depot</option>
                    <option value="EMPLOYEE">Individual Employee</option>
                    <option value="ALL_USERS">All Users</option>
                  </select>
                </label>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label style="display:grid;gap:3px;font-size:12px;" id="inlineFbSectionWrap">
                  <span><strong>Select Section / Depot</strong></span>
                  <select class="input" name="office_section" id="inlineFbSection">
                    ${['TECHNICAL','DRAWING','WORKS','TENDERS','BUDGET','CMD POSITION','ESTIMATES','STORES','HT METER','ESTABLISHMENT'].map(s => `<option value="${s}">${s}</option>`).join('')}
                  </select>
                </label>
                <label style="display:grid;gap:3px;font-size:12px;display:none;" id="inlineFbDepotWrap">
                  <span><strong>Select Depot</strong></span>
                  <select class="input" name="depot_code" id="inlineFbDepot">
                    ${((state.data && state.data.depots_master) || []).map(d => `<option value="${esc(d.code)}">${esc(d.code)} - ${esc(d.name)}</option>`).join('')}
                  </select>
                </label>
                <label style="display:grid;gap:3px;font-size:12px;">
                  <span><strong>Select Sheet / Work Register</strong></span>
                  <input class="input" name="related_report" id="inlineFbSheet" placeholder="e.g. Works Register / Category Summary" />
                </label>
              </div>
              <label style="display:grid;gap:3px;font-size:12px;display:none;" id="inlineFbEmployeeWrap">
                <span><strong>Select Responsible Employee</strong></span>
                <input class="input" name="employee_id" id="inlineFbEmployee" placeholder="Employee ID or Depot Email" />
              </label>
              <label style="display:grid;gap:3px;font-size:12px;">
                <span><strong>Subject</strong></span>
                <input class="input" name="subject" id="inlineFbSubject" required placeholder="Enter feedback subject..." />
              </label>
              <label style="display:grid;gap:3px;font-size:12px;">
                <span><strong>Comment / Feedback</strong></span>
                <textarea class="input" name="comment" id="inlineFbComment" rows="2" required placeholder="Enter administrative comment or review feedback..."></textarea>
              </label>
              <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('inlineReportFeedbackForm').reset();">Clear</button>
                <button type="submit" class="btn btn-primary btn-sm">Send &amp; Notify</button>
              </div>
            </form>
          </div>
        ` : ''}
      </div>
    </div>

  `;
}

async function applyReportSearch() {
  const btn = document.getElementById('applyReportSearchBtn');
  if (btn) {
    btn.classList.add('is-searching');
    btn.disabled = true;
    btn.textContent = 'Searching...';
  }
  state.report.task = (document.getElementById('reportTask') || {}).value || '';
  state.report.pole = (document.getElementById('reportPole') || {}).value || '';
  await renderCurrentView();
  const kpi = document.querySelector('#appRoot .kpi-grid');
  if (kpi) {
    kpi.classList.add('report-results-flash');
    kpi.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function openReportCommentModal(meta) {
  const existing = document.getElementById('reportCommentModalBackdrop');
  if (existing) existing.remove();
  const nowStr = new Date().toLocaleString('en-IN');
  const rptRef = `RPT-${Date.now().toString().slice(-6)}`;
  const sectionVal = (state.report && state.report.section && state.report.section !== 'ALL') ? state.report.section : 'TECHNICAL';
  const depotVal = (state.report && state.report.depot && state.report.depot !== 'ALL') ? state.report.depot : '';
  const subDivVal = (state.report && state.report.sub_division && state.report.sub_division !== 'ALL') ? state.report.sub_division : '';
  const depots = (state.data && state.data.depots_master) || [];
  const backdrop = document.createElement('div');
  backdrop.id = 'reportCommentModalBackdrop';
  backdrop.className = 'modal-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;';
  backdrop.innerHTML = `
    <div class="modal-card" style="background:#fff;border-radius:12px;max-width:640px;width:100%;max-height:90vh;overflow:auto;box-shadow:0 20px 50px rgba(0,0,0,0.25);">
      <div class="card-header" style="background:#103B73;color:#fff;padding:14px 18px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;font-size:16px;">Report Comment &amp; Notification</h3>
        <button type="button" id="closeRptModalBtn" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;">&times;</button>
      </div>
      <form id="rptCommentModalForm" style="padding:18px;display:grid;gap:12px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;background:#f8fafc;padding:10px;border-radius:8px;border:1px solid #e2e8f0;">
          <div><strong>Report Ref:</strong> ${esc(rptRef)}</div>
          <div><strong>Date &amp; Time:</strong> ${esc(nowStr)}</div>
          <div><strong>Category / Criterion:</strong> ${esc(meta.label || '')}</div>
          <div><strong>Selection:</strong> ${esc(meta.selection || '')}</div>
          <div><strong>Sub-Division:</strong> ${esc(subDivVal || 'All')}</div>
          <div><strong>Depot:</strong> ${esc(depotVal || 'All')}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <label style="display:grid;gap:4px;font-size:13px;">
            <span><strong>Recipient Scope</strong></span>
            <select class="input" name="send_to" id="rptSendTo">
              <option value="ALL_USERS">All Users</option>
              <option value="ALL_SECTIONS">All Office Sections</option>
              <option value="SECTION" selected>Individual Office Section</option>
              <option value="DEPOT">Individual Depot</option>
              <option value="EMPLOYEE">Individual Employee</option>
            </select>
          </label>
          <label style="display:grid;gap:4px;font-size:13px;">
            <span><strong>Office Section / Depot</strong></span>
            <select class="input" name="office_section" id="rptSectionSelect">
              ${['TECHNICAL','DRAWING','WORKS','TENDERS','BUDGET','CMD POSITION','ESTIMATES','STORES','HT METER','ESTABLISHMENT'].map(s => `<option value="${s}" ${s === sectionVal ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </label>
        </div>
        <div id="rptDepotWrap" style="display:none;">
          <label style="display:grid;gap:4px;font-size:13px;">
            <span><strong>Select Depot</strong></span>
            <select class="input" name="depot_code">
              ${depots.map(d => `<option value="${esc(d.code)}" ${d.code === depotVal ? 'selected' : ''}>${esc(d.code)} - ${esc(d.name)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;">
          <label style="display:grid;gap:4px;font-size:13px;">
            <span><strong>Subject</strong></span>
            <input class="input" name="subject" required value="${esc('Report Review: ' + (meta.label || ''))}" />
          </label>
          <label style="display:grid;gap:4px;font-size:13px;">
            <span><strong>Priority</strong></span>
            <select class="input" name="priority">
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </label>
        </div>
        <label style="display:grid;gap:4px;font-size:13px;">
          <span><strong>Comment / Feedback</strong></span>
          <textarea class="input" name="comment" rows="3" required placeholder="Enter review comment for responsible employees..."></textarea>
        </label>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px;">
          <button type="button" class="btn btn-outline" id="cancelRptModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Send &amp; Notify</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.querySelector('#closeRptModalBtn').onclick = close;
  backdrop.querySelector('#cancelRptModalBtn').onclick = close;
  const sendToEl = backdrop.querySelector('#rptSendTo');
  const depotWrap = backdrop.querySelector('#rptDepotWrap');
  sendToEl.onchange = () => {
    depotWrap.style.display = sendToEl.value === 'DEPOT' ? 'block' : 'none';
  };
  backdrop.querySelector('#rptCommentModalForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      send_to: fd.get('send_to'),
      office_section: fd.get('office_section'),
      depot_code: fd.get('depot_code') || depotVal,
      related_report: `${rptRef} | ${meta.label} (${meta.selection})`,
      subject: fd.get('subject'),
      comment: fd.get('comment'),
      priority: fd.get('priority')
    };
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      close();
      if (typeof renderCurrentView === 'function') await renderCurrentView();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.error || 'Failed to send feedback');
    }
  };
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.report-comment-btn');
  if (!btn) return;
  openReportCommentModal({
    source: btn.dataset.rptSource,
    label: btn.dataset.rptLabel,
    selection: btn.dataset.rptSelection
  });
});

document.addEventListener('change', (e) => {
  if (e.target && e.target.id === 'inlineFbRecipientType') {
    const val = e.target.value;
    const secWrap = document.getElementById('inlineFbSectionWrap');
    const depWrap = document.getElementById('inlineFbDepotWrap');
    const empWrap = document.getElementById('inlineFbEmployeeWrap');
    if (secWrap) secWrap.style.display = val === 'SECTION' ? 'grid' : 'none';
    if (depWrap) depWrap.style.display = val === 'DEPOT' ? 'grid' : 'none';
    if (empWrap) empWrap.style.display = val === 'EMPLOYEE' ? 'grid' : 'none';
  }
});

document.addEventListener('submit', async (e) => {
  if (!e.target || e.target.id !== 'inlineReportFeedbackForm') return;
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    send_to: fd.get('send_to'),
    office_section: fd.get('office_section'),
    depot_code: fd.get('depot_code'),
    employee_id: fd.get('employee_id'),
    related_report: fd.get('related_report') || `Status: ${fd.get('status_filter')}`,
    subject: fd.get('subject'),
    comment: fd.get('comment'),
    priority: 'Normal'
  };
  const res = await fetch('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (res.ok) {
    e.target.reset();
    if (typeof renderCurrentView === 'function') await renderCurrentView();
  } else {
    const err = await res.json().catch(() => ({}));
    alert(err.error || 'Failed to send feedback');
  }
});
