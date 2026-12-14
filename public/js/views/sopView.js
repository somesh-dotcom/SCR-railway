'use strict';

async function renderSopView() {
  const root = document.getElementById('appRoot');
  let docs = [];
  let allUsers = [];
  try {
    const data = await api('/api/sop');
    docs = data.documents || [];
    if (isAdmin()) {
      const uData = await api('/api/users');
      allUsers = uData.users || [];
    }
  } catch (err) {
    root.innerHTML = `<div class="panel"><div class="panel-head"><h3>SOP &amp; Learning</h3></div><p style="padding:16px;">${esc(err.message)}</p></div>`;
    return;
  }

  window._sopDocs = docs;
  window._sopUsers = allUsers;

  root.innerHTML = `
    ${isAdmin() ? `
      <div class="panel" style="flex:0 0 auto;">
        <div class="panel-head"><h3>Upload SOP / Learning PDF</h3></div>
        <form id="uploadSopForm" style="display:flex;flex-wrap:wrap;gap:10px;padding:14px;align-items:center;">
          <input class="input" type="text" name="title" placeholder="Document Title *" required style="flex:1;min-width:200px;" />
          <input class="input" type="file" id="sopPdfInput" accept="application/pdf" required style="flex:1;min-width:220px;" />
          <button class="btn btn-primary" type="submit">Upload PDF</button>
        </form>
      </div>
    ` : ''}

    <div class="panel" style="flex:1;min-height:0;">
      <div class="panel-head">
        <h3>SOP &amp; Learning Documents (${docs.length})</h3>
      </div>
      <div class="table-toolbar">
        <input class="table-search-input" type="text" id="sopSearchInput" placeholder="Search SOP title, category, remarks..." oninput="filterSopTable()" />
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Date</th>
              <th>Remarks</th>
              <th style="text-align:center">Actions</th>
            </tr>
          </thead>
          <tbody id="sopTableBody">
            ${renderSopRows(docs)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const form = document.getElementById('uploadSopForm');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const file = document.getElementById('sopPdfInput').files[0];
      if (!file) return alert('Please select a PDF file.');
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await api('/api/sop', {
            method: 'POST',
            body: JSON.stringify({
              title: form.title.value,
              category: 'SOP',
              doc_date: new Date().toISOString().slice(0, 10),
              description: '',
              remarks: '',
              recipient_scope: 'ALL',
              target_section: '',
              target_user_email: '',
              file_name: file.name,
              file_data_base64: reader.result
            })
          });
          showToast('SOP PDF published');
          await renderSopView();
        } catch (err) {
          alert(err.message);
        }
      };
      reader.readAsDataURL(file);
    });
  }
}

function renderSopRows(list) {
  if (!list.length) return '<tr><td colspan="5" style="text-align:center;padding:16px;">No SOP / Learning documents available.</td></tr>';
  return list.map(d => `
    <tr>
      <td><strong>${esc(d.title)}</strong><div style="font-size:12px;color:#475569;">${esc(d.description || '')}</div></td>
      <td>${esc(d.category || 'General SOP')}</td>
      <td style="white-space:nowrap;">${esc(d.doc_date || '')}</td>
      <td>${esc(d.remarks || '—')}</td>
      <td style="text-align:center;white-space:nowrap;">
        <a class="btn btn-sm" href="/api/sop/${d.id}/download" target="_blank" rel="noopener">Preview</a>
        <a class="btn btn-sm btn-primary" href="/api/sop/${d.id}/download" download="${esc(d.file_name)}">Download</a>
        ${isAdmin() ? `<button type="button" class="btn btn-sm" style="color:#c51c24;" onclick="deleteSopDoc(${d.id})">Delete</button>` : ''}
      </td>
    </tr>
  `).join('');
}

function filterSopTable() {
  const q = ((document.getElementById('sopSearchInput') || {}).value || '').toLowerCase();
  const filtered = (window._sopDocs || []).filter(d => `${d.title} ${d.category} ${d.description} ${d.remarks}`.toLowerCase().includes(q));
  const tbody = document.getElementById('sopTableBody');
  if (tbody) tbody.innerHTML = renderSopRows(filtered);
}

async function deleteSopDoc(id) {
  if (!confirm('Delete this SOP document?')) return;
  await api(`/api/sop/${id}`, { method: 'DELETE' });
  showToast('SOP document deleted');
  await renderSopView();
}
