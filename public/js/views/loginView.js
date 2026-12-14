'use strict';

async function showLoginScreen() {
  document.getElementById('portalLayout').classList.add('hidden');
  document.getElementById('loginRoot').classList.remove('hidden');
  try {
    const pub = await api('/api/public/glance');
    state.publicGlance = pub.glance || [];
    state.publicDepartments = pub.departments || OFFICE_SECTIONS;
    state.publicDeptUsers = pub.department_users || [];
  } catch (err) {
    reportClientError('loginView.showLoginScreen', err);
    state.publicGlance = [];
    state.publicDepartments = OFFICE_SECTIONS;
    state.publicDeptUsers = [];
  }
  renderLoginScreen();
}

function getDeptSvgIcon(dept) {
  const d = String(dept || '').toUpperCase();
  const s = 'width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  switch (d) {
    case 'TECHNICAL':
      return `<svg ${s}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
    case 'DRAWING':
      return `<svg ${s}><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`;
    case 'WORKS':
      return `<svg ${s}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;
    case 'TENDERS':
      return `<svg ${s}><path d="M11 17l-5-5 4-4 5 5"/><path d="M15 7l4 4-4 4"/><path d="M7 13l-2 2a2 2 0 0 0 3 3l2-2"/><path d="M17 11l2-2a2 2 0 0 0-3-3l-2 2"/></svg>`;
    case 'BUDGET':
      return `<svg ${s}><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6"/><path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>`;
    case 'STORES':
      return `<svg ${s}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`;
    case 'BILLS':
      return `<svg ${s}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
    case 'ESTABLISHMENT':
      return `<svg ${s}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
    case 'DAR':
      return `<svg ${s}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`;
    case 'IT':
      return `<svg ${s}><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
    default:
      return `<svg ${s}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
  }
}

function getGlanceRowSvg(group, label) {
  const g = String(group || '').toUpperCase();
  const l = String(label || '').toLowerCase();
  let icon = 'rkm-ohe.svg';
  if (g === 'RKM') {
    icon = 'rkm-ohe.svg';
  } else if (g === 'TKM') {
    if (l.includes('mainline') || l.includes('main line')) {
      icon = 'mainline-ohe.svg';
    } else if (l.includes('yard')) {
      icon = 'yard-ohe.svg';
    } else {
      icon = 'tkm-ohe.svg';
    }
  } else if (g === 'SIDINGS') {
    icon = 'siding-ohe.svg';
  } else if (g === 'DEPOTS') {
    icon = 'trd-depot.svg';
  } else if (g === 'TSS') {
    icon = 'tss-transformer.svg';
  } else if (g === 'SSP') {
    icon = 'ssp-switch.svg';
  } else if (g === 'SP') {
    icon = 'sp-switch.svg';
  }
  return `<img src="/assets/icons/${icon}" alt="" width="28" height="28" class="trd-glance-svg-icon" aria-hidden="true" />`;
}

function renderLoginScreen() {
  const root = document.getElementById('loginRoot');
  const sel = state.selectedLoginRole;

  let rightPanelHtml = '';
  if (!sel) {
    rightPanelHtml = `
      <div class="trd-panel-logo-wrap">
        <img src="/assets/panel-logo.png" alt="Indian Railways Emblem" class="trd-panel-logo" />
      </div>
      <h2 class="trd-panel-title">Sign In to TRD-SC Portal</h2>
      <p class="trd-panel-sub">Choose your Section to continue</p>

      <button class="trd-admin-btn" id="selectAdminBtn" type="button">
        <span class="trd-admin-shield" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 16a3.5 3.5 0 0 1 7 0"/></svg>
        </span>
        <div class="trd-admin-text">
          <div class="trd-admin-title">ADMIN LOGIN</div>
          <div class="trd-admin-sub">Full access: Dashboard, Reports, All 10 Office Sections &amp; Field Depots</div>
        </div>
        <span class="trd-admin-arrow" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </span>
      </button>

      <div class="trd-dept-heading"><span>SECTION LOGINS (OFFICE SECTIONS)</span></div>
      <div class="trd-dept-grid">
        ${state.publicDepartments.map(dept => `
          <button class="trd-dept-btn" data-select-dept="${esc(dept)}" type="button">
            <span class="trd-dept-label">
              <span class="trd-dept-icon" aria-hidden="true">${getDeptSvgIcon(dept)}</span>
              <span>${esc(dept)}</span>
            </span>
            <span class="trd-dept-arrow" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>
        `).join('')}
      </div>
    `;
  } else {
    const isSelAdmin = sel.role_type === 'ADMIN';
    const roleTitle = isSelAdmin ? 'Admin Login' : `${sel.department} Section Login`;
    const roleMeta = isSelAdmin
      ? 'Full access to all modules and editing controls'
      : `View ${sel.department} register & edit/update your own work`;

    const deptUsers = isSelAdmin
      ? []
      : state.publicDeptUsers.filter(u => u.department === sel.department && u.email !== 'hello@gmail.com');

    rightPanelHtml = `
      <div class="trd-panel-logo-wrap trd-panel-logo-compact">
        <img src="/assets/panel-logo.png" alt="Indian Railways Emblem" class="trd-panel-logo" />
      </div>
      <div class="trd-role-banner">
        <div>
          <div class="trd-role-name">${esc(roleTitle)}</div>
          <div class="trd-role-meta">${esc(roleMeta)}</div>
        </div>
        <button class="btn btn-sm" type="button" id="backToRolesBtn">&larr; Back</button>
      </div>

      <h2 class="trd-panel-title">Enter Credentials</h2>
      <p class="trd-panel-sub">Your display name updates automatically based on your login email.</p>

      ${state.loginError ? `<div class="login-error" role="alert">${esc(state.loginError)}</div>` : ''}

      <form id="loginForm" class="trd-cred-form" autocomplete="off">
        <div class="form-field">
          <label for="loginEmail">Email Address</label>
          <input id="loginEmail" name="email" type="email" placeholder="Enter email" required autocomplete="off" />
        </div>
        <div class="form-field">
          <label for="loginPassword">Password</label>
          <input id="loginPassword" name="password" type="password" placeholder="Enter password" required autocomplete="new-password" />
        </div>
        <button class="trd-submit-btn" type="submit">
          Sign In as ${esc(isSelAdmin ? 'Admin' : sel.department)}
        </button>
      </form>
    `;
  }

  root.innerHTML = `
    <div class="trd-login-page">
      <header class="trd-header">
        <div class="trd-header-diag" aria-hidden="true"></div>
        <div class="trd-header-left">
          <img src="/assets/header-logo.png" alt="Indian Railways Logo" class="trd-header-logo" />
          <div class="trd-header-ir">
            <div class="trd-ir-hi">भारतीय रेल</div>
            <div class="trd-ir-en">Indian Railways</div>
          </div>
          <div class="trd-header-sep" aria-hidden="true"></div>
          <div class="trd-header-titles">
            <h1 class="trd-header-title">TRACTION DISTRIBUTION — SECUNDERABAD DIVISION</h1>
            <div class="trd-header-sub">SOUTH CENTRAL RAILWAY &bull; TRD-SC PORTAL</div>
          </div>
        </div>
        <div class="trd-header-right">
          <div class="trd-header-motto">
            <span>Safety &bull; Service &bull; Progress</span>
            <div class="trd-motto-line"></div>
          </div>
        </div>
      </header>

      <main class="trd-main">
        <section class="trd-left">
          <div class="trd-hero" role="img" aria-label="Overhead Equipment and Traction Power Supply"></div>

          <div class="trd-glance-card">
            <div class="trd-glance-header">
              <div class="trd-glance-ribbon">
                <span aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </span>
                <h2 class="trd-glance-title">TRD AT A GLANCE</h2>
              </div>
              <span class="trd-readonly-pill">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                View Only
              </span>
            </div>
            <div class="trd-glance-table-wrap">
              <table class="trd-glance-table">
                <thead>
                  <tr>
                    <th style="width:16%">GROUP</th>
                    <th class="trd-glance-icon-col" style="width:10%" aria-label="Icon"></th>
                    <th style="width:41%">PARAMETER</th>
                    <th style="width:19%;text-align:center">VALUE</th>
                    <th style="width:14%;text-align:center">UNIT</th>
                  </tr>
                </thead>
                <tbody>
                  ${state.publicGlance.filter(g => ['RKM', 'TKM', 'SIDINGS', 'DEPOTS', 'TSS', 'SSP', 'SP'].includes(String(g.tile_group || '').toUpperCase())).slice(0, 9).map(g => `
                    <tr>
                      <td><strong>${esc(g.tile_group)}</strong></td>
                      <td class="trd-glance-icon-col">${getGlanceRowSvg(g.tile_group, g.label)}</td>
                      <td>${esc(g.label)}</td>
                      <td class="trd-glance-val-cell">${esc(g.value)}</td>
                      <td class="trd-glance-unit-cell">${esc(g.unit || '—')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="trd-right">
          <div class="trd-panel">
            ${rightPanelHtml}
            <div class="trd-panel-bottom">
              <img src="/assets/panel-train.png" alt="" class="trd-panel-train-img" aria-hidden="true" />
              <div class="trd-panel-tagline">Together for a Better Rail Network</div>
            </div>
            <svg class="trd-panel-waves" viewBox="0 0 600 46" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0,46 L0,16 Q160,38 340,14 T600,20 L600,46 Z" fill="#a8d4f8"/>
              <path d="M0,46 L0,26 Q200,8 390,28 T600,18 L600,46 Z" fill="#499fe1"/>
              <path d="M0,46 L0,36 Q240,22 440,38 T600,28 L600,46 Z" fill="#0875c9"/>
            </svg>
          </div>
        </section>
      </main>

      <footer class="trd-footer">
        <img src="/assets/footer-skyline.png" alt="" class="trd-footer-skyline-img" aria-hidden="true" />
        <div class="trd-footer-gold"></div>
        <div class="trd-footer-inner">
          <span class="trd-footer-slogan">Indian Railways... Always Ahead</span>
          <span>South Central Railway &bull; Traction Distribution (Secunderabad Division) &bull; TRD-SC Portal</span>
        </div>
      </footer>
    </div>
  `;

  bindLoginHandlers();
}

function bindLoginHandlers() {
  const adminBtn = document.getElementById('selectAdminBtn');
  if (adminBtn) {
    adminBtn.addEventListener('click', () => {
      state.selectedLoginRole = { role_type: 'ADMIN', department: '' };
      state.loginError = '';
      renderLoginScreen();
    });
  }

  document.querySelectorAll('[data-select-dept]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedLoginRole = { role_type: 'DEPARTMENT', department: btn.dataset.selectDept };
      state.loginError = '';
      renderLoginScreen();
    });
  });

  const backBtn = document.getElementById('backToRolesBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      state.selectedLoginRole = null;
      state.loginError = '';
      renderLoginScreen();
    });
  }

  document.querySelectorAll('[data-pick-email]').forEach(btn => {
    btn.addEventListener('click', () => {
      const emailInput = document.getElementById('loginEmail');
      const passInput = document.getElementById('loginPassword');
      if (emailInput) emailInput.value = btn.dataset.pickEmail;
      if (passInput && !passInput.value) passInput.value = 'Hello@123';
      if (emailInput) emailInput.focus();
    });
  });

  const form = document.getElementById('loginForm');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      state.loginError = '';
      const sel = state.selectedLoginRole;
      const emailVal = form.email.value.trim().toLowerCase();
      if (sel.role_type === 'DEPARTMENT' && emailVal === 'hello@gmail.com') {
        const msg = 'Wrong credentials! Admin credentials can only be used in ADMIN LOGIN.';
        state.loginError = msg;
        alert(msg);
        renderLoginScreen();
        return;
      }
      try {
        const data = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            role_type: sel.role_type,
            department: sel.department || '',
            email: emailVal,
            password: form.password.value
          })
        });
        state.user = data.user;
        state.selectedLoginRole = null;
        state.dashboard = null;
        state.tableCache = {};
        state.view = 'dashboard';
        if (state.user.role_type === 'DEPARTMENT') {
          state.subtab.sections = state.user.department;
          state.subtab.glance = 'ALL';
          state.subtab.depots = 'ohe_side';
        }
        await enterAuthenticatedPortal();
      } catch (err) {
        state.loginError = err.message;
        renderLoginScreen();
      }
    });
  }
}
